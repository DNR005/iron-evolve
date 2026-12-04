from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth.models import User
from .models import UserActivityLog, log_user_activity
from .serializers import RegisterSerializer, UserSerializer, UserActivityLogSerializer

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        if 'username' in attrs and isinstance(attrs['username'], str):
            raw_user = attrs['username'].strip()
            if not User.objects.filter(username=raw_user).exists():
                alt_user = raw_user.replace(' ', '_')
                if User.objects.filter(username=alt_user).exists():
                    attrs['username'] = alt_user

        data = super().validate(attrs)
        user = self.user
        
        # Log successful user login
        request = self.context.get('request')
        log_user_activity(user, 'LOGIN', request=request, details={'source': 'web_jwt'})

        data['user'] = {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'full_name': f"{user.first_name} {user.last_name}".strip() or user.username,
        }
        if hasattr(user, 'profile'):
            data['onboarding_completed'] = user.profile.onboarding_completed
            data['current_step'] = user.profile.onboarding_step
        else:
            data['onboarding_completed'] = False
            data['current_step'] = 1
        return data

class CustomLoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            refresh = RefreshToken.for_user(user)
            
            # Log registration & immediate session start
            log_user_activity(user, 'REGISTER', request=request, details={'username': user.username})
            log_user_activity(user, 'LOGIN', request=request, details={'source': 'registration_auto'})

            onboarding_completed = False
            current_step = 1
            if hasattr(user, 'profile'):
                onboarding_completed = user.profile.onboarding_completed
                current_step = user.profile.onboarding_step

            return Response({
                'user': {
                    'id': user.id,
                    'username': user.username,
                    'email': user.email,
                    'full_name': f"{user.first_name} {user.last_name}".strip() or user.username,
                },
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'onboarding_completed': onboarding_completed,
                'current_step': current_step,
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class CurrentUserView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        onboarding_completed = False
        current_step = 1
        if hasattr(user, 'profile'):
            onboarding_completed = user.profile.onboarding_completed
            current_step = user.profile.onboarding_step
            
        return Response({
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'full_name': f"{user.first_name} {user.last_name}".strip() or user.username,
            'onboarding_completed': onboarding_completed,
            'current_step': current_step,
        })

class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        if user and user.is_authenticated:
            log_user_activity(user, 'LOGOUT', request=request, details={'notes': 'User logged out'})

        try:
            refresh_token = request.data.get("refresh")
            if refresh_token:
                token = RefreshToken(refresh_token)
                token.blacklist()
            return Response({"detail": "Successfully logged out."}, status=status.HTTP_200_OK)
        except Exception:
            return Response({"detail": "Logged out."}, status=status.HTTP_200_OK)

class UserActivityHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        logs = UserActivityLog.objects.filter(user=request.user).order_by('-timestamp')[:50]
        serializer = UserActivityLogSerializer(logs, many=True)
        return Response({
            'count': logs.count(),
            'activities': serializer.data
        })
