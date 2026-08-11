from django.http import FileResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import StoredFile
from .serializers import StoredFileSerializer, StoredFileUpdateSerializer


def build_download_response(stored_file):
    # Файл мог быть удалён с диска в обход приложения (руками, бэкапом и т. п.) —
    # без этой проверки FileResponse уронит необработанный FileNotFoundError.
    if not stored_file.file.storage.exists(stored_file.file.name):
        return Response({'detail': 'Файл не найден на сервере.'}, status=status.HTTP_404_NOT_FOUND)
    stored_file.last_downloaded_at = timezone.now()
    stored_file.save(update_fields=['last_downloaded_at'])
    return FileResponse(stored_file.file.open('rb'), as_attachment=True, filename=stored_file.original_name)


class StoredFileViewSet(viewsets.ModelViewSet):
    def get_queryset(self):
        user = self.request.user
        owner_id = self.request.query_params.get('owner')
        if user.is_staff and owner_id:
            return StoredFile.objects.filter(owner_id=owner_id)
        return StoredFile.objects.filter(owner=user)

    def get_serializer_class(self):
        if self.action in ('update', 'partial_update'):
            return StoredFileUpdateSerializer
        return StoredFileSerializer

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=['get'])
    def download(self, request, pk=None):
        return build_download_response(self.get_object())


class ShareDownloadView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, token):
        stored_file = get_object_or_404(StoredFile, share_token=token)
        return build_download_response(stored_file)
