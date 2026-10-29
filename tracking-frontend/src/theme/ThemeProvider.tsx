import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export type ThemeMode = 'system' | 'light' | 'dark';
export const THEME_STORAGE_KEY = 'parth.themeMode';
const lightColors = {
  background: '#f5f6fa', surface: '#ffffff', surfaceAlt: '#eceef5',
  text: '#202332', muted: '#626b80', border: '#dce0eb',
  primary: '#3f51b5', primaryButton: '#3f51b5', primaryMuted: '#e8eaf6', onPrimary: '#ffffff',
};
export type ThemeColors = typeof lightColors;
const darkColors: ThemeColors = {
  background: '#10131c', surface: '#1b2030', surfaceAlt: '#272e42',
  text: '#f0f2fa', muted: '#a9b2c9', border: '#35405a',
  primary: '#a3b3ff', primaryButton: '#5366ce', primaryMuted: '#303c64', onPrimary: '#ffffff',
};
type ThemeValue = { mode: ThemeMode; isDark: boolean; colors: ThemeColors; setMode: (mode: ThemeMode) => Promise<void> };
const ThemeContext = createContext<ThemeValue | null>(null);

export function AppThemeProvider({ children }: React.PropsWithChildren) {
  const system = useColorScheme();
  const [mode, updateMode] = useState<ThemeMode>('system');
  const isDark = mode === 'system' ? system === 'dark' : mode === 'dark';
  const colors = isDark ? darkColors : lightColors;
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(THEME_STORAGE_KEY).then(saved => {
      if (active && (saved === 'light' || saved === 'dark' || saved === 'system')) updateMode(saved);
    }).catch(error => console.warn('Could not load appearance:', error.message));
    return () => { active = false; };
  }, []);
  const setMode = useCallback(async (next: ThemeMode) => {
    // Save first so a failed write does not imply a persistent preference.
    await AsyncStorage.setItem(THEME_STORAGE_KEY, next);
    updateMode(next);
  }, []);
  useEffect(() => { Appearance.setColorScheme(mode === 'system' ? 'unspecified' : mode); }, [mode]);
  const value = useMemo(() => ({ mode, isDark, colors, setMode }), [mode, isDark, colors, setMode]);
  const navigationTheme = useMemo(() => ({
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: { ...(isDark ? DarkTheme : DefaultTheme).colors,
      background: colors.background, card: colors.surface, text: colors.text,
      border: colors.border, primary: colors.primary,
    },
  }), [isDark, colors]);
  return <ThemeContext.Provider value={value}>
    <NavigationThemeProvider value={navigationTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {children}
    </NavigationThemeProvider>
  </ThemeContext.Provider>;
}
export function useAppTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('AppThemeProvider is missing.');
  return theme;
}
export function useThemedStyles<T>(factory: (colors: ThemeColors) => T): T {
  const { colors } = useAppTheme();
  return useMemo(() => factory(colors), [factory, colors]);
}
