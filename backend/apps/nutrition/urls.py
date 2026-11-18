from django.urls import path
from .views import (
    NutritionProfileView,
    NutritionTargetsView,
    MealPlanView,
    GenerateMealPlanView,
    FoodListView,
    CustomFoodView,
    FoodLogView,
    WaterLogView
)

urlpatterns = [
    path('profile/', NutritionProfileView.as_view(), name='nutrition_profile'),
    path('targets/', NutritionTargetsView.as_view(), name='nutrition_targets'),
    path('meal-plan/', MealPlanView.as_view(), name='meal_plan'),
    path('generate-plan/', GenerateMealPlanView.as_view(), name='generate_meal_plan'),
    path('foods/', FoodListView.as_view(), name='food_list'),
    path('custom-food/', CustomFoodView.as_view(), name='custom_food'),
    path('food-log/', FoodLogView.as_view(), name='food_log'),
    path('water/', WaterLogView.as_view(), name='water_log'),
]
