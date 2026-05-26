import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "../../theme/colors";
import { spacing } from "../../theme/spacing";

/**
 * Generic reusable screen wrapper.
 * Handles:
 * - Safe area
 * - Scroll behavior
 * - Keyboard avoidance
 * - Default background
 * - Consistent horizontal padding
 */

export default function ScreenContainer({
  children,
  scrollable = true,
  contentStyle,
}) {
  const Wrapper = scrollable ? ScrollView : View;

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Wrapper
          style={styles.flex}
          contentContainerStyle={[
            styles.contentContainer,
            contentStyle,
          ]}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </Wrapper>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },

  flex: {
    flex: 1,
  },

  contentContainer: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
});