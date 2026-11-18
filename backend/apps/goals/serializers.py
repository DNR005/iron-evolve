from rest_framework import serializers
from .models import FitnessGoal

class FitnessGoalSerializer(serializers.ModelSerializer):
    class Meta:
        model = FitnessGoal
        fields = '__all__'
        read_only_fields = ('id', 'user', 'created_at', 'updated_at')
