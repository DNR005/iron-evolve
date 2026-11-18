from django.urls import path
from .views import GoalDetailView, GoalRecommendView, GoalSelectView

urlpatterns = [
    path('', GoalDetailView.as_view(), name='goal_detail'),
    path('recommend/', GoalRecommendView.as_view(), name='goal_recommend'),
    path('select/', GoalSelectView.as_view(), name='goal_select'),
]
