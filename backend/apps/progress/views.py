from datetime import date, timedelta
from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from .models import ProgressMeasurement
from .serializers import ProgressMeasurementSerializer
from apps.body_analysis.models import BodyCompositionMeasurement
from apps.body_analysis.serializers import BodyCompositionMeasurementSerializer
from apps.training.models import WorkoutSession
from apps.chatbot.rag import trigger_user_context_sync

class ProgressMeasurementListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        logs = ProgressMeasurement.objects.filter(user=request.user).order_by('-date')
        serializer = ProgressMeasurementSerializer(logs, many=True)
        return Response(serializer.data)

    def post(self, request):
        data = request.data.copy()
        if 'date' not in data:
            data['date'] = str(date.today())

        serializer = ProgressMeasurementSerializer(data=data)
        if serializer.is_valid():
            meas = serializer.save(user=request.user)
            # Sync to UserProfile if it has latest weight
            if hasattr(request.user, 'profile') and meas.weight:
                request.user.profile.weight = meas.weight
                request.user.profile.save()
            trigger_user_context_sync(request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class EvolveOverviewView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        
        # 1. InBody Scans
        scans = BodyCompositionMeasurement.objects.filter(user=user).order_by('recorded_at')
        scan_count = scans.count()
        first_scan = scans.first()
        latest_scan = scans.last()

        # 2. Weight logs
        p_logs = ProgressMeasurement.objects.filter(user=user).order_by('date')
        first_weight_log = p_logs.first()
        latest_weight_log = p_logs.last()

        current_weight = None
        start_weight = None
        if latest_scan:
            current_weight = latest_scan.weight
        elif latest_weight_log:
            current_weight = latest_weight_log.weight
        elif hasattr(user, 'profile') and user.profile.weight:
            current_weight = user.profile.weight
            
        if first_scan:
            start_weight = first_scan.weight
        elif first_weight_log:
            start_weight = first_weight_log.weight
        else:
            start_weight = current_weight

        # 3. Target
        active_goal = user.goals.filter(is_active=True).first()
        target_weight = active_goal.target_weight if (active_goal and active_goal.target_weight) else None
        target_pbf = active_goal.target_body_fat if (active_goal and active_goal.target_body_fat) else None

        # 4. Deltas
        weight_delta = round(current_weight - start_weight, 1) if (current_weight and start_weight) else 0.0
        muscle_delta = 0.0
        fat_delta = 0.0
        pbf_delta = 0.0
        if first_scan and latest_scan and first_scan.id != latest_scan.id:
            muscle_delta = round(latest_scan.skeletal_muscle_mass - first_scan.skeletal_muscle_mass, 1)
            fat_delta = round(latest_scan.body_fat_mass - first_scan.body_fat_mass, 1)
            pbf_delta = round(latest_scan.percent_body_fat - first_scan.percent_body_fat, 1)

        # 5. Workout consistency
        thirty_days_ago = date.today() - timedelta(days=30)
        completed_sessions = WorkoutSession.objects.filter(
            user=user,
            is_completed=True,
            started_at__date__gte=thirty_days_ago
        ).count()
        expected_sessions = 16  # approx 4x/week
        consistency_pct = min(100, round((completed_sessions / expected_sessions) * 100))

        return Response({
            'current_weight': current_weight,
            'start_weight': start_weight,
            'target_weight': target_weight,
            'weight_delta': weight_delta,
            'current_pbf': latest_scan.percent_body_fat if latest_scan else None,
            'target_pbf': target_pbf,
            'pbf_delta': pbf_delta,
            'current_smm': latest_scan.skeletal_muscle_mass if latest_scan else None,
            'smm_delta': muscle_delta,
            'fat_mass_delta': fat_delta,
            'total_scans': scan_count,
            'workouts_last_30_days': completed_sessions,
            'consistency_percentage': consistency_pct,
            'active_goal': active_goal.goal_type if active_goal else 'recomposition'
        })

class EvolveHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        
        # Combine scans & progress logs into unified chronological series
        scans = BodyCompositionMeasurement.objects.filter(user=user).order_by('recorded_at')
        progress_entries = ProgressMeasurement.objects.filter(user=user).order_by('date')

        history_map = {}
        for p in progress_entries:
            d_str = str(p.date)
            history_map[d_str] = {
                'date': d_str,
                'weight': p.weight,
                'body_fat_percentage': p.body_fat_percentage,
                'skeletal_muscle_mass': p.skeletal_muscle_mass,
                'fat_mass': p.fat_mass,
                'type': 'manual_log'
            }

        for s in scans:
            d_str = str(s.recorded_at)
            history_map[d_str] = {
                'date': d_str,
                'weight': s.weight,
                'body_fat_percentage': s.percent_body_fat,
                'skeletal_muscle_mass': s.skeletal_muscle_mass,
                'fat_mass': s.body_fat_mass,
                'visceral_fat_level': s.visceral_fat_level,
                'type': 'inbody_scan'
            }

        timeline = sorted(history_map.values(), key=lambda x: x['date'])
        return Response(timeline)

class EvolveCompareView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        scan_id_a = request.data.get('scan_a_id')
        scan_id_b = request.data.get('scan_b_id')

        scans = BodyCompositionMeasurement.objects.filter(user=request.user).order_by('recorded_at')
        if not scans.exists():
            return Response({'error': 'No InBody scans available for comparison.'}, status=status.HTTP_400_BAD_REQUEST)

        scan_a = get_object_or_404(BodyCompositionMeasurement, id=scan_id_a, user=request.user) if scan_id_a else scans.first()
        scan_b = get_object_or_404(BodyCompositionMeasurement, id=scan_id_b, user=request.user) if scan_id_b else scans.last()

        # Compute differences
        weight_diff = round(scan_b.weight - scan_a.weight, 1)
        smm_diff = round(scan_b.skeletal_muscle_mass - scan_a.skeletal_muscle_mass, 1)
        bfm_diff = round(scan_b.body_fat_mass - scan_a.body_fat_mass, 1)
        pbf_diff = round(scan_b.percent_body_fat - scan_a.percent_body_fat, 1)
        vfl_diff = scan_b.visceral_fat_level - scan_a.visceral_fat_level

        # Synthesize interpretation
        if smm_diff > 0 and bfm_diff <= 0:
            interpretation = "Outstanding Recomposition / Lean Hypertrophy: Muscle mass increased while body fat mass dropped."
        elif smm_diff >= 0 and bfm_diff > 0:
            interpretation = "Hypertrophic Mass Phase: Lean muscle mass gained alongside expected minor fat accumulation."
        elif smm_diff <= 0 and bfm_diff < 0:
            interpretation = "Successful Cut: Body fat decreased substantially with minimal muscle degradation."
        else:
            interpretation = "Composition Shift: Recommend tightening protein intake and progressively loading volume."

        return Response({
            'scan_a': BodyCompositionMeasurementSerializer(scan_a).data,
            'scan_b': BodyCompositionMeasurementSerializer(scan_b).data,
            'delta': {
                'weight_kg': weight_diff,
                'skeletal_muscle_mass_kg': smm_diff,
                'body_fat_mass_kg': bfm_diff,
                'percent_body_fat': pbf_diff,
                'visceral_fat_level': vfl_diff
            },
            'interpretation': interpretation
        })
