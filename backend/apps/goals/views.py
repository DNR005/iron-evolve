from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import FitnessGoal
from .serializers import FitnessGoalSerializer
from .recommendation import calculate_goal_recommendation
from apps.chatbot.rag import trigger_user_context_sync

class GoalDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        goal = FitnessGoal.objects.filter(user=request.user, is_active=True).first()
        if not goal:
            # If no active goal, return default recommendation info
            rec = calculate_goal_recommendation(request.user)
            return Response({'active_goal': None, 'recommendation': rec})
        serializer = FitnessGoalSerializer(goal)
        rec = calculate_goal_recommendation(request.user)
        return Response({'active_goal': serializer.data, 'recommendation': rec})

class GoalRecommendView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        rec = calculate_goal_recommendation(request.user)
        return Response(rec)

class GoalSelectView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        data = request.data
        goal_type = data.get('goal_type')
        if not goal_type or goal_type not in ['bulk', 'cut', 'recomposition', 'maintain']:
            return Response({'error': 'Invalid goal type specified.'}, status=status.HTTP_400_BAD_REQUEST)

        rec = calculate_goal_recommendation(request.user)
        recommended = rec['recommended_goal']
        is_override = (goal_type != recommended)

        # Deactivate existing active goals for this user
        FitnessGoal.objects.filter(user=request.user, is_active=True).update(is_active=False)

        goal = FitnessGoal.objects.create(
            user=request.user,
            goal_type=goal_type,
            target_weight=data.get('target_weight', rec['suggested_target_weight']),
            target_body_fat=data.get('target_body_fat', rec['suggested_target_pbf']),
            timeline_weeks=data.get('timeline_weeks', 12),
            system_recommended_goal=recommended,
            recommendation_reason=rec['reason'],
            is_override=is_override,
            is_active=True
        )

        trigger_user_context_sync(request.user)

        serializer = FitnessGoalSerializer(goal)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
