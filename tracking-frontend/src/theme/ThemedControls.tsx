import React, { forwardRef } from 'react';
import { Text as NativeText, TextInput as NativeTextInput, type TextProps, type TextInputProps, type TextInstance, type TextInputInstance } from 'react-native';
import { useAppTheme } from './ThemeProvider';

export const Text = forwardRef<TextInstance, TextProps>(function ThemedText({ style, ...props }, ref) {
  const { colors } = useAppTheme();
  return <NativeText {...props} ref={ref} style={[{ color: colors.text }, style]} />;
});
export const TextInput = forwardRef<TextInputInstance, TextInputProps>(function ThemedTextInput({ style, placeholderTextColor, keyboardAppearance, selectionColor, ...props }, ref) {
  const { colors, isDark } = useAppTheme();
  return <NativeTextInput {...props} ref={ref}
    placeholderTextColor={placeholderTextColor ?? colors.muted}
    keyboardAppearance={keyboardAppearance ?? (isDark ? 'dark' : 'light')}
    selectionColor={selectionColor ?? colors.primary}
    style={[{ color: colors.text }, style]} />;
});
