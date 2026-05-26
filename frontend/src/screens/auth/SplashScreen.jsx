import React, { useEffect, useRef } from "react";
import ScreenContainer from "../../components/layouts/ScreenContainer";
import {
  Animated,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { colors } from "../../theme/colors";
import { radius } from "../../theme/radius";
import { shadows } from "../../theme/shadows";
import { spacing } from "../../theme/spacing";
import { typography } from "../../theme/typography";

// ─── Constants ───────────────────────────────────────────────────────────────

const LOADING_BAR_DURATION = 2800; // ms — adjust to taste

// ─── Component ───────────────────────────────────────────────────────────────

export default function SplashScreen({ navigation }) {
  const loadingProgress = useRef(new Animated.Value(0)).current;
  const fadeIn = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Fade in the whole screen
    Animated.timing(fadeIn, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();

    // Animate loading bar from 0 → 1
    Animated.timing(loadingProgress, {
      toValue: 1,
      duration: LOADING_BAR_DURATION,
      useNativeDriver: false,
    }).start(() => {
      navigation.replace("Login");
    });
  }, [fadeIn, loadingProgress]);

  const loadingBarWidth = loadingProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  return (
    <ScreenContainer>
      <Animated.View style={[styles.container, { opacity: fadeIn }]}>

        {/* ── Logo / Illustration placeholder ── */}
        <View style={styles.logoWrapper}>
          <View style={styles.logoPlaceholder}>
            {/* Replace this View with your <Image> or SVG asset */}
            <View style={styles.logoInner} />
          </View>
        </View>

        {/* ── Wordmark ── */}
        <View style={styles.textBlock}>
          <Text style={styles.title}>TripShare</Text>
          <Text style={styles.subtitle}>Travel together, stay connected</Text>
        </View>

        {/* ── Animated loading bar ── */}
        <View style={styles.loadingSection}>
          <View style={styles.loadingTrack}>
            <Animated.View
              style={[styles.loadingFill, { width: loadingBarWidth }]}
            />
          </View>
        </View>

      </Animated.View>
    </ScreenContainer>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  // Layout
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xxl,
  },

  // Logo
  logoWrapper: {
    marginBottom: spacing.xxxl,
    alignItems: "center",
  },
  logoPlaceholder: {
    width: 140,
    height: 140,
    borderRadius: radius.xl,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.md,
  },
  logoInner: {
    // Inner accent circle — gives the placeholder visual weight.
    // Remove once you swap in the real asset.
    width: 60,
    height: 60,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    opacity: 0.25,
  },

  // Text
  textBlock: {
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: spacing.xxxl,
  },
  title: {
    fontSize: typography.sizes.xxxl,    // 28
    fontWeight: typography.weights.bold, // "700"
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: typography.sizes.md,          // 16
    fontWeight: typography.weights.regular,  // "400"
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: typography.sizes.md * typography.lineHeights.normal, // 16 × 1.5
  },

  // Loading bar
  loadingSection: {
    position: "absolute",
    bottom: spacing.xxxl,
    left: spacing.xxl,
    right: spacing.xxl,
    alignItems: "center",
  },
  loadingTrack: {
    width: 80,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.gray200,
    overflow: "hidden",
  },
  loadingFill: {
    height: "100%",
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
});