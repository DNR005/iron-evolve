from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from apps.profiles.models import UserProfile
from apps.core.management.commands.seed_data import ensure_starter_exercises, ensure_starter_foods

User = get_user_model()

class Command(BaseCommand):
    help = "Wipes all user accounts and session data to start the application fresh from the beginning."

    def add_arguments(self, parser):
        parser.add_argument(
            '--no-demo',
            action='store_true',
            help='Do not recreate the default demo warrior user.',
        )

    def handle(self, *args, **options):
        self.stdout.write("--> Purging all existing user accounts, sessions, and profile data...")
        count, _ = User.objects.all().delete()
        self.stdout.write(f"--> Deleted {count} objects.")

        self.stdout.write("--> Ensuring starter exercise and nutrition libraries exist...")
        ensure_starter_exercises()
        ensure_starter_foods()

        if not options.get('no_demo'):
            self.stdout.write("--> Creating clean demo user 'warrior' at Step 1 (onboarding not completed)...")
            user = User.objects.create_user(
                username="warrior",
                email="warrior@ironforge.ai",
                password="forge123",
                first_name="Marcus",
                last_name="Vance"
            )
            profile, _ = UserProfile.objects.get_or_create(user=user)
            profile.age = 25
            profile.height = 175.0
            profile.weight = 75.0
            profile.sex = 'male'
            profile.activity_level = 'moderate'
            profile.onboarding_step = 1
            profile.onboarding_completed = False
            profile.save()
            self.stdout.write("--> Demo user 'warrior' created cleanly at Step 1.")

        self.stdout.write(self.style.SUCCESS("[SUCCESS] Application state successfully reset to the beginning!"))
