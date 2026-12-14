from django.db import models
from django.db.models import Q
# Create your models here.

class Claim(models.Model):

    STATUS_CHOICES = [
        ('claimed', 'Claimed'),
        ('picked_up', 'Picked Up'),
        ('distributed', 'Distributed'),
        ('released', 'Released'),
    ]

    listing = models.ForeignKey(
        'listings.Listing',
        on_delete=models.CASCADE,
        related_name='claims'
    )

    ngo = models.ForeignKey(
        'users.User',
        on_delete=models.CASCADE,
        related_name='claims'
    )

    volunteer_name = models.CharField(max_length=150)

    volunteer_phone = models.CharField(max_length=15)

    pickup_code = models.CharField(max_length=4)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='claimed'
    )

    people_fed = models.PositiveIntegerField(
        null=True,
        blank=True
    )

    # Listing snapshots
    listing_title = models.CharField(max_length=255)

    source_name = models.CharField(max_length=255)

    portions_claimed = models.PositiveIntegerField()

    estimated_weight_kg = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    claimed_at = models.DateTimeField(auto_now_add=True)

    picked_up_at = models.DateTimeField(
        null=True,
        blank=True
    )

    distributed_at = models.DateTimeField(
        null=True,
        blank=True
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['listing'],
                condition=~Q(status='released'),
                name='unique_active_claim_per_listing'
            )
        ]

    def __str__(self):
        return f"{self.listing_title} - {self.ngo.username}"
    
    
class Rating(models.Model):

    claim = models.OneToOneField(
        Claim,
        on_delete=models.CASCADE,
        related_name='rating'
    )

    rating = models.PositiveSmallIntegerField()

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(rating__gte=1) & Q(rating__lte=5),
                name='rating_between_1_and_5'
            )
        ]

    def __str__(self):
        return f"{self.claim.ngo.username} - {self.rating} Stars"