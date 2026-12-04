from rest_framework import serializers
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from .models import UserActivityLog

class UserActivityLogSerializer(serializers.ModelSerializer):
    formatted_date = serializers.SerializerMethodField()
    formatted_time = serializers.SerializerMethodField()

    class Meta:
        model = UserActivityLog
        fields = ('id', 'action', 'ip_address', 'details', 'timestamp', 'formatted_date', 'formatted_time')

    def get_formatted_date(self, obj):
        from django.utils import timezone
        return timezone.localtime(obj.timestamp).strftime('%A, %B %d, %Y')

    def get_formatted_time(self, obj):
        from django.utils import timezone
        return timezone.localtime(obj.timestamp).strftime('%I:%M %p')

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'first_name', 'last_name', 'date_joined')
        read_only_fields = ('id', 'date_joined')

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True, required=True)
    full_name = serializers.CharField(write_only=True, required=False, default="")

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'password', 'password_confirm', 'full_name')

    def to_internal_value(self, data):
        # Auto-sanitize username: strip spaces and replace internal spaces with underscores
        if 'username' in data and isinstance(data['username'], str):
            mutable_data = data.copy() if hasattr(data, 'copy') else dict(data)
            mutable_data['username'] = mutable_data['username'].strip().replace(' ', '_')
            data = mutable_data
        return super().to_internal_value(data)

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({"password": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        full_name = validated_data.pop('full_name', '')
        
        first_name = ""
        last_name = ""
        if full_name:
            parts = full_name.strip().split(' ', 1)
            first_name = parts[0]
            if len(parts) > 1:
                last_name = parts[1]
                
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            password=validated_data['password'],
            first_name=first_name,
            last_name=last_name
        )
        return user
