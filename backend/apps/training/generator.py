from .models import Exercise, WorkoutPlan, WorkoutDay, WorkoutExercise, WorkoutSet

STARTER_EXERCISES = [
    # Chest
    {"name": "Barbell Bench Press", "category": "compound", "primary_muscle": "Chest", "secondary_muscles": ["Triceps", "Anterior Deltoid"], "equipment": "barbell", "difficulty": "intermediate", "contraindicated_for": ["shoulder"]},
    {"name": "Incline Dumbbell Press", "category": "compound", "primary_muscle": "Chest", "secondary_muscles": ["Triceps", "Upper Chest"], "equipment": "dumbbell", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Cable Chest Fly", "category": "isolation", "primary_muscle": "Chest", "secondary_muscles": [], "equipment": "cable", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Push-Ups", "category": "bodyweight", "primary_muscle": "Chest", "secondary_muscles": ["Triceps", "Core"], "equipment": "bodyweight", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Dips (Chest Focus)", "category": "bodyweight", "primary_muscle": "Chest", "secondary_muscles": ["Triceps"], "equipment": "bodyweight", "difficulty": "intermediate", "contraindicated_for": ["shoulder"]},
    
    # Back
    {"name": "Barbell Deadlift", "category": "compound", "primary_muscle": "Back", "secondary_muscles": ["Hamstrings", "Glutes", "Traps"], "equipment": "barbell", "difficulty": "advanced", "contraindicated_for": ["lower_back"]},
    {"name": "Lat Pulldown", "category": "compound", "primary_muscle": "Back", "secondary_muscles": ["Biceps"], "equipment": "cable", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Barbell Bent-Over Row", "category": "compound", "primary_muscle": "Back", "secondary_muscles": ["Biceps", "Posterior Deltoid"], "equipment": "barbell", "difficulty": "intermediate", "contraindicated_for": ["lower_back"]},
    {"name": "Chest Supported Dumbbell Row", "category": "compound", "primary_muscle": "Back", "secondary_muscles": ["Biceps", "Rhomboids"], "equipment": "dumbbell", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Seated Cable Row", "category": "compound", "primary_muscle": "Back", "secondary_muscles": ["Biceps"], "equipment": "cable", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Pull-Ups / Chin-Ups", "category": "bodyweight", "primary_muscle": "Back", "secondary_muscles": ["Biceps"], "equipment": "bodyweight", "difficulty": "intermediate", "contraindicated_for": ["shoulder"]},

    # Shoulders
    {"name": "Overhead Barbell Press", "category": "compound", "primary_muscle": "Shoulders", "secondary_muscles": ["Triceps", "Core"], "equipment": "barbell", "difficulty": "intermediate", "contraindicated_for": ["shoulder", "lower_back"]},
    {"name": "Seated Dumbbell Shoulder Press", "category": "compound", "primary_muscle": "Shoulders", "secondary_muscles": ["Triceps"], "equipment": "dumbbell", "difficulty": "beginner", "contraindicated_for": ["shoulder"]},
    {"name": "Dumbbell Lateral Raise", "category": "isolation", "primary_muscle": "Shoulders", "secondary_muscles": [], "equipment": "dumbbell", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Face Pulls", "category": "isolation", "primary_muscle": "Shoulders", "secondary_muscles": ["Rear Delts", "Rotator Cuff"], "equipment": "cable", "difficulty": "beginner", "contraindicated_for": []},

    # Quads & Legs
    {"name": "Barbell Back Squat", "category": "compound", "primary_muscle": "Quads", "secondary_muscles": ["Glutes", "Lower Back"], "equipment": "barbell", "difficulty": "intermediate", "contraindicated_for": ["lower_back", "knee"]},
    {"name": "Goblet Squat", "category": "compound", "primary_muscle": "Quads", "secondary_muscles": ["Glutes", "Core"], "equipment": "dumbbell", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Leg Press", "category": "machine", "primary_muscle": "Quads", "secondary_muscles": ["Glutes"], "equipment": "machine", "difficulty": "beginner", "contraindicated_for": ["knee"]},
    {"name": "Bulgarian Split Squat", "category": "compound", "primary_muscle": "Quads", "secondary_muscles": ["Glutes", "Balance"], "equipment": "dumbbell", "difficulty": "intermediate", "contraindicated_for": ["knee"]},
    {"name": "Leg Extension", "category": "isolation", "primary_muscle": "Quads", "secondary_muscles": [], "equipment": "machine", "difficulty": "beginner", "contraindicated_for": ["knee"]},

    # Hamstrings & Glutes
    {"name": "Romanian Deadlift (RDL)", "category": "compound", "primary_muscle": "Hamstrings", "secondary_muscles": ["Glutes", "Erectors"], "equipment": "barbell", "difficulty": "intermediate", "contraindicated_for": ["lower_back"]},
    {"name": "Dumbbell Romanian Deadlift", "category": "compound", "primary_muscle": "Hamstrings", "secondary_muscles": ["Glutes"], "equipment": "dumbbell", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Lying or Seated Leg Curl", "category": "isolation", "primary_muscle": "Hamstrings", "secondary_muscles": [], "equipment": "machine", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Barbell Hip Thrust", "category": "compound", "primary_muscle": "Glutes", "secondary_muscles": ["Hamstrings"], "equipment": "barbell", "difficulty": "intermediate", "contraindicated_for": []},

    # Arms & Core
    {"name": "Barbell Bicep Curl", "category": "isolation", "primary_muscle": "Biceps", "secondary_muscles": [], "equipment": "barbell", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Incline Dumbbell Curl", "category": "isolation", "primary_muscle": "Biceps", "secondary_muscles": [], "equipment": "dumbbell", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Triceps Rope Pushdown", "category": "isolation", "primary_muscle": "Triceps", "secondary_muscles": [], "equipment": "cable", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Skull Crushers", "category": "isolation", "primary_muscle": "Triceps", "secondary_muscles": [], "equipment": "barbell", "difficulty": "intermediate", "contraindicated_for": ["elbow"]},
    {"name": "Hanging Leg Raises", "category": "isolation", "primary_muscle": "Core", "secondary_muscles": ["Hip Flexors"], "equipment": "bodyweight", "difficulty": "intermediate", "contraindicated_for": ["lower_back"]},
    {"name": "Cable Woodchoppers", "category": "isolation", "primary_muscle": "Core", "secondary_muscles": ["Obliques"], "equipment": "cable", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Standing Calf Raise", "category": "isolation", "primary_muscle": "Calves", "secondary_muscles": [], "equipment": "machine", "difficulty": "beginner", "contraindicated_for": []},
]

def ensure_starter_exercises():
    """Ensure baseline exercise database exists in PostgreSQL."""
    for item in STARTER_EXERCISES:
        Exercise.objects.get_or_create(
            name=item["name"],
            defaults={
                "category": item["category"],
                "primary_muscle": item["primary_muscle"],
                "secondary_muscles": item["secondary_muscles"],
                "equipment": item["equipment"],
                "difficulty": item["difficulty"],
                "contraindicated_for": item["contraindicated_for"],
                "instructions": f"Perform {item['name']} with controlled tempo and strict form, focusing on the mind-muscle connection."
            }
        )

def select_exercise(muscle, available_equipment, user_limitations, category="compound"):
    """Helper to pick a suitable exercise matching muscle, equipment, and injury limitations."""
    ensure_starter_exercises()
    
    qs = Exercise.objects.filter(primary_muscle=muscle)
    
    # Filter equipment if user has specific constraints
    if available_equipment and len(available_equipment) > 0 and 'all' not in available_equipment:
        qs = qs.filter(equipment__in=available_equipment) or Exercise.objects.filter(primary_muscle=muscle)

    # Filter out injuries/contraindications
    limitation_keywords = [lim.strip().lower() for lim in user_limitations.replace(',', ' ').split() if len(lim) > 3]
    for ex in qs:
        is_safe = True
        for contra in ex.contraindicated_for:
            if any(contra in kw for kw in limitation_keywords):
                is_safe = False
                break
        if is_safe:
            return ex

    # Fallback to any exercise for that muscle
    fallback = Exercise.objects.filter(primary_muscle=muscle).first()
    return fallback

def generate_personalized_workout_plan(user):
    """
    Intelligently generates a weekly workout split customized for the user's
    training days, experience, equipment, fitness goal, and injury restrictions.
    """
    ensure_starter_exercises()

    # Load profiles
    training_profile = getattr(user, 'training_profile', None)
    days_count = training_profile.available_days if training_profile else 4
    experience = training_profile.experience if training_profile else 'intermediate'
    duration = training_profile.workout_duration if training_profile else 60
    equipment = training_profile.equipment if training_profile else []
    limitations = training_profile.injuries_limitations if training_profile else ""
    
    active_goal = user.goals.filter(is_active=True).first()
    goal_type = active_goal.goal_type if active_goal else 'recomposition'

    # Rep & Set Prescriptions based on Goal & Experience
    if goal_type == 'bulk':
        compound_reps = "6-8"
        compound_sets = 4 if experience == 'advanced' else 3
        iso_reps = "8-12"
        iso_sets = 3
        rest_compound = 120
    elif goal_type == 'cut':
        compound_reps = "6-10"
        compound_sets = 3
        iso_reps = "10-15"
        iso_sets = 3
        rest_compound = 90
    else:  # recomposition / maintain
        compound_reps = "8-12"
        compound_sets = 3
        iso_reps = "10-12"
        iso_sets = 3
        rest_compound = 90

    # Determine Split Structure
    if days_count <= 2:
        split_name = "Full Body A / B Split"
        day_templates = [
            {"name": "Full Body A - Foundation", "focus": "Quads, Chest, Back, Shoulders", "muscles": ["Quads", "Chest", "Back", "Shoulders", "Core"]},
            {"name": "Full Body B - Posterior & Arms", "focus": "Hamstrings, Back, Chest, Arms", "muscles": ["Hamstrings", "Back", "Chest", "Biceps", "Triceps"]},
        ]
    elif days_count == 3:
        split_name = "3-Day Full Body Frequency Split"
        day_templates = [
            {"name": "Day 1 - Push & Quad Dominant", "focus": "Quads, Chest, Triceps", "muscles": ["Quads", "Chest", "Shoulders", "Triceps"]},
            {"name": "Day 2 - Pull & Posterior Dominant", "focus": "Hamstrings, Back, Biceps", "muscles": ["Hamstrings", "Back", "Biceps", "Core"]},
            {"name": "Day 3 - Full Body Hypertrophy", "focus": "Full Body Compound", "muscles": ["Chest", "Back", "Quads", "Shoulders", "Arms"]},
        ]
    elif days_count == 4:
        split_name = "4-Day Upper / Lower Division"
        day_templates = [
            {"name": "Upper Body Strength A", "focus": "Chest, Upper Back, Shoulders", "muscles": ["Chest", "Back", "Shoulders", "Triceps"]},
            {"name": "Lower Body Strength A", "focus": "Quads, Hamstrings, Calves", "muscles": ["Quads", "Hamstrings", "Glutes", "Calves"]},
            {"name": "Upper Body Hypertrophy B", "focus": "Back Lats, Incline Chest, Arms", "muscles": ["Back", "Chest", "Shoulders", "Biceps"]},
            {"name": "Lower Body Hypertrophy B", "focus": "Hamstrings, Quads, Core", "muscles": ["Hamstrings", "Quads", "Glutes", "Core"]},
        ]
    elif days_count == 5:
        split_name = "5-Day Upper / Lower / Push / Pull / Legs"
        day_templates = [
            {"name": "Upper Body Power", "focus": "Chest, Back, Delts", "muscles": ["Chest", "Back", "Shoulders"]},
            {"name": "Lower Body Power", "focus": "Quads, Hamstrings", "muscles": ["Quads", "Hamstrings", "Core"]},
            {"name": "Push Hypertrophy", "focus": "Chest, Shoulders, Triceps", "muscles": ["Chest", "Shoulders", "Triceps"]},
            {"name": "Pull Hypertrophy", "focus": "Back, Rear Delts, Biceps", "muscles": ["Back", "Biceps", "Core"]},
            {"name": "Legs Hypertrophy", "focus": "Quads, Hamstrings, Calves", "muscles": ["Quads", "Hamstrings", "Glutes", "Calves"]},
        ]
    else:  # 6 days
        split_name = "6-Day Push / Pull / Legs (PPL x2)"
        day_templates = [
            {"name": "Push A (Chest Dominant)", "focus": "Chest, Shoulders, Triceps", "muscles": ["Chest", "Shoulders", "Triceps"]},
            {"name": "Pull A (Lat & Back Focus)", "focus": "Back, Rear Delts, Biceps", "muscles": ["Back", "Biceps", "Core"]},
            {"name": "Legs A (Quad Dominant)", "focus": "Quads, Calves, Core", "muscles": ["Quads", "Glutes", "Calves"]},
            {"name": "Push B (Shoulder Dominant)", "focus": "Shoulders, Chest, Triceps", "muscles": ["Shoulders", "Chest", "Triceps"]},
            {"name": "Pull B (Thickness & Arms)", "focus": "Back, Biceps", "muscles": ["Back", "Biceps", "Core"]},
            {"name": "Legs B (Hamstring & Glute Focus)", "focus": "Hamstrings, Glutes", "muscles": ["Hamstrings", "Quads", "Calves"]},
        ]

    # Deactivate older plans
    WorkoutPlan.objects.filter(user=user, is_active=True).update(is_active=False)

    # Create new plan
    plan = WorkoutPlan.objects.create(
        user=user,
        name=f"Forge AI {split_name}",
        goal=goal_type,
        split_type=split_name,
        is_active=True
    )

    # Populate days and exercises
    for day_idx, tpl in enumerate(day_templates, start=1):
        day = WorkoutDay.objects.create(
            plan=plan,
            day_number=day_idx,
            day_name=tpl["name"],
            target_focus=tpl["focus"],
            estimated_duration_minutes=duration
        )

        order = 1
        for muscle in tpl["muscles"]:
            exercise = select_exercise(muscle, equipment, limitations)
            if exercise:
                is_compound = (exercise.category == 'compound')
                WorkoutExercise.objects.create(
                    workout_day=day,
                    exercise=exercise,
                    order=order,
                    sets=compound_sets if is_compound else iso_sets,
                    rep_range=compound_reps if is_compound else iso_reps,
                    rest_seconds=rest_compound if is_compound else 60,
                    target_rpe=8.5 if is_compound else 8.0,
                    notes=f"Focus on strict form and controlled eccentric on {exercise.name}."
                )
                order += 1

    return plan

def check_progressive_overload_recommendation(user, exercise):
    """
    Examines previous logged sets for an exercise to check if progressive
    overload (weight increase) should be recommended.
    """
    recent_sets = WorkoutSet.objects.filter(
        session__user=user,
        workout_exercise__exercise=exercise,
        is_completed=True
    ).order_by('-session__completed_at')[:6]

    if not recent_sets or len(recent_sets) < 3:
        return {
            "eligible": False,
            "message": "Continue building volume at your current working weight to establish a solid movement pattern."
        }

    # If all recent sets hit high reps with solid execution
    all_high_reps = all(s.reps_completed >= 10 for s in recent_sets[:3])
    avg_weight = sum(s.weight_kg for s in recent_sets[:3]) / 3.0

    if all_high_reps and avg_weight > 0:
        recommended_increase = 2.5 if avg_weight < 60 else 5.0
        return {
            "eligible": True,
            "current_weight": avg_weight,
            "recommended_weight": round(avg_weight + recommended_increase, 1),
            "message": f"Overload Alert: You consistently completed sets with high reps! Suggest progressing from {avg_weight}kg to {round(avg_weight + recommended_increase, 1)}kg next session."
        }

    return {
        "eligible": False,
        "message": "Current intensity is calibrated. Aim to add 1 more rep across working sets before bumping weight."
    }
