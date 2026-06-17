import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  Alert,
} from "react-native";

import ScreenContainer from "../../components/layouts/ScreenContainer";
import { colors }      from "../../theme/colors";
import { radius }      from "../../theme/radius";
import { shadows }     from "../../theme/shadows";
import { spacing }     from "../../theme/spacing";
import { typography }  from "../../theme/typography";

// ─── Constants ────────────────────────────────────────────────────────────────

const FADE_DURATION = 300;

// ─── Sub-components ──────────────────────────────────────────────────────────

/**
 * Section wrapper — white card with title, matching ProfileScreen's card style.
 */
function SectionCard({ title, children }) {
  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

/**
 * Tappable chevron row — mirrors ProfileRow in ProfileScreen exactly.
 * Accepts an optional `destructive` flag to render the label in red.
 */
function ChevronRow({ icon, label, onPress, isLast = false, destructive = false }) {
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.row,
        pressed && styles.rowPressed,
        !isLast && styles.rowBorder,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={styles.rowLeft}>
        <Text style={styles.rowIcon}>{icon}</Text>
        <Text style={[styles.rowLabel, destructive && styles.rowLabelDestructive]}>
          {label}
        </Text>
      </View>
      <Text style={[styles.chevron, destructive && styles.chevronDestructive]}>›</Text>
    </Pressable>
  );
}

/**
 * Toggle row — used for all notification and privacy preference items.
 * Stores its own state; wired to parent via onToggle for future API calls.
 */
function ToggleRow({ icon, label, value, onToggle, isLast = false }) {
  return (
    <View style={[styles.row, !isLast && styles.rowBorder]}>
      <View style={styles.rowLeft}>
        <Text style={styles.rowIcon}>{icon}</Text>
        <Text style={styles.rowLabel}>{label}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={Platform.OS === "android" ? colors.surface : undefined}
        ios_backgroundColor={colors.border}
      />
    </View>
  );
}

/**
 * Confirmation modal — used for the Delete Account flow.
 * Intentionally generic so it can be reused for other destructive actions later.
 */
function ConfirmModal({ visible, title, message, confirmLabel, onCancel, onConfirm }) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.modalBackdrop}>
        <View style={styles.modalCard}>

          <Text style={styles.modalTitle}>{title}</Text>
          <Text style={styles.modalMessage}>{message}</Text>

          <View style={styles.modalActions}>
            <Pressable
              onPress={onCancel}
              style={({ pressed }) => [
                styles.modalBtn,
                styles.modalBtnCancel,
                pressed && styles.modalBtnPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Cancel"
            >
              <Text style={styles.modalBtnCancelText}>Cancel</Text>
            </Pressable>

            <Pressable
              onPress={onConfirm}
              style={({ pressed }) => [
                styles.modalBtn,
                styles.modalBtnDelete,
                pressed && styles.modalBtnPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
            >
              <Text style={styles.modalBtnDeleteText}>{confirmLabel}</Text>
            </Pressable>
          </View>

        </View>
      </View>
    </Modal>
  );
}

// ─── Screen ──────────────────────────────────────────────────────────────────

/**
 * AccountSettingsScreen
 *
 * Sections:
 *   1. Security        — Change Password (live), Change Email (stub), Delete Account (stub)
 *   2. Notifications   — Five toggle preferences (local state only)
 *   3. Privacy         — Two toggle preferences (local state only)
 *
 * Only "Change Password" navigates to a real screen.
 * All other items are clearly marked as future features with TODO comments.
 */
export default function AccountSettingsScreen({ navigation }) {

  // ── Notification preferences (local state only) ──────────────────────────
  // TODO: Persist to backend via PATCH /api/profile/notifications/
  //       and seed initial values from GET /api/profile/me/ on mount.
  const [notifTripInvitations,    setNotifTripInvitations]    = useState(true);
  const [notifTripUpdates,        setNotifTripUpdates]        = useState(true);
  const [notifLocationAlerts,     setNotifLocationAlerts]     = useState(true);
  const [notifPushNotifications,  setNotifPushNotifications]  = useState(true);
  const [notifEmailNotifications, setNotifEmailNotifications] = useState(true);

  // ── Privacy preferences (local state only) ────────────────────────────────
  // TODO: Persist to backend via PATCH /api/profile/privacy/
  //       and seed initial values from GET /api/profile/me/ on mount.
  const [privacyProfileVisible,  setPrivacyProfileVisible]  = useState(true);
  const [privacyLocationSharing, setPrivacyLocationSharing] = useState(true);

  // ── Delete account modal ──────────────────────────────────────────────────
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);

  // ── Fade animation — same pattern as ForgotPasswordScreen ────────────────
  

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleBack = () => navigation.goBack();

  // Change Password — live navigation to real screen
  const handleChangePassword = () => {
    navigation.navigate("ChangePassword");

  };

  // Change Email — stub
  // TODO: Navigate to ChangeEmailScreen once the backend endpoint
  //       POST /api/profile/change-email/ (OTP flow) is implemented.
  const handleChangeEmail = () => {
    Alert.alert("Coming Soon", "Email change will be available in a future release.");
  };

  // Delete Account — opens confirmation modal
  const handleDeleteAccountPress   = () => setDeleteModalVisible(true);
  const handleDeleteModalCancel    = () => setDeleteModalVisible(false);

  // Delete Account — confirm tap (stub)
  // TODO: Call DELETE /api/profile/me/ then dispatch logout() and
  //       clear local auth storage on success.
  const handleDeleteModalConfirm = () => {
    setDeleteModalVisible(false);
    Alert.alert(
      "Feature Coming Soon",
      "Account deletion will be available in a future release.",
    );
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <ScreenContainer>
      <View style={styles.animatedRoot}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >

          {/* ── Page header ── */}
          <View style={styles.pageHeader}>
            <Pressable
              onPress={handleBack}
              style={styles.backBtn}
              hitSlop={8}
              accessibilityLabel="Go back"
            >
              <Text style={styles.backBtnText}>← Back</Text>
            </Pressable>

            <View style={styles.titleBlock}>
              <Text style={styles.pageTitle}>Account Settings</Text>
              <Text style={styles.pageSubtitle}>
                Manage your security, notifications, and privacy.
              </Text>
            </View>
          </View>

          {/* ──────────────────────────────────────────────────────────────── */}
          {/* SECTION 1 — Security                                            */}
          {/* ──────────────────────────────────────────────────────────────── */}
          <SectionCard title="Security">

            {/* Change Password — LIVE feature */}
            <ChevronRow
              icon="🔑"
              label="Change Password"
              onPress={handleChangePassword}
            />

            {/* Change Email — stub */}
            <ChevronRow
              icon="✉️"
              label="Change Email"
              onPress={handleChangeEmail}
            />

            {/* Delete Account — destructive stub */}
            <ChevronRow
              icon="🗑️"
              label="Delete Account"
              onPress={handleDeleteAccountPress}
              isLast
              destructive
            />

          </SectionCard>

          {/* ──────────────────────────────────────────────────────────────── */}
          {/* SECTION 2 — Notifications                                       */}
          {/* ──────────────────────────────────────────────────────────────── */}
          <SectionCard title="Notifications">

            {/* TODO: All toggles below should call PATCH /api/profile/notifications/
                      on change once the backend endpoint is available. */}
            <ToggleRow
              icon="✈️"
              label="Trip Invitations"
              value={notifTripInvitations}
              onToggle={setNotifTripInvitations}
            />
            <ToggleRow
              icon="🔔"
              label="Trip Updates"
              value={notifTripUpdates}
              onToggle={setNotifTripUpdates}
            />
            <ToggleRow
              icon="📍"
              label="Location Sharing Alerts"
              value={notifLocationAlerts}
              onToggle={setNotifLocationAlerts}
            />
            <ToggleRow
              icon="📱"
              label="Push Notifications"
              value={notifPushNotifications}
              onToggle={setNotifPushNotifications}
            />
            <ToggleRow
              icon="📧"
              label="Email Notifications"
              value={notifEmailNotifications}
              onToggle={setNotifEmailNotifications}
              isLast
            />

          </SectionCard>

          {/* ──────────────────────────────────────────────────────────────── */}
          {/* SECTION 3 — Privacy                                             */}
          {/* ──────────────────────────────────────────────────────────────── */}
          <SectionCard title="Privacy">

            {/* TODO: All toggles below should call PATCH /api/profile/privacy/
                      on change once the backend endpoint is available. */}
            <ToggleRow
              icon="👤"
              label="Public Profile"
              value={privacyProfileVisible}
              onToggle={setPrivacyProfileVisible}
            />
            <ToggleRow
              icon="🗺️"
              label="Location Sharing"
              value={privacyLocationSharing}
              onToggle={setPrivacyLocationSharing}
              isLast
            />

          </SectionCard>

        </ScrollView>
      </View>

      {/* ── Delete account confirmation modal ── */}
      <ConfirmModal
        visible={deleteModalVisible}
        title="Delete Account?"
        message="This action cannot be undone. Are you sure you want to delete your account?"
        confirmLabel="Delete"
        onCancel={handleDeleteModalCancel}
        onConfirm={handleDeleteModalConfirm}
      />

    </ScreenContainer>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({

  // ── Root ──────────────────────────────────────────────────────────────────
  animatedRoot: {
    flex: 1,
  },
  scroll: {
    flexGrow:          1,
    paddingHorizontal: spacing.lg,
    paddingTop:        spacing.xl,
    paddingBottom:     spacing.xxxl,
  },

  // ── Page header ───────────────────────────────────────────────────────────
  pageHeader: {
    marginBottom: spacing.xxl,
  },
  backBtn: {
    alignSelf:    "flex-start",
    marginBottom: spacing.lg,
  },
  backBtnText: {
    fontSize:   typography.sizes.md,
    fontWeight: typography.weights.medium,
    color:      colors.primary,
  },
  titleBlock: {
    gap: spacing.xs,
  },
  pageTitle: {
    fontSize:      typography.sizes.xxxl,
    fontWeight:    typography.weights.bold,
    color:         colors.textPrimary,
    letterSpacing: -0.4,
  },
  pageSubtitle: {
    fontSize:   typography.sizes.md,
    fontWeight: typography.weights.regular,
    color:      colors.textSecondary,
    lineHeight: typography.sizes.md * 1.5,
  },

  // ── Section card ──────────────────────────────────────────────────────────
  sectionCard: {
    backgroundColor:   colors.surface,
    borderRadius:      radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop:        spacing.md,
    paddingBottom:     spacing.xs,
    marginBottom:      spacing.xl,
    ...shadows.md,
  },
  sectionTitle: {
    fontSize:      typography.sizes.xs ?? 12,
    fontWeight:    typography.weights.semibold,
    color:         colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom:  spacing.xs,
    paddingTop:    spacing.xs,
  },
  sectionBody: {
    // Children render directly; border logic lives on each row
  },

  // ── Shared row shell ──────────────────────────────────────────────────────
  row: {
    flexDirection:  "row",
    alignItems:     "center",
    justifyContent: "space-between",
    paddingVertical: spacing.lg,
  },
  rowPressed: {
    opacity: 0.55,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLeft: {
    flexDirection: "row",
    alignItems:    "center",
    gap:           spacing.md,
    flex:          1,
  },
  rowIcon: {
    fontSize:  typography.sizes.lg,
    width:     28,
    textAlign: "center",
  },
  rowLabel: {
    fontSize:   typography.sizes.md,
    fontWeight: typography.weights.medium,
    color:      colors.textPrimary,
  },
  rowLabelDestructive: {
    color: colors.error ?? "#EF4444",
  },

  // Chevron
  chevron: {
    fontSize:   typography.sizes.xl,
    color:      colors.textMuted,
    lineHeight: typography.sizes.xl * 1.2,
  },
  chevronDestructive: {
    color: colors.error ?? "#EF4444",
  },

  // ── Delete account modal ──────────────────────────────────────────────────
  modalBackdrop: {
    flex:            1,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    alignItems:      "center",
    justifyContent:  "center",
    paddingHorizontal: spacing.xl,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius:    radius.xl,
    paddingVertical:   spacing.xxl,
    paddingHorizontal: spacing.xl,
    width:           "100%",
    ...shadows.lg,
  },
  modalTitle: {
    fontSize:     typography.sizes.xl,
    fontWeight:   typography.weights.bold,
    color:        colors.textPrimary,
    textAlign:    "center",
    marginBottom: spacing.sm,
  },
  modalMessage: {
    fontSize:     typography.sizes.md,
    fontWeight:   typography.weights.regular,
    color:        colors.textSecondary,
    textAlign:    "center",
    lineHeight:   typography.sizes.md * 1.55,
    marginBottom: spacing.xxl,
  },
  modalActions: {
    flexDirection: "row",
    gap:           spacing.md,
  },
  modalBtn: {
    flex:           1,
    paddingVertical: spacing.md,
    borderRadius:   radius.lg,
    alignItems:     "center",
  },
  modalBtnPressed: {
    opacity: 0.65,
  },
  modalBtnCancel: {
    backgroundColor: colors.background ?? "#F5F5F5",
    borderWidth:     1,
    borderColor:     colors.border,
  },
  modalBtnCancelText: {
    fontSize:   typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color:      colors.textSecondary,
  },
  modalBtnDelete: {
    backgroundColor: colors.error ?? "#EF4444",
  },
  modalBtnDeleteText: {
    fontSize:   typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color:      "#FFFFFF",
  },
});