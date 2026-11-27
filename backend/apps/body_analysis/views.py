import os
from datetime import date
from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.shortcuts import get_object_or_404
from .models import InBodyReport, BodyCompositionMeasurement
from .serializers import InBodyReportSerializer, BodyCompositionMeasurementSerializer
from .parser import extract_text_from_file, parse_inbody_text
from .intelligence import generate_body_intelligence_report
from apps.chatbot.rag import trigger_user_context_sync

class InBodyUploadView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        uploaded_file = request.FILES.get('file')
        scan_date_str = request.data.get('scan_date', str(date.today()))

        if not uploaded_file:
            return Response({'error': 'No file uploaded.'}, status=status.HTTP_400_BAD_REQUEST)

        # Validate file extension
        ext = os.path.splitext(uploaded_file.name)[1].lower()
        if ext not in ['.pdf', '.jpg', '.jpeg', '.png']:
            return Response(
                {'error': 'Unsupported file format. Please upload PDF, JPG, JPEG, or PNG.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        report = InBodyReport.objects.create(
            user=request.user,
            file=uploaded_file,
            scan_date=scan_date_str,
            confirmed=False
        )

        # Extract text & parse
        file_path = report.file.path
        raw_text = extract_text_from_file(file_path)
        report.raw_text = raw_text
        report.save()

        extracted_data, missing_fields = parse_inbody_text(raw_text)

        return Response({
            'report_id': report.id,
            'file_name': uploaded_file.name,
            'scan_date': report.scan_date,
            'extracted_data': extracted_data,
            'missing_fields': missing_fields,
            'raw_text_snippet': raw_text[:500] if raw_text else "",
            'message': 'File processed. Please review and confirm measurements before saving.'
        }, status=status.HTTP_201_CREATED)

class InBodyManualView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        data = request.data
        scan_date = data.get('scan_date', str(date.today()))

        report = InBodyReport.objects.create(
            user=request.user,
            scan_date=scan_date,
            confirmed=True
        )

        user_sex = 'male'
        if hasattr(request.user, 'profile'):
            user_sex = request.user.profile.sex

        # Generate intelligence report
        ai_report = generate_body_intelligence_report(data, sex=user_sex)
        report.ai_report = ai_report
        report.save()

        # Create measurement
        measurement = BodyCompositionMeasurement.objects.create(
            report=report,
            user=request.user,
            height=float(data.get('height') or 175),
            weight=float(data.get('weight') or 70),
            bmi=float(data.get('bmi') or 22.8),
            skeletal_muscle_mass=float(data.get('skeletal_muscle_mass') or 30.0),
            body_fat_mass=float(data.get('body_fat_mass') or 15.0),
            percent_body_fat=float(data.get('percent_body_fat') or 20.0),
            visceral_fat_level=int(float(data.get('visceral_fat_level') or 5)),
            total_body_water=float(data.get('total_body_water')) if data.get('total_body_water') else None,
            basal_metabolic_rate=int(float(data.get('basal_metabolic_rate') or 1600)),
            inbody_score=int(float(data.get('inbody_score'))) if data.get('inbody_score') else None,
            segmental_lean=data.get('segmental_lean', {}),
            segmental_fat=data.get('segmental_fat', {}),
            recorded_at=scan_date
        )

        # Update UserProfile weight and height
        if hasattr(request.user, 'profile'):
            profile = request.user.profile
            profile.weight = measurement.weight
            profile.height = measurement.height
            profile.save()

        # Sync RAG context
        trigger_user_context_sync(request.user)

        serializer = InBodyReportSerializer(report)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

class InBodyConfirmView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        report = get_object_or_404(InBodyReport, id=pk, user=request.user)
        data = request.data

        user_sex = 'male'
        if hasattr(request.user, 'profile'):
            user_sex = request.user.profile.sex

        ai_report = generate_body_intelligence_report(data, sex=user_sex)
        report.ai_report = ai_report
        report.confirmed = True
        report.save()

        measurement, created = BodyCompositionMeasurement.objects.update_or_create(
            report=report,
            defaults={
                'user': request.user,
                'height': data.get('height', 175),
                'weight': data.get('weight', 70),
                'bmi': data.get('bmi', 22.8),
                'skeletal_muscle_mass': data.get('skeletal_muscle_mass', 30.0),
                'body_fat_mass': data.get('body_fat_mass', 15.0),
                'percent_body_fat': data.get('percent_body_fat', 20.0),
                'visceral_fat_level': data.get('visceral_fat_level', 5),
                'total_body_water': data.get('total_body_water', None),
                'basal_metabolic_rate': data.get('basal_metabolic_rate', None),
                'inbody_score': data.get('inbody_score', None),
                'segmental_lean': data.get('segmental_lean', {}),
                'segmental_fat': data.get('segmental_fat', {}),
                'recorded_at': report.scan_date,
            }
        )

        if hasattr(request.user, 'profile'):
            profile = request.user.profile
            profile.weight = measurement.weight
            profile.height = measurement.height
            profile.save()

        trigger_user_context_sync(request.user)

        serializer = InBodyReportSerializer(report)
        return Response(serializer.data, status=status.HTTP_200_OK)

class InBodyHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        reports = InBodyReport.objects.filter(user=request.user, confirmed=True).order_by('-scan_date')
        serializer = InBodyReportSerializer(reports, many=True)
        return Response(serializer.data)

class InBodyDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        report = get_object_or_404(InBodyReport, id=pk, user=request.user)
        serializer = InBodyReportSerializer(report)
        return Response(serializer.data)
