from datetime import datetime, timedelta
from django.utils import timezone
from apps.training.models import WorkoutPlan, WorkoutSession, WorkoutSet, PersonalRecord
from apps.profiles.models import UserProfile
from apps.nutrition.models import NutritionProfile
from .rag import retrieve_user_context

class AIContextBuilder:
    """
    Authoritative Context Builder for IRON FORGE AI Gym Trainer.
    Extracts real-time PostgreSQL database state and blends it with ChromaDB semantic memories.
    """

    @classmethod
    def build_fresh_context(cls, user, user_query: str = "") -> dict:
        now = datetime.now()
        weekday = now.weekday() + 1 # 1 (Monday) to 7 (Sunday)

        # 1. Athlete Biometric Profile
        profile = UserProfile.objects.filter(user=user).first()
        goal_obj = user.goals.filter(is_active=True).first() if hasattr(user, 'goals') else None
        goal_str = goal_obj.goal_type if goal_obj else 'Recomposition'
        profile_str = "Unknown"
        if profile:
            profile_str = (
                f"Age: {profile.age}, Height: {profile.height}cm, Weight: {profile.weight}kg, "
                f"Sex: {profile.sex}, Activity: {profile.activity_level}, Goal: {goal_str}"
            )

        # 2. Nutrition Profile & Meal Plan
        nutr = NutritionProfile.objects.filter(user=user).first()
        meal_plan = user.meal_plans.filter(is_active=True).first() if hasattr(user, 'meal_plans') else None
        cal_target = getattr(meal_plan, 'daily_calorie_target', 2400)
        protein_target = getattr(meal_plan, 'protein_target', 160)
        carb_target = getattr(meal_plan, 'carbs_target', 250)
        fat_target = getattr(meal_plan, 'fat_target', 70)
        diet_type = getattr(nutr, 'diet_type', 'non_vegetarian')
        nutr_str = (
            f"Diet: {diet_type}, Target Calories: {cal_target} kcal, "
            f"Protein: {protein_target}g, Carbs: {carb_target}g, Fats: {fat_target}g"
        )

        # 3. Active Workout Plan & Schedule
        plan = user.workout_plans.filter(is_active=True).first()
        plan_name = plan.name if plan else "6-Day Custom Split"
        split_type = plan.split_type if plan else "ppl"
        week_num = getattr(plan, 'week_number', 1) if plan else 1

        today_day = None
        tomorrow_day = None
        if plan:
            days = list(plan.days.all())
            today_day = next((d for d in days if d.day_number == weekday), days[0] if days else None)
            tomorrow_idx = (weekday % 7) + 1
            tomorrow_day = next((d for d in days if d.day_number == tomorrow_idx), days[1] if len(days) > 1 else None)

        today_exercises = ", ".join(dict.fromkeys([we.exercise.name for we in today_day.exercises.all()])) if today_day else "Active Rest"

        # 4. Active/Live Session & Sets
        active_session = WorkoutSession.objects.filter(
            user=user,
            is_completed=False
        ).select_related('workout_day').prefetch_related('sets__workout_exercise__exercise').first()

        live_session_str = "No workout currently in progress."
        today_volume = 0.0
        if active_session:
            sets = list(active_session.sets.all())
            today_volume = round(sum(s.weight_kg * s.reps_completed for s in sets), 1)
            set_summaries = [f"{s.workout_exercise.exercise.name}: {s.weight_kg}kg x {s.reps_completed} reps" for s in sets]
            sets_text = "; ".join(set_summaries) if set_summaries else "0 sets logged yet"
            live_session_str = (
                f"ACTIVE SESSION: {active_session.workout_day.day_name} ({active_session.status}). "
                f"Elapsed: {max(1, int((timezone.now() - active_session.started_at).total_seconds() // 60))} min. "
                f"Completed Sets: {len(sets)} ({sets_text}). Today's Lifted Volume: {today_volume} kg."
            )

        # 5. Weekly Sessions & Volume
        week_sessions = WorkoutSession.objects.filter(
            user=user,
            is_completed=True,
            started_at__gte=now - timedelta(days=7)
        ).prefetch_related('sets')

        completed_count = week_sessions.count()
        weekly_volume = round(sum(
            s.weight_kg * s.reps_completed
            for sess in week_sessions
            for s in sess.sets.all()
        ), 1)

        # 6. Recent PRs
        recent_prs = PersonalRecord.objects.filter(user=user).order_by('-date_achieved')[:3]
        pr_str = ", ".join([f"{pr.exercise.name} ({pr.weight_kg}kg x {pr.reps})" for pr in recent_prs]) or "None logged yet"

        # 7. Missed Workouts Status
        recent_day_ids = list(week_sessions.values_list('workout_day_id', flat=True))
        missed_days = []
        if plan:
            for d in plan.days.all():
                if d.day_number < weekday and not getattr(d, 'is_rest', False) and 'Rest' not in d.day_name:
                    if d.id not in recent_day_ids:
                        missed_days.append(f"Day {d.day_number}: {d.day_name} ({d.target_focus})")

        missed_str = "; ".join(missed_days) if missed_days else "No missed workouts currently."

        # 8. ChromaDB Semantic Memories
        retrieved_docs = retrieve_user_context(user, user_query or "general fitness advice", n_results=3)
        memories_str = "\n".join([f"• {doc}" for doc in retrieved_docs])

        # 9. Formatted Directives Prompt
        system_prompt = f"""You are the Head Gym Trainer inside IRON FORGE.
Respond immediately and directly as the coach. Do not generate internal thinking blocks.
You speak like an elite, knowledgeable, direct, motivating strength & hypertrophy coach.
Minimal words, bold statements, highly practical advice. No fluff.

CRITICAL FORMATTING RULES:
- Never use asterisks or markdown bolding (never output '**' or '*').
- Write in clean, professional plain text with standard capitalization and clean spacing.
- Never output shouting headers, weird acronyms, or dramatized titles (such as HEA, ALL-CAPS screaming, or emotional exclamations).
- Speak directly, calmly, and authoritatively like an elite head strength coach.
- If listing steps or items, use simple clean dashes '-' without any asterisks.

=== ATHLETE PROFILE & BIOMETRICS ===
{profile_str}
Nutrition Targets: {nutr_str}

=== AUTHORITATIVE WORKOUT DATABASE TRUTH ===
Active Split: {plan_name} (Week {week_num})
Today's Scheduled Day: Day {today_day.day_number if today_day else weekday} — {today_day.day_name if today_day else 'Rest'} (Focus: {today_day.target_focus if today_day else 'Mobility'})
Today's Exercises: {today_exercises}
Live Session Status: {live_session_str}
Tomorrow's Scheduled Day: Day {tomorrow_day.day_number if tomorrow_day else (weekday % 7) + 1} — {tomorrow_day.day_name if tomorrow_day else 'Rest'}
Weekly Consistency: {completed_count} sessions completed this week (Weekly Volume: {weekly_volume} kg)
Recent Personal Records: {pr_str}
Missed Workouts Status: {missed_str}

=== SEMANTIC KNOWLEDGE BASE ===
{memories_str}
============================================

COACHING DIRECTIVES:
1. When asked "How is my workout going?":
   Report their active split, today's live session status or weekly consistency count, recent PRs, and motivate progressive overload.
2. When asked "How much volume have I lifted today?":
   Cite the exact volume from live database: {today_volume} kg.
3. When asked "Which workout should I do now?" or "What workout should I do today?":
   Direct them to today's exact scheduled day ({today_day.day_name if today_day else 'Rest'}), focus muscles, and key exercises.
4. When asked "What is my next workout?" or "What about tomorrow's workout?":
   Tell them tomorrow's session ({tomorrow_day.day_name if tomorrow_day else 'Rest'}) and emphasize sleep and protein.
5. When asked "What if I miss one day?":
   Advise merging the missed muscle into tomorrow's session or shifting the 6-day rotation forward by 1 day.
6. Answer directly as an elite strength coach!
"""
        return {
            "system_prompt": system_prompt,
            "today_volume": today_volume,
            "weekly_volume": weekly_volume,
            "completed_count": completed_count,
            "today_day_name": today_day.day_name if today_day else 'Rest',
            "tomorrow_day_name": tomorrow_day.day_name if tomorrow_day else 'Rest',
        }
