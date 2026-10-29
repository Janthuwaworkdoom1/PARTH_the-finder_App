import { Stack } from 'expo-router';
import React from 'react';
import { AppThemeProvider, useAppTheme } from '@/src/theme/ThemeProvider';

function RootNavigator() {
  const { colors } = useAppTheme();
  return <Stack screenOptions={{
    headerStyle: { backgroundColor: colors.surface }, headerTintColor: colors.text,
    contentStyle: { backgroundColor: colors.background },
  }}>
    <Stack.Screen name="index" options={{ headerShown: false }} />
    <Stack.Screen name="(auth)/Login" options={{ title: 'Login' }} />
    <Stack.Screen name="(auth)/Register" options={{ title: 'Register' }} />
    <Stack.Screen name="(auth)/frogot-password" options={{ title: 'Forgot Password' }} />
    <Stack.Screen name="(app)" options={{ headerShown: false }} />
  </Stack>;
}
export default function RootLayout() {
  return <AppThemeProvider><RootNavigator /></AppThemeProvider>;
}
