from django.db import models
from django.contrib.auth.models import User

class InBodyReport(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='inbody_reports')
    file = models.FileField(upload_to='inbody_reports/', null=True, blank=True)
    scan_date = models.DateField()
    raw_text = models.TextField(blank=True)
    confirmed = models.BooleanField(default=False)
    ai_report = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-scan_date', '-created_at']

    def __str__(self):
        return f"InBody Scan for {self.user.username} on {self.scan_date}"

class BodyCompositionMeasurement(models.Model):
    report = models.OneToOneField(
        InBodyReport,
        on_delete=models.CASCADE,
        related_name='measurement',
        null=True,
        blank=True
    )
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='body_measurements')
    height = models.FloatField(help_text="Height in cm")
    weight = models.FloatField(help_text="Weight in kg")
    bmi = models.FloatField(help_text="Body Mass Index")
    skeletal_muscle_mass = models.FloatField(help_text="SMM in kg")
    body_fat_mass = models.FloatField(help_text="BFM in kg")
    percent_body_fat = models.FloatField(help_text="PBF in %")
    visceral_fat_level = models.IntegerField(default=5, help_text="Level 1-20")
    total_body_water = models.FloatField(null=True, blank=True, help_text="TBW in liters")
    basal_metabolic_rate = models.IntegerField(null=True, blank=True, help_text="BMR in kcal")
    inbody_score = models.IntegerField(null=True, blank=True, help_text="Score out of 100")
    
    # Segmental Analysis stored as structured JSON
    segmental_lean = models.JSONField(
        default=dict,
        blank=True,
        help_text="Right Arm, Left Arm, Trunk, Right Leg, Left Leg (kg)"
    )
    segmental_fat = models.JSONField(
        default=dict,
        blank=True,
        help_text="Right Arm, Left Arm, Trunk, Right Leg, Left Leg (kg)"
    )
    
    recorded_at = models.DateField(help_text="Measurement date")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-recorded_at']

    def __str__(self):
        return f"{self.user.username} - {self.weight}kg, {self.percent_body_fat}% PBF ({self.recorded_at})"
