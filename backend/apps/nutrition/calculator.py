from .models import Food, MealPlan, Meal

STARTER_FOODS = [
    # High Protein Staples
    {"name": "Whole Eggs (2 Large)", "category": "Protein", "serving_size": 100, "serving_unit": "g", "calories": 140, "protein": 12.0, "carbs": 1.0, "fat": 10.0, "fiber": 0.0, "is_vegetarian": False, "is_eggetarian": True, "is_vegan": False, "estimated_cost": 16.0},
    {"name": "Egg Whites (4 Large)", "category": "Protein", "serving_size": 130, "serving_unit": "g", "calories": 65, "protein": 14.5, "carbs": 0.5, "fat": 0.2, "fiber": 0.0, "is_vegetarian": False, "is_eggetarian": True, "is_vegan": False, "estimated_cost": 24.0},
    {"name": "Chicken Breast (Raw)", "category": "Protein", "serving_size": 150, "serving_unit": "g", "calories": 165, "protein": 34.0, "carbs": 0.0, "fat": 3.6, "fiber": 0.0, "is_vegetarian": False, "is_eggetarian": False, "is_vegan": False, "estimated_cost": 45.0},
    {"name": "Soya Chunks (Dry)", "category": "Protein", "serving_size": 50, "serving_unit": "g", "calories": 172, "protein": 26.0, "carbs": 16.5, "fat": 0.5, "fiber": 6.5, "is_vegetarian": True, "is_eggetarian": True, "is_vegan": True, "estimated_cost": 12.0},
    {"name": "Low Fat Paneer", "category": "Protein", "serving_size": 100, "serving_unit": "g", "calories": 180, "protein": 18.0, "carbs": 3.0, "fat": 10.0, "fiber": 0.0, "is_vegetarian": True, "is_eggetarian": True, "is_vegan": False, "estimated_cost": 40.0},
    {"name": "Tofu (Firm)", "category": "Protein", "serving_size": 100, "serving_unit": "g", "calories": 85, "protein": 10.0, "carbs": 2.0, "fat": 4.5, "fiber": 1.0, "is_vegetarian": True, "is_eggetarian": True, "is_vegan": True, "estimated_cost": 30.0},
    {"name": "Whey Protein Isolate / Concentrate", "category": "Supplements", "serving_size": 32, "serving_unit": "g", "calories": 125, "protein": 24.0, "carbs": 2.0, "fat": 1.5, "fiber": 0.0, "is_vegetarian": True, "is_eggetarian": True, "is_vegan": False, "estimated_cost": 65.0},
    {"name": "Cooked Yellow Dal / Lentils", "category": "Protein", "serving_size": 150, "serving_unit": "g", "calories": 165, "protein": 9.5, "carbs": 28.0, "fat": 1.5, "fiber": 7.0, "is_vegetarian": True, "is_eggetarian": True, "is_vegan": True, "estimated_cost": 15.0},
    {"name": "Boiled Chickpeas (Chana)", "category": "Protein", "serving_size": 100, "serving_unit": "g", "calories": 164, "protein": 8.9, "carbs": 27.4, "fat": 2.6, "fiber": 7.6, "is_vegetarian": True, "is_eggetarian": True, "is_vegan": True, "estimated_cost": 15.0},

    # Complex Carbohydrate Staples
    {"name": "Rolled Oats (Raw)", "category": "Carbs", "serving_size": 60, "serving_unit": "g", "calories": 230, "protein": 8.0, "carbs": 40.0, "fat": 4.0, "fiber": 6.0, "is_vegetarian": True, "is_eggetarian": True, "is_vegan": True, "estimated_cost": 15.0},
    {"name": "Cooked White Rice", "category": "Carbs", "serving_size": 150, "serving_unit": "g", "calories": 195, "protein": 4.0, "carbs": 42.0, "fat": 0.5, "fiber": 0.6, "is_vegetarian": True, "is_eggetarian": True, "is_vegan": True, "estimated_cost": 10.0},
    {"name": "Cooked Brown Rice", "category": "Carbs", "serving_size": 150, "serving_unit": "g", "calories": 170, "protein": 3.8, "carbs": 35.0, "fat": 1.4, "fiber": 2.5, "is_vegetarian": True, "is_eggetarian": True, "is_vegan": True, "estimated_cost": 15.0},
    {"name": "Whole Wheat Roti (2 pcs)", "category": "Carbs", "serving_size": 70, "serving_unit": "g", "calories": 180, "protein": 6.0, "carbs": 34.0, "fat": 1.5, "fiber": 4.0, "is_vegetarian": True, "is_eggetarian": True, "is_vegan": True, "estimated_cost": 10.0},
    {"name": "Ragi Flour / Porridge", "category": "Carbs", "serving_size": 50, "serving_unit": "g", "calories": 165, "protein": 3.8, "carbs": 36.0, "fat": 0.7, "fiber": 5.5, "is_vegetarian": True, "is_eggetarian": True, "is_vegan": True, "estimated_cost": 12.0},
    {"name": "Boiled Sweet Potato", "category": "Carbs", "serving_size": 150, "serving_unit": "g", "calories": 130, "protein": 2.5, "carbs": 30.0, "fat": 0.2, "fiber": 4.5, "is_vegetarian": True, "is_eggetarian": True, "is_vegan": True, "estimated_cost": 15.0},
    {"name": "Banana (Medium)", "category": "Fruits", "serving_size": 118, "serving_unit": "g", "calories": 105, "protein": 1.3, "carbs": 27.0, "fat": 0.3, "fiber": 3.0, "is_vegetarian": True, "is_eggetarian": True, "is_vegan": True, "estimated_cost": 8.0},

    # Healthy Fats & Dairy
    {"name": "Peanut Butter (Natural)", "category": "Fats", "serving_size": 32, "serving_unit": "g", "calories": 190, "protein": 8.0, "carbs": 6.0, "fat": 16.0, "fiber": 2.0, "is_vegetarian": True, "is_eggetarian": True, "is_vegan": True, "estimated_cost": 18.0},
    {"name": "Almonds / Walnuts", "category": "Fats", "serving_size": 25, "serving_unit": "g", "calories": 150, "protein": 5.0, "carbs": 5.0, "fat": 13.0, "fiber": 3.0, "is_vegetarian": True, "is_eggetarian": True, "is_vegan": True, "estimated_cost": 25.0},
    {"name": "Curd / Greek Yogurt (Plain)", "category": "Dairy", "serving_size": 150, "serving_unit": "g", "calories": 110, "protein": 7.5, "carbs": 8.0, "fat": 4.5, "fiber": 0.0, "is_vegetarian": True, "is_eggetarian": True, "is_vegan": False, "estimated_cost": 15.0},
    {"name": "Cow Milk (Toned)", "category": "Dairy", "serving_size": 200, "serving_unit": "ml", "calories": 120, "protein": 6.4, "carbs": 10.0, "fat": 6.0, "fiber": 0.0, "is_vegetarian": True, "is_eggetarian": True, "is_vegan": False, "estimated_cost": 14.0},
    {"name": "Steamed Mixed Vegetables & Spinach", "category": "Vegetables", "serving_size": 150, "serving_unit": "g", "calories": 50, "protein": 2.5, "carbs": 9.0, "fat": 0.5, "fiber": 4.0, "is_vegetarian": True, "is_eggetarian": True, "is_vegan": True, "estimated_cost": 15.0},
]

def ensure_starter_foods():
    for f in STARTER_FOODS:
        Food.objects.get_or_create(
            name=f["name"],
            defaults={
                "category": f["category"],
                "serving_size": f["serving_size"],
                "serving_unit": f["serving_unit"],
                "calories": f["calories"],
                "protein": f["protein"],
                "carbs": f["carbs"],
                "fat": f["fat"],
                "fiber": f["fiber"],
                "is_vegetarian": f["is_vegetarian"],
                "is_eggetarian": f["is_eggetarian"],
                "is_vegan": f["is_vegan"],
                "estimated_cost": f["estimated_cost"]
            }
        )

def calculate_energy_expenditure_and_macros(user):
    """
    Calculates evidence-based BMR, TDEE, Calorie target, and Macro breakdown.
    Uses InBody Lean Mass when available for superior accuracy.
    """
    # 1. Base parameters
    weight = 75.0
    height = 175.0
    age = 26
    sex = 'male'
    activity_level = 'moderate'

    if hasattr(user, 'profile'):
        p = user.profile
        weight = p.weight or weight
        height = p.height or height
        age = p.age or age
        sex = p.sex or sex
        activity_level = p.activity_level or activity_level

    # Check for InBody SMM / Lean mass
    latest_meas = user.body_measurements.order_by('-recorded_at').first()
    lean_mass = None
    if latest_meas and latest_meas.skeletal_muscle_mass:
        # Lean body mass ~= SMM / 0.55 approx or Weight - BFM
        lean_mass = latest_meas.weight - latest_meas.body_fat_mass if latest_meas.body_fat_mass else latest_meas.skeletal_muscle_mass * 1.8

    # 2. BMR calculation
    if lean_mass and lean_mass > 30:
        # Katch-McArdle Formula
        bmr = 370 + (21.6 * lean_mass)
    else:
        # Mifflin-St Jeor Formula
        if sex.lower() == 'female':
            bmr = (10 * weight) + (6.25 * height) - (5 * age) - 161
        else:
            bmr = (10 * weight) + (6.25 * height) - (5 * age) + 5

    # 3. TDEE Multipliers
    multipliers = {
        'sedentary': 1.2,
        'light': 1.375,
        'moderate': 1.55,
        'very_active': 1.725,
        'extra_active': 1.9
    }
    tdee = bmr * multipliers.get(activity_level, 1.55)

    # 4. Fitness Goal Adjustment
    active_goal = user.goals.filter(is_active=True).first()
    goal_type = active_goal.goal_type if active_goal else 'recomposition'

    if goal_type == 'cut':
        calorie_target = tdee - 450
        # High protein during cut to preserve lean tissue
        protein_g_per_kg = 2.2
        fat_pct = 0.22
    elif goal_type == 'bulk':
        calorie_target = tdee + 300
        protein_g_per_kg = 2.0
        fat_pct = 0.25
    elif goal_type == 'recomposition':
        calorie_target = tdee - 150
        protein_g_per_kg = 2.2
        fat_pct = 0.24
    else:  # maintain
        calorie_target = tdee
        protein_g_per_kg = 1.9
        fat_pct = 0.25

    # Safe floor: never prescribe under 1200 kcal (females) or 1500 kcal (males)
    floor = 1200 if sex == 'female' else 1500
    calorie_target = max(calorie_target, floor)

    # 5. Macros
    protein_grams = round(weight * protein_g_per_kg)
    protein_cals = protein_grams * 4

    fat_cals = calorie_target * fat_pct
    fat_grams = round(fat_cals / 9.0)

    carb_cals = max(0, calorie_target - (protein_cals + (fat_grams * 9)))
    carb_grams = round(carb_cals / 4.0)

    water_ml = round(weight * 40.0)  # 40ml per kg bodyweight
    water_ml = max(2500, min(water_ml, 4500))

    return {
        "bmr": round(bmr),
        "tdee": round(tdee),
        "daily_calorie_target": round(calorie_target),
        "protein_target": protein_grams,
        "carbs_target": carb_grams,
        "fat_target": fat_grams,
        "water_target_ml": water_ml,
        "goal": goal_type
    }

def generate_personalized_meal_plan(user):
    """
    Constructs a detailed daily meal plan that satisfies calculated macros,
    accounts for diet preference (Veg/Non-veg/Vegan/Eggetarian), and monitors budget.
    """
    ensure_starter_foods()
    targets = calculate_energy_expenditure_and_macros(user)
    
    nut_profile = getattr(user, 'nutrition_profile', None)
    diet_type = nut_profile.diet_type if nut_profile else 'non_vegetarian'
    meals_count = nut_profile.meals_per_day if nut_profile else 4
    daily_budget = nut_profile.budget_amount if nut_profile else 350.0

    # Filter starter food options by diet
    if diet_type == 'vegan':
        food_pool = Food.objects.filter(is_vegan=True)
    elif diet_type == 'vegetarian':
        food_pool = Food.objects.filter(is_vegetarian=True)
    elif diet_type == 'eggetarian':
        food_pool = Food.objects.filter(is_eggetarian=True)
    else:
        food_pool = Food.objects.all()

    # Deactivate prior meal plans
    MealPlan.objects.filter(user=user, is_active=True).update(is_active=False)

    plan = MealPlan.objects.create(
        user=user,
        daily_calorie_target=targets["daily_calorie_target"],
        protein_target=targets["protein_target"],
        carbs_target=targets["carbs_target"],
        fat_target=targets["fat_target"],
        water_target_ml=targets["water_target_ml"],
        is_active=True
    )

    # Meal Breakdown Ratios
    # 4 meals: Breakfast (25%), Lunch (35%), Pre/Post Snack (15%), Dinner (25%)
    meal_configs = [
        {"name": "Breakfast - Anabolic Foundation", "time": "Breakfast", "cal_pct": 0.25},
        {"name": "Lunch - Power Performance Bowl", "time": "Lunch", "cal_pct": 0.35},
        {"name": "Pre/Post Workout Nutrient Fuel", "time": "Snack", "cal_pct": 0.15},
        {"name": "Dinner - Overnight Recovery Plate", "time": "Dinner", "cal_pct": 0.25},
    ] if meals_count == 4 else [
        {"name": "Breakfast - Foundation", "time": "Breakfast", "cal_pct": 0.30},
        {"name": "Lunch - High Protein Bowl", "time": "Lunch", "cal_pct": 0.40},
        {"name": "Dinner - Recovery Plate", "time": "Dinner", "cal_pct": 0.30},
    ]

    for config in meal_configs:
        target_m_cals = targets["daily_calorie_target"] * config["cal_pct"]
        target_m_protein = targets["protein_target"] * config["cal_pct"]
        target_m_carbs = targets["carbs_target"] * config["cal_pct"]
        target_m_fat = targets["fat_target"] * config["cal_pct"]

        # Select items based on meal timing & diet
        items = []
        cost_sum = 0.0

        if config["time"] == "Breakfast":
            if diet_type in ['non_vegetarian', 'eggetarian']:
                items.append({"food": "Whole Eggs (2 Large)", "amount": 2, "unit": "eggs", "calories": 140, "protein": 12.0, "carbs": 1.0, "fat": 10.0, "cost": 16.0})
                items.append({"food": "Rolled Oats (Raw)", "amount": 60, "unit": "g", "calories": 230, "protein": 8.0, "carbs": 40.0, "fat": 4.0, "cost": 15.0})
                items.append({"food": "Banana (Medium)", "amount": 1, "unit": "pc", "calories": 105, "protein": 1.3, "carbs": 27.0, "fat": 0.3, "cost": 8.0})
            elif diet_type == 'vegetarian':
                items.append({"food": "Low Fat Paneer", "amount": 80, "unit": "g", "calories": 144, "protein": 14.4, "carbs": 2.4, "fat": 8.0, "cost": 32.0})
                items.append({"food": "Rolled Oats (Raw)", "amount": 60, "unit": "g", "calories": 230, "protein": 8.0, "carbs": 40.0, "fat": 4.0, "cost": 15.0})
                items.append({"food": "Curd / Greek Yogurt (Plain)", "amount": 100, "unit": "g", "calories": 75, "protein": 5.0, "carbs": 5.5, "fat": 3.0, "cost": 10.0})
            else: # vegan
                items.append({"food": "Tofu (Firm)", "amount": 120, "unit": "g", "calories": 102, "protein": 12.0, "carbs": 2.4, "fat": 5.4, "cost": 36.0})
                items.append({"food": "Rolled Oats (Raw)", "amount": 70, "unit": "g", "calories": 268, "protein": 9.3, "carbs": 46.5, "fat": 4.6, "cost": 17.5})
                items.append({"food": "Banana (Medium)", "amount": 1, "unit": "pc", "calories": 105, "protein": 1.3, "carbs": 27.0, "fat": 0.3, "cost": 8.0})

        elif config["time"] == "Lunch":
            if diet_type == 'non_vegetarian':
                items.append({"food": "Chicken Breast (Raw)", "amount": 150, "unit": "g", "calories": 165, "protein": 34.0, "carbs": 0.0, "fat": 3.6, "cost": 45.0})
                items.append({"food": "Cooked White Rice", "amount": 200, "unit": "g", "calories": 260, "protein": 5.3, "carbs": 56.0, "fat": 0.7, "cost": 13.0})
                items.append({"food": "Steamed Mixed Vegetables & Spinach", "amount": 150, "unit": "g", "calories": 50, "protein": 2.5, "carbs": 9.0, "fat": 0.5, "cost": 15.0})
            else:
                items.append({"food": "Soya Chunks (Dry)", "amount": 50, "unit": "g", "calories": 172, "protein": 26.0, "carbs": 16.5, "fat": 0.5, "cost": 12.0})
                items.append({"food": "Cooked Yellow Dal / Lentils", "amount": 150, "unit": "g", "calories": 165, "protein": 9.5, "carbs": 28.0, "fat": 1.5, "cost": 15.0})
                items.append({"food": "Cooked White Rice", "amount": 150, "unit": "g", "calories": 195, "protein": 4.0, "carbs": 42.0, "fat": 0.5, "cost": 10.0})

        elif config["time"] == "Snack":
            items.append({"food": "Peanut Butter (Natural)", "amount": 20, "unit": "g", "calories": 118, "protein": 5.0, "carbs": 3.7, "fat": 10.0, "cost": 12.0})
            if diet_type != 'vegan':
                items.append({"food": "Cow Milk (Toned)", "amount": 150, "unit": "ml", "calories": 90, "protein": 4.8, "carbs": 7.5, "fat": 4.5, "cost": 10.5})
            else:
                items.append({"food": "Banana (Medium)", "amount": 1, "unit": "pc", "calories": 105, "protein": 1.3, "carbs": 27.0, "fat": 0.3, "cost": 8.0})

        else: # Dinner
            if diet_type == 'non_vegetarian':
                items.append({"food": "Chicken Breast (Raw)", "amount": 120, "unit": "g", "calories": 132, "protein": 27.2, "carbs": 0.0, "fat": 2.9, "cost": 36.0})
                items.append({"food": "Whole Wheat Roti (2 pcs)", "amount": 2, "unit": "pcs", "calories": 180, "protein": 6.0, "carbs": 34.0, "fat": 1.5, "cost": 10.0})
                items.append({"food": "Steamed Mixed Vegetables & Spinach", "amount": 150, "unit": "g", "calories": 50, "protein": 2.5, "carbs": 9.0, "fat": 0.5, "cost": 15.0})
            else:
                items.append({"food": "Low Fat Paneer" if diet_type != 'vegan' else "Tofu (Firm)", "amount": 100, "unit": "g", "calories": 180 if diet_type != 'vegan' else 85, "protein": 18.0 if diet_type != 'vegan' else 10.0, "carbs": 3.0, "fat": 10.0 if diet_type != 'vegan' else 4.5, "cost": 40.0 if diet_type != 'vegan' else 30.0})
                items.append({"food": "Whole Wheat Roti (2 pcs)", "amount": 2, "unit": "pcs", "calories": 180, "protein": 6.0, "carbs": 34.0, "fat": 1.5, "cost": 10.0})
                items.append({"food": "Cooked Yellow Dal / Lentils", "amount": 100, "unit": "g", "calories": 110, "protein": 6.3, "carbs": 18.7, "fat": 1.0, "cost": 10.0})

        tot_cals = sum(it["calories"] for it in items)
        tot_p = sum(it["protein"] for it in items)
        tot_c = sum(it["carbs"] for it in items)
        tot_f = sum(it["fat"] for it in items)
        cost_sum = sum(it["cost"] for it in items)

        Meal.objects.create(
            meal_plan=plan,
            name=config["name"],
            time_of_day=config["time"],
            items=items,
            total_calories=tot_cals,
            protein=round(tot_p, 1),
            carbs=round(tot_c, 1),
            fat=round(tot_f, 1),
            estimated_cost=round(cost_sum, 1),
            cooking_instructions=f"Prepare items cleanly using minimal non-stick oil spray. Consume near your target {config['time']} window."
        )

    return plan
