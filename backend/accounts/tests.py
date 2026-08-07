from rest_framework import status
from rest_framework.test import APITestCase

from .models import User


class RegisterValidationTests(APITestCase):
    url = '/api/accounts/register/'

    def payload(self, **overrides):
        data = {'username': 'gooduser', 'email': 'good@example.com', 'password': 'Passw0rd!'}
        data.update(overrides)
        return data

    def test_username_must_start_with_letter(self):
        response = self.client.post(self.url, self.payload(username='1abc'))
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('username', response.data)

    def test_password_requires_special_character(self):
        response = self.client.post(self.url, self.payload(password='Password1'))
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('password', response.data)

    def test_email_must_be_valid(self):
        response = self.client.post(self.url, self.payload(email='not-an-email'))
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('email', response.data)

    def test_valid_payload_creates_user(self):
        response = self.client.post(self.url, self.payload())
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        user = User.objects.get(username='gooduser')
        self.assertTrue(user.check_password('Passw0rd!'))
        self.assertEqual(user.storage_path, f'user_{user.pk}')


class AuthFlowTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='testuser', email='t@example.com', password='Passw0rd!')

    def test_login_wrong_password_fails(self):
        response = self.client.post('/api/accounts/login/', {'username': 'testuser', 'password': 'wrong'})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_then_me(self):
        response = self.client.post('/api/accounts/login/', {'username': 'testuser', 'password': 'Passw0rd!'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        response = self.client.get('/api/accounts/me/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['username'], 'testuser')

    def test_me_requires_authentication(self):
        response = self.client.get('/api/accounts/me/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)


class AdminUserManagementTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(username='testadmin', email='a@example.com', password='Passw0rd!')
        self.plain_user = User.objects.create_user(username='plainuser', email='p@example.com', password='Passw0rd!')

    def test_plain_user_cannot_list_users(self):
        self.client.force_authenticate(self.plain_user)
        response = self.client.get('/api/accounts/users/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_list_users_with_file_stats(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get('/api/accounts/users/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        usernames = {row['username'] for row in response.data}
        self.assertTrue({'testadmin', 'plainuser'}.issubset(usernames))
        self.assertIn('file_count', response.data[0])

    def test_admin_can_toggle_admin_flag(self):
        self.client.force_authenticate(self.admin)
        response = self.client.patch(f'/api/accounts/users/{self.plain_user.pk}/', {'is_admin': True})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.plain_user.refresh_from_db()
        self.assertTrue(self.plain_user.is_staff)

    def test_admin_can_delete_user(self):
        self.client.force_authenticate(self.admin)
        response = self.client.delete(f'/api/accounts/users/{self.plain_user.pk}/')
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(User.objects.filter(pk=self.plain_user.pk).exists())
