import shutil
import tempfile

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from .models import StoredFile

MEDIA_ROOT = tempfile.mkdtemp()


@override_settings(MEDIA_ROOT=MEDIA_ROOT)
class StoredFileTests(APITestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA_ROOT, ignore_errors=True)

    def setUp(self):
        self.owner = User.objects.create_user(username='owner', email='o@example.com', password='Passw0rd!')
        self.other = User.objects.create_user(username='other', email='x@example.com', password='Passw0rd!')
        self.admin = User.objects.create_superuser(username='testadmin', email='a@example.com', password='Passw0rd!')

    def upload(self, user, name='test.txt', content=b'hello world'):
        self.client.force_authenticate(user)
        return self.client.post(
            '/api/storage/files/', {'file': SimpleUploadedFile(name, content)}, format='multipart'
        )

    def test_upload_sets_original_name_size_and_owner(self):
        response = self.upload(self.owner)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        stored_file = StoredFile.objects.get(pk=response.data['id'])
        self.assertEqual(stored_file.owner, self.owner)
        self.assertEqual(stored_file.original_name, 'test.txt')
        self.assertEqual(stored_file.size, len(b'hello world'))

    def test_list_only_returns_own_files(self):
        self.upload(self.owner)
        self.client.force_authenticate(self.other)
        response = self.client.get('/api/storage/files/')
        self.assertEqual(response.data, [])

    def test_admin_sees_own_files_by_default(self):
        self.upload(self.owner)
        self.client.force_authenticate(self.admin)
        response = self.client.get('/api/storage/files/')
        self.assertEqual(response.data, [])

    def test_admin_can_browse_other_users_storage_via_owner_param(self):
        self.upload(self.owner)
        self.client.force_authenticate(self.admin)
        response = self.client.get(f'/api/storage/files/?owner={self.owner.pk}')
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['original_name'], 'test.txt')

    def test_plain_user_cannot_browse_via_owner_param(self):
        self.upload(self.owner)
        self.client.force_authenticate(self.other)
        response = self.client.get(f'/api/storage/files/?owner={self.owner.pk}')
        self.assertEqual(response.data, [])

    def test_download_updates_last_downloaded_at(self):
        response = self.upload(self.owner)
        stored_file = StoredFile.objects.get(pk=response.data['id'])
        self.assertIsNone(stored_file.last_downloaded_at)
        response = self.client.get(f'/api/storage/files/{stored_file.pk}/download/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        stored_file.refresh_from_db()
        self.assertIsNotNone(stored_file.last_downloaded_at)

    def test_share_link_works_without_authentication(self):
        response = self.upload(self.owner)
        share_token = response.data['share_url'].rstrip('/').rsplit('/', 1)[1]
        self.client.force_authenticate(None)
        response = self.client.get(f'/api/storage/share/{share_token}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_delete_removes_physical_file(self):
        response = self.upload(self.owner)
        stored_file = StoredFile.objects.get(pk=response.data['id'])
        storage = stored_file.file.storage
        file_name = stored_file.file.name
        self.assertTrue(storage.exists(file_name))
        response = self.client.delete(f'/api/storage/files/{stored_file.pk}/')
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(storage.exists(file_name))

    def test_deleting_owner_removes_physical_file(self):
        # Удаление пользователя каскадно удаляет StoredFile напрямую через ORM, минуя view —
        # физический файл должен чиститься сигналом, а не только явным perform_destroy.
        response = self.upload(self.owner)
        stored_file = StoredFile.objects.get(pk=response.data['id'])
        storage = stored_file.file.storage
        file_name = stored_file.file.name
        self.assertTrue(storage.exists(file_name))
        self.owner.delete()
        self.assertFalse(storage.exists(file_name))
