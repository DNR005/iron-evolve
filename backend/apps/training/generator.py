from .models import Exercise, WorkoutPlan, WorkoutDay, WorkoutExercise, WorkoutSet

STARTER_EXERCISES = [
    # Chest
    {"name": "Barbell Bench Press", "category": "compound", "primary_muscle": "Chest", "secondary_muscles": ["Triceps", "Anterior Deltoid"], "equipment": "barbell", "difficulty": "intermediate", "contraindicated_for": ["shoulder"]},
    {"name": "Incline Dumbbell Press", "category": "compound", "primary_muscle": "Chest", "secondary_muscles": ["Triceps", "Upper Chest"], "equipment": "dumbbell", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Incline Barbell Bench Press", "category": "compound", "primary_muscle": "Chest", "secondary_muscles": ["Triceps", "Upper Chest"], "equipment": "barbell", "difficulty": "intermediate", "contraindicated_for": []},
    {"name": "Cable Chest Fly", "category": "isolation", "primary_muscle": "Chest", "secondary_muscles": [], "equipment": "cable", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Push-Ups", "category": "bodyweight", "primary_muscle": "Chest", "secondary_muscles": ["Triceps", "Core"], "equipment": "bodyweight", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Dips (Chest Focus)", "category": "bodyweight", "primary_muscle": "Chest", "secondary_muscles": ["Triceps"], "equipment": "bodyweight", "difficulty": "intermediate", "contraindicated_for": ["shoulder"]},
    {"name": "Pec Deck Machine Fly", "category": "isolation", "primary_muscle": "Chest", "secondary_muscles": [], "equipment": "machine", "difficulty": "beginner", "contraindicated_for": []},
    
    # Back
    {"name": "Barbell Deadlift", "category": "compound", "primary_muscle": "Back", "secondary_muscles": ["Hamstrings", "Glutes", "Traps"], "equipment": "barbell", "difficulty": "advanced", "contraindicated_for": ["lower_back"]},
    {"name": "Lat Pulldown", "category": "compound", "primary_muscle": "Back", "secondary_muscles": ["Biceps"], "equipment": "cable", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Barbell Bent-Over Row", "category": "compound", "primary_muscle": "Back", "secondary_muscles": ["Biceps", "Posterior Deltoid"], "equipment": "barbell", "difficulty": "intermediate", "contraindicated_for": ["lower_back"]},
    {"name": "Chest Supported Dumbbell Row", "category": "compound", "primary_muscle": "Back", "secondary_muscles": ["Biceps", "Rhomboids"], "equipment": "dumbbell", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Seated Cable Row", "category": "compound", "primary_muscle": "Back", "secondary_muscles": ["Biceps"], "equipment": "cable", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Pull-Ups / Chin-Ups", "category": "bodyweight", "primary_muscle": "Back", "secondary_muscles": ["Biceps"], "equipment": "bodyweight", "difficulty": "intermediate", "contraindicated_for": ["shoulder"]},
    {"name": "T-Bar Row", "category": "compound", "primary_muscle": "Back", "secondary_muscles": ["Biceps", "Lats"], "equipment": "barbell", "difficulty": "intermediate", "contraindicated_for": ["lower_back"]},

    # Shoulders
    {"name": "Overhead Barbell Press", "category": "compound", "primary_muscle": "Shoulders", "secondary_muscles": ["Triceps", "Core"], "equipment": "barbell", "difficulty": "intermediate", "contraindicated_for": ["shoulder", "lower_back"]},
    {"name": "Seated Dumbbell Shoulder Press", "category": "compound", "primary_muscle": "Shoulders", "secondary_muscles": ["Triceps"], "equipment": "dumbbell", "difficulty": "beginner", "contraindicated_for": ["shoulder"]},
    {"name": "Dumbbell Lateral Raise", "category": "isolation", "primary_muscle": "Shoulders", "secondary_muscles": [], "equipment": "dumbbell", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Cable Lateral Raise", "category": "isolation", "primary_muscle": "Shoulders", "secondary_muscles": [], "equipment": "cable", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Face Pulls", "category": "isolation", "primary_muscle": "Shoulders", "secondary_muscles": ["Rear Delts", "Rotator Cuff"], "equipment": "cable", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Reverse Pec Deck Fly", "category": "isolation", "primary_muscle": "Shoulders", "secondary_muscles": ["Rear Delts"], "equipment": "machine", "difficulty": "beginner", "contraindicated_for": []},

    # Quads & Legs
    {"name": "Barbell Back Squat", "category": "compound", "primary_muscle": "Quads", "secondary_muscles": ["Glutes", "Lower Back"], "equipment": "barbell", "difficulty": "intermediate", "contraindicated_for": ["lower_back", "knee"]},
    {"name": "Goblet Squat", "category": "compound", "primary_muscle": "Quads", "secondary_muscles": ["Glutes", "Core"], "equipment": "dumbbell", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Leg Press", "category": "machine", "primary_muscle": "Quads", "secondary_muscles": ["Glutes"], "equipment": "machine", "difficulty": "beginner", "contraindicated_for": ["knee"]},
    {"name": "Bulgarian Split Squat", "category": "compound", "primary_muscle": "Quads", "secondary_muscles": ["Glutes", "Balance"], "equipment": "dumbbell", "difficulty": "intermediate", "contraindicated_for": ["knee"]},
    {"name": "Leg Extension", "category": "isolation", "primary_muscle": "Quads", "secondary_muscles": [], "equipment": "machine", "difficulty": "beginner", "contraindicated_for": ["knee"]},
    {"name": "Hack Squat", "category": "machine", "primary_muscle": "Quads", "secondary_muscles": ["Glutes"], "equipment": "machine", "difficulty": "intermediate", "contraindicated_for": ["knee"]},

    # Hamstrings & Glutes
    {"name": "Romanian Deadlift (RDL)", "category": "compound", "primary_muscle": "Hamstrings", "secondary_muscles": ["Glutes", "Erectors"], "equipment": "barbell", "difficulty": "intermediate", "contraindicated_for": ["lower_back"]},
    {"name": "Dumbbell Romanian Deadlift", "category": "compound", "primary_muscle": "Hamstrings", "secondary_muscles": ["Glutes"], "equipment": "dumbbell", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Lying or Seated Leg Curl", "category": "isolation", "primary_muscle": "Hamstrings", "secondary_muscles": [], "equipment": "machine", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Barbell Hip Thrust", "category": "compound", "primary_muscle": "Glutes", "secondary_muscles": ["Hamstrings"], "equipment": "barbell", "difficulty": "intermediate", "contraindicated_for": []},

    # Biceps & Triceps
    {"name": "Barbell Bicep Curl", "category": "isolation", "primary_muscle": "Biceps", "secondary_muscles": [], "equipment": "barbell", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Incline Dumbbell Curl", "category": "isolation", "primary_muscle": "Biceps", "secondary_muscles": [], "equipment": "dumbbell", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Hammer Curls", "category": "isolation", "primary_muscle": "Biceps", "secondary_muscles": ["Brachialis"], "equipment": "dumbbell", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Preacher Curl", "category": "isolation", "primary_muscle": "Biceps", "secondary_muscles": [], "equipment": "machine", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Triceps Rope Pushdown", "category": "isolation", "primary_muscle": "Triceps", "secondary_muscles": [], "equipment": "cable", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Skull Crushers", "category": "isolation", "primary_muscle": "Triceps", "secondary_muscles": [], "equipment": "barbell", "difficulty": "intermediate", "contraindicated_for": ["elbow"]},
    {"name": "Overhead Tricep Extension", "category": "isolation", "primary_muscle": "Triceps", "secondary_muscles": [], "equipment": "dumbbell", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Close-Grip Bench Press", "category": "compound", "primary_muscle": "Triceps", "secondary_muscles": ["Chest"], "equipment": "barbell", "difficulty": "intermediate", "contraindicated_for": []},

    # Core & Calves
    {"name": "Hanging Leg Raises", "category": "isolation", "primary_muscle": "Core", "secondary_muscles": ["Hip Flexors"], "equipment": "bodyweight", "difficulty": "intermediate", "contraindicated_for": ["lower_back"]},
    {"name": "Cable Woodchoppers", "category": "isolation", "primary_muscle": "Core", "secondary_muscles": ["Obliques"], "equipment": "cable", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Standing Calf Raise", "category": "isolation", "primary_muscle": "Calves", "secondary_muscles": [], "equipment": "machine", "difficulty": "beginner", "contraindicated_for": []},
    {"name": "Seated Calf Raise", "category": "isolation", "primary_muscle": "Calves", "secondary_muscles": [], "equipment": "machine", "difficulty": "beginner", "contraindicated_for": []},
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
                "instructions": f"Execute {item['name']} with strict control and full range of motion."
            }
        )

def select_exercise_for_week(muscle, week=1, equipment=None, limitations="", index_offset=0):
    """Picks an exercise for the muscle rotated by week number and offset to prevent plateaus."""
    ensure_starter_exercises()
    qs = Exercise.objects.filter(primary_muscle__iexact=muscle)
    
    if equipment and len(equipment) > 0 and 'all' not in equipment:
        filtered = qs.filter(equipment__in=equipment)
        if filtered.exists():
            qs = filtered

    # Filter limitations
    lim_words = [w.strip().lower() for w in limitations.replace(',', ' ').split() if len(w) > 3]
    safe_list = []
    for ex in qs:
        safe = True
        for contra in ex.contraindicated_for:
            if any(contra in w for w in lim_words):
                safe = False
                break
        if safe:
            safe_list.append(ex)

    if not safe_list:
        safe_list = list(Exercise.objects.filter(primary_muscle__iexact=muscle))
    
    if not safe_list:
        safe_list = list(Exercise.objects.all())

    # Rotate exercise based on week_number and index_offset
    idx = (week - 1 + index_offset) % len(safe_list)
    return safe_list[idx]

def get_split_templates(split_type='ppl'):
    """
    Returns 6 scheduled workout days + 1 rest day for:
    1) 'ppl': Push / Pull / Legs
    2) 'double_muscle': Two Muscles Per Day
    3) 'single_muscle': Single Muscle Per Day (Bro Split)
    """
    if split_type == 'double_muscle':
        return [
            {"name": "Chest & Triceps", "focus": "Chest, Triceps", "muscles": ["Chest", "Triceps", "Chest", "Triceps"]},
            {"name": "Back & Biceps", "focus": "Back, Biceps", "muscles": ["Back", "Biceps", "Back", "Biceps"]},
            {"name": "Shoulders & Abs", "focus": "Shoulders, Core", "muscles": ["Shoulders", "Shoulders", "Core", "Core"]},
            {"name": "Quads & Calves", "focus": "Quads, Calves", "muscles": ["Quads", "Quads", "Calves", "Calves"]},
            {"name": "Chest & Back (Antagonist)", "focus": "Chest, Back", "muscles": ["Chest", "Back", "Chest", "Back"]},
            {"name": "Hamstrings & Arms", "focus": "Hamstrings, Biceps, Triceps", "muscles": ["Hamstrings", "Hamstrings", "Biceps", "Triceps"]},
            {"name": "Rest & Mobility", "focus": "Active Recovery", "muscles": [], "is_rest": True},
        ]
    elif split_type == 'single_muscle':
        return [
            {"name": "Chest Focus Day", "focus": "Chest Hypertrophy", "muscles": ["Chest", "Chest", "Chest", "Triceps"]},
            {"name": "Back Focus Day", "focus": "Lats & Upper Back", "muscles": ["Back", "Back", "Back", "Biceps"]},
            {"name": "Shoulders Focus Day", "focus": "Deltoids (Front, Side, Rear)", "muscles": ["Shoulders", "Shoulders", "Shoulders", "Core"]},
            {"name": "Arm Dominance Day", "focus": "Biceps & Triceps", "muscles": ["Biceps", "Triceps", "Biceps", "Triceps"]},
            {"name": "Leg Annihilation Day", "focus": "Quads, Hamstrings & Glutes", "muscles": ["Quads", "Hamstrings", "Quads", "Calves"]},
            {"name": "Core, Calves & Conditioning", "focus": "Core, Calves", "muscles": ["Core", "Calves", "Core", "Calves"]},
            {"name": "Rest & Recovery", "focus": "Active Recovery", "muscles": [], "is_rest": True},
        ]
    else:  # 'ppl' default
        return [
            {"name": "Push A (Chest Dominant)", "focus": "Chest, Shoulders, Triceps", "muscles": ["Chest", "Chest", "Shoulders", "Triceps"]},
            {"name": "Pull A (Lat Dominant)", "focus": "Back, Biceps, Rear Delts", "muscles": ["Back", "Back", "Shoulders", "Biceps"]},
            {"name": "Legs A (Quad Dominant)", "focus": "Quads, Calves, Core", "muscles": ["Quads", "Quads", "Calves", "Core"]},
            {"name": "Push B (Shoulder Dominant)", "focus": "Shoulders, Upper Chest, Triceps", "muscles": ["Shoulders", "Chest", "Shoulders", "Triceps"]},
            {"name": "Pull B (Thickness & Biceps)", "focus": "Back, Biceps", "muscles": ["Back", "Back", "Biceps", "Biceps"]},
            {"name": "Legs B (Hamstring Dominant)", "focus": "Hamstrings, Glutes, Calves", "muscles": ["Hamstrings", "Hamstrings", "Quads", "Calves"]},
            {"name": "Rest & Restoration", "focus": "Active Recovery", "muscles": [], "is_rest": True},
        ]

def generate_personalized_workout_plan(user, split_type='ppl', week_number=1):
    """
    Builds a 6-day scheduled workout plan with progressive week variations.
    """
    ensure_starter_exercises()

    tp = getattr(user, 'training_profile', None)
    if tp and hasattr(tp, 'split_type') and tp.split_type:
        split_type = tp.split_type
    
    equipment = tp.equipment if tp else []
    limitations = tp.injuries_limitations if tp else ""
    duration = tp.workout_duration if tp else 60

    active_goal = user.goals.filter(is_active=True).first()
    goal_type = active_goal.goal_type if active_goal else 'recomposition'

    # Set parameters according to week_number (1..4)
    # Week 1: 8-12 reps (Hypertrophy volume)
    # Week 2: 6-8 reps (Progressive overload intensity)
    # Week 3: 10-14 reps (Angle variation & isolation)
    # Week 4: 12-15 reps (Peak pump & burnout)
    if week_number == 2:
        compound_reps = "6-8"
        compound_sets = 4
        iso_reps = "8-10"
        iso_sets = 3
    elif week_number == 3:
        compound_reps = "10-12"
        compound_sets = 3
        iso_reps = "12-14"
        iso_sets = 3
    elif week_number == 4:
        compound_reps = "8-12"
        compound_sets = 4
        iso_reps = "12-15"
        iso_sets = 4
    else: # week 1
        compound_reps = "8-12"
        compound_sets = 3
        iso_reps = "10-12"
        iso_sets = 3

    split_titles = {
        'ppl': "6-Day Push / Pull / Legs",
        'double_muscle': "6-Day Double Muscle Split",
        'single_muscle': "6-Day Single Muscle Split"
    }
    split_title = split_titles.get(split_type, "6-Day Push / Pull / Legs")

    # Deactivate older plans
    WorkoutPlan.objects.filter(user=user, is_active=True).update(is_active=False)

    plan = WorkoutPlan.objects.create(
        user=user,
        name=f"{split_title} (Week {week_number})",
        goal=goal_type,
        split_type=split_type,
        week_number=week_number,
        is_active=True
    )

    day_templates = get_split_templates(split_type)

    for day_idx, tpl in enumerate(day_templates, start=1):
        day = WorkoutDay.objects.create(
            plan=plan,
            day_number=day_idx,
            day_name=tpl["name"],
            target_focus=tpl["focus"],
            estimated_duration_minutes=duration
        )

        order = 1
        muscle_counts = {}
        for muscle in tpl["muscles"]:
            count = muscle_counts.get(muscle, 0)
            exercise = select_exercise_for_week(
                muscle=muscle,
                week=week_number,
                equipment=equipment,
                limitations=limitations,
                index_offset=count
            )
            muscle_counts[muscle] = count + 1
            if exercise:
                is_compound = (exercise.category == 'compound')
                WorkoutExercise.objects.create(
                    workout_day=day,
                    exercise=exercise,
                    order=order,
                    sets=compound_sets if is_compound else iso_sets,
                    rep_range=compound_reps if is_compound else iso_reps,
                    rest_seconds=90 if is_compound else 60,
                    target_rpe=8.5 if is_compound else 8.0,
                    notes=f"Week {week_number}: Focus on mind-muscle connection and controlled tempo."
                )
                order += 1

    return plan

def check_progressive_overload_recommendation(user, exercise):
    recent_sets = WorkoutSet.objects.filter(
        session__user=user,
        workout_exercise__exercise=exercise,
        is_completed=True
    ).order_by('-session__completed_at')[:6]

    if not recent_sets or len(recent_sets) < 3:
        return {
            "eligible": False,
            "message": "Maintain working weight until solid form is locked in."
        }

    all_high_reps = all(s.reps_completed >= 10 for s in recent_sets[:3])
    avg_weight = sum(s.weight_kg for s in recent_sets[:3]) / 3.0

    if all_high_reps and avg_weight > 0:
        increase = 2.5 if avg_weight < 60 else 5.0
        return {
            "eligible": True,
            "current_weight": avg_weight,
            "recommended_weight": round(avg_weight + increase, 1),
            "message": f"Progressive Overload Alert: Add {increase}kg to your working weight next session."
        }

    return {
        "eligible": False,
        "message": "Intensity optimal. Aim for +1 rep before increasing weight."
    }
