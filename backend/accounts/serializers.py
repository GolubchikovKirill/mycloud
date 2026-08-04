import re

from rest_framework import serializers
from rest_framework.validators import UniqueValidator

from .models import User

USERNAME_REGEX = re.compile(r'^[A-Za-z][A-Za-z0-9]{3,19}$')


def validate_username_format(value):
    if not USERNAME_REGEX.match(value):
        raise serializers.ValidationError(
            'Логин должен начинаться с буквы и содержать только латинские буквы и цифры, длина 4-20 символов.'
        )


def validate_password_complexity(value):
    if len(value) < 6:
        raise serializers.ValidationError('Пароль должен быть не короче 6 символов.')
    if not re.search(r'[A-Z]', value):
        raise serializers.ValidationError('Пароль должен содержать хотя бы одну заглавную букву.')
    if not re.search(r'\d', value):
        raise serializers.ValidationError('Пароль должен содержать хотя бы одну цифру.')
    if not re.search(r'[^A-Za-z0-9]', value):
        raise serializers.ValidationError('Пароль должен содержать хотя бы один специальный символ.')


class UserSerializer(serializers.ModelSerializer):
    is_admin = serializers.BooleanField(source='is_staff', read_only=True)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'full_name', 'is_admin']


class AdminUserSerializer(UserSerializer):
    file_count = serializers.IntegerField(read_only=True)
    files_size = serializers.IntegerField(read_only=True)
    files_url = serializers.SerializerMethodField()

    class Meta(UserSerializer.Meta):
        fields = UserSerializer.Meta.fields + ['file_count', 'files_size', 'files_url']

    def get_files_url(self, obj):
        request = self.context.get('request')
        url = f'/api/storage/files/?owner={obj.pk}'
        return request.build_absolute_uri(url) if request else url


class AdminUserUpdateSerializer(serializers.ModelSerializer):
    is_admin = serializers.BooleanField(source='is_staff')

    class Meta:
        model = User
        fields = ['is_admin']


class RegisterSerializer(serializers.ModelSerializer):
    username = serializers.CharField(
        validators=[validate_username_format, UniqueValidator(queryset=User.objects.all())]
    )
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, validators=[validate_password_complexity])

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'full_name', 'password']

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)
