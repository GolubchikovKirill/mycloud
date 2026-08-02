from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

app_name = 'storage'

router = DefaultRouter()
router.register('files', views.StoredFileViewSet, basename='file')

urlpatterns = [
    path('share/<uuid:token>/', views.ShareDownloadView.as_view(), name='share-download'),
    path('', include(router.urls)),
]
