// src/screens/trips/CreateTripScreen.jsx
// SCAFFOLD — Intern 2 (I2) | Trips & Invite Domain
// Phase: Live DateTimePicker + Full Form Interactivity
//
// PURPOSE:
//   Fully interactive trip creation form.
//   - All inputs controlled via local useState
//   - Native DateTimePicker modals for start and end date selection
//   - Client-side validation before payload assembly
//   - Passes newTripPayload to TripDetail as route param for sandbox testing
//
// TODO (Next Phase — Redux Integration):
//   [ ] Import and dispatch createTrip thunk from ../../store/tripSlice
//   [ ] Replace navigation.navigate('TripDetail', ...) with dispatch(createTrip(payload))
//   [ ] Read loading + error from Redux — show ActivityIndicator and error banner
//   [ ] On createTrip.fulfilled — navigate with real server-returned tripId

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Platform,
  Image,       // ← added for conditional cover image rendering
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker'; // ← image picker import

// ── Helper — format a Date object into a clean display string ─────────────────
// Used in both date picker buttons and in the assembled payload.
// toLocaleDateString() respects the device locale automatically.
const formatDate = (date) =>
  date.toLocaleDateString(undefined, {
    year:  'numeric',
    month: 'long',
    day:   'numeric',
  });

export default function CreateTripScreen({ navigation }) {

  // ── Form state ────────────────────────────────────────────────────────────
  // Every visible field has a paired state variable.
  // startDate and endDate default to today so the picker opens at a sensible
  // position and the button always shows a real date string, never a blank.
  const [name, setName]               = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate]     = useState(new Date());
  const [endDate, setEndDate]         = useState(new Date());
  const [is_private, setIsPrivate]    = useState(true);

  // ── Cover image state ─────────────────────────────────────────────────────
  // Null = no image selected (show placeholder icon).
  // String = local file URI returned by ImagePicker after user selects photo.
  const [coverImageUri, setCoverImageUri] = useState(null);

  // ── DateTimePicker visibility flags ──────────────────────────────────────
  // Each picker is a modal overlay — controlled by these two booleans.
  // Only one picker is ever open at a time.
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker,   setShowEndPicker]   = useState(false);

  // ── Inline validation error state ────────────────────────────────────────
  // Empty string = no error shown. Set to a message string to display inline.
  const [nameError, setNameError] = useState('');
  const [dateError, setDateError] = useState('');

  // ── Image picker function ─────────────────────────────────────────────────
  // 1. Requests media library permissions.
  // 2. Launches the phone gallery with editing + aspect ratio configured.
  // 3. On confirmed selection, updates coverImageUri state.
  const pickImage = async () => {
    // Step 1 — request permission
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      // Permission denied — silent fail in scaffold phase.
      // TODO: Show user-facing alert explaining why permission is needed.
      return;
    }

    // Step 2 — launch gallery
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],   // matches hero image aspect ratio in TripDetailScreen
      quality: 1,
    });

    // Step 3 — store URI if user confirmed (did not cancel)
    if (!result.canceled && result.assets && result.assets.length > 0) {
      setCoverImageUri(result.assets[0].uri);
    }
  };

  // ── DateTimePicker onChange handlers ─────────────────────────────────────
  // On Android, the picker fires onChange on every tap (including dismissal).
  // On iOS, it fires continuously as the user scrolls the wheel.
  // In both cases: if the user confirmed a date (event.type === 'set'),
  // save the new value. Always hide the picker afterwards.

  const onStartDateChange = (event, selectedDate) => {
    // Always close the picker — user either confirmed or cancelled
    setShowStartPicker(false);
    if (event.type === 'set' && selectedDate) {
      setStartDate(selectedDate);
      // If the new start date is after the current end date, push end date
      // forward by the same offset to keep the range logical
      if (selectedDate > endDate) {
        setEndDate(selectedDate);
      }
      // Clear date error as soon as a valid selection is made
      if (dateError) setDateError('');
    }
  };

  const onEndDateChange = (event, selectedDate) => {
    setShowEndPicker(false);
    if (event.type === 'set' && selectedDate) {
      setEndDate(selectedDate);
      if (dateError) setDateError('');
    }
  };

  // ── Validation + payload assembly + navigation ────────────────────────────
  // TODO (Next Phase): Replace navigation.navigate with dispatch(createTrip(payload))
  const onCreatePress = () => {
    // Reset all previous errors on each submission attempt
    setNameError('');
    setDateError('');

    let isValid = true;

    // Rule 1 — Trip Name is required and must be at least 3 characters
    if (!name.trim()) {
      setNameError('Trip name is required.');
      isValid = false;
    } else if (name.trim().length < 3) {
      setNameError('Trip name must be at least 3 characters.');
      isValid = false;
    }

    // Rule 2 — End date must not be before start date
    // startDate and endDate are always real Date objects (defaulted to today),
    // so this comparison is safe without a null check.
    if (endDate < startDate) {
      setDateError('End date cannot be before the start date.');
      isValid = false;
    }

    if (!isValid) return; // Errors are displayed inline — stop here

    // ── All validation passed — assemble payload ──────────────────────────
    // Dates are stored as ISO strings for serialisation compatibility.
    // The full Date object is also included so TripDetail can render it
    // without re-parsing if needed.
    // coverImageUri is included so TripDetailScreen can render the selected
    // cover photo in its hero ImageBackground.
    // TODO (Next Phase): Pass payload to dispatch(createTrip(payload)) instead.
    const newTripPayload = {
      name:             name.trim(),
      description:      description.trim(),
      start_date:       startDate.toISOString(),
      end_date:         endDate.toISOString(),
      is_private,
      // Human-readable strings pre-formatted for display in TripDetail
      startDateDisplay: formatDate(startDate),
      endDateDisplay:   formatDate(endDate),
      dateRange:        `${formatDate(startDate)} - ${formatDate(endDate)}`,
      // Cover image local URI — null if user skipped image selection
      coverImageUri:    coverImageUri,
    };

    console.log('[CreateTripScreen] Payload ready for dispatch:', newTripPayload);

    // ── Sandbox navigation — passes full payload as route param ──────────
    // TripDetail can read this via: const { passedTripData } = route.params || {}
    // TODO (Next Phase): Replace this navigate call with Redux thunk dispatch.
    navigation.navigate('TripDetail', { passedTripData: newTripPayload });
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.headerBackBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.headerBackChevron}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create New Trip</Text>
        {/* Spacer keeps title optically centered */}
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >

        {/* ── Cover Image / Upload Box ──────────────────────────────────── */}
        {/*
          Tapping this area triggers pickImage().
          - If coverImageUri is null  → show the default mountain icon placeholder.
          - If coverImageUri is set   → render the selected photo filling the box.
          The dashed border, dimensions, and borderRadius are preserved exactly.
        */}
        <TouchableOpacity style={styles.uploadBox} activeOpacity={0.7} onPress={pickImage}>
          {coverImageUri ? (
            // ── Selected image fills the upload box completely ──────────
            <Image
              source={{ uri: coverImageUri }}
              style={styles.uploadPreviewImage}
              resizeMode="cover"
            />
          ) : (
            // ── Default placeholder icon (unchanged) ────────────────────
            <View style={styles.uploadIconFrame}>
              <Text style={styles.uploadIconEmoji}>🏔️</Text>
              <View style={styles.uploadPlusBadge}>
                <Text style={styles.uploadPlusText}>+</Text>
              </View>
            </View>
          )}
        </TouchableOpacity>

        {/* ── Trip Name ─────────────────────────────────────────────────── */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Trip Name</Text>
          <TextInput
            style={[styles.textInput, nameError ? styles.textInputError : null]}
            placeholder="Goa Friends Trip"
            placeholderTextColor="#9CA3AF"
            value={name}
            onChangeText={(text) => {
              setName(text);
              if (nameError) setNameError('');
            }}
            returnKeyType="next"
            autoCapitalize="words"
          />
          {nameError ? <Text style={styles.fieldError}>{nameError}</Text> : null}
        </View>

        {/* ── Description ───────────────────────────────────────────────── */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Description</Text>
          <TextInput
            style={[styles.textInput, styles.textInputMultiline]}
            placeholder="Trip to Goa for 5 days with friends."
            placeholderTextColor="#9CA3AF"
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            value={description}
            onChangeText={setDescription}
          />
        </View>

        {/* ── Start Date ────────────────────────────────────────────────── */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Start Date</Text>
          {/*
            Tapping this row sets showStartPicker = true, which renders the
            native DateTimePicker modal below. The displayed string is always
            a real formatted Date — never a hardcoded placeholder.
          */}
          <TouchableOpacity
            style={[styles.datePickerRow, dateError ? styles.datePickerRowError : null]}
            activeOpacity={0.7}
            onPress={() => setShowStartPicker(true)}
          >
            <Text style={styles.datePickerTextSelected}>
              {formatDate(startDate)}
            </Text>
            <Text style={styles.calendarIcon}>📅</Text>
          </TouchableOpacity>
        </View>

        {/* ── End Date ──────────────────────────────────────────────────── */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>End Date</Text>
          <TouchableOpacity
            style={[styles.datePickerRow, dateError ? styles.datePickerRowError : null]}
            activeOpacity={0.7}
            onPress={() => setShowEndPicker(true)}
          >
            <Text style={styles.datePickerTextSelected}>
              {formatDate(endDate)}
            </Text>
            <Text style={styles.calendarIcon}>📅</Text>
          </TouchableOpacity>
          {/* Shared date error displayed below the End Date row */}
          {dateError ? <Text style={styles.fieldError}>{dateError}</Text> : null}
        </View>

        {/* ── Privacy Toggle ────────────────────────────────────────────── */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Privacy</Text>
          <View style={styles.radioRow}>

            {/* Private option */}
            <TouchableOpacity
              style={styles.radioOption}
              onPress={() => setIsPrivate(true)}
              activeOpacity={0.7}
            >
              <View style={[styles.radioRing, is_private && styles.radioRingActive]}>
                {is_private && <View style={styles.radioFill} />}
              </View>
              <Text style={[styles.radioLabel, is_private && styles.radioLabelActive]}>
                Private
              </Text>
            </TouchableOpacity>

            {/* Public option */}
            <TouchableOpacity
              style={styles.radioOption}
              onPress={() => setIsPrivate(false)}
              activeOpacity={0.7}
            >
              <View style={[styles.radioRing, !is_private && styles.radioRingActive]}>
                {!is_private && <View style={styles.radioFill} />}
              </View>
              <Text style={[styles.radioLabel, !is_private && styles.radioLabelActive]}>
                Public
              </Text>
            </TouchableOpacity>

          </View>
        </View>

      </ScrollView>

      {/* ══════════════════════════════════════════════════════════════════════
          ── NATIVE DATE PICKER MODALS ────────────────────────────────────────
          ══════════════════════════════════════════════════════════════════════
          Rendered conditionally — only mounted when their visibility flag is
          true. On Android this produces a dialog overlay. On iOS it produces
          an inline spinner wheel (mode="date" keeps it date-only).

          Both pickers are rendered OUTSIDE the ScrollView and footer so they
          sit at the top of the component tree and are never clipped by layout.
          ══════════════════════════════════════════════════════════════════════ */}

      {showStartPicker && (
        <DateTimePicker
          value={startDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onStartDateChange}
          // Prevent selecting a start date in the past — optional UX guard
          // minimumDate={new Date()}
        />
      )}

      {showEndPicker && (
        <DateTimePicker
          value={endDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onEndDateChange}
          // End date minimum is the current start date
          minimumDate={startDate}
        />
      )}

      {/* ── Footer: Create Trip button ────────────────────────────────────── */}
      {/*
        onCreatePress runs validation, assembles newTripPayload, and navigates
        to TripDetail with the full payload as a route param.
        TODO (Next Phase): Replace navigate with dispatch(createTrip(newTripPayload))
      */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.createButton}
          activeOpacity={0.85}
          onPress={onCreatePress}
        >
          <Text style={styles.createButtonText}>Create Trip</Text>
        </TouchableOpacity>
      </View>

    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
// All original styles preserved exactly. One new rule added:
//   uploadPreviewImage — makes the selected photo fill the upload box flush.
const styles = StyleSheet.create({

  // Screen
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    backgroundColor: '#ffffff',
  },
  headerBackBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBackChevron: {
    fontSize: 26,
    color: '#374151',
    lineHeight: 30,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  headerSpacer: {
    width: 32,
  },

  // Scroll
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 120,
    gap: 20,
  },

  // Upload box
  uploadBox: {
    width: '100%',
    height: 128,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden', // clips the preview Image to the same borderRadius
  },
  // Selected cover photo — stretches to fill the upload box exactly
  uploadPreviewImage: {
    width: '100%',
    height: '100%',
    borderRadius: 14, // 16 - 2 (borderWidth) to keep inner corners flush
  },
  uploadIconFrame: {
    position: 'relative',
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadIconEmoji: {
    fontSize: 28,
  },
  uploadPlusBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  uploadPlusText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 14,
  },

  // Field group
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 2,
  },

  // Text input
  textInput: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 14,
    color: '#111827',
    backgroundColor: '#ffffff',
  },
  textInputMultiline: {
    minHeight: 88,
    paddingTop: 14,
  },
  // Error border variant — applied when a field fails validation
  textInputError: {
    borderColor: '#EF4444',
    borderWidth: 1.5,
  },
  // Inline error message shown below a failed field
  fieldError: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 4,
    marginLeft: 4,
  },

  // Date picker row
  datePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#ffffff',
  },
  // Error border variant for date rows
  datePickerRowError: {
    borderColor: '#EF4444',
    borderWidth: 1.5,
  },
  datePickerText: {
    flex: 1,
    fontSize: 14,
    color: '#9CA3AF',
  },
  // Active date text — always dark since startDate/endDate default to today
  datePickerTextSelected: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
  },
  calendarIcon: {
    fontSize: 18,
    marginLeft: 8,
  },

  // Privacy radio
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  radioRing: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  radioRingActive: {
    borderColor: '#2563EB',
  },
  radioFill: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#2563EB',
  },
  radioLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#9CA3AF',
  },
  radioLabelActive: {
    color: '#111827',
  },

  // Footer
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: 32,
    paddingTop: 12,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  createButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
