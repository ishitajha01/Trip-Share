from django.contrib import admin
from .models import Trip, TripMember, LocationUpdate

admin.site.register(Trip)
admin.site.register(TripMember)
admin.site.register(LocationUpdate)
