import React, { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import ScreenContainer from "../../components/layouts/ScreenContainer";
import {
  Alert,
  Animated,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Image,
} from "react-native";

import Avatar from "../../components/ui/Avatar";
import { colors } from "../../theme/colors";
import { radius } from "../../theme/radius";
import { shadows } from "../../theme/shadows";
import { spacing } from "../../theme/spacing";
import { typography } from "../../theme/typography";

import { useSelector, useDispatch } from "react-redux";
import { logout, updateProfile } from "../../store/authSlice";
import { saveAuthUser } from "../../services/auth/authStorage";
import { getProfile, logoutUser } from "../../services/auth/authService";
import { SERVER_URL } from "../../services/auth/authService";

// ─── Mock data ────────────────────────────────────────────────────────────────
// Replace with real user data / store selectors when backend is ready.



// ─── Constants ────────────────────────────────────────────────────────────────

const LOGOUT_DELAY_MS = 1800; // how long the success overlay shows
const HEADER_HEIGHT = 220;    // blue section height

// ─── Sub-components ──────────────────────────────────────────────────────────

/**
 * A single tappable row used in the profile menu list.
 */
function ProfileRow({ icon, label, value, showChevron = false, onPress, isLast = false }) {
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
      {/* Left icon + label */}
      <View style={styles.rowLeft}>
        <View style={styles.rowIcon}><Feather name={icon} size={19} color={colors.primary} /></View>
        <Text style={styles.rowLabel}>{label}</Text>
      </View>

      {/* Right: value badge or chevron */}
      <View style={styles.rowRight}>
        {value !== undefined ? (
          <Text style={styles.rowValue}>{value}</Text>
        ) : showChevron ? (
          <Text style={styles.chevron}>›</Text>
        ) : null}
      </View>
    </Pressable>
  );
}

/**
 * Fullscreen logout success overlay — fades in, holds, then triggers callback.
 */
function LogoutOverlay({ visible, onAnimationEnd }) {
  const opacity = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (!visible) return;

    Animated.sequence([
      // Fade in
      Animated.timing(opacity, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }),
      // Hold
      Animated.delay(LOGOUT_DELAY_MS),
      // Fade out
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onAnimationEnd?.();
    });
  }, [visible]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.overlay, { opacity }]}>
      <View style={styles.overlayCard}>
        <Text style={styles.overlayIcon}>✓</Text>
        <Text style={styles.overlayTitle}>Logged Out Successfully</Text>
        <Text style={styles.overlaySubtitle}>See you next time!</Text>
      </View>
    </Animated.View>
  );
}

// ─── Screen ──────────────────────────────────────────────────────────────────

/**
 * ProfileScreen
 *
 * Static/mock profile with animated logout flow.
 *
 * @param {object} navigation  - React Navigation prop
 * @param {object} route       - React Navigation route
 *
 * The logout flow calls `setIsLoggedIn(false)` passed via route.params
 * (set from RootNavigator), or falls back to navigating to "Splash".
 */
export default function ProfileScreen({ navigation, setIsLoggedIn }) {
  const [showLogoutOverlay, setShowLogoutOverlay] = useState(false);
  const dispatch = useDispatch();

  const currentUser = useSelector(
    (state) => state.auth.user
  );
  const [profileStatus, setProfileStatus] = useState('loading');
  const [refreshKey, setRefreshKey] = useState(0);
  const userId = currentUser?.id;

  useFocusEffect(useCallback(() => {
    if (!userId) return undefined;
    let active = true;
    setProfileStatus('loading');
    getProfile().then((profile) => {
      if (!active || profile.id !== userId) return;
      dispatch(updateProfile(profile));
      saveAuthUser(profile);
      setProfileStatus('ready');
    }).catch(() => { if (active) setProfileStatus('error'); });
    return () => { active = false; };
  }, [dispatch, userId, refreshKey]));


  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleLogout = () => {
    setShowLogoutOverlay(true);
  };

  const handleLogoutAnimationEnd = async () => {
    try {
      setShowLogoutOverlay(false);

      await logoutUser();

      dispatch(logout());
    } catch (error) {
      Alert.alert(
        "Logout Failed",
        error.message
      );
    }

    // Prefer the root-level setter passed down from RootNavigator.
    // Falls back to resetting the navigation stack to Splash.
  };
  const handleEditProfile = () => {
    if (currentUser?.is_guest) {
      Alert.alert(
        "Guest Account",
        "Create an account to edit your profile, save preferences, and manage account settings.",
        [
          {
            text: "OK",
            style: "default",
          },
        ]
      );

      return;
    }

    navigation.navigate("EditProfile");
  };

  const handleAccountSettings = () => {
    if (currentUser?.is_guest) {
      Alert.alert(
        "Account Required",
        "Create an account or sign in to access account settings."
      );
      return;
    }

    navigation.navigate("AccountSettings");
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <ScreenContainer contentStyle={{
      paddingTop: 0,
      paddingHorizontal: 0,
    }}>

      {/* ── Scrollable body ── */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >

        {/* ── Blue header ── */}
        <View style={styles.header}>

          {/* Nav buttons */}
          <View style={styles.headerNav}>
            <Text style={styles.headerTitle}>Profile</Text>

            <Pressable
              onPress={handleEditProfile}
              style={styles.iconBtn}
              hitSlop={8}
              accessibilityLabel="Edit profile"
            >
              <Feather name="edit-2" size={20} color={colors.textInverse} />
            </Pressable>
          </View>

          {/* Avatar + identity */}
          <View style={styles.identity}>
            <View style={styles.avatarRing}>

              {
                currentUser?.avatar ? (
                  <Image
                    source={{
                      uri: `${SERVER_URL}${currentUser.avatar}`,
                    }}
                    style={{
                      width: 96,
                      height: 96,
                      borderRadius: 48,
                    }}
                  />
                ) : (
                  <Avatar
                    size="large"
                    initials={
                      currentUser?.username
                        ?.substring(0, 2)
                        .toUpperCase() || "GU"
                    }
                  />
                )
              }
            </View>
            <Text style={styles.userName}>{currentUser?.username || "Guest"}</Text>
            <Text style={styles.userEmail}>{currentUser?.email || "Guest account"}</Text>
          </View>
        </View>

        {/* ── Action card ── */}
        <View style={styles.card}>

          {/* Stats */}
          <ProfileRow icon="map" label="Trips Created" value={currentUser?.trips_created ?? '—'} onPress={() => navigation.navigate('Trips')} />
          <ProfileRow icon="users" label="Trips Joined" value={currentUser?.trips_joined ?? '—'} onPress={() => navigation.navigate('Trips')} />
          {profileStatus === 'error' && <Pressable onPress={() => setRefreshKey((key) => key + 1)}><Text style={styles.retry}>Could not refresh counts. Tap to retry.</Text></Pressable>}
          <ProfileRow icon="settings" label="Account Settings" showChevron onPress={handleAccountSettings} />
          <ProfileRow icon="help-circle" label="Help & Support" showChevron onPress={() => Alert.alert('Help & Support', 'Create a trip from Trips, share its invite code, then open the trip map.')} />
          <ProfileRow icon="info" label="About Us" showChevron isLast onPress={() => Alert.alert('About TripShare', 'TripShare helps members plan trips and share location while the trip map is open.')} />

          {/* Logout */}
          <Pressable
            onPress={handleLogout}
            style={({ pressed }) => [
              styles.logoutBtn,
              pressed && styles.logoutBtnPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Logout"
          >
            <Text style={styles.logoutText}>Logout</Text>
          </Pressable>

        </View>
      </ScrollView>

      {/* ── Logout overlay (renders above everything) ── */}
      <LogoutOverlay
        visible={showLogoutOverlay}
        onAnimationEnd={handleLogoutAnimationEnd}
      />

    </ScreenContainer>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  // Root
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: spacing.xxxl,
  },

  // ── Header ────────────────────────────────────────────────────────────────
  header: {
    height: HEADER_HEIGHT,
    backgroundColor: colors.primary,            // #007AFF
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  headerNav: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '700' },
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBtnText: {
    fontSize: typography.sizes.xl,              // 20
    color: colors.textInverse,                  // white
  },
  identity: {
    alignItems: "center",
    marginTop: spacing.sm,
  },
  avatarRing: {
    borderWidth: 3,
    borderColor: colors.white,
    borderRadius: radius.full,
    marginBottom: spacing.sm,
    // Outer glow / lift
    ...shadows.md,
  },
  userName: {
    fontSize: typography.sizes.xl,             // 20
    fontWeight: typography.weights.bold,        // "700"
    color: colors.textInverse,
    marginBottom: spacing.xs,
  },
  userEmail: {
    fontSize: typography.sizes.sm,             // 14
    fontWeight: typography.weights.regular,
    color: colors.primaryLight,                 // slightly muted on blue bg
  },

  // ── Action card ──────────────────────────────────────────────────────────
  card: {
    marginHorizontal: spacing.lg,
    marginTop: -spacing.xxl,                    // overlap header
    backgroundColor: colors.surface,            // white
    borderRadius: radius.xl,                    // 16
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    ...shadows.md,
  },

  // ── Profile rows ─────────────────────────────────────────────────────────
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.lg,               // 16 — tall enough for easy tap
  },
  rowPressed: {
    opacity: 0.6,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  retry: { color: colors.error, paddingVertical: 8 },
  rowLabel: {
    fontSize: typography.sizes.md,             // 16
    fontWeight: typography.weights.medium,     // "500"
    color: colors.textPrimary,
  },
  rowRight: {
    alignItems: "flex-end",
  },
  rowValue: {
    fontSize: typography.sizes.md,             // 16
    fontWeight: typography.weights.bold,       // "700"
    color: colors.textPrimary,
  },
  chevron: {
    fontSize: typography.sizes.xl,             // 20
    color: colors.textMuted,
    lineHeight: typography.sizes.xl * 1.2,
  },

  // ── Logout button ─────────────────────────────────────────────────────────
  logoutBtn: {
    alignItems: "center",
    paddingVertical: spacing.lg,
    marginTop: spacing.xs,
  },
  logoutBtnPressed: {
    opacity: 0.5,
  },
  logoutText: {
    fontSize: typography.sizes.md,             // 16
    fontWeight: typography.weights.semibold,   // "600"
    color: colors.error,                       // #EF4444
  },

  // ── Logout overlay ────────────────────────────────────────────────────────
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100,
  },
  overlayCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xxl,
    alignItems: "center",
    width: "72%",
    ...shadows.lg,
  },
  overlayIcon: {
    fontSize: 40,
    color: colors.success,
    marginBottom: spacing.md,
  },
  overlayTitle: {
    fontSize: typography.sizes.lg,             // 18
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    textAlign: "center",
    marginBottom: spacing.xs,
  },
  overlaySubtitle: {
    fontSize: typography.sizes.sm,             // 14
    fontWeight: typography.weights.regular,
    color: colors.textSecondary,
    textAlign: "center",
  },
});
