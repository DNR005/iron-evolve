from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone

class TrainingProfile(models.Model):
    EXPERIENCE_CHOICES = [
        ('beginner', 'Beginner (<1 year structured lifting)'),
        ('intermediate', 'Intermediate (1-3 years progressive overload)'),
        ('advanced', 'Advanced (3+ years serious strength/hypertrophy)'),
    ]

    LOCATION_CHOICES = [
        ('commercial_gym', 'Commercial Gym (Full Equipment)'),
        ('home_gym', 'Home Gym (Free weights / Basic)'),
        ('both', 'Both (Flexible Gym + Home)'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='training_profile')
    experience = models.CharField(max_length=20, choices=EXPERIENCE_CHOICES, default='intermediate')
    available_days = models.IntegerField(default=4, help_text="2 to 6 days per week")
    preferred_days = models.JSONField(default=list, help_text="e.g. ['Mon', 'Tue', 'Thu', 'Fri']")
    workout_duration = models.IntegerField(default=60, help_text="Target minutes: 30, 45, 60, 75, 90")
    training_location = models.CharField(max_length=20, choices=LOCATION_CHOICES, default='commercial_gym')
    equipment = models.JSONField(default=list, help_text="List of available equipment keys")
    exercise_likes = models.JSONField(default=list, blank=True)
    exercise_dislikes = models.JSONField(default=list, blank=True)
    injuries_limitations = models.TextField(blank=True, help_text="e.g. Lumbar disk bulge, rotator cuff tendinitis")
    rest_preferences = models.CharField(max_length=150, default="60-90s between hypertrophy sets; 2-3min on compounds")

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.username} Training Profile ({self.available_days} days/wk, {self.experience})"

class Exercise(models.Model):
    name = models.CharField(max_length=150, unique=True)
    category = models.CharField(max_length=50, choices=[
        ('compound', 'Compound'),
        ('isolation', 'Isolation'),
        ('machine', 'Machine'),
        ('cable', 'Cable'),
        ('bodyweight', 'Bodyweight'),
    ], default='compound')
    primary_muscle = models.CharField(max_length=50)
    secondary_muscles = models.JSONField(default=list, blank=True)
    equipment = models.CharField(max_length=50, default='barbell')
    instructions = models.TextField(blank=True)
    difficulty = models.CharField(max_length=20, default='intermediate')
    contraindicated_for = models.JSONField(default=list, blank=True, help_text="e.g. ['lower_back', 'shoulder']")

    def __str__(self):
        return f"{self.name} ({self.primary_muscle} - {self.equipment})"

class WorkoutPlan(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='workout_plans')
    name = models.CharField(max_length=150)
    goal = models.CharField(max_length=50, default='recomposition')
    split_type = models.CharField(max_length=100)
    week_number = models.IntegerField(default=1)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} for {self.user.username} (Active: {self.is_active})"

class WorkoutDay(models.Model):
    plan = models.ForeignKey(WorkoutPlan, on_delete=models.CASCADE, related_name='days')
    day_number = models.IntegerField(help_text="1 to 7")
    day_name = models.CharField(max_length=100, help_text="e.g. Upper Body Strength A")
    target_focus = models.CharField(max_length=150, help_text="e.g. Chest, Back, Shoulders")
    estimated_duration_minutes = models.IntegerField(default=60)

    class Meta:
        ordering = ['day_number']

    def __str__(self):
        return f"{self.plan.name} - Day {self.day_number}: {self.day_name}"

class WorkoutExercise(models.Model):
    workout_day = models.ForeignKey(WorkoutDay, on_delete=models.CASCADE, related_name='exercises')
    exercise = models.ForeignKey(Exercise, on_delete=models.CASCADE)
    order = models.IntegerField(default=1)
    sets = models.IntegerField(default=3)
    rep_range = models.CharField(max_length=30, default="8-12")
    rest_seconds = models.IntegerField(default=90)
    target_rpe = models.FloatField(default=8.0)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f"{self.order}. {self.exercise.name} ({self.sets} x {self.rep_range})"

class WorkoutSession(models.Model):
    STATUS_CHOICES = [
        ('NOT_STARTED', 'Not Started'),
        ('ACTIVE', 'Active'),
        ('PAUSED', 'Paused'),
        ('COMPLETED', 'Completed'),
        ('ABANDONED', 'Abandoned'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='workout_sessions')
    workout_day = models.ForeignKey(WorkoutDay, on_delete=models.CASCADE, related_name='sessions')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='ACTIVE', db_index=True)
    started_at = models.DateTimeField(auto_now_add=True)
    paused_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True)
    rating = models.IntegerField(null=True, blank=True, help_text="1 to 5 stars")
    is_completed = models.BooleanField(default=False)
    merged_from_day = models.ForeignKey(WorkoutDay, on_delete=models.SET_NULL, null=True, blank=True, related_name='merged_sessions')
    version = models.IntegerField(default=1)

    class Meta:
        ordering = ['-started_at']

    def __str__(self):
        return f"Session: {self.workout_day.day_name} [{self.status}] on {self.started_at.strftime('%Y-%m-%d')}"

class WorkoutSet(models.Model):
    session = models.ForeignKey(WorkoutSession, on_delete=models.CASCADE, related_name='sets')
    workout_exercise = models.ForeignKey(WorkoutExercise, on_delete=models.CASCADE)
    set_number = models.IntegerField(default=1)
    weight_kg = models.FloatField(default=0.0)
    reps_completed = models.IntegerField(default=0)
    rpe = models.FloatField(null=True, blank=True)
    is_completed = models.BooleanField(default=False)
    logged_at = models.DateTimeField(default=timezone.now)
    idempotency_key = models.CharField(max_length=64, null=True, blank=True, db_index=True)
    version = models.IntegerField(default=1)

    class Meta:
        ordering = ['set_number']

    @property
    def volume(self):
        return round(self.weight_kg * self.reps_completed, 1)

    def __str__(self):
        return f"Set {self.set_number}: {self.weight_kg}kg x {self.reps_completed} reps"

class PersonalRecord(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='personal_records')
    exercise = models.ForeignKey(Exercise, on_delete=models.CASCADE)
    weight_kg = models.FloatField()
    reps = models.IntegerField()
    estimated_1rm = models.FloatField(null=True, blank=True)
    date_achieved = models.DateField(auto_now_add=True)

    class Meta:
        ordering = ['-date_achieved']

    def __str__(self):
        return f"PR: {self.exercise.name} - {self.weight_kg}kg x {self.reps} reps"
