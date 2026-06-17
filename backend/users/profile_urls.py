from django.urls import path

from .views import (
    ProfileView,
    ChangePasswordView,
)

urlpatterns = [
    path("me/", ProfileView.as_view()),
    path(
        "change-password/",
        ChangePasswordView.as_view(),
    ),
]