from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import UserProfile
from .serializers import UserProfileSerializer

class ProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        serializer = UserProfileSerializer(profile)
        return Response(serializer.data)

    def patch(self, request):
        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        
        # Also allow updating user full name
        full_name = request.data.get('full_name')
        if full_name is not None:
            parts = full_name.strip().split(' ', 1)
            request.user.first_name = parts[0]
            request.user.last_name = parts[1] if len(parts) > 1 else ""
            request.user.save()

        serializer = UserProfileSerializer(profile, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class OnboardingStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        return Response({
            'current_step': profile.onboarding_step,
            'completed': profile.onboarding_completed,
            'age': profile.age,
            'height': profile.height,
            'weight': profile.weight,
            'sex': profile.sex,
            'activity_level': profile.activity_level,
        })

    def patch(self, request):
        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        step = request.data.get('step')
        completed = request.data.get('completed')

        if step is not None:
            profile.onboarding_step = int(step)
        if completed is not None:
            profile.onboarding_completed = bool(completed)
        
        # Save any profile updates passed during onboarding
        for field in ['age', 'height', 'weight', 'sex', 'activity_level']:
            if field in request.data:
                setattr(profile, field, request.data[field])

        profile.save()
        return Response({
            'current_step': profile.onboarding_step,
            'completed': profile.onboarding_completed,
            'detail': 'Onboarding status updated successfully'
        })
