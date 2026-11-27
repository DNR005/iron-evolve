import uuid
import datetime
from django.test import TestCase, TransactionTestCase
from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from apps.training.models import (
    Exercise, WorkoutPlan, WorkoutDay, WorkoutExercise,
    WorkoutSession, WorkoutSet, PersonalRecord
)
from apps.realtime.models import WebSocketTicket, WorkoutEvent, EventOutbox, UserSyncState
from apps.realtime.publishers import EventPublisher
from apps.realtime.services import PersonalRecordService, TelemetryService, OutboxDispatcherService
from apps.realtime.events import (
    EVENT_WORKOUT_SESSION_STARTED, EVENT_WORKOUT_SET_LOGGED,
    EVENT_WORKOUT_SET_UPDATED, EVENT_WORKOUT_SET_DELETED,
    EVENT_WORKOUT_SESSION_PAUSED, EVENT_WORKOUT_SESSION_RESUMED,
    EVENT_WORKOUT_SESSION_COMPLETED, EVENT_ANALYTICS_VOLUME_UPDATED,
    EVENT_ANALYTICS_SET_COUNT_UPDATED, EVENT_ANALYTICS_WEEKLY_PROGRESS_UPDATED,
    EVENT_ANALYTICS_PR_ACHIEVED, EVENT_SCHEDULE_WORKOUT_MISSED,
    EVENT_SCHEDULE_WORKOUT_MERGED, EVENT_SCHEDULE_ROTATION_SHIFTED,
    EVENT_SCHEDULE_PLAN_REGENERATED, EVENT_ACTIVITY_SESSION_CREATED,
    EVENT_ACTIVITY_SESSION_UPDATED, EVENT_ACTIVITY_HISTORY_UPDATED,
    EVENT_SYSTEM_CONNECTION_ESTABLISHED, EVENT_SYSTEM_SYNC_REQUIRED,
    format_event_envelope
)
from apps.chatbot.context_builder import AIContextBuilder
from channels.testing import WebsocketCommunicator
from channels.db import database_sync_to_async
from config.asgi import application


class QAMasterBackendTests(TestCase):
    """
    Phase 2 to Phase 16: Comprehensive Automated End-to-End Test Suite for Iron Forge.
    """

    def setUp(self):
        # 1. Primary Test Athlete
        self.athlete = User.objects.create_user(
            username="qa_athlete",
            email="qa_athlete@ironforge.ai",
            password="StrongPassword123!",
            first_name="Marcus",
            last_name="Vance"
        )
        # 2. Secondary Athlete for Cross-User Isolation
        self.rival = User.objects.create_user(
            username="qa_rival",
            email="qa_rival@ironforge.ai",
            password="StrongPassword123!",
            first_name="Diana",
            last_name="Prince"
        )

        # 3. Exercises
        self.bench_press, _ = Exercise.objects.get_or_create(
            name="Barbell Bench Press",
            defaults={"primary_muscle": "Chest", "secondary_muscles": "Triceps, Shoulders", "equipment": "barbell"}
        )
        self.incline_press, _ = Exercise.objects.get_or_create(
            name="Incline Dumbbell Press",
            defaults={"primary_muscle": "Chest", "secondary_muscles": "Triceps", "equipment": "dumbbell"}
        )

        # 4. Athlete Workout Plan & Day
        self.plan = WorkoutPlan.objects.create(
            user=self.athlete,
            name="PPL Split - Week 1",
            split_type="ppl",
            week_number=1,
            is_active=True
        )
        self.day1 = WorkoutDay.objects.create(
            plan=self.plan,
            day_number=1,
            day_name="Push A (Chest Focus)",
            target_focus="Chest, Shoulders & Triceps",
            estimated_duration_minutes=45
        )
        self.we_bench = WorkoutExercise.objects.create(
            workout_day=self.day1,
            exercise=self.bench_press,
            order=1,
            sets=3,
            rep_range="8-12"
        )
        self.we_incline = WorkoutExercise.objects.create(
            workout_day=self.day1,
            exercise=self.incline_press,
            order=2,
            sets=3,
            rep_range="10-12"
        )

        # 5. API Client
        self.client = APIClient()

    # =========================================================================
    # PHASE 3: AUTHENTICATION & ACCESS CONTROL
    # =========================================================================

    def test_auth_valid_login_and_jwt_lifecycle(self):
        """Test valid login, access token issuance, and authenticated endpoint access."""
        res = self.client.post('/api/auth/login/', {
            'username': 'qa_athlete',
            'password': 'StrongPassword123!'
        })
        self.assertEqual(res.status_code, 200)
        self.assertIn('access', res.data)
        self.assertIn('refresh', res.data)

        token = res.data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        profile_res = self.client.get('/api/profile/')
        self.assertEqual(profile_res.status_code, 200)

    def test_auth_invalid_credentials_rejected(self):
        """Invalid username or password must be rejected with 401."""
        res = self.client.post('/api/auth/login/', {
            'username': 'qa_athlete',
            'password': 'WrongPassword123!'
        })
        self.assertEqual(res.status_code, 401)

    def test_auth_missing_or_tampered_jwt(self):
        """Tampered or missing tokens must be rejected."""
        self.client.credentials(HTTP_AUTHORIZATION='Bearer invalid.garbage.token')
        res = self.client.get('/api/profile/')
        self.assertEqual(res.status_code, 401)

        self.client.credentials()  # cleared
        res2 = self.client.get('/api/profile/')
        self.assertEqual(res2.status_code, 401)

    def test_auth_disabled_user_rejected(self):
        """Disabled user account must not receive authentication."""
        self.athlete.is_active = False
        self.athlete.save()

        res = self.client.post('/api/auth/login/', {
            'username': 'qa_athlete',
            'password': 'StrongPassword123!'
        })
        self.assertEqual(res.status_code, 401)

    def test_websocket_ticket_generation_and_single_use(self):
        """WebSocket ticket must be valid for 60 seconds and strictly single-use."""
        self.client.force_authenticate(user=self.athlete)
        res = self.client.post('/api/realtime/ticket/')
        self.assertEqual(res.status_code, 201)
        ticket_val = res.data['ticket']

        ticket_obj = WebSocketTicket.objects.get(ticket=ticket_val)
        self.assertTrue(ticket_obj.is_valid)
        self.assertFalse(ticket_obj.is_used)

        # Consuming the ticket
        self.assertTrue(ticket_obj.consume())
        self.assertTrue(ticket_obj.is_used)
        self.assertFalse(ticket_obj.is_valid)  # no longer valid once used

        # Second attempt to consume must fail
        self.assertFalse(ticket_obj.consume())

    def test_expired_websocket_ticket_rejected(self):
        """Ticket past expires_at must be rejected."""
        ticket = WebSocketTicket.objects.create(
            user=self.athlete,
            expires_at=timezone.now() - datetime.timedelta(seconds=5)
        )
        self.assertFalse(ticket.is_valid)
        self.assertFalse(ticket.consume())

    # =========================================================================
    # PHASE 4 & 5: LIVE WORKOUT PLAYER & EXACT VOLUME VALIDATION
    # =========================================================================

    def test_live_workout_player_exact_volume_math(self):
        """
        Verify exact math required by Phase 5 specification:
        - Bench Press 30 kg x 12  -> 360 kg
        - Bench Press 35 kg x 10  -> 350 kg
        - Bench Press 40 kg x 10  -> 400 kg
          Subtotal Bench Press: 1110 kg
        - Incline Press 25 kg x 12 -> 300 kg
          Total Session Volume: 1410 kg
        """
        self.client.force_authenticate(user=self.athlete)

        # 1. Start Workout Session
        start_res = self.client.post('/api/training/session/start/', {
            'workout_day_id': self.day1.id
        })
        self.assertIn(start_res.status_code, [200, 201])
        session_id = start_res.data['session_id']
        session = WorkoutSession.objects.get(id=session_id)
        self.assertEqual(session.status, 'ACTIVE')

        # 2. Log Set 1: Bench Press 30 kg x 12
        set1_res = self.client.post(f'/api/training/session/{session_id}/log-set/', {
            'workout_exercise_id': self.we_bench.id,
            'set_number': 1,
            'weight_kg': 30.0,
            'reps_completed': 12,
            'idempotency_key': 'qa-set-1'
        })
        self.assertEqual(set1_res.status_code, 201)
        self.assertEqual(set1_res.data['telemetry']['total_volume_kg'], 360.0)

        # 3. Log Set 2: Bench Press 35 kg x 10
        set2_res = self.client.post(f'/api/training/session/{session_id}/log-set/', {
            'workout_exercise_id': self.we_bench.id,
            'set_number': 2,
            'weight_kg': 35.0,
            'reps_completed': 10,
            'idempotency_key': 'qa-set-2'
        })
        self.assertEqual(set2_res.status_code, 201)
        self.assertEqual(set2_res.data['telemetry']['total_volume_kg'], 710.0)

        # 4. Log Set 3: Bench Press 40 kg x 10
        set3_res = self.client.post(f'/api/training/session/{session_id}/log-set/', {
            'workout_exercise_id': self.we_bench.id,
            'set_number': 3,
            'weight_kg': 40.0,
            'reps_completed': 10,
            'idempotency_key': 'qa-set-3'
        })
        self.assertEqual(set3_res.status_code, 201)
        self.assertEqual(set3_res.data['telemetry']['total_volume_kg'], 1110.0)

        # 5. Log Set 4: Incline Press 25 kg x 12
        set4_res = self.client.post(f'/api/training/session/{session_id}/log-set/', {
            'workout_exercise_id': self.we_incline.id,
            'set_number': 1,
            'weight_kg': 25.0,
            'reps_completed': 12,
            'idempotency_key': 'qa-set-4'
        })
        self.assertEqual(set4_res.status_code, 201)

        # Total Volume Check
        total_vol = set4_res.data['telemetry']['total_volume_kg']
        self.assertEqual(total_vol, 1410.0, f"Expected 1410.0 kg, got {total_vol}")
        self.assertEqual(set4_res.data['telemetry']['sets_completed'], 4)

        # Verify Database Record Integrity
        bench_sets = WorkoutSet.objects.filter(session=session, workout_exercise=self.we_bench)
        bench_vol = sum(s.weight_kg * s.reps_completed for s in bench_sets)
        self.assertEqual(bench_vol, 1110.0, f"Expected 1110.0 kg for Bench, got {bench_vol}")

        incline_sets = WorkoutSet.objects.filter(session=session, workout_exercise=self.we_incline)
        incline_vol = sum(s.weight_kg * s.reps_completed for s in incline_sets)
        self.assertEqual(incline_vol, 300.0, f"Expected 300.0 kg for Incline, got {incline_vol}")

    def test_idempotency_prevents_duplicate_sets(self):
        """Duplicate request with same idempotency_key must return existing set without duplicate insertion."""
        self.client.force_authenticate(user=self.athlete)
        session = WorkoutSession.objects.create(user=self.athlete, workout_day=self.day1, status='ACTIVE')

        key = str(uuid.uuid4())
        # First attempt
        res1 = self.client.post(f'/api/training/session/{session.id}/log-set/', {
            'workout_exercise_id': self.we_bench.id,
            'set_number': 1,
            'weight_kg': 50.0,
            'reps_completed': 8,
            'idempotency_key': key
        })
        self.assertEqual(res1.status_code, 201)

        # Duplicate attempt with same key
        res2 = self.client.post(f'/api/training/session/{session.id}/log-set/', {
            'workout_exercise_id': self.we_bench.id,
            'set_number': 1,
            'weight_kg': 50.0,
            'reps_completed': 8,
            'idempotency_key': key
        })
        self.assertEqual(res2.status_code, 200)
        self.assertEqual(res1.data['set']['id'], res2.data['set']['id'])

        # Total sets count in DB must remain exactly 1
        self.assertEqual(WorkoutSet.objects.filter(session=session).count(), 1)

    def test_set_editing_and_deletion_updates_telemetry(self):
        """Updating or deleting a set recalculates volume immediately."""
        self.client.force_authenticate(user=self.athlete)
        session = WorkoutSession.objects.create(user=self.athlete, workout_day=self.day1, status='ACTIVE')

        # Create set 50kg x 10 = 500kg
        log_res = self.client.post(f'/api/training/session/{session.id}/log-set/', {
            'workout_exercise_id': self.we_bench.id,
            'set_number': 1,
            'weight_kg': 50.0,
            'reps_completed': 10
        })
        set_id = log_res.data['set']['id']
        self.assertEqual(log_res.data['telemetry']['total_volume_kg'], 500.0)

        # Edit set: increase to 60kg x 10 = 600kg
        update_res = self.client.patch(f'/api/training/session/{session.id}/set/{set_id}/', {
            'weight_kg': 60.0,
            'reps_completed': 10
        })
        self.assertEqual(update_res.status_code, 200)
        self.assertEqual(update_res.data['telemetry']['total_volume_kg'], 600.0)

        # Delete set: volume returns to 0kg
        del_res = self.client.delete(f'/api/training/session/{session.id}/set/{set_id}/delete/')
        self.assertEqual(del_res.status_code, 200)
        self.assertEqual(del_res.data['telemetry']['total_volume_kg'], 0.0)
        self.assertEqual(del_res.data['telemetry']['sets_completed'], 0)

    # =========================================================================
    # PHASE 6: SESSION TELEMETRY & LIFECYCLE
    # =========================================================================

    def test_session_lifecycle_pause_resume_and_completion(self):
        """Verify ACTIVE -> PAUSED -> ACTIVE -> COMPLETED lifecycle."""
        self.client.force_authenticate(user=self.athlete)
        session = WorkoutSession.objects.create(
            user=self.athlete,
            workout_day=self.day1,
            status='ACTIVE',
            started_at=timezone.now()
        )

        # Pause Session
        pause_res = self.client.post(f'/api/training/session/{session.id}/pause/')
        self.assertEqual(pause_res.status_code, 200)
        session.refresh_from_db()
        self.assertEqual(session.status, 'PAUSED')
        self.assertIsNotNone(session.paused_at)

        # Resume Session
        resume_res = self.client.post(f'/api/training/session/{session.id}/resume/')
        self.assertEqual(resume_res.status_code, 200)
        session.refresh_from_db()
        self.assertEqual(session.status, 'ACTIVE')
        self.assertIsNone(session.paused_at)

        # Complete Session
        comp_res = self.client.post(f'/api/training/session/{session.id}/complete/', {
            'notes': 'Solid workout session completed.'
        })
        self.assertEqual(comp_res.status_code, 200)
        session.refresh_from_db()
        self.assertEqual(session.status, 'COMPLETED')
        self.assertTrue(session.is_completed)
        self.assertIsNotNone(session.completed_at)

    # =========================================================================
    # PHASE 8 & 9: PERSONAL RECORD DETECTION & ACTIVITY HISTORY
    # =========================================================================

    def test_personal_record_epley_calculation_and_broadcast(self):
        """
        Verify Epley 1RM formula and PR achievement detection.
        Formula: 1RM = Weight * (1 + Reps / 30)
        Bench Press 40kg x 10 -> 40 * (1 + 10/30) = 53.33 kg
        """
        session = WorkoutSession.objects.create(user=self.athlete, workout_day=self.day1, status='ACTIVE')
        pr_event = PersonalRecordService.check_and_record_pr(
            user=self.athlete,
            exercise=self.bench_press,
            weight_kg=40.0,
            reps=10,
            session=session
        )

        self.assertIsNotNone(pr_event)
        self.assertEqual(pr_event['pr_type'], 'ESTIMATED_1RM')
        self.assertAlmostEqual(pr_event['value'], 53.33, places=1)
        self.assertEqual(pr_event['exercise_name'], self.bench_press.name)

        # Record must be persisted in database
        db_pr = PersonalRecord.objects.filter(user=self.athlete, exercise=self.bench_press).first()
        self.assertIsNotNone(db_pr)
        self.assertAlmostEqual(db_pr.estimated_1rm, 53.33, places=1)

        # A lighter set (e.g. 35kg x 8) must NOT generate a new PR
        subsequent = PersonalRecordService.check_and_record_pr(
            user=self.athlete,
            exercise=self.bench_press,
            weight_kg=35.0,
            reps=8,
            session=session
        )
        self.assertIsNone(subsequent)

    def test_activity_history_endpoint_and_summary(self):
        """Verify activity history aggregates completed sessions and total volume."""
        self.client.force_authenticate(user=self.athlete)
        session = WorkoutSession.objects.create(
            user=self.athlete,
            workout_day=self.day1,
            status='COMPLETED',
            is_completed=True,
            started_at=timezone.now() - datetime.timedelta(minutes=45),
            completed_at=timezone.now()
        )
        WorkoutSet.objects.create(
            session=session,
            workout_exercise=self.we_bench,
            set_number=1,
            weight_kg=50.0,
            reps_completed=10,
            is_completed=True
        )

        res = self.client.get('/api/training/history/')
        self.assertEqual(res.status_code, 200)
        self.assertIn('history', res.data)
        self.assertIn('summary', res.data)
        self.assertEqual(res.data['summary']['total_workouts_completed'], 1)
        self.assertEqual(res.data['summary']['total_volume_kg'], 500.0)

    # =========================================================================
    # PHASE 10: WORKOUT SCHEDULING & SPLIT GENERATION
    # =========================================================================

    def test_scheduling_split_generation_and_rotation(self):
        """Verify 6-day split generation and week adaptation."""
        self.client.force_authenticate(user=self.athlete)

        # Generate Double Muscle split Week 2
        res = self.client.post('/api/training/generate/', {
            'split_type': 'double_muscle',
            'week_number': 2
        })
        self.assertIn(res.status_code, [200, 201])
        self.assertEqual(res.data['split_type'], 'double_muscle')
        self.assertEqual(res.data['week_number'], 2)
        # Should have 6 structured days plus Day 7 recovery
        self.assertGreaterEqual(len(res.data['days']), 6)

    def test_schedule_shift_rotation(self):
        """Verify shifting schedule forwards by 1 day."""
        self.client.force_authenticate(user=self.athlete)
        res = self.client.post('/api/training/shift-schedule/')
        self.assertEqual(res.status_code, 200)
        self.assertIn('message', res.data)

    # =========================================================================
    # PHASE 11: AI GYM TRAINER CONTEXT BUILDER
    # =========================================================================

    def test_ai_gym_trainer_context_builder(self):
        """Verify AIContextBuilder extracts accurate PostgreSQL state for Ollama."""
        # Create an active session with 2 sets
        session = WorkoutSession.objects.create(
            user=self.athlete,
            workout_day=self.day1,
            status='ACTIVE',
            started_at=timezone.now()
        )
        WorkoutSet.objects.create(
            session=session,
            workout_exercise=self.we_bench,
            set_number=1,
            weight_kg=60.0,
            reps_completed=8,
            is_completed=True
        )
        WorkoutSet.objects.create(
            session=session,
            workout_exercise=self.we_bench,
            set_number=2,
            weight_kg=70.0,
            reps_completed=6,
            is_completed=True
        )

        context = AIContextBuilder.build_fresh_context(self.athlete)
        sys_prompt = context['system_prompt']
        self.assertIn("Marcus", sys_prompt)
        self.assertIn("PPL Split", sys_prompt)
        self.assertIn("ACTIVE", sys_prompt)
        self.assertIn("Completed Sets: 2", sys_prompt)
        self.assertEqual(context['today_volume'], 900.0)

    # =========================================================================
    # PHASE 14 & 15: TRANSACTIONAL OUTBOX & DATA INTEGRITY
    # =========================================================================

    def test_transactional_outbox_persistence_and_flush(self):
        """Verify EventOutbox persists pending events and dispatcher marks them dispatched."""
        outbox_entry = EventPublisher.publish_with_outbox(
            user=self.athlete,
            event_type=EVENT_WORKOUT_SESSION_STARTED,
            payload={"session_id": "test-123", "athlete": "Marcus"}
        )
        self.assertIsNotNone(outbox_entry)
        self.assertEqual(outbox_entry.event_type, EVENT_WORKOUT_SESSION_STARTED)

        # Dispatcher run must succeed and mark dispatched
        processed = OutboxDispatcherService.dispatch_pending(batch_size=10)
        self.assertGreaterEqual(processed, 1)
        outbox_entry.refresh_from_db()
        self.assertTrue(outbox_entry.is_published)

    # =========================================================================
    # PHASE 16: SECURITY & CROSS-USER ISOLATION
    # =========================================================================

    def test_cross_user_isolation_sets_and_sessions(self):
        """User B must be strictly forbidden from accessing User A's session or sets."""
        session_a = WorkoutSession.objects.create(user=self.athlete, workout_day=self.day1, status='ACTIVE')

        # Authenticate as Rival (User B)
        self.client.force_authenticate(user=self.rival)

        # Attempt to log a set on User A's session
        res = self.client.post(f'/api/training/session/{session_a.id}/log-set/', {
            'workout_exercise_id': self.we_bench.id,
            'set_number': 1,
            'weight_kg': 50.0,
            'reps_completed': 10
        })
        self.assertEqual(res.status_code, 404, "User B should not be able to log sets in User A's session.")

        # Attempt to pause User A's session
        res_pause = self.client.post(f'/api/training/session/{session_a.id}/pause/')
        self.assertEqual(res_pause.status_code, 404, "User B should not be able to pause User A's session.")


class QAWebSocketCommunicatorTests(TransactionTestCase):
    """
    Phase 4 & 13: Live WebSocket Handshake, Authentication & Group Isolation.
    """

    def setUp(self):
        self.athlete = User.objects.create_user(
            username="ws_athlete",
            email="ws@ironforge.ai",
            password="StrongPassword123!"
        )
        self.other_athlete = User.objects.create_user(
            username="ws_other",
            email="ws_other@ironforge.ai",
            password="StrongPassword123!"
        )

    async def test_websocket_ticket_authenticated_connection_and_greeting(self):
        """Verify real WebSocket connection with one-time ticket and greeting delivery."""
        ticket = await database_sync_to_async(WebSocketTicket.objects.create)(user=self.athlete)
        communicator = WebsocketCommunicator(application, f"/ws/realtime/?ticket={ticket.ticket}")
        connected, subprotocol = await communicator.connect()
        self.assertTrue(connected, "WebSocket should connect with valid ticket.")

        # Receive greeting event
        response = await communicator.receive_json_from()
        self.assertEqual(response['event'], EVENT_SYSTEM_CONNECTION_ESTABLISHED)
        self.assertEqual(response['data']['user_id'], self.athlete.id)

        # Heartbeat ping/pong
        await communicator.send_json_to({"type": "ping"})
        pong_res = await communicator.receive_json_from()
        self.assertEqual(pong_res['type'], 'pong')

        await communicator.disconnect()

    async def test_websocket_unauthenticated_connection_rejected(self):
        """Unauthenticated WebSocket connection must be closed immediately."""
        communicator = WebsocketCommunicator(application, "/ws/realtime/")
        connected, _ = await communicator.connect()
        self.assertFalse(connected, "WebSocket connection without auth should be rejected.")
        await communicator.disconnect()

    async def test_websocket_cross_user_group_isolation(self):
        """Verify that Athlete A does not receive messages published to Athlete B's group."""
        ticket_a = await database_sync_to_async(WebSocketTicket.objects.create)(user=self.athlete)
        comm_a = WebsocketCommunicator(application, f"/ws/realtime/?ticket={ticket_a.ticket}")
        connected_a, _ = await comm_a.connect()
        self.assertTrue(connected_a)
        # Flush greeting
        await comm_a.receive_json_from()

        ticket_b = await database_sync_to_async(WebSocketTicket.objects.create)(user=self.other_athlete)
        comm_b = WebsocketCommunicator(application, f"/ws/realtime/?ticket={ticket_b.ticket}")
        connected_b, _ = await comm_b.connect()
        self.assertTrue(connected_b)
        # Flush greeting
        await comm_b.receive_json_from()

        # Publish event strictly to User B
        await database_sync_to_async(EventPublisher.publish_to_user)(
            user=self.other_athlete,
            event_type=EVENT_ANALYTICS_PR_ACHIEVED,
            data={"exercise_name": "Deadlift", "value": 200.0}
        )

        # User B must receive it
        b_msg = await comm_b.receive_json_from(timeout=2)
        self.assertEqual(b_msg['event'], EVENT_ANALYTICS_PR_ACHIEVED)
        self.assertEqual(b_msg['data']['value'], 200.0)

        # User A must NOT receive User B's message
        is_empty = await comm_a.receive_nothing(timeout=0.5)
        self.assertTrue(is_empty, "User A received User B's private event! Isolation breach.")

        await comm_a.disconnect()
        await comm_b.disconnect()
