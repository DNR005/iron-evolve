from django.urls import path
from .views import (
    TrainingProfileView,
    WorkoutPlanView,
    WorkoutGenerateView,
    WorkoutDayDetailView,
    StartWorkoutSessionView,
    LogWorkoutSetView,
    CompleteWorkoutSessionView,
    ReplaceExerciseView,
    ExerciseListView,
    ProgressiveOverloadView,
    MissedWorkoutStatusView,
    ShiftScheduleView,
    WorkoutHistoryView
)

urlpatterns = [
    path('profile/', TrainingProfileView.as_view(), name='training_profile'),
    path('plan/', WorkoutPlanView.as_view(), name='workout_plan'),
    path('generate/', WorkoutGenerateView.as_view(), name='workout_generate'),
    path('workouts/<int:pk>/', WorkoutDayDetailView.as_view(), name='workout_day_detail'),
    path('session/start/', StartWorkoutSessionView.as_view(), name='start_session'),
    path('session/<int:pk>/log-set/', LogWorkoutSetView.as_view(), name='log_set'),
    path('session/<int:pk>/complete/', CompleteWorkoutSessionView.as_view(), name='complete_session'),
    path('history/', WorkoutHistoryView.as_view(), name='workout_history'),
    path('exercise/replace/', ReplaceExerciseView.as_view(), name='replace_exercise'),
    path('exercises/', ExerciseListView.as_view(), name='exercise_list'),
    path('progression/<int:exercise_id>/', ProgressiveOverloadView.as_view(), name='progression_check'),
    path('missed-status/', MissedWorkoutStatusView.as_view(), name='missed_status'),
    path('shift-schedule/', ShiftScheduleView.as_view(), name='shift_schedule'),
]
