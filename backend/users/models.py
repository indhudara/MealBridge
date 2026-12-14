from django.db import models
from django.contrib.auth.models import AbstractUser
# Create your models here.

class User(AbstractUser):
    USER_TYPE_CHOICES=[('donor','Donor'),('ngo','NGO')]
    user_type=models.CharField(max_length=10,choices=USER_TYPE_CHOICES,default='ngo')
    is_licensed=models.BooleanField(default=False)