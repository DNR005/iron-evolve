import logging
from django.utils import timezone
from apps.training.models import PersonalRecord, WorkoutSet, WorkoutSession
from .publishers import EventPublisher
from .events import (
    EVENT_ANALYTICS_PR_ACHIEVED,
    EVENT_ANALYTICS_VOLUME_UPDATED,
    EVENT_ANALYTICS_SET_COUNT_UPDATED,
    EVENT_ANALYTICS_WEEKLY_PROGRESS_UPDATED,
)
from .models import EventOutbox

logger = logging.getLogger(__name__)

class PersonalRecordService:
    """
    Evaluates newly logged sets against historical performance.
    Publishes real-time PR events when achievements are verified.
    """

    @classmethod
    def evaluate_set_for_pr(cls, user, workout_set: WorkoutSet) -> dict:
        exercise = workout_set.workout_exercise.exercise
        weight = float(workout_set.weight_kg)
        reps = int(workout_set.reps_completed)
        return cls.check_and_record_pr(user, exercise, weight, reps, workout_set.session)

    @classmethod
    def check_and_record_pr(cls, user, exercise, weight_kg: float, reps: int, session=None) -> dict:
        weight = float(weight_kg)
        reps = int(reps)

        if weight <= 0 or reps <= 0:
            return None

        # Calculate Epley 1RM formula: weight * (1 + reps / 30)
        estimated_1rm = round(weight * (1.0 + reps / 30.0), 1)

        # Retrieve previous records for this user & exercise
        existing_prs = PersonalRecord.objects.filter(user=user, exercise=exercise).order_by('-weight_kg')
        top_weight_pr = existing_prs.first()
        is_new_pr = False

        if not top_weight_pr or weight > top_weight_pr.weight_kg:
            is_new_pr = True
        elif weight == top_weight_pr.weight_kg and reps > top_weight_pr.reps:
            is_new_pr = True

        if is_new_pr:
            pr = PersonalRecord.objects.create(
                user=user,
                exercise=exercise,
                weight_kg=weight,
                reps=reps,
                estimated_1rm=estimated_1rm,
            )

            pr_data = {
                "pr_id": pr.id,
                "exercise_name": exercise.name,
                "primary_muscle": exercise.primary_muscle,
                "weight_kg": weight,
                "reps": reps,
                "estimated_1rm": estimated_1rm,
                "date_achieved": pr.date_achieved.strftime("%Y-%m-%d"),
                "previous_best": f"{top_weight_pr.weight_kg}kg x {top_weight_pr.reps}" if top_weight_pr else "First Record",
                "pr_type": "ESTIMATED_1RM",
                "value": estimated_1rm,
            }

            EventPublisher.publish(
                user=user,
                event_type=EVENT_ANALYTICS_PR_ACHIEVED,
                data=pr_data,
                version=1
            )
            return pr_data

        return None

class TelemetryService:
    """
    Recalculates authoritative live session and exercise telemetry.
    """

    @classmethod
    def recalculate_session_telemetry(cls, session: WorkoutSession) -> dict:
        sets = session.sets.all()
        total_volume = round(sum(s.weight_kg * s.reps_completed for s in sets), 1)
        total_sets = sets.count()
        total_reps = sum(s.reps_completed for s in sets)

        # Elapsed minutes
        now = timezone.now()
        started = session.started_at or now
        duration_minutes = max(1, int((now - started).total_seconds() // 60))

        telemetry_data = {
            "session_id": session.id,
            "day_name": session.workout_day.day_name,
            "target_focus": session.workout_day.target_focus,
            "total_volume_kg": total_volume,
            "total_sets": total_sets,
            "sets_completed": total_sets,
            "total_reps": total_reps,
            "duration_minutes": duration_minutes,
            "status": getattr(session, 'status', 'ACTIVE'),
            "updated_at": now.isoformat(),
        }

        # Broadcast live telemetry update
        EventPublisher.publish(
            user=session.user,
            event_type=EVENT_ANALYTICS_VOLUME_UPDATED,
            data=telemetry_data,
            version=getattr(session, 'version', 1)
        )

        return telemetry_data

class OutboxDispatcherService:
    """
    Scans and republishes pending outbox events if channels layer was unavailable.
    """

    @classmethod
    def dispatch_pending(cls, batch_size=50) -> int:
        return cls.flush_pending(limit=batch_size)

    @classmethod
    def flush_pending(cls, limit=50) -> int:
        from asgiref.sync import async_to_sync
        from channels.layers import get_channel_layer

        channel_layer = get_channel_layer()
        if not channel_layer:
            return 0

        pending = EventOutbox.objects.filter(is_published=False, retry_count__lt=10)[:limit]
        dispatched_count = 0

        for item in pending:
            try:
                group_name = f"user_{item.user.id}"
                async_to_sync(channel_layer.group_send)(
                    group_name,
                    {
                        "type": "realtime_event",
                        "envelope": item.payload,
                    }
                )
                item.is_published = True
                item.published_at = timezone.now()
                item.save(update_fields=['is_published', 'published_at'])
                dispatched_count += 1
            except Exception as e:
                item.retry_count += 1
                item.error_message = str(e)
                item.save(update_fields=['retry_count', 'error_message'])

        return dispatched_count
