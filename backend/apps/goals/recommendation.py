def calculate_goal_recommendation(user):
    """
    Calculate an evidence-based fitness goal recommendation.
    Considers InBody measurements, profile weight/height, sex, and activity level.
    """
    # 1. Look for confirmed InBody measurement
    latest_measurement = user.body_measurements.order_by('-recorded_at').first()
    sex = 'male'
    weight = 75.0
    height = 175.0
    
    if hasattr(user, 'profile') and user.profile:
        sex = user.profile.sex or 'male'
        try:
            weight = float(user.profile.weight or 75.0)
        except (ValueError, TypeError):
            weight = 75.0
        try:
            height = float(user.profile.height or 175.0)
        except (ValueError, TypeError):
            height = 175.0

    pbf = None
    smm = None
    if latest_measurement:
        try:
            weight = float(latest_measurement.weight or weight)
            height = float(latest_measurement.height or height)
            pbf = float(latest_measurement.percent_body_fat) if latest_measurement.percent_body_fat is not None else None
            smm = float(latest_measurement.skeletal_muscle_mass) if latest_measurement.skeletal_muscle_mass is not None else None
        except (ValueError, TypeError):
            pass

    # If no InBody PBF, approximate from BMI
    bmi = weight / ((height / 100.0) ** 2) if height > 0 else 24.0
    if pbf is None:
        # Deurenberg formula approximation
        age = user.profile.age if (hasattr(user, 'profile') and user.profile.age) else 25
        sex_factor = 1 if sex == 'male' else 0
        pbf = (1.20 * bmi) + (0.23 * age) - (10.8 * sex_factor) - 5.4

    # Recommendation Decision Matrix
    cut_threshold = 22.0 if sex == 'male' else 28.0
    bulk_threshold = 13.0 if sex == 'male' else 20.0
    
    if pbf >= cut_threshold:
        recommended = 'cut'
        reason = (
            f"Based on your body composition ({round(pbf, 1)}% body fat), a focused Cut is recommended "
            f"to reduce adiposity, optimize hormone sensitivity, and improve cardiovascular efficiency before bulking."
        )
        target_weight = round(weight * (1 - (pbf - (15.0 if sex == 'male' else 22.0)) / 100.0), 1)
        target_pbf = 15.0 if sex == 'male' else 22.0
    elif pbf <= bulk_threshold:
        recommended = 'bulk'
        reason = (
            f"With a lean baseline of {round(pbf, 1)}% body fat, you have an optimal hormonal environment "
            f"for lean muscle hypertrophy. A controlled caloric surplus will accelerate strength and size gains."
        )
        target_weight = round(weight + 4.0, 1)
        target_pbf = round(pbf + 2.5, 1)
    else:
        recommended = 'recomposition'
        reason = (
            f"At {round(pbf, 1)}% body fat, you are in the ideal sweet spot for Body Recomposition: simultaneously "
            f"stimulating muscle protein synthesis while mobilizing stubborn fat stores through progressive overload."
        )
        target_weight = round(weight, 1)
        target_pbf = round(max(pbf - 3.0, 10.0 if sex == 'male' else 18.0), 1)

    return {
        'recommended_goal': recommended,
        'reason': reason,
        'current_weight': weight,
        'current_pbf': round(pbf, 1),
        'suggested_target_weight': target_weight,
        'suggested_target_pbf': target_pbf,
        'suggested_timeline_weeks': 12,
        'goal_options': [
            {
                'id': 'bulk',
                'name': 'Bulk',
                'title': 'Muscle & Mass Hypertrophy',
                'description': 'Caloric surplus designed to maximize muscle mass and absolute strength.',
                'ideal_for': 'Individuals below 14% (M) / 21% (F) body fat.'
            },
            {
                'id': 'cut',
                'name': 'Cut',
                'title': 'Fat Loss & Vascular Definition',
                'description': 'Targeted caloric deficit designed to shed body fat while strictly preserving lean tissue.',
                'ideal_for': 'Individuals above 20% (M) / 28% (F) body fat.'
            },
            {
                'id': 'recomposition',
                'name': 'Recomposition',
                'title': 'Simultaneous Fat Loss & Muscle Gain',
                'description': 'Calorie maintenance with high protein and progressive overload to reshape body composition.',
                'ideal_for': 'Beginners, returners, or those at moderate body fat levels.'
            },
            {
                'id': 'maintain',
                'name': 'Maintain',
                'title': 'Athletic Performance & Longevity',
                'description': 'Dial in energy balance to support intense training, athletic performance, and metabolic recovery.',
                'ideal_for': 'Satisfied with current bodyweight and prioritizing strength or endurance.'
            }
        ]
    }
