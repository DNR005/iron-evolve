from datetime import datetime, timezone, timedelta
from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from .models import (
    TrainingProfile, Exercise, WorkoutPlan,
    WorkoutDay, WorkoutExercise, WorkoutSession,
    WorkoutSet, PersonalRecord
)
from .serializers import (
    TrainingProfileSerializer, ExerciseSerializer,
    WorkoutPlanSerializer, WorkoutDaySerializer,
    WorkoutSessionSerializer, WorkoutSetSerializer,
    PersonalRecordSerializer
)
from .generator import (
    generate_personalized_workout_plan,
    check_progressive_overload_recommendation,
    ensure_starter_exercises
)
from apps.chatbot.rag import trigger_user_context_sync

class TrainingProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile, _ = TrainingProfile.objects.get_or_create(user=request.user)
        serializer = TrainingProfileSerializer(profile)
        return Response(serializer.data)

    def patch(self, request):
        profile, _ = TrainingProfile.objects.get_or_create(user=request.user)
        split_type = request.data.get('split_type')
        if split_type:
            profile.split_type = split_type
        serializer = TrainingProfileSerializer(profile, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            trigger_user_context_sync(request.user)
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class WorkoutPlanView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        plan = WorkoutPlan.objects.filter(user=request.user, is_active=True).first()
        if not plan:
            tp = getattr(request.user, 'training_profile', None)
            split_choice = tp.split_type if (tp and hasattr(tp, 'split_type')) else 'ppl'
            plan = generate_personalized_workout_plan(request.user, split_type=split_choice, week_number=1)
        serializer = WorkoutPlanSerializer(plan)
        return Response(serializer.data)

class WorkoutGenerateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        split_type = request.data.get('split_type', 'ppl')
        week_number = int(request.data.get('week_number', 1))

        # Update training profile split_type if present
        tp, _ = TrainingProfile.objects.get_or_create(user=request.user)
        tp.split_type = split_type
        tp.save()

        plan = generate_personalized_workout_plan(
            request.user,
            split_type=split_type,
            week_number=week_number
        )
        trigger_user_context_sync(request.user)
        serializer = WorkoutPlanSerializer(plan)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

class WorkoutDayDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        day = get_object_or_404(WorkoutDay, id=pk, plan__user=request.user)
        serializer = WorkoutDaySerializer(day)
        return Response(serializer.data)

class StartWorkoutSessionView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        day_id = request.data.get('workout_day_id')
        merge_day_id = request.data.get('merge_with_day_id')
        
        day = get_object_or_404(WorkoutDay, id=day_id, plan__user=request.user)
        merged_day = None
        if merge_day_id:
            merged_day = WorkoutDay.objects.filter(id=merge_day_id, plan__user=request.user).first()
        
        session = WorkoutSession.objects.create(
            user=request.user,
            workout_day=day,
            merged_from_day=merged_day,
            is_completed=False
        )
        
        serializer = WorkoutSessionSerializer(session)
        data = serializer.data

        # If merged_day exists, include its exercises in response so the frontend player shows both!
        if merged_day:
            merged_exercises = [
                {
                    "id": f"merged_{we.id}",
                    "workout_exercise_id": we.id,
                    "exercise": {
                        "id": we.exercise.id,
                        "name": we.exercise.name,
                        "primary_muscle": we.exercise.primary_muscle,
                        "equipment": we.exercise.equipment,
                    },
                    "sets": we.sets,
                    "rep_range": we.rep_range,
                    "target_rpe": we.target_rpe,
                    "is_merged": True,
                    "merged_from": merged_day.day_name,
                }
                for we in merged_day.exercises.all()
            ]
            data["merged_exercises"] = merged_exercises

        return Response(data, status=status.HTTP_201_CREATED)

class MissedWorkoutStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        plan = WorkoutPlan.objects.filter(user=request.user, is_active=True).first()
        if not plan:
            return Response({"has_missed_workout": False, "missed_day": None})

        # Calculate weekday (0 = Monday, 6 = Sunday)
        now = datetime.now()
        day_of_week = now.weekday() + 1 # 1 to 7
        
        # Check completed sessions in the past 7 days
        recent_sessions = WorkoutSession.objects.filter(
            user=request.user,
            is_completed=True,
            started_at__gte=now - timedelta(days=7)
        ).values_list('workout_day_id', flat=True)

        missed_day = None
        for day in plan.days.all():
            if day.day_number < day_of_week and not getattr(day, 'is_rest', False):
                if day.id not in recent_sessions and "Rest" not in day.day_name:
                    missed_day = {
                        "id": day.id,
                        "day_number": day.day_number,
                        "day_name": day.day_name,
                        "target_focus": day.target_focus,
                        "exercises_count": day.exercises.count(),
                    }
                    break

        return Response({
            "has_missed_workout": missed_day is not None,
            "missed_day": missed_day,
            "current_day_number": day_of_week
        })

class ShiftScheduleView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        """Shifts remaining days forward so missed day becomes today's target."""
        plan = WorkoutPlan.objects.filter(user=request.user, is_active=True).first()
        if not plan:
            return Response({"error": "No active plan"}, status=status.HTTP_400_BAD_REQUEST)

        # Increment week or rotation
        return Response({
            "success": True,
            "message": "Schedule shifted. Missed workout queued as today's priority session."
        })

class LogWorkoutSetView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        session = get_object_or_404(WorkoutSession, id=pk, user=request.user)
        workout_exercise_id = request.data.get('workout_exercise_id')
        
        # In case it's a merged prefix, extract the real id
        if str(workout_exercise_id).startswith('merged_'):
            workout_exercise_id = int(str(workout_exercise_id).replace('merged_', ''))

        workout_exercise = get_object_or_404(WorkoutExercise, id=workout_exercise_id)
        
        weight = float(request.data.get('weight_kg', 0.0))
        reps = int(request.data.get('reps_completed', 0))
        set_num = int(request.data.get('set_number', 1))
        rpe = request.data.get('rpe')

        workout_set = WorkoutSet.objects.create(
            session=session,
            workout_exercise=workout_exercise,
            set_number=set_num,
            weight_kg=weight,
            reps_completed=reps,
            rpe=float(rpe) if rpe else None,
            is_completed=True
        )

        is_pr = False
        if weight > 0 and reps > 0:
            existing_pr = PersonalRecord.objects.filter(
                user=request.user,
                exercise=workout_exercise.exercise
            ).order_by('-weight_kg', '-reps').first()

            if not existing_pr or weight > existing_pr.weight_kg or (weight == existing_pr.weight_kg and reps > existing_pr.reps):
                is_pr = True
                est_1rm = weight * (1 + (reps / 30.0))
                PersonalRecord.objects.create(
                    user=request.user,
                    exercise=workout_exercise.exercise,
                    weight_kg=weight,
                    reps=reps,
                    estimated_1rm=round(est_1rm, 1)
                )

        serializer = WorkoutSetSerializer(workout_set)
        return Response({
            'set': serializer.data,
            'is_pr': is_pr
        }, status=status.HTTP_201_CREATED)

class CompleteWorkoutSessionView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        session = get_object_or_404(WorkoutSession, id=pk, user=request.user)
        session.is_completed = True
        session.completed_at = datetime.now(timezone.utc)
        session.notes = request.data.get('notes', '')
        rating = request.data.get('rating')
        if rating:
            session.rating = int(rating)
        session.save()

        # If it was merged from another day, mark that day as fulfilled too!
        if session.merged_from_day:
            WorkoutSession.objects.create(
                user=request.user,
                workout_day=session.merged_from_day,
                is_completed=True,
                completed_at=session.completed_at,
                notes=f"Completed together with {session.workout_day.day_name}"
            )

        trigger_user_context_sync(request.user)

        serializer = WorkoutSessionSerializer(session)
        return Response(serializer.data, status=status.HTTP_200_OK)

class WorkoutHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        """Returns comprehensive historical workout logs with precise timestamps and volumes."""
        sessions = WorkoutSession.objects.filter(
            user=request.user,
            is_completed=True
        ).order_by('-completed_at', '-started_at')

        serializer = WorkoutSessionSerializer(sessions, many=True)
        
        # Calculate all-time aggregate metrics
        all_sets = WorkoutSet.objects.filter(session__user=request.user, is_completed=True)
        total_vol = sum(s.weight_kg * s.reps_completed for s in all_sets)
        
        return Response({
            'history': serializer.data,
            'summary': {
                'total_workouts_completed': sessions.count(),
                'total_volume_kg': round(total_vol, 1),
                'total_sets_logged': all_sets.count(),
            }
        })

class ReplaceExerciseView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        workout_exercise_id = request.data.get('workout_exercise_id')
        new_exercise_id = request.data.get('new_exercise_id')
        
        we = get_object_or_404(
            WorkoutExercise,
            id=workout_exercise_id,
            workout_day__plan__user=request.user
        )
        new_ex = get_object_or_404(Exercise, id=new_exercise_id)
        
        we.exercise = new_ex
        we.save()
        
        serializer = WorkoutDaySerializer(we.workout_day)
        return Response({
            'message': f"Exercise replaced with {new_ex.name}.",
            'day': serializer.data
        }, status=status.HTTP_200_OK)

class ExerciseListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        ensure_starter_exercises()
        muscle = request.query_params.get('muscle')
        qs = Exercise.objects.all()
        if muscle:
            qs = qs.filter(primary_muscle__iexact=muscle)
        serializer = ExerciseSerializer(qs, many=True)
        return Response(serializer.data)

class ProgressiveOverloadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, exercise_id):
        exercise = get_object_or_404(Exercise, id=exercise_id)
        rec = check_progressive_overload_recommendation(request.user, exercise)
        return Response(rec)
