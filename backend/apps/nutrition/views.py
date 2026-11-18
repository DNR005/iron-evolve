from datetime import date
from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.db.models import Sum
from .models import NutritionProfile, Food, CustomFood, MealPlan, Meal, FoodLog, WaterLog
from .serializers import (
    NutritionProfileSerializer, FoodSerializer, CustomFoodSerializer,
    MealPlanSerializer, MealSerializer, FoodLogSerializer, WaterLogSerializer
)
from .calculator import (
    calculate_energy_expenditure_and_macros,
    generate_personalized_meal_plan,
    ensure_starter_foods
)
from apps.chatbot.rag import trigger_user_context_sync

class NutritionProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile, _ = NutritionProfile.objects.get_or_create(user=request.user)
        serializer = NutritionProfileSerializer(profile)
        return Response(serializer.data)

    def patch(self, request):
        profile, _ = NutritionProfile.objects.get_or_create(user=request.user)
        serializer = NutritionProfileSerializer(profile, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            trigger_user_context_sync(request.user)
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class NutritionTargetsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        targets = calculate_energy_expenditure_and_macros(request.user)
        return Response(targets)

class MealPlanView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        plan = MealPlan.objects.filter(user=request.user, is_active=True).first()
        if not plan:
            plan = generate_personalized_meal_plan(request.user)
        serializer = MealPlanSerializer(plan)
        return Response(serializer.data)

class GenerateMealPlanView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        plan = generate_personalized_meal_plan(request.user)
        trigger_user_context_sync(request.user)
        serializer = MealPlanSerializer(plan)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

class FoodListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        ensure_starter_foods()
        query = request.query_params.get('search', '').strip()
        qs = Food.objects.all()
        if query:
            qs = qs.filter(name__icontains=query)
        serializer = FoodSerializer(qs[:50], many=True)
        return Response(serializer.data)

class CustomFoodView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = CustomFoodSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def get(self, request):
        foods = CustomFood.objects.filter(user=request.user)
        serializer = CustomFoodSerializer(foods, many=True)
        return Response(serializer.data)

class FoodLogView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        date_str = request.query_params.get('date', str(date.today()))
        logs = FoodLog.objects.filter(user=request.user, logged_at=date_str)
        
        # Calculate daily aggregates
        aggregates = logs.aggregate(
            total_calories=Sum('calories'),
            total_protein=Sum('protein'),
            total_carbs=Sum('carbs'),
            total_fat=Sum('fat')
        )
        
        # Target comparisons
        targets = calculate_energy_expenditure_and_macros(request.user)
        consumed_cals = aggregates['total_calories'] or 0
        consumed_p = aggregates['total_protein'] or 0.0
        consumed_c = aggregates['total_carbs'] or 0.0
        consumed_f = aggregates['total_fat'] or 0.0

        target_cals = targets['daily_calorie_target']
        target_p = targets['protein_target']
        target_c = targets['carbs_target']
        target_f = targets['fat_target']

        return Response({
            'date': date_str,
            'logs': FoodLogSerializer(logs, many=True).data,
            'totals': {
                'calories': consumed_cals,
                'protein': round(consumed_p, 1),
                'carbs': round(consumed_c, 1),
                'fat': round(consumed_f, 1)
            },
            'targets': {
                'calories': target_cals,
                'protein': target_p,
                'carbs': target_c,
                'fat': target_f
            },
            'remaining': {
                'calories': max(0, target_cals - consumed_cals),
                'protein': round(max(0.0, target_p - consumed_p), 1),
                'carbs': round(max(0.0, target_c - consumed_c), 1),
                'fat': round(max(0.0, target_f - consumed_f), 1)
            }
        })

    def post(self, request):
        data = request.data.copy()
        if 'logged_at' not in data:
            data['logged_at'] = str(date.today())

        serializer = FoodLogSerializer(data=data)
        if serializer.is_valid():
            serializer.save(user=request.user)
            trigger_user_context_sync(request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class WaterLogView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        date_str = request.query_params.get('date', str(date.today()))
        logs = WaterLog.objects.filter(user=request.user, logged_at=date_str)
        total_ml = logs.aggregate(total=Sum('amount_ml'))['total'] or 0
        targets = calculate_energy_expenditure_and_macros(request.user)
        target_ml = targets.get('water_target_ml', 3500)

        return Response({
            'date': date_str,
            'total_ml': total_ml,
            'target_ml': target_ml,
            'remaining_ml': max(0, target_ml - total_ml),
            'logs': WaterLogSerializer(logs, many=True).data
        })

    def post(self, request):
        amount = int(request.data.get('amount_ml', 250))
        date_str = request.data.get('logged_at', str(date.today()))
        log = WaterLog.objects.create(
            user=request.user,
            amount_ml=amount,
            logged_at=date_str
        )
        return Response(WaterLogSerializer(log).data, status=status.HTTP_201_CREATED)
