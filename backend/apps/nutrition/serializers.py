from rest_framework import serializers
from .models import NutritionProfile, Food, CustomFood, MealPlan, Meal, FoodLog, WaterLog

class NutritionProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = NutritionProfile
        fields = '__all__'
        read_only_fields = ('id', 'user', 'updated_at')

class FoodSerializer(serializers.ModelSerializer):
    class Meta:
        model = Food
        fields = '__all__'

class CustomFoodSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomFood
        fields = '__all__'
        read_only_fields = ('id', 'user', 'created_at')

class MealSerializer(serializers.ModelSerializer):
    class Meta:
        model = Meal
        fields = '__all__'

class MealPlanSerializer(serializers.ModelSerializer):
    meals = MealSerializer(many=True, read_only=True)

    class Meta:
        model = MealPlan
        fields = '__all__'
        read_only_fields = ('id', 'user', 'created_at')

class FoodLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = FoodLog
        fields = '__all__'
        read_only_fields = ('id', 'user', 'created_at')

class WaterLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = WaterLog
        fields = '__all__'
        read_only_fields = ('id', 'user', 'created_at')
