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

    class Meta:
        model = WorkoutSession
        fields = '__all__'
        read_only_fields = ('id', 'user', 'started_at')

class PersonalRecordSerializer(serializers.ModelSerializer):
    exercise_name = serializers.CharField(source='exercise.name', read_only=True)

    class Meta:
        model = PersonalRecord
        fields = '__all__'
        read_only_fields = ('id', 'user', 'date_achieved')
