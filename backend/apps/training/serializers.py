from rest_framework import serializers
from .models import (
    TrainingProfile, Exercise, WorkoutPlan,
    WorkoutDay, WorkoutExercise, WorkoutSession,
    WorkoutSet, PersonalRecord
)

class TrainingProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = TrainingProfile
        fields = '__all__'
        read_only_fields = ('id', 'user', 'updated_at')

class ExerciseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Exercise
        fields = '__all__'

class WorkoutExerciseSerializer(serializers.ModelSerializer):
    exercise = ExerciseSerializer(read_only=True)
    exercise_id = serializers.PrimaryKeyRelatedField(
        queryset=Exercise.objects.all(), source='exercise', write_only=True
    )

    class Meta:
        model = WorkoutExercise
        fields = '__all__'

class WorkoutDaySerializer(serializers.ModelSerializer):
    exercises = WorkoutExerciseSerializer(many=True, read_only=True)

    class Meta:
        model = WorkoutDay
        fields = '__all__'

class WorkoutPlanSerializer(serializers.ModelSerializer):
    days = WorkoutDaySerializer(many=True, read_only=True)

    class Meta:
        model = WorkoutPlan
        fields = '__all__'
        read_only_fields = ('id', 'user', 'created_at')

class WorkoutSetSerializer(serializers.ModelSerializer):
    exercise_name = serializers.CharField(source='workout_exercise.exercise.name', read_only=True)

    class Meta:
        model = WorkoutSet
        fields = '__all__'

class WorkoutSessionSerializer(serializers.ModelSerializer):
    sets = WorkoutSetSerializer(many=True, read_only=True)
    day_name = serializers.CharField(source='workout_day.day_name', read_only=True)
    target_focus = serializers.CharField(source='workout_day.target_focus', read_only=True)
    duration_minutes = serializers.SerializerMethodField()
    total_volume_kg = serializers.SerializerMethodField()
    date_formatted = serializers.SerializerMethodField()
    time_formatted = serializers.SerializerMethodField()
    sets_count = serializers.SerializerMethodField()

    class Meta:
        model = WorkoutSession
        fields = '__all__'
        read_only_fields = ('id', 'user', 'started_at')

    def get_duration_minutes(self, obj):
        if obj.completed_at and obj.started_at:
            delta = obj.completed_at - obj.started_at
            return max(1, int(delta.total_seconds() // 60))
        return 0

    def get_total_volume_kg(self, obj):
        return round(sum(s.weight_kg * s.reps_completed for s in obj.sets.all()), 1)

    def get_date_formatted(self, obj):
        if obj.completed_at:
            return obj.completed_at.strftime("%A, %d %b %Y")
        elif obj.started_at:
            return obj.started_at.strftime("%A, %d %b %Y")
        return ""

    def get_time_formatted(self, obj):
        target = obj.completed_at or obj.started_at
        return target.strftime("%I:%M %p") if target else ""

    def get_sets_count(self, obj):
        return obj.sets.count()

class PersonalRecordSerializer(serializers.ModelSerializer):
    exercise_name = serializers.CharField(source='exercise.name', read_only=True)

    class Meta:
        model = PersonalRecord
        fields = '__all__'
        read_only_fields = ('id', 'user', 'date_achieved')
