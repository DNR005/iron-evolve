from datetime import date, timedelta
from django.utils import timezone
from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.db.models import Sum
from apps.training.models import WorkoutPlan, WorkoutDay, WorkoutSession
from apps.nutrition.models import MealPlan, FoodLog, WaterLog
from apps.nutrition.calculator import calculate_energy_expenditure_and_macros
from apps.body_analysis.models import BodyCompositionMeasurement

class DashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        local_now = timezone.localtime()
        today = local_now.date()
        today_str = str(today)

        # 1. Greeting & User Profile info
        full_name = f"{user.first_name} {user.last_name}".strip() or user.username
        hour = local_now.hour
        greeting = "Good afternoon"
        if hour < 12:
            greeting = "Good morning"
        elif hour >= 18:
            greeting = "Good evening"

        day_name = local_now.strftime("%A")
        today_formatted = local_now.strftime("%A, %B %d, %Y")
        time_formatted = local_now.strftime("%I:%M %p")

        # 2. Workout Plan & Today's Mission
        plan = user.workout_plans.filter(is_active=True).first()
        today_day = None
        mission = None
        is_today_completed = False
        today_session = None

        if plan:
            # Match day of week (e.g. Day 1, 2, etc.)
            days = list(plan.days.all())
            if days:
                weekday_idx = today.weekday()  # 0 is Monday, 5 is Saturday
                day_idx = weekday_idx % len(days)
                today_day = days[day_idx]
                
                # Check if session completed today
                today_session = WorkoutSession.objects.filter(
                    user=user,
                    workout_day=today_day,
                    started_at__date=today,
                    is_completed=True
                ).first()
                if today_session:
                    is_today_completed = True

                # Check for any missed day earlier in the current week (e.g. Tuesday missed and today is Wednesday/Saturday)
                missed_day = None
                recent_completed_day_ids = list(WorkoutSession.objects.filter(
                    user=user,
                    is_completed=True,
                    started_at__gte=local_now - timedelta(days=7)
                ).values_list('workout_day_id', flat=True))

                for d in days:
                    if d.day_number < (day_idx + 1) and not getattr(d, 'is_rest', False) and "Rest" not in d.day_name:
                        if d.id not in recent_completed_day_ids:
                            missed_day = d
                            break

                mission = {
                    "workout_day_id": today_day.id,
                    "day_name": today_day.day_name,
                    "target_focus": today_day.target_focus,
                    "duration_minutes": today_day.estimated_duration_minutes,
                    "exercise_count": today_day.exercises.count(),
                    "is_completed": is_today_completed,
                    "is_compounded": missed_day is not None and not is_today_completed,
                    "missed_day_id": missed_day.id if missed_day else None,
                    "missed_day_name": missed_day.day_name if missed_day else None,
                    "catchup_exercises": [we.exercise.name for we in missed_day.exercises.all()[:2]] if missed_day else [],
                    "completed_sets_count": today_session.sets.count() if today_session else 0,
                    "completed_volume_kg": round(sum(s.weight_kg * s.reps_completed for s in today_session.sets.all()), 1) if today_session else 0.0,
                    "exercises": [
                        {
                            "name": we.exercise.name,
                            "sets": we.sets,
                            "reps": we.rep_range,
                            "muscle": we.exercise.primary_muscle
                        } for we in today_day.exercises.all()[:4]
                    ]
                }

        # 3. Nutrition & Water Metrics
        targets = calculate_energy_expenditure_and_macros(user)
        food_logs = FoodLog.objects.filter(user=user, logged_at=today_str)
        aggregates = food_logs.aggregate(
            cals=Sum('calories'),
            p=Sum('protein'),
            c=Sum('carbs'),
            f=Sum('fat')
        )
        cals_consumed = aggregates['cals'] or 0
        p_consumed = round(aggregates['p'] or 0.0, 1)
        c_consumed = round(aggregates['c'] or 0.0, 1)
        f_consumed = round(aggregates['f'] or 0.0, 1)

        water_logs = WaterLog.objects.filter(user=user, logged_at=today_str)
        water_consumed = water_logs.aggregate(tot=Sum('amount_ml'))['tot'] or 0

        # 4. Weekly Streak & Activity
        seven_days_ago = today - timedelta(days=7)
        workouts_this_week = WorkoutSession.objects.filter(
            user=user,
            is_completed=True,
            started_at__date__gte=seven_days_ago
        ).count()
        streak = min(7, workouts_this_week + (1 if is_today_completed else 0))

        # 5. Next Best Action Prioritization Engine
        if not is_today_completed and mission:
            next_action = {
                "type": "workout_pending",
                "priority": "HIGH",
                "title": f"Execute: {mission['day_name']}",
                "description": f"Target focus: {mission['target_focus']}. Estimated duration: {mission['duration_minutes']} min.",
                "action_label": "View Schedule",
                "action_route": "/train"
            }
        elif is_today_completed and p_consumed < targets['protein_target']:
            p_rem = targets['protein_target'] - p_consumed
            next_action = {
                "type": "protein_reminder",
                "priority": "HIGH",
                "title": "Post-Workout Protein Window",
                "description": f"Workout completed! You have ~{round(p_rem, 1)}g protein remaining today to optimize recovery.",
                "action_label": "Log Meal",
                "action_route": "/fuel"
            }
        elif water_consumed < targets['water_target_ml'] * 0.7:
            next_action = {
                "type": "hydration",
                "priority": "MEDIUM",
                "title": "Hydration Target Alert",
                "description": f"Currently at {water_consumed}ml of {targets['water_target_ml']}ml. Drink a glass of water now.",
                "action_label": "Log Water",
                "action_route": "/fuel"
            }
        else:
            next_action = {
                "type": "recovery",
                "priority": "LOW",
                "title": "Daily Targets Crushed",
                "description": "All major milestones completed today. Prioritize 7-8 hours of sleep for cellular repair.",
                "action_label": "Review Progress",
                "action_route": "/evolve"
            }

        # 6. Body Status Snapshot
        latest_meas = user.body_measurements.order_by('-recorded_at').first()
        body_status = {
            "weight": latest_meas.weight if latest_meas else (user.profile.weight if hasattr(user, 'profile') else None),
            "pbf": latest_meas.percent_body_fat if latest_meas else None,
            "smm": latest_meas.skeletal_muscle_mass if latest_meas else None,
            "last_scan_date": str(latest_meas.recorded_at) if latest_meas else None
        }

        return Response({
            "greeting": f"{greeting}, {full_name}",
            "athlete_name": full_name,
            "today_date": today_formatted,
            "day_name": day_name,
            "current_time": time_formatted,
            "is_today_completed": is_today_completed,
            "today_mission": mission,
            "next_best_action": next_action,
            "metrics": {
                "calories": {"consumed": cals_consumed, "target": targets['daily_calorie_target']},
                "protein": {"consumed": p_consumed, "target": targets['protein_target']},
                "carbs": {"consumed": c_consumed, "target": targets['carbs_target']},
                "fat": {"consumed": f_consumed, "target": targets['fat_target']},
                "water": {"consumed": water_consumed, "target": targets['water_target_ml']},
                "streak_days": streak,
                "workouts_completed_this_week": workouts_this_week
            },
            "body_status": body_status
        })

class SaveMyDayView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        scenario = request.data.get('scenario')
        
        adaptations = {
            "missed_workout": {
                "title": "Missed Workout Protocol",
                "advice": "Don't double up workouts tomorrow. Shift your weekly schedule forward by 1 day, or merge today's main compound movement into your next session.",
                "action": "Schedule Adjusted"
            },
            "limited_time": {
                "title": "20-Minute Express Protocol",
                "advice": "Perform 3 giant supersets of Push-Ups, Dumbbell Goblet Squats, and Dumbbell Rows with 45s rest to achieve 85% of hypertrophy stimulus in 20 minutes.",
                "action": "Express Routine Generated"
            },
            "no_gym_access": {
                "title": "Hotel / Home Calisthenics Routine",
                "advice": "Swap barbells for high-tension bodyweight circuits: Tempo Push-Ups, Bulgarian Split Squats using a chair, and Inverted Towel Door Rows.",
                "action": "Home Routine Ready"
            },
            "low_energy": {
                "title": "Autoregulation & Deload Protocol",
                "advice": "Reduce working sets by 1 set per exercise and stay at RPE 7 (3 reps in reserve). Focus purely on movement quality and blood flow.",
                "action": "Volume Reduced by 30%"
            },
            "diet_disruption": {
                "title": "Diet Reset Protocol",
                "advice": "Do not compensate with extreme fasting. Focus solely on hitting your protein target and hydration for the remainder of the day.",
                "action": "Target Recalibrated"
            }
        }

        adaptation = adaptations.get(scenario, {
            "title": "Adaptive Recommendation",
            "advice": "Consistency beats perfection. Make the best choice available right now.",
            "action": "Standard Protocol"
        })

        return Response(adaptation)
