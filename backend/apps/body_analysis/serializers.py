from rest_framework import serializers
from .models import InBodyReport, BodyCompositionMeasurement

class BodyCompositionMeasurementSerializer(serializers.ModelSerializer):
    class Meta:
        model = BodyCompositionMeasurement
        fields = '__all__'
        read_only_fields = ('id', 'user', 'created_at')

class InBodyReportSerializer(serializers.ModelSerializer):
    measurement = BodyCompositionMeasurementSerializer(read_only=True)

    class Meta:
        model = InBodyReport
        fields = ('id', 'file', 'scan_date', 'confirmed', 'ai_report', 'measurement', 'created_at')
        read_only_fields = ('id', 'created_at')
