import shutil
import tempfile

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework import serializers, status
from rest_framework.test import APITestCase

from accounts.models import User
from .models import StoredFile
from .serializers import MAX_UPLOAD_SIZE, StoredFileSerializer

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

    def test_duplicate_original_names_do_not_collide_on_disk(self):
        first = self.upload(self.owner, content=b'first version')
        second = self.upload(self.owner, content=b'second version')
        first_file = StoredFile.objects.get(pk=first.data['id'])
        second_file = StoredFile.objects.get(pk=second.data['id'])
        self.assertEqual(first_file.original_name, second_file.original_name)
        self.assertNotEqual(first_file.file.name, second_file.file.name)
        self.assertEqual(first_file.file.read(), b'first version')
        self.assertEqual(second_file.file.read(), b'second version')

    def test_serializer_rejects_oversized_file(self):
        # Через реальный HTTP-запрос Django пересчитывает size по факту переданных байт,
        # поэтому лимит проверяем напрямую на сериализаторе, не гоняя гигабайты по сети в тесте.
        big_file = SimpleUploadedFile('big.bin', b'x')
        big_file.size = MAX_UPLOAD_SIZE + 1
        with self.assertRaises(serializers.ValidationError):
            StoredFileSerializer().validate_file(big_file)

    def test_download_404_when_physical_file_missing(self):
        response = self.upload(self.owner)
        stored_file = StoredFile.objects.get(pk=response.data['id'])
        stored_file.file.storage.delete(stored_file.file.name)
        response = self.client.get(f'/api/storage/files/{stored_file.pk}/download/')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_share_link_404_when_physical_file_missing(self):
        response = self.upload(self.owner)
        stored_file = StoredFile.objects.get(pk=response.data['id'])
        share_token = response.data['share_url'].rstrip('/').rsplit('/', 1)[1]
        stored_file.file.storage.delete(stored_file.file.name)
        self.client.force_authenticate(None)
        response = self.client.get(f'/api/storage/share/{share_token}/')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
