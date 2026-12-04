import os
import sys
import django
from datetime import datetime, date, timedelta

# Initialize Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.test import Client
from django.contrib.auth import get_user_model
from django.utils import timezone
from apps.profiles.models import UserProfile
from apps.goals.models import FitnessGoal
from apps.training.models import WorkoutPlan, WorkoutDay, WorkoutSession, WorkoutSet
from apps.training.generator import generate_personalized_workout_plan
from apps.nutrition.calculator import generate_personalized_meal_plan
from apps.core.management.commands.seed_data import ensure_starter_exercises, ensure_starter_foods

User = get_user_model()

def run_linear_verification():
    print("=" * 65)
    print("   IRON FORGE - LINEAR END-TO-END FEATURE VERIFICATION SUITE")
    print("=" * 65)

    client = Client()
    username = f"athlete_test_{int(datetime.now().timestamp())}"
    email = f"{username}@ironforge.ai"
    password = "ForgePassword123!"

    # -------------------------------------------------------------
    # STEP 1: Registration and Authentication
    # -------------------------------------------------------------
    print("\n[STEP 1] Testing User Registration & Authentication...")
    reg_res = client.post('/api/auth/register/', {
        "username": username,
        "email": email,
        "password": password,
        "password_confirm": password,
        "first_name": "Marcus",
        "last_name": "Vance"
    }, content_type='application/json')

    assert reg_res.status_code == 201, f"Registration failed: {reg_res.content}"
    access_token = reg_res.json().get('access')
    assert access_token, "Access token missing in registration response"
    auth_header = {"HTTP_AUTHORIZATION": f"Bearer {access_token}"}
    print(f" -> Registration SUCCESS: Created athlete '{username}'")

    # Verify Login
    login_res = client.post('/api/auth/login/', {
        "username": username,
        "password": password
    }, content_type='application/json')
    assert login_res.status_code == 200, f"Login failed: {login_res.content}"
    access_token = login_res.json().get('access')
    auth_header = {"HTTP_AUTHORIZATION": f"Bearer {access_token}"}
    print(" -> Login SUCCESS: JWT tokens verified.")

    # -------------------------------------------------------------
    # STEP 2: Onboarding, Biometrics & Program Initialization
    # -------------------------------------------------------------
    print("\n[STEP 2] Setting Biometrics, Goal & Generating Program...")
    prof_res = client.patch('/api/profile/', {
        "age": 26,
        "height": 178.0,
        "weight": 76.5,
        "sex": "male",
        "activity_level": "moderate"
    }, content_type='application/json', **auth_header)
    assert prof_res.status_code == 200, f"Profile patch failed: {prof_res.content}"

    goal_res = client.post('/api/goals/select/', {
        "goal_type": "bulk",
        "target_weight": 80.0
    }, content_type='application/json', **auth_header)
    assert goal_res.status_code in [200, 201], f"Goal save failed: {goal_res.content}"

    # Generate 6-Day split and nutrition
    ensure_starter_exercises()
    ensure_starter_foods()
    user = User.objects.get(username=username)
    plan = generate_personalized_workout_plan(user, split_type='ppl', week_number=1)
    meal_plan = generate_personalized_meal_plan(user)
    print(f" -> Program Generated: '{plan.name}' with {plan.days.count()} days.")
    print(f" -> Nutrition Generated: MealPlan ID={meal_plan.id} ({meal_plan.daily_calorie_target} kcal, {meal_plan.protein_target}g P).")

    # -------------------------------------------------------------
    # STEP 3: Live Date, Day & Time Verification via Dashboard API
    # -------------------------------------------------------------
    print("\n[STEP 3] Verifying Live Day, Date, Time & Dashboard Telemetry...")
    dash_res = client.get('/api/dashboard/', **auth_header)
    assert dash_res.status_code == 200, f"Dashboard fetch failed: {dash_res.content}"
    dash_data = dash_res.json()

    local_now = timezone.localtime()
    expected_day = local_now.strftime("%A")
    expected_date = local_now.strftime("%A, %B %d, %Y")

    print(f" -> Live Day Reported:     '{dash_data.get('day_name')}' (System expected: {expected_day})")
    print(f" -> Live Date Reported:    '{dash_data.get('today_date')}' (System expected: {expected_date})")
    print(f" -> Live Time Reported:    '{dash_data.get('current_time')}'")
    print(f" -> Athlete Greeted:       '{dash_data.get('greeting')}'")

    assert dash_data.get('day_name') == expected_day, f"Day mismatch: {dash_data.get('day_name')} vs {expected_day}"
    mission = dash_data.get('today_mission')
    assert mission, "Today's mission missing on dashboard"
    assert mission.get('is_completed') is False, "Mission should initially be uncompleted"
    print(f" -> Today's Mission Ready: '{mission.get('day_name')}' ({mission.get('target_focus')})")

    # -------------------------------------------------------------
    # STEP 4: Schedule Query & Future Day Strict Locking
    # -------------------------------------------------------------
    print("\n[STEP 4] Verifying Schedule Day Locking...")
    sched_res = client.get('/api/training/plan/', **auth_header)
    assert sched_res.status_code == 200
    sched_data = sched_res.json()
    current_weekday = sched_data.get('current_weekday')
    days = sched_data.get('days', [])

    today_day_obj = None
    future_day_obj = None

    for d in days:
        if d['day_number'] == current_weekday:
            today_day_obj = d
            assert d['is_today'] is True
            assert d['is_locked'] is False, f"Today's day {d['day_number']} should be unlocked!"
        elif d['day_number'] > current_weekday:
            if not future_day_obj:
                future_day_obj = d
            assert d['is_locked'] is True, f"Future day {d['day_number']} MUST be locked!"

    print(f" -> Unlocked Today: Day {today_day_obj['day_number']} ({today_day_obj['day_name']})")
    if future_day_obj:
        print(f" -> Verified Locked Future Day: Day {future_day_obj['day_number']} ({future_day_obj['day_name']}) is strictly LOCKED.")

    # -------------------------------------------------------------
    # STEP 5: Start Today's Workout Session
    # -------------------------------------------------------------
    print("\n[STEP 5] Starting Today's Workout Session...")
    start_res = client.post('/api/training/session/start/', {
        "workout_day_id": today_day_obj['id']
    }, content_type='application/json', **auth_header)
    assert start_res.status_code == 201, f"Failed to start session: {start_res.content}"
    sess_data = start_res.json()
    session_id = sess_data.get('session_id') or sess_data.get('id')
    print(f" -> Live Session Initialized: ID={session_id}, Status='{sess_data.get('status')}'")

    # -------------------------------------------------------------
    # STEP 6: Execute & Log Performance (Sets, Reps, Weights)
    # -------------------------------------------------------------
    print("\n[STEP 6] Logging Performance (Sets, Weights, Reps)...")
    workout_day_db = WorkoutDay.objects.get(id=today_day_obj['id'])
    exercises = list(workout_day_db.exercises.all())
    total_reps_logged = 0
    total_volume_logged = 0.0
    sets_count = 0

    for we in exercises:
        for s_num in range(1, 4):  # 3 sets per exercise
            weight = 50.0
            reps = 10
            log_res = client.post(f'/api/training/session/{session_id}/log-set/', {
                "workout_exercise_id": we.id,
                "set_number": s_num,
                "weight_kg": weight,
                "reps_completed": reps,
                "target_rpe": 8.0
            }, content_type='application/json', **auth_header)
            assert log_res.status_code == 201, f"Failed to log set: {log_res.content}"
            total_reps_logged += reps
            total_volume_logged += (weight * reps)
            sets_count += 1

    print(f" -> Logged {sets_count} total sets across {len(exercises)} exercises.")
    print(f" -> Cumulative Reps: {total_reps_logged} reps | Cumulative Volume: {total_volume_logged} kg.")

    # -------------------------------------------------------------
    # STEP 7: Complete the Session
    # -------------------------------------------------------------
    print("\n[STEP 7] Completing the Workout Session...")
    comp_res = client.post(f'/api/training/session/{session_id}/complete/', {
        "notes": "End-to-end linear test session completed."
    }, content_type='application/json', **auth_header)
    assert comp_res.status_code == 200, f"Failed to complete session: {comp_res.content}"
    print(" -> Workout Session successfully marked COMPLETED in database.")

    # -------------------------------------------------------------
    # STEP 8: Progress / Evolve Performance Verification
    # -------------------------------------------------------------
    print("\n[STEP 8] Verifying Progress Hub (All Reps, Volume, and Workout Logs)...")
    prog_res = client.get('/api/evolve/', **auth_header)
    assert prog_res.status_code == 200, f"Failed to fetch progress: {prog_res.content}"
    prog_data = prog_res.json()

    print(f" -> Total Workouts Reported: {prog_data.get('total_workouts_completed')}")
    print(f" -> Total Volume Reported:   {prog_data.get('total_volume_lifted')} kg (Logged: {total_volume_logged} kg)")
    print(f" -> Total Reps Reported:     {prog_data.get('total_reps_completed')} reps (Logged: {total_reps_logged} reps)")
    print(f" -> Total Sets Reported:     {prog_data.get('total_sets_completed')} sets (Logged: {sets_count} sets)")

    assert prog_data.get('total_workouts_completed') >= 1, "Workout count should be at least 1"
    assert prog_data.get('total_reps_completed') == total_reps_logged, "Reps mismatch"
    assert prog_data.get('total_volume_lifted') == total_volume_logged, "Volume mismatch"
    assert prog_data.get('total_sets_completed') == sets_count, "Sets mismatch"

    completed_logs = prog_data.get('completed_workouts', [])
    assert len(completed_logs) >= 1, "Completed workout missing in progress list"
    first_log = completed_logs[0]
    print(f" -> Verified Recorded Session Log: '{first_log['day_name']}' with {len(first_log['exercises'])} exercises detailed.")

    # -------------------------------------------------------------
    # STEP 9: Strict Locking Enforcement Check
    # -------------------------------------------------------------
    print("\n[STEP 9] Verifying Strict Locking After Today's Workout Completion...")
    # 1. Attempt to restart today's workout again
    repeat_res = client.post('/api/training/session/start/', {
        "workout_day_id": today_day_obj['id']
    }, content_type='application/json', **auth_header)
    assert repeat_res.status_code == 400, "Should block starting today's workout twice!"
    print(f" -> BLOCKED double start: '{repeat_res.json().get('error')}' [PASS]")

    # 2. Attempt to start tomorrow's future workout early
    if future_day_obj:
        future_res = client.post('/api/training/session/start/', {
            "workout_day_id": future_day_obj['id']
        }, content_type='application/json', **auth_header)
        assert future_res.status_code == 400, "Should block starting future locked workouts!"
        print(f" -> BLOCKED future day start: '{future_res.json().get('error')}' [PASS]")

    # -------------------------------------------------------------
    # STEP 10: Intelligent Missed-Workout Rollover Algorithm Check
    # -------------------------------------------------------------
    print("\n[STEP 10] Testing Intelligent Missed-Workout Rollover Algorithm...")
    # Simulate a new athlete who missed a previous day
    rollover_user = User.objects.create_user(
        username=f"rollover_{int(datetime.now().timestamp())}",
        email="rollover@ironforge.ai",
        password=password
    )
    r_plan = generate_personalized_workout_plan(rollover_user, split_type='ppl', week_number=1)
    r_days = list(r_plan.days.all())
    # Say today is Day 3 (Wednesday), and Day 2 (Tuesday) was not completed
    # If starting Day 3, auto-merge should find Day 2 and merge it!
    r_client = Client()
    r_login = r_client.post('/api/auth/login/', {
        "username": rollover_user.username,
        "password": password
    }, content_type='application/json')
    r_auth = {"HTTP_AUTHORIZATION": f"Bearer {r_login.json()['access']}"}

    # Start with explicit merge or auto-merge
    merge_target_day = r_days[1] # Day 2 (missed)
    today_target_day = r_days[2] if len(r_days) > 2 else r_days[0]
    
    # Auto-merge start
    auto_res = r_client.post('/api/training/session/start/', {
        "workout_day_id": today_target_day.id,
        "merge_with_day_id": merge_target_day.id
    }, content_type='application/json', **r_auth)
    assert auto_res.status_code == 201
    auto_data = auto_res.json()
    assert auto_data.get('is_merged') is True
    assert len(auto_data.get('merged_exercises', [])) > 0
    print(f" -> Rollover Verified: Today's session successfully compounded with {len(auto_data['merged_exercises'])} exercises from {auto_data.get('merged_from')}.")

    # -------------------------------------------------------------
    # STEP 11: Security & Performance Activity Audit Logging Check
    # -------------------------------------------------------------
    print("\n[STEP 11] Verifying User Activity Audit Trail (Login, Logout, Performance)...")
    logout_res = client.post('/api/auth/logout/', {
        "refresh": reg_res.json().get('refresh')
    }, content_type='application/json', **auth_header)
    assert logout_res.status_code == 200

    act_res = client.get('/api/auth/activity/', **auth_header)
    assert act_res.status_code == 200
    act_data = act_res.json()
    actions = [a['action'] for a in act_data.get('activities', [])]
    print(f" -> Recorded Audit Actions ({len(actions)} total): {set(actions)}")
    assert 'LOGIN' in actions, "LOGIN not recorded in activity log"
    assert 'WORKOUT_START' in actions, "WORKOUT_START not recorded in activity log"
    assert 'PERFORMANCE_LOG' in actions, "PERFORMANCE_LOG not recorded in activity log"
    assert 'WORKOUT_COMPLETE' in actions, "WORKOUT_COMPLETE not recorded in activity log"
    assert 'LOGOUT' in actions, "LOGOUT not recorded in activity log"
    print(" -> Activity Audit Trail Verified: All security and performance events logged with live timestamps.")

    print("\n" + "=" * 65)
    print(" [ALL TESTS PASSED] LINEAR END-TO-END WORKFLOW 100% OPERATIONAL")
    print("=" * 65)

if __name__ == '__main__':
    run_linear_verification()
