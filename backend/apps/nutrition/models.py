from django.db import models
from django.contrib.auth.models import User

class NutritionProfile(models.Model):
    DIET_CHOICES = [
        ('non_vegetarian', 'Non-Vegetarian (Eggs, Chicken, Fish, Meat)'),
        ('eggetarian', 'Eggetarian (Vegetarian + Eggs)'),
        ('vegetarian', 'Vegetarian (Dairy, Lentils, Legumes, Grains)'),
        ('vegan', 'Vegan (Strict Plant-Based)'),
    ]

    BUDGET_PERIOD_CHOICES = [
        ('daily', 'Daily'),
        ('weekly', 'Weekly'),
        ('monthly', 'Monthly'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='nutrition_profile')
    diet_type = models.CharField(max_length=20, choices=DIET_CHOICES, default='non_vegetarian')
    allergies = models.JSONField(default=list, blank=True, help_text="e.g. ['dairy', 'nuts', 'gluten']")
    intolerances = models.JSONField(default=list, blank=True, help_text="e.g. ['lactose']")
    dislikes = models.JSONField(default=list, blank=True)
    preferences = models.JSONField(default=list, blank=True)
    
    budget_amount = models.FloatField(default=350.0, help_text="Budget amount in local currency (e.g. INR / USD)")
    budget_period = models.CharField(max_length=10, choices=BUDGET_PERIOD_CHOICES, default='daily')
    available_foods = models.JSONField(default=list, blank=True, help_text="Foods readily accessible")
    meals_per_day = models.IntegerField(default=4, help_text="Preferred meals count (3-6)")
    cooking_time_minutes = models.IntegerField(default=30, help_text="Available preparation time per meal")
    kitchen_access = models.BooleanField(default=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.username} Nutrition ({self.diet_type}, {self.meals_per_day} meals)"

class Food(models.Model):
    name = models.CharField(max_length=150, unique=True)
    category = models.CharField(max_length=50, default='Protein')
    serving_size = models.FloatField(default=100.0)
    serving_unit = models.CharField(max_length=20, default='g')
    calories = models.IntegerField()
    protein = models.FloatField()
    carbs = models.FloatField()
    fat = models.FloatField()
    fiber = models.FloatField(default=0.0)
    is_vegetarian = models.BooleanField(default=True)
    is_eggetarian = models.BooleanField(default=False)
    is_vegan = models.BooleanField(default=False)
    estimated_cost = models.FloatField(default=25.0, help_text="Estimated cost per serving")

    def __str__(self):
        return f"{self.name} ({self.calories} kcal / P:{self.protein}g / C:{self.carbs}g / F:{self.fat}g)"

class CustomFood(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='custom_foods')
    name = models.CharField(max_length=150)
    serving_size = models.FloatField(default=100.0)
    serving_unit = models.CharField(max_length=20, default='g')
    calories = models.IntegerField()
    protein = models.FloatField()
    carbs = models.FloatField()
    fat = models.FloatField()
    fiber = models.FloatField(default=0.0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} (Custom - {self.user.username})"

class MealPlan(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='meal_plans')
    daily_calorie_target = models.IntegerField()
    protein_target = models.IntegerField(help_text="Target grams")
    carbs_target = models.IntegerField(help_text="Target grams")
    fat_target = models.IntegerField(help_text="Target grams")
    water_target_ml = models.IntegerField(default=3500)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.username} Meal Plan ({self.daily_calorie_target} kcal, P:{self.protein_target}g)"

class Meal(models.Model):
    meal_plan = models.ForeignKey(MealPlan, on_delete=models.CASCADE, related_name='meals')
    name = models.CharField(max_length=150)
    time_of_day = models.CharField(max_length=50, default='Breakfast')
    items = models.JSONField(default=list, help_text="List of ingredients with macros and cost")
    total_calories = models.IntegerField()
    protein = models.FloatField()
    carbs = models.FloatField()
    fat = models.FloatField()
    estimated_cost = models.FloatField(default=0.0)
    cooking_instructions = models.TextField(blank=True)

    def __str__(self):
        return f"{self.name} ({self.total_calories} kcal, P:{self.protein}g)"

class FoodLog(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='food_logs')
    meal_name = models.CharField(max_length=50, default='Breakfast')
    food_name = models.CharField(max_length=150)
    portion_amount = models.FloatField(default=1.0)
    portion_unit = models.CharField(max_length=30, default='serving')
    calories = models.IntegerField()
    protein = models.FloatField()
    carbs = models.FloatField()
    fat = models.FloatField()
    logged_at = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-logged_at', '-created_at']

    def __str__(self):
        return f"{self.user.username} ate {self.food_name} ({self.calories} kcal) on {self.logged_at}"

class WaterLog(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='water_logs')
    amount_ml = models.IntegerField(default=250)
    logged_at = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-logged_at', '-created_at']

    def __str__(self):
        return f"{self.user.username} drank {self.amount_ml}ml on {self.logged_at}"
