// src/screens/trips/CreateTripScreen.jsx
// Intern 2 (I2) - Form to create a new trip.

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Switch,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { createTrip, clearTripError } from '../../store/tripSlice';

export default function CreateTripScreen({ navigation }) {
  const dispatch = useDispatch();
  const { loading, error, currentTrip } = useSelector((state) => state.trips);

  // ── Local form state ──────────────────────────────────────────────────────
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);

  // ── Navigate to Home when trip is successfully created ───────────────────
  // We track the currentTrip id: if it appears after a submit, the API call succeeded.
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isSubmitting && !loading && !error && currentTrip) {
      setIsSubmitting(false);
      // Navigate back to Home (or optionally to TripDetail with the new trip id)
      navigation.navigate('Home');
    }
  }, [isSubmitting, loading, error, currentTrip]);

  useEffect(() => {
    // Clear stale errors when the screen mounts
    dispatch(clearTripError());
  }, []);

  // ── Validation ───────────────────────────────────────────────────────────
  const validate = () => {
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Trip name is required.');
      return false;
    }
    if (!startDate.trim() || !endDate.trim()) {
      Alert.alert('Validation Error', 'Both start and end dates are required.');
      return false;
    }
    // Basic YYYY-MM-DD format check
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(startDate) || !dateRegex.test(endDate)) {
      Alert.alert('Validation Error', 'Dates must be in YYYY-MM-DD format.');
      return false;
    }
    if (new Date(endDate) < new Date(startDate)) {
      Alert.alert('Validation Error', 'End date cannot be before start date.');
      return false;
    }
    return true;
  };

  // ── Submit ───────────────────────────────────────────────────────────────
  const handleSubmit = () => {
    if (!validate()) return;
    setIsSubmitting(true);
    dispatch(
      createTrip({
        name: name.trim(),
        description: description.trim(),
        start_date: startDate.trim(),
        end_date: endDate.trim(),
        is_private: isPrivate,
      })
    );
  };

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="light-content" backgroundColor="#0F1923" />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Create Trip</Text>
          <Text style={styles.subtitle}>Fill in the details for your new adventure.</Text>
        </View>

        {/* Error Banner */}
        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>
              ⚠️ {typeof error === 'string' ? error : 'Something went wrong. Please try again.'}
            </Text>
          </View>
        ) : null}

        {/* Form Card */}
        <View style={styles.formCard}>
          {/* Trip Name */}
          <Text style={styles.label}>Trip Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Goa Weekend Getaway"
            placeholderTextColor="#4A6070"
            value={name}
            onChangeText={setName}
            maxLength={100}
          />

          {/* Description */}
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="What's this trip about?"
            placeholderTextColor="#4A6070"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            maxLength={500}
          />

          {/* Start Date */}
          <Text style={styles.label}>Start Date *</Text>
          {/*
           * ── DATEPICKER HOOK POINT ──────────────────────────────────────────
           * Replace this TextInput with a TouchableOpacity that opens an Expo
           * DateTimePicker modal. Example:
           *
           * import DateTimePicker from '@react-native-community/datetimepicker';
           *
           * const [showStartPicker, setShowStartPicker] = useState(false);
           *
           * <TouchableOpacity onPress={() => setShowStartPicker(true)} style={styles.input}>
           *   <Text style={startDate ? styles.dateText : styles.datePlaceholder}>
           *     {startDate || 'YYYY-MM-DD'}
           *   </Text>
           * </TouchableOpacity>
           * {showStartPicker && (
           *   <DateTimePicker
           *     value={startDate ? new Date(startDate) : new Date()}
           *     mode="date"
           *     display="default"
           *     onChange={(event, date) => {
           *       setShowStartPicker(false);
           *       if (date) setStartDate(date.toISOString().split('T')[0]);
           *     }}
           *   />
           * )}
           * ─────────────────────────────────────────────────────────────────
           */}
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#4A6070"
            value={startDate}
            onChangeText={setStartDate}
            keyboardType="numeric"
            maxLength={10}
          />

          {/* End Date */}
          <Text style={styles.label}>End Date *</Text>
          {/*
           * ── DATEPICKER HOOK POINT ─────────────────────────────────────────
           * Same pattern as Start Date above. Use a second showEndPicker state.
           * ─────────────────────────────────────────────────────────────────
           */}
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#4A6070"
            value={endDate}
            onChangeText={setEndDate}
            keyboardType="numeric"
            maxLength={10}
          />

          {/* Private Toggle */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleLabel}>
              <Text style={styles.label}>Private Trip</Text>
              <Text style={styles.toggleHint}>
                {isPrivate ? 'Only invited members can join.' : 'Anyone with the link can join.'}
              </Text>
            </View>
            <Switch
              value={isPrivate}
              onValueChange={setIsPrivate}
              trackColor={{ false: '#243447', true: '#4ECDC4' }}
              thumbColor={isPrivate ? '#FFFFFF' : '#8FA3B1'}
            />
          </View>
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          activeOpacity={0.8}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#0F1923" size="small" />
          ) : (
            <Text style={styles.submitText}>🚀  Create Trip</Text>
          )}
        </TouchableOpacity>

        {/* Bottom padding for keyboard */}
        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const COLORS = {
  bg: '#0F1923',
  surface: '#1A2636',
  border: '#243447',
  accent: '#4ECDC4',
  accentAlt: '#FF6B6B',
  textPrimary: '#F0F4F8',
  textSecondary: '#8FA3B1',
  inputBg: '#0F1F2E',
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, backgroundColor: COLORS.bg },
  scrollContent: { paddingBottom: 20 },

  header: {
    paddingTop: 52,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  backBtn: { marginBottom: 12 },
  backText: { color: COLORS.accent, fontSize: 14, fontWeight: '600' },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },

  errorBanner: {
    backgroundColor: '#3A1A1A',
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 12,
    borderRadius: 10,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.accentAlt,
  },
  errorText: { color: '#FF9999', fontSize: 13 },

  formCard: {
    backgroundColor: COLORS.surface,
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
  },

  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
    marginTop: 14,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.textPrimary,
    fontSize: 15,
  },
  textArea: {
    height: 100,
    paddingTop: 12,
  },
  dateText: { color: COLORS.textPrimary, fontSize: 15 },
  datePlaceholder: { color: '#4A6070', fontSize: 15 },

  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
  },
  toggleLabel: { flex: 1, marginRight: 12 },
  toggleHint: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },

  submitBtn: {
    backgroundColor: COLORS.accent,
    marginHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F1923',
    letterSpacing: 0.3,
  },
});
