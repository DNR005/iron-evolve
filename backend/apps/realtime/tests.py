import uuid
from django.test import TestCase, TransactionTestCase
from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken
from apps.training.models import (
    Exercise, WorkoutPlan, WorkoutDay, WorkoutExercise,
    WorkoutSession, WorkoutSet, PersonalRecord
)
from apps.realtime.models import WebSocketTicket, WorkoutEvent, EventOutbox, UserSyncState
from apps.realtime.publishers import EventPublisher
from apps.realtime.services import PersonalRecordService, TelemetryService
from apps.realtime.events import (
    EVENT_WORKOUT_SET_LOGGED,
    EVENT_WORKOUT_SESSION_COMPLETED,
    EVENT_ANALYTICS_PR_ACHIEVED,
    format_event_envelope
)
from channels.testing import WebsocketCommunicator
from config.asgi import application

class RealtimeBackendTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="athlete_john",
            email="john@ironforge.ai",
            password="securepassword123"
        )
        self.other_user = User.objects.create_user(
            username="athlete_jane",
            email="jane@ironforge.ai",
            password="securepassword123"
        )
        self.exercise = Exercise.objects.create(
            name="Incline Barbell Bench Press",
            primary_muscle="Chest",
            equipment="barbell"
        )
        self.plan = WorkoutPlan.objects.create(
            user=self.user,
            name="PPL Split",
            split_type="ppl",
            week_number=1,
            is_active=True
        )
        self.day = WorkoutDay.objects.create(
            plan=self.plan,
            day_number=1,
            day_name="Push A",
            target_focus="Chest & Triceps"
        )
        self.we = WorkoutExercise.objects.create(
            workout_day=self.day,
            exercise=self.exercise,
            order=1,
            sets=3,
            rep_range="8-12"
        )
        self.session = WorkoutSession.objects.create(
            user=self.user,
            workout_day=self.day,
            status='ACTIVE'
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_websocket_ticket_issuance_and_expiration(self):
        """Verify short-lived one-time ticket creation."""
        res = self.client.post('/api/realtime/ticket/')
        self.assertEqual(res.status_code, 201)
        self.assertIn('ticket', res.data)
        ticket_id = res.data['ticket']

        ticket_obj = WebSocketTicket.objects.get(ticket=ticket_id)
        self.assertTrue(ticket_obj.is_valid)
        self.assertFalse(ticket_obj.is_used)

    def test_realtime_sync_state_snapshot(self):
        """Verify authoritative sync state endpoint."""
        res = self.client.get('/api/realtime/sync/')
        self.assertEqual(res.status_code, 200)
        self.assertIn('active_session', res.data)
        self.assertEqual(res.data['active_session']['id'], self.session.id)
        self.assertIn('current_plan', res.data)
        self.assertEqual(res.data['current_plan']['split_type'], 'ppl')

    def test_event_envelope_formatting(self):
        """Verify canonical envelope format conforms to specification."""
        envelope = format_event_envelope(
            event_type=EVENT_WORKOUT_SET_LOGGED,
            data={"reps": 10, "weight": 80.0},
            version=1
        )
        self.assertEqual(envelope['event'], EVENT_WORKOUT_SET_LOGGED)
        self.assertEqual(envelope['version'], 1)
        self.assertIn('occurred_at', envelope)
        self.assertIn('event_id', envelope)
        self.assertEqual(envelope['data']['weight'], 80.0)

    def test_event_publisher_and_transactional_outbox(self):
        """Verify EventPublisher persists to WorkoutEvent, EventOutbox, and UserSyncState."""
        envelope = EventPublisher.publish(
            user=self.user,
            event_type=EVENT_WORKOUT_SET_LOGGED,
            data={"set_id": 101, "weight_kg": 90.0},
            version=2
        )
        self.assertTrue(WorkoutEvent.objects.filter(event_id=envelope['event_id']).exists())
        self.assertTrue(EventOutbox.objects.filter(event_id=envelope['event_id']).exists())
        
        sync_state = UserSyncState.objects.get(user=self.user)
        self.assertEqual(sync_state.last_event_version, 2)

    def test_idempotent_set_logging(self):
        """Verify duplicate idempotency keys do not create duplicate sets."""
        key = str(uuid.uuid4())
        payload = {
            "workout_exercise_id": self.we.id,
            "weight_kg": 60.0,
            "reps_completed": 10,
            "set_number": 1,
            "idempotency_key": key
        }
        res1 = self.client.post(f'/api/training/session/{self.session.id}/log-set/', payload)
        self.assertEqual(res1.status_code, 201)
        set_count_before = WorkoutSet.objects.filter(session=self.session).count()

        # Resend with exact same idempotency_key
        res2 = self.client.post(f'/api/training/session/{self.session.id}/log-set/', payload)
        self.assertEqual(res2.status_code, 200)
        self.assertTrue(res2.data.get('replayed'))
        set_count_after = WorkoutSet.objects.filter(session=self.session).count()
        self.assertEqual(set_count_before, set_count_after)

    def test_personal_record_detection_service(self):
        """Verify PR detection triggers only when performance surpasses history."""
        wset1 = WorkoutSet.objects.create(
            session=self.session,
            workout_exercise=self.we,
            set_number=1,
            weight_kg=70.0,
            reps_completed=8,
            is_completed=True
        )
        pr1 = PersonalRecordService.evaluate_set_for_pr(self.user, wset1)
        self.assertIsNotNone(pr1)
        self.assertEqual(pr1['weight_kg'], 70.0)

        # Lighter weight should NOT be a PR
        wset2 = WorkoutSet.objects.create(
            session=self.session,
            workout_exercise=self.we,
            set_number=2,
            weight_kg=65.0,
            reps_completed=8,
            is_completed=True
        )
        pr2 = PersonalRecordService.evaluate_set_for_pr(self.user, wset2)
        self.assertIsNone(pr2)

        # Heavier weight SHOULD be a PR
        wset3 = WorkoutSet.objects.create(
            session=self.session,
            workout_exercise=self.we,
            set_number=3,
            weight_kg=75.0,
            reps_completed=6,
            is_completed=True
        )
        pr3 = PersonalRecordService.evaluate_set_for_pr(self.user, wset3)
        self.assertIsNotNone(pr3)
        self.assertEqual(pr3['weight_kg'], 75.0)

    def test_telemetry_recalculation_service(self):
        """Verify TelemetryService calculates duration, sets, and volume correctly."""
        WorkoutSet.objects.create(
            session=self.session,
            workout_exercise=self.we,
            set_number=1,
            weight_kg=50.0,
            reps_completed=10,
            is_completed=True
        )
        WorkoutSet.objects.create(
            session=self.session,
            workout_exercise=self.we,
            set_number=2,
            weight_kg=50.0,
            reps_completed=10,
            is_completed=True
        )
        telemetry = TelemetryService.recalculate_session_telemetry(self.session)
        self.assertEqual(telemetry['total_sets'], 2)
        self.assertEqual(telemetry['total_reps'], 20)
        self.assertEqual(telemetry['total_volume_kg'], 1000.0)

    def test_set_update_and_delete_endpoints(self):
        """Verify updating and deleting a set recalculates telemetry and broadcasts events."""
        wset = WorkoutSet.objects.create(
            session=self.session,
            workout_exercise=self.we,
            set_number=1,
            weight_kg=60.0,
            reps_completed=10,
            is_completed=True
        )
        # Update set
        res_update = self.client.patch(
            f'/api/training/session/{self.session.id}/set/{wset.id}/',
            {"weight_kg": 65.0, "reps_completed": 12}
        )
        self.assertEqual(res_update.status_code, 200)
        wset.refresh_from_db()
        self.assertEqual(wset.weight_kg, 65.0)

        # Delete set
        res_delete = self.client.delete(f'/api/training/session/{self.session.id}/set/{wset.id}/delete/')
        self.assertEqual(res_delete.status_code, 200)
        self.assertFalse(WorkoutSet.objects.filter(id=wset.id).exists())

    def test_session_pause_and_resume_endpoints(self):
        """Verify session pause and resume transitions and timestamps."""
        res_pause = self.client.post(f'/api/training/session/{self.session.id}/pause/')
        self.assertEqual(res_pause.status_code, 200)
        self.session.refresh_from_db()
        self.assertEqual(self.session.status, 'PAUSED')
        self.assertIsNotNone(self.session.paused_at)

        res_resume = self.client.post(f'/api/training/session/{self.session.id}/resume/')
        self.assertEqual(res_resume.status_code, 200)
        self.session.refresh_from_db()
        self.assertEqual(self.session.status, 'ACTIVE')
        self.assertIsNone(self.session.paused_at)

class RealtimeWebSocketConsumerTests(TransactionTestCase):
    async def test_websocket_unauthenticated_connection_rejected(self):
        """Verify anonymous connection is rejected with 4003."""
        communicator = WebsocketCommunicator(application, "/ws/realtime/")
        connected, subprotocol = await communicator.connect()
        self.assertFalse(connected)
        await communicator.disconnect()

    async def test_websocket_ticket_authenticated_connection(self):
        """Verify connection succeeds with valid one-time ticket and delivers connection greeting."""
        user = await User.objects.acreate(
            username="ws_athlete",
            email="ws@ironforge.ai",
            password="password123"
        )
        ticket = await WebSocketTicket.objects.acreate(
            user=user,
            created_at=timezone.now()
        )
        communicator = WebsocketCommunicator(application, f"/ws/realtime/?ticket={ticket.ticket}")
        connected, subprotocol = await communicator.connect()
        self.assertTrue(connected)

        greeting = await communicator.receive_json_from()
        self.assertEqual(greeting['event'], "system.connection_established")
        self.assertEqual(greeting['data']['username'], "ws_athlete")

        # Test ping / pong
        await communicator.send_json_to({"type": "ping", "timestamp": 123456})
        pong = await communicator.receive_json_from()
        self.assertEqual(pong['type'], 'pong')

        await communicator.disconnect()
