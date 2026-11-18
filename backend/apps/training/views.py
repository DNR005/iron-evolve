from datetime import datetime, timezone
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
            # If no plan exists yet, generate one automatically
            plan = generate_personalized_workout_plan(request.user)
        serializer = WorkoutPlanSerializer(plan)
        return Response(serializer.data)

class WorkoutGenerateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        plan = generate_personalized_workout_plan(request.user)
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
        day = get_object_or_404(WorkoutDay, id=day_id, plan__user=request.user)
        
        session = WorkoutSession.objects.create(
            user=request.user,
            workout_day=day,
            is_completed=False
        )
        serializer = WorkoutSessionSerializer(session)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

class LogWorkoutSetView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        session = get_object_or_404(WorkoutSession, id=pk, user=request.user)
        workout_exercise_id = request.data.get('workout_exercise_id')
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

        # Check for Personal Record (PR)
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

        # Update Chroma context with completed workout
        trigger_user_context_sync(request.user)

        serializer = WorkoutSessionSerializer(session)
        return Response(serializer.data, status=status.HTTP_200_OK)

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
