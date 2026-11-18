from django.db import models
from django.contrib.auth.models import User

class FitnessGoal(models.Model):
    GOAL_CHOICES = [
        ('bulk', 'Bulk (Muscle & Size Growth)'),
        ('cut', 'Cut (Fat Loss & Definition)'),
        ('recomposition', 'Recomposition (Lose Fat & Build Muscle)'),
        ('maintain', 'Maintain (Performance & Bodyweight Retention)'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='goals')
    goal_type = models.CharField(max_length=20, choices=GOAL_CHOICES, default='recomposition')
    target_weight = models.FloatField(null=True, blank=True, help_text="Target weight in kg")
    target_body_fat = models.FloatField(null=True, blank=True, help_text="Target PBF in %")
    timeline_weeks = models.IntegerField(default=12, help_text="Estimated program duration in weeks")
    
    # Recommendation metadata
    system_recommended_goal = models.CharField(max_length=20, default='recomposition')
    recommendation_reason = models.TextField(blank=True)
    is_override = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.username} Goal: {self.goal_type} (Active: {self.is_active})"
