def generate_body_intelligence_report(measurement, sex='male'):
    """
    Generate an evidence-based Body Intelligence Report based on confirmed InBody data.
    Distinguishes measured values from objective physiological analysis.
    """
    try:
        weight = float(measurement.get('weight') or 70)
    except (ValueError, TypeError):
        weight = 70.0

    try:
        height = float(measurement.get('height') or 175)
    except (ValueError, TypeError):
        height = 175.0

    try:
        smm = float(measurement.get('skeletal_muscle_mass') or 30)
    except (ValueError, TypeError):
        smm = 30.0

    try:
        bfm = float(measurement.get('body_fat_mass') or 15)
    except (ValueError, TypeError):
        bfm = 15.0

    try:
        pbf = float(measurement.get('percent_body_fat') or 20)
    except (ValueError, TypeError):
        pbf = 20.0

    try:
        bmi = float(measurement.get('bmi') or 22.8)
    except (ValueError, TypeError):
        bmi = 22.8

    try:
        vfl = float(measurement.get('visceral_fat_level') or 5)
    except (ValueError, TypeError):
        vfl = 5.0

    try:
        bmr = float(measurement.get('basal_metabolic_rate') or 1600)
    except (ValueError, TypeError):
        bmr = 1600.0
    
    # 1. Muscle mass ratio
    smm_ratio = (smm / weight) * 100 if weight > 0 else 40
    if sex.lower() == 'female':
        muscle_rating = "Excellent" if smm_ratio > 36 else "Good" if smm_ratio > 30 else "Moderate" if smm_ratio > 25 else "Low"
        fat_rating = "Athletic (<18%)" if pbf < 18 else "Healthy Fitness (18-24%)" if pbf <= 24 else "Average (25-31%)" if pbf <= 31 else "High Fat (>31%)"
    else:
        muscle_rating = "High / Athletic" if smm_ratio > 45 else "Good / Trained" if smm_ratio > 40 else "Moderate" if smm_ratio > 35 else "Below Average"
        fat_rating = "Athletic (<12%)" if pbf < 12 else "Fitness (12-16%)" if pbf <= 16 else "Healthy Average (17-22%)" if pbf <= 22 else "Overweight (>22%)"

    # 2. Composition Category
    if pbf > (28 if sex == 'female' else 22):
        if smm_ratio < (30 if sex == 'female' else 38):
            category = "Under-muscled with Excess Fat (Recomposition Candidate)"
            suggested_strategy = "Body Recomposition or Moderate Deficit: High protein resistance training with moderate calorie control."
            suggested_goal = "recomposition"
        else:
            category = "Solid Muscle Base with Excess Fat (Cutting Candidate)"
            suggested_strategy = "Gradual Cut: 400-500 kcal deficit to reveal established muscle while preserving strength."
            suggested_goal = "cut"
    elif pbf < (18 if sex == 'female' else 12):
        category = "Lean / Athletic (Clean Bulk or Maintenance Candidate)"
        suggested_strategy = "Hypertrophy Surplus: Moderate +250-350 kcal surplus to maximize muscle growth with minimal fat gain."
        suggested_goal = "bulk"
    else:
        category = "Healthy Balanced Composition"
        suggested_strategy = "Strength Progression & Hypertrophy: Progressive overload with maintenance or micro-surplus."
        suggested_goal = "maintain" if smm_ratio > 42 else "recomposition"

    # 3. Strengths
    strengths = []
    if smm_ratio > (32 if sex == 'female' else 40):
        strengths.append(f"Strong skeletal muscle foundation ({smm} kg, {round(smm_ratio, 1)}% of body mass).")
    if pbf < (24 if sex == 'female' else 17):
        strengths.append(f"Healthy, controlled body fat percentage ({pbf}%).")
    if vfl <= 7:
        strengths.append(f"Optimal visceral fat level (Level {vfl}), indicating low central metabolic risk.")
    if not strengths:
        strengths.append("Fresh canvas ready for rapid beginner neuromuscular and hypertrophy adaptations.")

    # 4. Areas to Focus On
    focus_areas = []
    if vfl > 8:
        focus_areas.append(f"Visceral fat is elevated at Level {vfl}. Prioritize whole foods, fiber, and cardiovascular conditioning.")
    if pbf > (28 if sex == 'female' else 22):
        focus_areas.append("Body fat percentage offers an opportunity for increased insulin sensitivity and joint relief via fat loss.")
    if smm_ratio < (30 if sex == 'female' else 38):
        focus_areas.append("Skeletal muscle mass has substantial headroom for growth via progressive resistance training.")
    if not focus_areas:
        focus_areas.append("Refine weak points through targeted segmental isolation and progressive overload.")

    # 5. Segmental balance notes
    segmental_lean = measurement.get('segmental_lean', {})
    segmental_notes = "Segmental balance within normal symmetrical parameters."
    if segmental_lean:
        ra = segmental_lean.get('right_arm', 0)
        la = segmental_lean.get('left_arm', 0)
        if ra and la and abs(ra - la) > 0.5:
            segmental_notes = f"Mild upper limb asymmetry detected: Right Arm ({ra}kg) vs Left Arm ({la}kg). Incorporate unilateral exercises."

    return {
        "overview": category,
        "muscle_mass_analysis": {
            "smm_kg": smm,
            "smm_percentage": round(smm_ratio, 1),
            "rating": muscle_rating
        },
        "fat_mass_analysis": {
            "bfm_kg": bfm,
            "pbf_percentage": pbf,
            "rating": fat_rating,
            "visceral_level": vfl
        },
        "strengths": strengths,
        "focus_areas": focus_areas,
        "segmental_notes": segmental_notes,
        "suggested_goal": suggested_goal,
        "suggested_strategy": suggested_strategy,
        "bmr_analysis": f"Estimated Basal Metabolic Rate is ~{bmr} kcal/day before physical activity expenditure."
    }
