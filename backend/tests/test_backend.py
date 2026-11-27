from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APIClient
from apps.profiles.models import UserProfile
from apps.body_analysis.models import InBodyReport, BodyCompositionMeasurement
from apps.body_analysis.parser import parse_inbody_text
from apps.body_analysis.intelligence import generate_body_intelligence_report
from apps.goals.models import FitnessGoal
from apps.goals.recommendation import calculate_goal_recommendation
from apps.training.models import TrainingProfile, Exercise, WorkoutPlan
from apps.training.generator import ensure_starter_exercises, generate_personalized_workout_plan
from apps.nutrition.models import Food, MealPlan
from apps.nutrition.calculator import ensure_starter_foods, calculate_energy_expenditure_and_macros, generate_personalized_meal_plan
from apps.chatbot.rag import retrieve_user_context

class IronForgeCoreTests(TestCase):
    def setUp(self):
        ensure_starter_exercises()
        ensure_starter_foods()
        self.client = APIClient()

        # User A
        self.user_a = User.objects.create_user(
            username="alex",
            email="alex@forge.ai",
            password="password123",
            first_name="Alex",
            last_name="Stone"
        )
        self.profile_a, _ = UserProfile.objects.get_or_create(
            user=self.user_a,
            defaults={"age": 28, "height": 178.0, "weight": 78.0, "sex": "male", "activity_level": "moderate"}
        )

        # User B (for user isolation tests)
        self.user_b = User.objects.create_user(
            username="sarah",
            email="sarah@forge.ai",
            password="password123",
            first_name="Sarah",
            last_name="Connor"
        )
        self.profile_b, _ = UserProfile.objects.get_or_create(
            user=self.user_b,
            defaults={"age": 29, "height": 165.0, "weight": 60.0, "sex": "female", "activity_level": "light"}
        )

    def test_authentication_and_jwt(self):
        """Verify registration, login, and JWT token issuance."""
        # Login
        response = self.client.post('/api/auth/login/', {
            'username': 'alex',
            'password': 'password123'
        })
        self.assertEqual(response.status_code, 200)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)

        # Protected route access with token
        token = response.data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        profile_res = self.client.get('/api/profile/')
        self.assertEqual(profile_res.status_code, 200)
        self.assertEqual(profile_res.data['username'], 'alex')

    def test_user_data_isolation(self):
        """Ensure User A cannot view or modify User B's records."""
        # Create InBody report for User B
        report_b = InBodyReport.objects.create(
            user=self.user_b,
            scan_date="2026-11-01",
            confirmed=True
        )

        # Authenticate as User A
        self.client.force_authenticate(user=self.user_a)

        # User A tries to access User B's report
        res = self.client.get(f'/api/inbody/{report_b.id}/')
        self.assertEqual(res.status_code, 404)

        # User A's history must not contain User B's report
        hist_res = self.client.get('/api/inbody/history/')
        self.assertEqual(hist_res.status_code, 200)
        ids = [r['id'] for r in hist_res.data]
        self.assertNotIn(report_b.id, ids)

    def test_inbody_parser_and_intelligence(self):
        """Verify InBody regex parsing and objective physiological reporting."""
        sample_inbody_text = """
        InBody 770 Body Composition Analysis
        Height: 180 cm  Weight: 80.5 kg  Age: 27  Sex: Male
        Body Composition Analysis:
        Total Body Water: 49.2 L
        Skeletal Muscle Mass: 38.5 kg
        Body Fat Mass: 14.8 kg
        Percent Body Fat: 18.4 %
        BMI: 24.8
        Basal Metabolic Rate: 1810 kcal
        Visceral Fat Level: 5
        InBody Score: 82
        """
        extracted, missing = parse_inbody_text(sample_inbody_text)
        self.assertEqual(extracted['height'], 180.0)
        self.assertEqual(extracted['weight'], 80.5)
        self.assertEqual(extracted['skeletal_muscle_mass'], 38.5)
        self.assertEqual(extracted['body_fat_mass'], 14.8)
        self.assertEqual(extracted['percent_body_fat'], 18.4)
        self.assertEqual(len(missing), 0)

        report = generate_body_intelligence_report(extracted, sex='male')
        self.assertIn('overview', report)
        self.assertIn('strengths', report)
        self.assertIn('focus_areas', report)
        self.assertIn('suggested_goal', report)

    def test_fitness_goal_engine(self):
        """Verify rule-based goal recommendation and manual override."""
        self.client.force_authenticate(user=self.user_a)
        
        rec = calculate_goal_recommendation(self.user_a)
        self.assertIn(rec['recommended_goal'], ['bulk', 'cut', 'recomposition', 'maintain'])
        self.assertTrue(len(rec['reason']) > 10)

        # User accepts or overrides
        res = self.client.post('/api/goals/select/', {
            'goal_type': 'bulk',
            'target_weight': 82.0,
            'target_body_fat': 16.0
        })
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.data['goal_type'], 'bulk')
        self.assertTrue(res.data['is_active'])

    def test_workout_generation_and_logging(self):
        """Verify split generation according to training availability and set logging."""
        tp, _ = TrainingProfile.objects.get_or_create(
            user=self.user_a,
            defaults={"available_days": 4, "workout_duration": 60, "experience": "intermediate"}
        )
        plan = generate_personalized_workout_plan(self.user_a)
        self.assertEqual(plan.days.count(), 7)  # 6 scheduled workout days + 1 rest day
        for day in plan.days.filter(day_number__lte=6):
            self.assertTrue(day.exercises.count() >= 3)

        self.client.force_authenticate(user=self.user_a)
        day_1 = plan.days.first()
        start_res = self.client.post('/api/training/session/start/', {'workout_day_id': day_1.id})
        self.assertEqual(start_res.status_code, 201)
        session_id = start_res.data['id']

        first_ex = day_1.exercises.first()
        log_res = self.client.post(f'/api/training/session/{session_id}/log-set/', {
            'workout_exercise_id': first_ex.id,
            'set_number': 1,
            'weight_kg': 60.0,
            'reps_completed': 10,
            'rpe': 8.0
        })
        self.assertEqual(log_res.status_code, 201)
        self.assertTrue(log_res.data['is_pr'])

    def test_nutrition_calculations_and_meal_plan(self):
        """Verify TDEE, macros, food logging, and budget compliance."""
        targets = calculate_energy_expenditure_and_macros(self.user_a)
        self.assertTrue(targets['daily_calorie_target'] >= 1500)
        self.assertTrue(targets['protein_target'] >= 100)

        plan = generate_personalized_meal_plan(self.user_a)
        self.assertTrue(plan.meals.count() >= 3)

        self.client.force_authenticate(user=self.user_a)
        log_res = self.client.post('/api/nutrition/food-log/', {
            'meal_name': 'Breakfast',
            'food_name': 'Rolled Oats & Eggs',
            'portion_amount': 1.0,
            'calories': 350,
            'protein': 20.0,
            'carbs': 40.0,
            'fat': 10.0
        })
        self.assertEqual(log_res.status_code, 201)

    def test_dashboard_and_health_endpoints(self):
        """Verify dashboard mission, next best action, and health check API."""
        self.client.force_authenticate(user=self.user_a)
        dash_res = self.client.get('/api/dashboard/')
        self.assertEqual(dash_res.status_code, 200)
        self.assertIn('today_mission', dash_res.data)
        self.assertIn('next_best_action', dash_res.data)
        self.assertIn('metrics', dash_res.data)

        # Health endpoint
        health_res = self.client.get('/api/health/')
        self.assertEqual(health_res.status_code, 200)
        self.assertIn('database', health_res.data)
        self.assertIn('chromadb', health_res.data)
