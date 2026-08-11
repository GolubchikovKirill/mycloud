from rest_framework import serializers

from .models import StoredFile

MAX_UPLOAD_SIZE = 100 * 1024 * 1024  # 100 МБ — синхронизировано с client_max_body_size в nginx


class StoredFileSerializer(serializers.ModelSerializer):
    file = serializers.FileField(write_only=True, required=True)
    download_url = serializers.SerializerMethodField()
    share_url = serializers.SerializerMethodField()

    class Meta:
        model = StoredFile
        fields = [
            'id', 'file', 'original_name', 'size', 'comment',
            'uploaded_at', 'last_downloaded_at', 'download_url', 'share_url',
        ]
        read_only_fields = ['original_name', 'size', 'uploaded_at', 'last_downloaded_at']

    def validate_file(self, value):
        if value.size > MAX_UPLOAD_SIZE:
            raise serializers.ValidationError('Файл не должен превышать 100 МБ.')
        return value

    def get_download_url(self, obj):
        request = self.context.get('request')
        url = f'/api/storage/files/{obj.pk}/download/'
        return request.build_absolute_uri(url) if request else url

    def get_share_url(self, obj):
        request = self.context.get('request')
        url = f'/api/storage/share/{obj.share_token}/'
        return request.build_absolute_uri(url) if request else url


class StoredFileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = StoredFile
        fields = ['original_name', 'comment']
