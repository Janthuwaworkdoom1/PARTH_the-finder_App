import { Text } from "@/src/theme/ThemedControls";
import { useAppTheme, useThemedStyles, THEME_STORAGE_KEY, type ThemeColors } from "@/src/theme/ThemeProvider";
// app/(app)/settings.tsx

import React from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert, Linking } from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { clearAuthToken } from '@/src/services/authService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';

// --- SECTION DATA ---
const userSettings = [
    { id: '1', title: 'Update Profile', icon: 'person-outline', action: () => router.push('/(app)/profile/edit')},
    { id: '2', title: 'Change Password', icon: 'lock-closed-outline', action: () => router.push('/(app)/settings/change-password') },
    { id: '3', title: 'Two-Factor Authentication', icon: 'shield-checkmark-outline', action: () => Alert.alert('Security', 'Navigate to 2FA Setup') },
];


const aboutItems = [
    { id: '6', title: 'Privacy Policy', icon: 'document-text-outline', action: () => Linking.openURL('https://example.com/privacy').catch(() => Alert.alert('Error', 'Failed to open privacy policy.')) },
    { id: '7', title: 'Terms of Service', icon: 'receipt-outline', action: () => Linking.openURL('https://example.com/terms').catch(() => Alert.alert('Error', 'Failed to load terms.')) },
    // ⚠️ The Logout action is typically placed here or handled by the Drawer
    // { id: '8', title: 'Logout', icon: 'log-out-outline', action: handleLogout },
];

// --- SECTION COMPONENT ---
interface SettingsSectionProps {
    title: string;
    data: typeof userSettings;
}

const SettingsSection: React.FC<SettingsSectionProps> = ({ title, data }) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();
  return (
    <View style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {data.map((item, index) => (
            <TouchableOpacity
                key={item.id}
                style={[
                    styles.itemContainer,
                    index === data.length - 1 && styles.lastItem
                ]}
                onPress={item.action}
            >
                <Ionicons name={item.icon as keyof typeof Ionicons.glyphMap} size={22} color={colors.primary} />
                <Text style={styles.itemText}>{item.title}</Text>
                <Ionicons name="chevron-forward-outline" size={18} color={colors.muted} style={styles.arrowIcon} />
            </TouchableOpacity>
        ))}
    </View>
);
};

// --- SETTINGS SCREEN ---
export default function SettingsScreen() {
  const styles = useThemedStyles(createStyles);
  const { mode, setMode, colors } = useAppTheme();


    // In a final app, the main Logout logic from CustomDrawerContent.js would be repeated here or called via context
     const handleLogout = async () => {
            await clearAuthToken();
         router.replace('/(auth)/Login');
     };


     const handleClearCache = async () => {
        try {
        // This clears all local storage except your auth token (if you want to keep them logged in)
        const keys = await AsyncStorage.getAllKeys();
        const filteredKeys = keys.filter(key => !['authToken', 'expoPushToken', THEME_STORAGE_KEY].includes(key));
        await AsyncStorage.multiRemove(filteredKeys);

        Alert.alert('Success', 'App cache has been cleared.');
    } catch (error) {
        Alert.alert('Error', 'Failed to clear cache.');
    }

    }

    const appSettings = [
    { id: '4', title: 'Notification Preferences', icon: 'notifications-outline', action: () => router.push('/(app)/settings/notification') },
    { id: '5', title: 'Clear Cache', icon: 'trash-outline', action: () => Alert.alert('Clear Cache', 'Are you sure you want to clear the app cache?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear', onPress: () => handleClearCache(), style: 'destructive' }
    ]), },
];



    return (
        <ScrollView style={styles.container}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Appearance</Text>
              <View style={{ flexDirection: 'row', padding: 12, gap: 8 }}>
                {(['system', 'light', 'dark'] as const).map(option => (
                  <TouchableOpacity key={option} accessibilityRole="radio"
                    accessibilityState={{ checked: mode === option }}
                    onPress={() => { setMode(option).catch(() => Alert.alert('Error', 'Could not save appearance.')); }}
                    style={{ flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 10,
                      borderWidth: 1, borderColor: mode === option ? colors.primary : colors.border,
                      backgroundColor: mode === option ? colors.primaryMuted : colors.surface }}>
                    <Ionicons name={option === 'dark' ? 'moon-outline' : option === 'light' ? 'sunny-outline' : 'phone-portrait-outline'}
                      size={21} color={mode === option ? colors.primary : colors.muted} />
                    <Text style={{ marginTop: 6, color: mode === option ? colors.primary : colors.text }}>
                      {option === 'system' ? 'System' : option === 'light' ? 'Light' : 'Dark'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <SettingsSection title="User & Security" data={userSettings} />
            <SettingsSection title="Application" data={appSettings} />
            <SettingsSection title="Legal & About" data={aboutItems} />

            {/* ⚠️ Logout Button can be added here as a separate, clearly styled button */}

            <TouchableOpacity
  style={styles.logoutButton}
  onPress={() =>
    Alert.alert(
      'Logout',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log Out', onPress: () => handleLogout(), style: 'destructive' }
      ]
    )
  }
>
  <Text style={styles.logoutText}>Log Out</Text>
</TouchableOpacity>

            <Text style={styles.versionText}>App Version 1.0.0</Text>
        </ScrollView>
    );
}

// --- STYLES ---
const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    section: {
        marginTop: 20,
        backgroundColor: colors.surface,
        marginHorizontal: 10,
        borderRadius: 10,
        overflow: 'hidden',
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.muted,
        paddingHorizontal: 15,
        paddingTop: 15,
        paddingBottom: 5,
    },
    itemContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        backgroundColor: colors.surface,
    },
    lastItem: {
        borderBottomWidth: 0,
    },
    itemText: {
        flex: 1,
        fontSize: 16,
        marginLeft: 15,
        color: colors.text,
    },
    arrowIcon: {
        marginLeft: 10,
    },
    logoutButton: {
        backgroundColor: colors.surface,
        padding: 15,
        borderRadius: 10,
        marginHorizontal: 10,
        marginTop: 30,
        alignItems: 'center',
    },
    logoutText: {
        fontSize: 16,
        color: '#FF3B30',
        fontWeight: '600',
    },
    versionText: {
        textAlign: 'center',
        fontSize: 12,
        color: colors.muted,
        marginTop: 20,
        marginBottom: 40,
    },
});
