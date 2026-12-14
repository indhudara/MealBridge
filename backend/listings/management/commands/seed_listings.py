from datetime import timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from users.models import User
from listings.models import Listing
from claims.models import Claim


class Command(BaseCommand):
    help = "Create MealBridge sample listings and historical rescue data."

    def add_arguments(self, parser):
        parser.add_argument(
            '--with-history',
            action='store_true',
            help='Add 30 completed rescues and 12 expired listings.'
        )
        parser.add_argument(
            '--reset',
            action='store_true',
            help='Clear existing listings and claims before seeding.'
        )

    @transaction.atomic
    def handle(self, *args, **options):
        with_history = options['with_history']
        reset = options['reset']

        if Listing.objects.exists() and not reset:
            raise CommandError(
                "Listings already exist. Use --reset to rebuild seed data."
            )

        if reset:
            Claim.objects.all().delete()
            Listing.objects.all().delete()

        donor = self.create_user(
            username='Anand',
            user_type='donor',
            is_licensed=False
        )

        ngo = self.create_user(
            username='Nisha',
            user_type='ngo',
            is_licensed=True
        )

        now = timezone.now()

        areas = [
            'Madhapur',
            'Gachibowli',
            'Kondapur',
            'Kukatpally',
            'Ameerpet',
            'Begumpet',
            'Secunderabad',
            'Banjara Hills',
        ]

        prepared_meals = [
            ('Vegetable Biryani', 'Veg'),
            ('Paneer Rice Meals', 'Veg'),
            ('Chicken Biryani', 'Non-Veg'),
            ('Dal Rice Meals', 'Veg'),
            ('Jain Thali Meals', 'Jain'),
            ('Vegetable Pulao', 'Veg'),
            ('Curd Rice Meals', 'Veg'),
            ('Chicken Curry Meals', 'Non-Veg'),
            ('Chapati and Curry', 'Veg'),
            ('Sambar Rice Meals', 'Veg'),
            ('Egg Rice Meals', 'Non-Veg'),
            ('Lemon Rice Meals', 'Veg'),
            ('Mixed Vegetable Meals', 'Veg'),
            ('Tomato Rice Meals', 'Veg'),
            ('Paneer Biryani', 'Veg'),
        ]

        packaged_food = [
            ('Packaged Biscuits', 'Veg'),
            ('Ready-to-Eat Meals', 'Veg'),
            ('Packaged Snacks', 'Veg'),
            ('Fruit Juice Packs', 'Veg'),
            ('Milk Packets', 'Veg'),
            ('Packaged Bread', 'Veg'),
            ('Breakfast Cereal Packs', 'Veg'),
            ('Instant Noodles', 'Veg'),
            ('Packaged Sweets', 'Veg'),
            ('Energy Snack Packs', 'Veg'),
            ('Packed Lunch Boxes', 'Veg'),
            ('Packaged Dry Snacks', 'Veg'),
            ('Ready Meal Containers', 'Veg'),
            ('Packaged Food Hampers', 'Veg'),
        ]

        fresh_produce = [
            ('Fresh Apples', 'Veg'),
            ('Fresh Bananas', 'Veg'),
            ('Fresh Tomatoes', 'Veg'),
            ('Fresh Potatoes', 'Veg'),
            ('Fresh Carrots', 'Veg'),
            ('Fresh Spinach', 'Veg'),
            ('Fresh Oranges', 'Veg'),
            ('Fresh Onions', 'Veg'),
            ('Fresh Cabbage', 'Veg'),
            ('Fresh Cucumbers', 'Veg'),
            ('Fresh Mangoes', 'Veg'),
            ('Fresh Cauliflower', 'Veg'),
            ('Mixed Fresh Vegetables', 'Veg'),
        ]

        grains_staples = [
            ('Rice Bags', 'Veg'),
            ('Wheat Flour Bags', 'Veg'),
            ('Toor Dal Packs', 'Veg'),
            ('Moong Dal Packs', 'Veg'),
            ('Chana Dal Packs', 'Veg'),
            ('Raw Rice Packs', 'Veg'),
            ('Ragi Flour Packs', 'Veg'),
            ('Wheat Grain Bags', 'Veg'),
            ('Mixed Pulses', 'Veg'),
            ('Urad Dal Packs', 'Veg'),
            ('Millet Grain Packs', 'Veg'),
            ('Staple Food Kits', 'Veg'),
        ]

        all_items = (
            [('Prepared Meals', item) for item in prepared_meals]
            + [('Packaged Food', item) for item in packaged_food]
            + [('Fresh Produce', item) for item in fresh_produce]
            + [('Grains & Staples', item) for item in grains_staples]
        )

        restricted_ids = {8, 22, 31, 38, 47, 54}

        # Create 54 safe listings.
        for index, (category, item) in enumerate(all_items, start=1):
            title, food_type = item

            if index <= 5:
                minutes_until_expiry = [90, 105, 110, 115, 119][index - 1]
            else:
                minutes_until_expiry = (
                    180 + (index - 6) * (8640 - 180) // 48
                )

            portions = 20 + index * 2

            Listing.objects.create(
                id=index,
                title=title,
                source_name='Annapurna Canteen',
                category=category,
                city='Hyderabad',
                area=areas[(index - 1) % len(areas)],
                portions=portions,
                estimated_weight_kg=Decimal(
                    str(round(portions * 0.35, 2))
                ),
                food_type=food_type,
                prepared_at=now - timedelta(hours=1),
                safe_until=now + timedelta(
                    minutes=minutes_until_expiry
                ),
                image_url=(
                    'https://images.unsplash.com/'
                    'photo-1547592180-85f173990554'
                ),
                is_restricted=index in restricted_ids,
                status='listed',
                donor=donor,
            )

        self.stdout.write(
            self.style.SUCCESS('Created 54 safe listings.')
        )

        if with_history:
            self.create_historical_rescues(donor, ngo, now, areas)
            self.create_expired_listings(donor, now, areas)

            self.stdout.write(
                self.style.SUCCESS(
                    'Created 30 completed rescues and 12 expired listings.'
                )
            )

        self.stdout.write(
            self.style.SUCCESS(
                f'Seeding completed. Total listings: {Listing.objects.count()}'
            )
        )

    def create_user(self, username, user_type, is_licensed):
        user, created = User.objects.get_or_create(
            username=username,
            defaults={
                'user_type': user_type,
                'is_licensed': is_licensed,
            }
        )

        user.user_type = user_type
        user.is_licensed = is_licensed
        user.set_password('secret123')
        user.save()

        return user

    def create_historical_rescues(self, donor, ngo, now, areas):
        categories = [
            'Prepared Meals',
            'Packaged Food',
            'Fresh Produce',
            'Grains & Staples',
        ]

        for index in range(1, 31):
            completed_at = now - timedelta(days=index)

            portions = 30 + index * 2
            weight = Decimal(str(round(portions * 0.35, 2)))

            listing = Listing.objects.create(
                id=54 + index,
                title=f'Completed Food Rescue {index}',
                source_name='Annapurna Canteen',
                category=categories[(index - 1) % 4],
                city='Hyderabad',
                area=areas[(index - 1) % len(areas)],
                portions=portions,
                estimated_weight_kg=weight,
                food_type='Veg',
                prepared_at=completed_at - timedelta(hours=2),
                safe_until=completed_at + timedelta(hours=3),
                image_url=(
                    'https://images.unsplash.com/'
                    'photo-1547592180-85f173990554'
                ),
                is_restricted=False,
                status='distributed',
                donor=donor,
            )

            created_at = completed_at - timedelta(hours=5)

            Listing.objects.filter(pk=listing.pk).update(
                created_at=created_at
            )

            claim = Claim.objects.create(
                listing=listing,
                ngo=ngo,
                volunteer_name='Nisha Volunteer',
                volunteer_phone='9000000000',
                pickup_code=f'{1000 + index}',
                status='distributed',
                people_fed=portions,
                listing_title=listing.title,
                source_name=listing.source_name,
                portions_claimed=portions,
                estimated_weight_kg=weight,
            )

            Claim.objects.filter(pk=claim.pk).update(
                claimed_at=completed_at - timedelta(hours=4),
                picked_up_at=completed_at - timedelta(hours=2),
                distributed_at=completed_at,
            )

    def create_expired_listings(self, donor, now, areas):
        for index in range(12):
            listing_id = 100 + index
            portions = 15 + index * 2

            Listing.objects.create(
                id=listing_id,
                title=f'Expired Food Listing {index + 1}',
                source_name='Annapurna Canteen',
                category='Prepared Meals',
                city='Hyderabad',
                area=areas[index % len(areas)],
                portions=portions,
                estimated_weight_kg=Decimal(
                    str(round(portions * 0.35, 2))
                ),
                food_type='Veg',
                prepared_at=now - timedelta(days=2),
                safe_until=now - timedelta(hours=index + 1),
                image_url=(
                    'https://images.unsplash.com/'
                    'photo-1547592180-85f173990554'
                ),
                is_restricted=False,
                status='listed',
                donor=donor,
            )