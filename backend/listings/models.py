from django.db import models
from django.utils import timezone
# Create your models here.

class Listing(models.Model):

    CATEGORY_CHOICES = [
        ('Prepared Meals', 'Prepared Meals'),
        ('Packaged Food', 'Packaged Food'),
        ('Fresh Produce', 'Fresh Produce'),
        ('Grains & Staples', 'Grains & Staples'),
        ('Bakery', 'Bakery'),
    ]

    FOOD_TYPE_CHOICES = [
        ('Veg', 'Veg'),
        ('Non-Veg', 'Non-Veg'),
        ('Jain', 'Jain'),
    ]

    STATUS_CHOICES = [
        ('listed', 'Listed'),
        ('claimed', 'Claimed'),
        ('picked_up', 'Picked Up'),
        ('distributed', 'Distributed'),
        ('cancelled', 'Cancelled'),
    ]

    title = models.CharField(max_length=255)

    source_name = models.CharField(max_length=255)

    category = models.CharField(
        max_length=50,
        choices=CATEGORY_CHOICES
    )

    city = models.CharField(max_length=100)

    area = models.CharField(max_length=100)

    portions = models.PositiveIntegerField()

    estimated_weight_kg = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    food_type = models.CharField(
        max_length=20,
        choices=FOOD_TYPE_CHOICES
    )

    prepared_at = models.DateTimeField()

    safe_until = models.DateTimeField()

    image_url = models.URLField(blank=True)
    image_file=models.ImageField(
        upload_to='food_images/',
        blank=True,
        null=True
    )

    is_restricted = models.BooleanField(default=False)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='listed'
    )

    donor = models.ForeignKey(
        'users.User',
        on_delete=models.CASCADE,
        related_name='listings'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def is_expired(self):
        return self.safe_until <= timezone.now()

    @property
    def minutes_left(self):
        remaining = (self.safe_until - timezone.now()).total_seconds()
        return max(0, int(remaining // 60))

    @property
    def is_available(self):
        return self.status == 'listed' and not self.is_expired

    def __str__(self):
        return self.title