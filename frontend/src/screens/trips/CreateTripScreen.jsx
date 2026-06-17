// src/screens/trips/CreateTripScreen.jsx
// SCAFFOLD — Intern 2 (I2) | Trips & Invite Domain
// Phase: Live DateTimePicker + Full Form Interactivity
//
// ── PATCH NOTES ──────────────────────────────────────────────────────────────
//
//   FIX 1 — SafeAreaView deprecation warning
//     BEFORE: import { ..., SafeAreaView, ... } from 'react-native'
//     AFTER:  import { SafeAreaView } from 'react-native-safe-area-context'
//             + edges={['top', 'bottom']} prop added (replaces RN's automatic
//               bottom inset handling so the footer doesn't overlap the home
//               indicator on iOS or the navigation bar on Android gesture mode)
//     The style prop (style={styles.safeArea}) and all StyleSheet values are
//     unchanged — react-native-safe-area-context's SafeAreaView accepts the
//     same style API as the deprecated RN version.
//
//   FIX 2 — Removed SafeAreaView from the react-native destructure list.
//     Keeping it there while importing from the context package would cause
//     a "duplicate declaration" ESLint warning and confuse future readers
//     about which implementation is active.
//
//   ZERO CHANGES to: all StyleSheet values, DateTimePicker modals, formatDate,
//   validation logic (nameError, dateError), upload box, header layout,
//   all TouchableOpacity onPress handlers, radio button privacy toggle,
//   ScrollView structure, Redux dispatch logic, thunk unwrap pattern,
//   error banner, loading overlay on the Create Trip button.

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  StyleSheet,
  Platform,
  ActivityIndicator,
} from 'react-native';

// ✅ FIX: Import SafeAreaView from 'react-native-safe-area-context' instead of
// 'react-native'. The RN built-in is deprecated and will be removed in a future
// RN release. The context version is already a peer dependency via expo SDK 55
// and react-navigation — no additional installation is required.
import { SafeAreaView } from 'react-native-safe-area-context';

import DateTimePicker from '@react-native-community/datetimepicker';
import { useDispatch, useSelector } from 'react-redux';
import { createTrip } from '../../store/tripSlice';

// ── Helper — format a Date object into a clean display string ─────────────────
const formatDate = (date) =>
  date.toLocaleDateString(undefined, {
    year:  'numeric',
    month: 'long',
    day:   'numeric',
  });

// ── Error normaliser ──────────────────────────────────────────────────────────
//
// REASON THIS EXISTS:
//   Django REST Framework wraps API error responses in a JSON object, e.g.:
//     { "detail": "Authentication credentials were not provided." }
//     { "detail": "No active account found with the given credentials." }
//     { "name": ["This field is required."] }   ← field-level validation errors
//   Redux Toolkit's rejectWithValue captures err.response?.data, so
//   state.trips.error becomes that raw object — NOT a string.
//   Passing an object as a React child throws:
//     "Objects are not valid as a React child (found: object with keys {detail})"
//
// RESOLUTION PRIORITY:
//   1. null / undefined / falsy  → return null  (caller hides the banner)
//   2. Plain string               → return as-is
//   3. Object with .detail key    → extract the string  (DRF standard shape)
//   4. Object with .message key   → extract the string  (JS Error shape)
//   5. Any other object           → JSON.stringify so it is at least readable
//                                   rather than crashing silently
//   6. Fallback                   → generic user-safe message
//
// Never mutates Redux state. Used exclusively in JSX render output.
const formatError = (err) => {
  if (!err) return null;
  if (typeof err === 'string') return err;
  if (typeof err === 'object') {
    if (err.detail)  return String(err.detail);
    if (err.message) return String(err.message);
    try {
      return JSON.stringify(err);
    } catch {
      return 'Submission failed. Please check your inputs.';
    }
  }
  return 'Submission failed. Please check your inputs.';
};

export default function CreateTripScreen({ navigation }) {

  // ── Redux wiring ──────────────────────────────────────────────────────────
  const dispatch = useDispatch();

  // Safe selectors — optional chaining + ?? fallback so the component never
  // crashes if state.trips is undefined during store hydration.
  const isLoading = useSelector((state) => state.trips?.loading ?? false);
  const tripError = useSelector((state) => state.trips?.error   ?? null);

  // ── Form state ────────────────────────────────────────────────────────────
  const [name, setName]               = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate]     = useState(new Date());
  const [endDate, setEndDate]         = useState(new Date());
  const [is_private, setIsPrivate]    = useState(true);

  // ── DateTimePicker visibility flags ──────────────────────────────────────
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker,   setShowEndPicker]   = useState(false);

  // ── Inline validation error state ────────────────────────────────────────
  const [nameError, setNameError] = useState('');
  const [dateError, setDateError] = useState('');

  // ── DateTimePicker onChange handlers ─────────────────────────────────────
  const onStartDateChange = (event, selectedDate) => {
    setShowStartPicker(false);
    if (event.type === 'set' && selectedDate) {
      setStartDate(selectedDate);
      if (selectedDate > endDate) {
        setEndDate(selectedDate);
      }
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

  // ── Form submission — dispatches createTrip thunk ────────────────────────
  //
  // Payload uses snake_case keys to match the Django TripSerializer contract:
  //   name, description, start_date, end_date, is_private
  //
  // Normalization to camelCase happens inside tripSlice.js createTrip.fulfilled
  // so the API boundary is respected and the component stays clean.
  const onCreatePress = async () => {
    setNameError('');
    setDateError('');

    let isValid = true;

    if (!name.trim()) {
      setNameError('Trip name is required.');
      isValid = false;
    } else if (name.trim().length < 3) {
      setNameError('Trip name must be at least 3 characters.');
      isValid = false;
    }

    if (endDate < startDate) {
      setDateError('End date cannot be before the start date.');
      isValid = false;
    }

    if (!isValid) return;

    // API payload — snake_case keys matching Django TripSerializer
    const tripPayload = {
      name:        name.trim(),
      description: description.trim(),
      start_date:  startDate.toISOString().split('T')[0],  // YYYY-MM-DD
      end_date:    endDate.toISOString().split('T')[0],    // YYYY-MM-DD
      is_private,
    };

    console.log('[CreateTripScreen] Dispatching createTrip with payload:', tripPayload);

    try {
      const createdTrip = await dispatch(createTrip(tripPayload)).unwrap();

      if (!createdTrip?.id) {
        console.warn(
          '[CreateTripScreen] createTrip resolved without a valid id; returning to Home.',
          createdTrip
        );
        const parentNavigation = navigation.getParent?.();
        if (parentNavigation) {
          parentNavigation.navigate('Home');
        } else {
          navigation.navigate('Home');
        }
        return;
      }

      // createTrip.fulfilled: navigate with the server-returned trip ID.
      // TripDetailScreen reads route.params.tripId and resolves the trip
      // from state.trips via useSelector.
      console.log('[CreateTripScreen] Trip created successfully:', createdTrip.id);
      navigation.navigate('TripDetail', {
        tripId: createdTrip.id,
      });
    } catch (err) {
      // createTrip.rejected: tripError selector updates automatically from
      // state.trips.error. The error banner in JSX handles user feedback.
      // state.trips.loading is set to false by the rejected handler in the slice.
      console.error('[CreateTripScreen] createTrip thunk rejected:', err);
    }
  };

  return (
    // ✅ FIX: SafeAreaView from 'react-native-safe-area-context'.
    // edges={['top', 'bottom']} explicitly declares which edges to inset,
    // giving the same behaviour as the deprecated RN SafeAreaView while
    // allowing react-navigation to manage its own safe area handling for
    // the bottom tab bar without double-insetting.
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.headerBackBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          disabled={isLoading}
        >
          <Text style={styles.headerBackChevron}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create New Trip</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >

        {/* ── Cover Image Upload Box ───────────────────────────────────────── */}
        <TouchableOpacity style={styles.uploadBox} activeOpacity={0.7} disabled={isLoading}>
          <View style={styles.uploadIconFrame}>
            <Text style={styles.uploadIconEmoji}>🏔️</Text>
            <View style={styles.uploadPlusBadge}>
              <Text style={styles.uploadPlusText}>+</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* ── Trip Name ────────────────────────────────────────────────────── */}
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
            editable={!isLoading}
          />
          {nameError ? <Text style={styles.fieldError}>{nameError}</Text> : null}
        </View>

        {/* ── Description ──────────────────────────────────────────────────── */}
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
            editable={!isLoading}
          />
        </View>

        {/* ── Start Date ───────────────────────────────────────────────────── */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Start Date</Text>
          <TouchableOpacity
            style={[styles.datePickerRow, dateError ? styles.datePickerRowError : null]}
            activeOpacity={0.7}
            onPress={() => setShowStartPicker(true)}
            disabled={isLoading}
          >
            <Text style={styles.datePickerTextSelected}>{formatDate(startDate)}</Text>
            <Text style={styles.calendarIcon}>📅</Text>
          </TouchableOpacity>
        </View>

        {/* ── End Date ─────────────────────────────────────────────────────── */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>End Date</Text>
          <TouchableOpacity
            style={[styles.datePickerRow, dateError ? styles.datePickerRowError : null]}
            activeOpacity={0.7}
            onPress={() => setShowEndPicker(true)}
            disabled={isLoading}
          >
            <Text style={styles.datePickerTextSelected}>{formatDate(endDate)}</Text>
            <Text style={styles.calendarIcon}>📅</Text>
          </TouchableOpacity>
          {dateError ? <Text style={styles.fieldError}>{dateError}</Text> : null}
        </View>

        {/* ── API error banner ─────────────────────────────────────────────── */}
        {/*                                                                    */}
        {/* FIX: tripError (state.trips.error) may be a DRF object            */}
        {/*   { "detail": "..." } rather than a plain string.                 */}
        {/* Passing an object directly into <Text> throws:                    */}
        {/*   "Objects are not valid as a React child"                        */}
        {/* formatError() normalises any error shape into a safe string       */}
        {/* before it reaches the render tree.                                */}
        {formatError(tripError) && !isLoading && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>⚠️ {formatError(tripError)}</Text>
          </View>
        )}

        {/* ── Privacy Toggle ───────────────────────────────────────────────── */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Privacy</Text>
          <View style={styles.radioRow}>

            <TouchableOpacity
              style={styles.radioOption}
              onPress={() => setIsPrivate(true)}
              activeOpacity={0.7}
              disabled={isLoading}
            >
              <View style={[styles.radioRing, is_private && styles.radioRingActive]}>
                {is_private && <View style={styles.radioFill} />}
              </View>
              <Text style={[styles.radioLabel, is_private && styles.radioLabelActive]}>
                Private
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.radioOption}
              onPress={() => setIsPrivate(false)}
              activeOpacity={0.7}
              disabled={isLoading}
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

      {/* ── Date Picker Modals ─────────────────────────────────────────────── */}
      {showStartPicker && (
        <DateTimePicker
          value={startDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onStartDateChange}
        />
      )}

      {showEndPicker && (
        <DateTimePicker
          value={endDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onEndDateChange}
          minimumDate={startDate}
        />
      )}

      {/* ── Footer: Create Trip button ────────────────────────────────────── */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.createButton, isLoading && styles.createButtonLoading]}
          activeOpacity={0.85}
          onPress={onCreatePress}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text style={styles.createButtonText}>Create Trip</Text>
          )}
        </TouchableOpacity>
      </View>

    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
// All original keys preserved exactly at their original values.
const styles = StyleSheet.create({

  safeArea:           { flex: 1, backgroundColor: '#ffffff' },

  header:             { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6', backgroundColor: '#ffffff' },
  headerBackBtn:      { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  headerBackChevron:  { fontSize: 26, color: '#374151', lineHeight: 30 },
  headerTitle:        { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: '#111827' },
  headerSpacer:       { width: 32 },

  scrollView:         { flex: 1 },
  scrollContent:      { paddingHorizontal: 16, paddingTop: 24, paddingBottom: 120, gap: 20 },

  uploadBox:          { width: '100%', height: 128, borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: '#D1D5DB', backgroundColor: '#F9FAFB', alignItems: 'center', justifyContent: 'center' },
  uploadIconFrame:    { position: 'relative', width: 56, height: 56, borderRadius: 12, backgroundColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center' },
  uploadIconEmoji:    { fontSize: 28 },
  uploadPlusBadge:    { position: 'absolute', bottom: -4, right: -4, width: 20, height: 20, borderRadius: 10, backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#ffffff' },
  uploadPlusText:     { color: '#ffffff', fontSize: 12, fontWeight: '700', lineHeight: 14 },

  fieldGroup:         { gap: 6 },
  fieldLabel:         { fontSize: 11, fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', letterSpacing: 0.7, marginBottom: 2 },

  textInput:          { width: '100%', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 14, color: '#111827', backgroundColor: '#ffffff' },
  textInputMultiline: { minHeight: 88, paddingTop: 14 },
  textInputError:     { borderColor: '#EF4444', borderWidth: 1.5 },
  fieldError:         { fontSize: 12, color: '#EF4444', marginTop: 4, marginLeft: 4 },

  datePickerRow:      { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, backgroundColor: '#ffffff' },
  datePickerRowError: { borderColor: '#EF4444', borderWidth: 1.5 },
  datePickerText:     { flex: 1, fontSize: 14, color: '#9CA3AF' },
  datePickerTextSelected: { flex: 1, fontSize: 14, color: '#111827' },
  calendarIcon:       { fontSize: 18, marginLeft: 8 },

  radioRow:           { flexDirection: 'row', alignItems: 'center', gap: 24 },
  radioOption:        { flexDirection: 'row', alignItems: 'center', gap: 8 },
  radioRing:          { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#D1D5DB', alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff' },
  radioRingActive:    { borderColor: '#2563EB' },
  radioFill:          { width: 10, height: 10, borderRadius: 5, backgroundColor: '#2563EB' },
  radioLabel:         { fontSize: 14, fontWeight: '500', color: '#9CA3AF' },
  radioLabelActive:   { color: '#111827' },

  footer:             { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 16, paddingBottom: 32, paddingTop: 12, backgroundColor: '#ffffff', borderTopWidth: 1, borderTopColor: '#F3F4F6' },
  createButton:       { backgroundColor: '#2563EB', borderRadius: 12, paddingVertical: 16, alignItems: 'center', justifyContent: 'center' },
  createButtonText:   { color: '#ffffff', fontSize: 14, fontWeight: '700', letterSpacing: 0.3 },
  createButtonLoading: { backgroundColor: '#93C5FD' },
  errorBanner:        { backgroundColor: '#FEF2F2', borderRadius: 10, borderWidth: 1, borderColor: '#FECACA', paddingHorizontal: 14, paddingVertical: 10 },
  errorBannerText:    { fontSize: 13, color: '#B91C1C', fontWeight: '500' },
});
