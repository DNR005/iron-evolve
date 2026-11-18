from rest_framework import serializers
from .models import ProgressMeasurement

class ProgressMeasurementSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProgressMeasurement
        fields = '__all__'
        read_only_fields = ('id', 'user', 'created_at')
