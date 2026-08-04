from django.http import FileResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import StoredFile
from .serializers import StoredFileSerializer, StoredFileUpdateSerializer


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

    def perform_destroy(self, instance):
        instance.file.delete(save=False)
        instance.delete()

    @action(detail=True, methods=['get'])
    def download(self, request, pk=None):
        stored_file = self.get_object()
        stored_file.last_downloaded_at = timezone.now()
        stored_file.save(update_fields=['last_downloaded_at'])
        return FileResponse(stored_file.file.open('rb'), as_attachment=True, filename=stored_file.original_name)


class ShareDownloadView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, token):
        stored_file = get_object_or_404(StoredFile, share_token=token)
        stored_file.last_downloaded_at = timezone.now()
        stored_file.save(update_fields=['last_downloaded_at'])
        return FileResponse(stored_file.file.open('rb'), as_attachment=True, filename=stored_file.original_name)
