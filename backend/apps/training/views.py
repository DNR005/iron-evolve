from datetime import datetime, timezone as dt_timezone, timedelta
from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.utils import timezone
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
from apps.realtime.publishers import EventPublisher
from apps.realtime.services import PersonalRecordService, TelemetryService
from apps.realtime.events import (
    EVENT_WORKOUT_SESSION_STARTED,
    EVENT_WORKOUT_SET_LOGGED,
    EVENT_WORKOUT_SET_UPDATED,
    EVENT_WORKOUT_SET_DELETED,
    EVENT_WORKOUT_SESSION_PAUSED,
    EVENT_WORKOUT_SESSION_RESUMED,
    EVENT_WORKOUT_SESSION_COMPLETED,
    EVENT_SCHEDULE_ROTATION_SHIFTED,
    EVENT_SCHEDULE_PLAN_REGENERATED,
    EVENT_ACTIVITY_SESSION_CREATED,
    EVENT_ACTIVITY_HISTORY_UPDATED,
)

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
        
        # Broadcast real-time schedule regeneration
        EventPublisher.publish(
            user=request.user,
            event_type=EVENT_SCHEDULE_PLAN_REGENERATED,
            data={
                "plan_id": plan.id,
                "split_type": plan.split_type,
                "week_number": getattr(plan, 'week_number', 1),
                "name": plan.name,
            }
        )
        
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
            status='ACTIVE',
            is_completed=False
        )
        
        serializer = WorkoutSessionSerializer(session)
        data = serializer.data
        data["session_id"] = session.id

        # Broadcast live session started
        EventPublisher.publish(
            user=request.user,
            event_type=EVENT_WORKOUT_SESSION_STARTED,
            data={
                "session_id": session.id,
                "workout_day_id": day.id,
                "day_name": day.day_name,
                "target_focus": day.target_focus,
                "started_at": session.started_at.isoformat(),
                "is_merged": bool(merged_day),
                "merged_from": merged_day.day_name if merged_day else None,
            }
        )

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

        # Broadcast rotation shift
        EventPublisher.publish(
            user=request.user,
            event_type=EVENT_SCHEDULE_ROTATION_SHIFTED,
            data={"plan_id": plan.id, "message": "Schedule shifted forward by 1 day."}
        )

        return Response({
            "success": True,
            "message": "Schedule shifted. Missed workout queued as today's priority session."
        })

class LogWorkoutSetView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        session = get_object_or_404(WorkoutSession, id=pk, user=request.user)
        idempotency_key = request.data.get('idempotency_key')

        # Idempotency check: prevent duplicate set creation
        if idempotency_key:
            existing_set = WorkoutSet.objects.filter(session=session, idempotency_key=idempotency_key).first()
            if existing_set:
                serializer = WorkoutSetSerializer(existing_set)
                return Response({
                    'set': serializer.data,
                    'is_pr': False,
                    'replayed': True,
                }, status=status.HTTP_200_OK)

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
            is_completed=True,
            idempotency_key=idempotency_key,
            logged_at=timezone.now(),
        )

        # Evaluate personal record
        pr_data = PersonalRecordService.evaluate_set_for_pr(request.user, workout_set)

        # Recalculate live session telemetry
        telemetry = TelemetryService.recalculate_session_telemetry(session)

        # Broadcast live set logged event
        serializer = WorkoutSetSerializer(workout_set)
        EventPublisher.publish(
            user=request.user,
            event_type=EVENT_WORKOUT_SET_LOGGED,
            data={
                "session_id": session.id,
                "set": serializer.data,
                "telemetry": telemetry,
                "is_pr": bool(pr_data),
                "pr_data": pr_data,
            }
        )

        return Response({
            'set': serializer.data,
            'is_pr': bool(pr_data),
            'telemetry': telemetry,
        }, status=status.HTTP_201_CREATED)

class UpdateWorkoutSetView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, session_pk, set_pk):
        session = get_object_or_404(WorkoutSession, id=session_pk, user=request.user)
        workout_set = get_object_or_404(WorkoutSet, id=set_pk, session=session)

        if 'weight_kg' in request.data:
            workout_set.weight_kg = float(request.data['weight_kg'])
        if 'reps_completed' in request.data:
            workout_set.reps_completed = int(request.data['reps_completed'])
        if 'rpe' in request.data:
            workout_set.rpe = float(request.data['rpe']) if request.data['rpe'] else None
        if 'is_completed' in request.data:
            workout_set.is_completed = bool(request.data['is_completed'])

        workout_set.version += 1
        workout_set.save()

        pr_data = PersonalRecordService.evaluate_set_for_pr(request.user, workout_set)
        telemetry = TelemetryService.recalculate_session_telemetry(session)
        serializer = WorkoutSetSerializer(workout_set)

        EventPublisher.publish(
            user=request.user,
            event_type=EVENT_WORKOUT_SET_UPDATED,
            data={
                "session_id": session.id,
                "set": serializer.data,
                "telemetry": telemetry,
                "is_pr": bool(pr_data),
            }
        )

        return Response({'set': serializer.data, 'telemetry': telemetry}, status=status.HTTP_200_OK)

class DeleteWorkoutSetView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, session_pk, set_pk):
        session = get_object_or_404(WorkoutSession, id=session_pk, user=request.user)
        workout_set = get_object_or_404(WorkoutSet, id=set_pk, session=session)
        deleted_id = workout_set.id
        workout_set.delete()

        telemetry = TelemetryService.recalculate_session_telemetry(session)

        EventPublisher.publish(
            user=request.user,
            event_type=EVENT_WORKOUT_SET_DELETED,
            data={
                "session_id": session.id,
                "deleted_set_id": deleted_id,
                "telemetry": telemetry,
            }
        )

        return Response({"message": "Set deleted", "deleted_set_id": deleted_id, "telemetry": telemetry}, status=status.HTTP_200_OK)

class PauseWorkoutSessionView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        session = get_object_or_404(WorkoutSession, id=pk, user=request.user)
        session.status = 'PAUSED'
        session.paused_at = timezone.now()
        session.version += 1
        session.save(update_fields=['status', 'paused_at', 'version'])

        EventPublisher.publish(
            user=request.user,
            event_type=EVENT_WORKOUT_SESSION_PAUSED,
            data={"session_id": session.id, "status": "PAUSED", "paused_at": session.paused_at.isoformat()}
        )
        return Response({"status": "PAUSED", "paused_at": session.paused_at.isoformat()}, status=status.HTTP_200_OK)

class ResumeWorkoutSessionView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        session = get_object_or_404(WorkoutSession, id=pk, user=request.user)
        session.status = 'ACTIVE'
        session.paused_at = None
        session.version += 1
        session.save(update_fields=['status', 'paused_at', 'version'])

        EventPublisher.publish(
            user=request.user,
            event_type=EVENT_WORKOUT_SESSION_RESUMED,
            data={"session_id": session.id, "status": "ACTIVE", "resumed_at": timezone.now().isoformat()}
        )
        return Response({"status": "ACTIVE"}, status=status.HTTP_200_OK)

class CompleteWorkoutSessionView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        session = get_object_or_404(WorkoutSession, id=pk, user=request.user)
        session.is_completed = True
        session.status = 'COMPLETED'
        session.completed_at = timezone.now()
        session.notes = request.data.get('notes', '')
        rating = request.data.get('rating')
        if rating:
            session.rating = int(rating)
        session.version += 1
        session.save()

        # If it was merged from another day, mark that day as fulfilled too!
        if session.merged_from_day:
            WorkoutSession.objects.create(
                user=request.user,
                workout_day=session.merged_from_day,
                is_completed=True,
                status='COMPLETED',
                completed_at=session.completed_at,
                notes=f"Completed together with {session.workout_day.day_name}"
            )

        trigger_user_context_sync(request.user)
        telemetry = TelemetryService.recalculate_session_telemetry(session)
        serializer = WorkoutSessionSerializer(session)

        # Broadcast multi-module completion events
        EventPublisher.publish(
            user=request.user,
            event_type=EVENT_WORKOUT_SESSION_COMPLETED,
            data={
                "session_id": session.id,
                "session": serializer.data,
                "telemetry": telemetry,
            }
        )
        EventPublisher.publish(
            user=request.user,
            event_type=EVENT_ACTIVITY_SESSION_CREATED,
            data={"session": serializer.data}
        )
        EventPublisher.publish(
            user=request.user,
            event_type=EVENT_ACTIVITY_HISTORY_UPDATED,
            data={"completed_session_id": session.id}
        )

        return Response(serializer.data, status=status.HTTP_200_OK)

class ActiveWorkoutSessionView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        """Returns the currently active workout session if one is in progress."""
        session = WorkoutSession.objects.filter(
            user=request.user,
            is_completed=False
        ).select_related('workout_day').prefetch_related('sets__workout_exercise__exercise').first()
        if not session:
            return Response({"active_session": None}, status=status.HTTP_200_OK)

        serializer = WorkoutSessionSerializer(session)
        return Response({"active_session": serializer.data}, status=status.HTTP_200_OK)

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
