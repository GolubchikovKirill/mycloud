import os

from django.db import migrations


def populate_storage_path(apps, schema_editor):
    User = apps.get_model('accounts', 'User')
    for user in User.objects.filter(storage_path=''):
        user.storage_path = f'user_{user.pk}'
        user.save(update_fields=['storage_path'])


def create_default_admin(apps, schema_editor):
    User = apps.get_model('accounts', 'User')
    if User.objects.filter(username='admin').exists():
        return
    password = os.environ.get('DJANGO_ADMIN_PASSWORD', 'admin12345')
    user = User.objects.create_superuser(username='admin', email='admin@example.com', password=password)
    user.full_name = 'Administrator'
    user.storage_path = f'user_{user.pk}'
    user.save(update_fields=['full_name', 'storage_path'])


def noop(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0002_user_storage_path'),
    ]

    operations = [
        migrations.RunPython(populate_storage_path, noop),
        migrations.RunPython(create_default_admin, noop),
    ]
