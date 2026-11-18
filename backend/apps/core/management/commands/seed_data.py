from datetime import date, timedelta
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from apps.profiles.models import UserProfile
from apps.body_analysis.models import InBodyReport, BodyCompositionMeasurement
from apps.body_analysis.intelligence import generate_body_intelligence_report
from apps.goals.models import FitnessGoal
from apps.goals.recommendation import calculate_goal_recommendation
from apps.training.models import TrainingProfile
from apps.training.generator import ensure_starter_exercises, generate_personalized_workout_plan
from apps.nutrition.models import NutritionProfile, FoodLog, WaterLog
from apps.nutrition.calculator import ensure_starter_foods, generate_personalized_meal_plan
from apps.chatbot.rag import index_user_context

class Command(BaseCommand):
    help = "Seeds database with starter exercises, foods, and a comprehensive demo user."

    def handle(self, *args, **options):
        self.stdout.write("1. Seeding starter exercise catalog...")
        ensure_starter_exercises()

        self.stdout.write("2. Seeding starter food database...")
        ensure_starter_foods()

        self.stdout.write("3. Creating demo user 'warrior'...")
        user, created = User.objects.get_or_create(
            username="warrior",
            defaults={
                "email": "warrior@forge.ai",
                "first_name": "Marcus",
                "last_name": "Vance"
            }
        )
        user.set_password("forge123")
        user.save()

        # Update UserProfile
        profile, _ = UserProfile.objects.get_or_create(user=user)
        profile.age = 27
        profile.height = 180.0
        profile.weight = 82.5
        profile.sex = 'male'
        profile.activity_level = 'moderate'
        profile.onboarding_step = 8
        profile.onboarding_completed = True
        profile.save()

        # InBody Scans (Baseline 60 days ago + Current)
        scan_date_baseline = date.today() - timedelta(days=60)
        report_base, _ = InBodyReport.objects.get_or_create(
            user=user,
            scan_date=scan_date_baseline,
            defaults={"confirmed": True}
        )
        base_meas_data = {
            "height": 180.0,
            "weight": 85.0,
            "bmi": 26.2,
            "skeletal_muscle_mass": 36.2,
            "body_fat_mass": 21.0,
            "percent_body_fat": 24.7,
            "visceral_fat_level": 9,
            "basal_metabolic_rate": 1740,
            "inbody_score": 71,
            "segmental_lean": {"right_arm": 3.6, "left_arm": 3.5, "trunk": 28.0, "right_leg": 9.8, "left_leg": 9.7}
        }
        report_base.ai_report = generate_body_intelligence_report(base_meas_data, sex='male')
        report_base.save()
        BodyCompositionMeasurement.objects.update_or_create(
            report=report_base,
            defaults={
                "user": user,
                "height": 180.0,
                "weight": 85.0,
                "bmi": 26.2,
                "skeletal_muscle_mass": 36.2,
                "body_fat_mass": 21.0,
                "percent_body_fat": 24.7,
                "visceral_fat_level": 9,
                "basal_metabolic_rate": 1740,
                "inbody_score": 71,
                "segmental_lean": base_meas_data["segmental_lean"],
                "recorded_at": scan_date_baseline
            }
        )

        # Current InBody Scan
        scan_date_curr = date.today() - timedelta(days=5)
        report_curr, _ = InBodyReport.objects.get_or_create(
            user=user,
            scan_date=scan_date_curr,
            defaults={"confirmed": True}
        )
        curr_meas_data = {
            "height": 180.0,
            "weight": 82.5,
            "bmi": 25.5,
            "skeletal_muscle_mass": 37.8,
            "body_fat_mass": 16.5,
            "percent_body_fat": 20.0,
            "visceral_fat_level": 6,
            "basal_metabolic_rate": 1795,
            "inbody_score": 79,
            "segmental_lean": {"right_arm": 3.8, "left_arm": 3.8, "trunk": 29.2, "right_leg": 10.1, "left_leg": 10.0}
        }
        report_curr.ai_report = generate_body_intelligence_report(curr_meas_data, sex='male')
        report_curr.save()
        BodyCompositionMeasurement.objects.update_or_create(
            report=report_curr,
            defaults={
                "user": user,
                "height": 180.0,
                "weight": 82.5,
                "bmi": 25.5,
                "skeletal_muscle_mass": 37.8,
                "body_fat_mass": 16.5,
                "percent_body_fat": 20.0,
                "visceral_fat_level": 6,
                "basal_metabolic_rate": 1795,
                "inbody_score": 79,
                "segmental_lean": curr_meas_data["segmental_lean"],
                "recorded_at": scan_date_curr
            }
        )

        # Fitness Goal
        FitnessGoal.objects.filter(user=user).delete()
        FitnessGoal.objects.create(
            user=user,
            goal_type='recomposition',
            target_weight=80.0,
            target_body_fat=15.0,
            timeline_weeks=12,
            system_recommended_goal='recomposition',
            recommendation_reason="Ideal candidate for simultaneous fat loss and hypertrophy.",
            is_active=True
        )

        # Training Profile & Workout Plan
        tp, _ = TrainingProfile.objects.get_or_create(user=user)
        tp.experience = 'intermediate'
        tp.available_days = 4
        tp.preferred_days = ["Monday", "Tuesday", "Thursday", "Friday"]
        tp.workout_duration = 60
        tp.training_location = 'commercial_gym'
        tp.equipment = ["barbell", "dumbbell", "cable", "machine", "bodyweight"]
        tp.injuries_limitations = ""
        tp.save()

        generate_personalized_workout_plan(user)

        # Nutrition Profile & Meal Plan
        np, _ = NutritionProfile.objects.get_or_create(user=user)
        np.diet_type = 'non_vegetarian'
        np.budget_amount = 400.0
        np.budget_period = 'daily'
        np.meals_per_day = 4
        np.save()

        generate_personalized_meal_plan(user)

        # Seed sample food logs and water logs for today
        today_str = str(date.today())
        FoodLog.objects.filter(user=user, logged_at=today_str).delete()
        FoodLog.objects.create(
            user=user,
            meal_name="Breakfast",
            food_name="Whole Eggs & Oats Bowl",
            portion_amount=1.0,
            portion_unit="serving",
            calories=480,
            protein=28.0,
            carbs=48.0,
            fat=18.0,
            logged_at=today_str
        )
        FoodLog.objects.create(
            user=user,
            meal_name="Lunch",
            food_name="Chicken Breast with Rice & Veggies",
            portion_amount=1.0,
            portion_unit="serving",
            calories=540,
            protein=42.0,
            carbs=65.0,
            fat=6.0,
            logged_at=today_str
        )

        WaterLog.objects.filter(user=user, logged_at=today_str).delete()
        WaterLog.objects.create(user=user, amount_ml=750, logged_at=today_str)
        WaterLog.objects.create(user=user, amount_ml=500, logged_at=today_str)

        # Index user in ChromaDB
        self.stdout.write("4. Indexing demo user into ChromaDB...")
        try:
            index_user_context(user)
            self.stdout.write(self.style.SUCCESS("Demo user indexed in ChromaDB successfully!"))
        except Exception as e:
            self.stdout.write(self.style.WARNING(f"Chroma indexing skipped: {e}"))

        self.stdout.write(self.style.SUCCESS("Database seeding completed successfully! Demo user: warrior / forge123"))
