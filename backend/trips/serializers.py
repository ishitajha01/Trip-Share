from rest_framework import serializers

from .models import Trip, TripMember


class TripMemberSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    user_id = serializers.IntegerField(source='user.id', read_only=True)

    class Meta:
        model = TripMember
        fields = [
            'id',
            'user_id',
            'username',
            'role',
            'is_online',
            'joined_at',
        ]


class TripSerializer(serializers.ModelSerializer):
    is_private = serializers.BooleanField(write_only=True, required=False, default=True)
    trip_members = TripMemberSerializer(source='members', many=True, read_only=True)

    class Meta:
        model = Trip
        fields = [
            'id',
            'name',
            'description',
            'start_date',
            'end_date',
            'is_private',
            'is_public',
            'status',
            'invite_code',
            'trip_members',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'is_public',
            'status',
            'invite_code',
            'trip_members',
            'created_at',
            'updated_at',
        ]

    def create(self, validated_data):
        is_private = validated_data.pop('is_private', True)
        owner = self.context['request'].user
        trip = Trip.objects.create(
            owner=owner,
            is_public=not is_private,
            **validated_data,
        )
        TripMember.objects.create(trip=trip, user=owner, role='owner', is_online=True)
        return trip

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['is_private'] = not instance.is_public
        return data
