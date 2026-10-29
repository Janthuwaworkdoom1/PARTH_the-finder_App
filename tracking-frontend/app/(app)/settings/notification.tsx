import { ensureNotificationPermission, isExpoGo } from '@/src/notifications/deviceNotifications';
import { enableNotificationsOnDevice, sendTestVehicleAlert } from '@/src/services/notificationService';
import { Text } from "@/src/theme/ThemedControls";
import { useAppTheme, useThemedStyles, type ThemeColors } from "@/src/theme/ThemeProvider";
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Switch, ScrollView, ActivityIndicator, Alert, TouchableOpacity, Linking } from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { getNotificationSettings, updateNotificationSetting } from '@/src/services/userService';

const PreferenceItem = ({ icon, title, description, value, onToggle, color = "#3f51b5" }: { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; description: string; value: boolean; onToggle: (value: boolean) => void; color?: string }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.item}>
        <View style={[styles.iconContainer, { backgroundColor: color + '15' }]}>
            <Ionicons name={icon} size={22} color={color} />
        </View>
        <View style={styles.textContainer}>
            <Text style={styles.itemTitle}>{title}</Text>
            <Text style={styles.itemDescription}>{description}</Text>
        </View>
        <Switch
            trackColor={{ false: "#D1D1D1", true: color }}
            thumbColor="#fff"
            onValueChange={onToggle}
            value={value}
        />
    </View>
);
};

export default function NotificationPreferences() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();

    const [loading, setLoading] = useState(true);
    const [permissionGranted, setPermissionGranted] = useState(false);
    const [sendingTest, setSendingTest] = useState(false);
    const [testMessage, setTestMessage] = useState('');
    useEffect(() => {
      let active = true;
      ensureNotificationPermission(false).then(result => { if (active) setPermissionGranted(result.granted); })
        .catch(() => {});
      return () => { active = false; };
    }, []);
    const testNotifications = async () => {
      setSendingTest(true);
      setTestMessage('');
      try {
        const permission = await enableNotificationsOnDevice();
        setPermissionGranted(permission.granted);
        if (!permission.granted) {
          Alert.alert('Notifications are off', 'Allow notifications in your phone settings to receive vehicle alerts.', [
            { text: 'Cancel', style: 'cancel' }, { text: 'Open settings', onPress: () => Linking.openSettings() },
          ]);
          return;
        }
        const result = await sendTestVehicleAlert();
        setTestMessage(result.delivery?.status === 'failed'
          ? 'Test alert saved. Remote delivery could not be submitted.'
          : !isExpoGo && result.delivery?.status === 'skipped'
          ? 'No push token was registered. Try enabling notifications again.'
          : 'Test alert sent. Check the notification banner or your Alerts list.');
      } catch (error: any) {
        Alert.alert('Could not send test notification', error.message || 'Please try again.');
      } finally { setSendingTest(false); }
    };
    const [settings, setSettings] = useState({
        overspeed_alerts: false,
        geofence_alerts: false,
        low_battery_alerts: false,
        power_cut_alerts: false,
        sos_alerts: false,
        vibration_alerts: false,
    });


    useEffect(() => {
        let active = true;
        getNotificationSettings().then(res => {
            if (!active) return;
            if (!res.success || !res.settings) throw new Error('Invalid settings response');
            setSettings({
                overspeed_alerts: !!res.settings.overspeed_alerts,
                geofence_alerts: !!res.settings.geofence_alerts,
                low_battery_alerts: !!res.settings.low_battery_alerts,
                power_cut_alerts: !!res.settings.power_cut_alerts,
                sos_alerts: !!res.settings.sos_alerts,
                vibration_alerts: !!res.settings.vibration_alerts,
            });
        }).catch(() => {
            if (active) Alert.alert('Error', 'Failed to load notification settings.');
        }).finally(() => {
            if (active) setLoading(false);
        });
        return () => { active = false; };
    }, []);

    const handleToggle = async (key: string, currentValue: boolean) => {
        const newValue = !currentValue;
        // Optimistic UI Update (Change UI immediately)
        setSettings(prev => ({ ...prev, [key]: newValue }));

        try {
            const res = await updateNotificationSetting(key, newValue);
            if (!res.success) throw new Error();
        } catch (error) {
            // Revert if API fails
            setSettings(prev => ({ ...prev, [key]: currentValue }));
            Alert.alert("Error", "Could not save preference. Check your connection.");
        }
    };

    if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></View>;

    return (
        <ScrollView style={styles.container}>
            <View style={{ margin: 16, padding: 16, borderRadius: 12, backgroundColor: colors.surface }}>
                <Ionicons name="notifications-outline" size={25} color={colors.primary} />
                <Text style={{ fontSize: 17, fontWeight: '600', marginTop: 8 }}>Vehicle notifications</Text>
                <Text style={{ color: colors.muted, marginTop: 6, lineHeight: 21 }}>
                  {isExpoGo ? 'In Expo Go, alerts appear while this app is open. The installed Android app also supports background push notifications.'
                    : 'Allow notifications to receive vehicle alerts, including when this app is closed.'}
                </Text>
                <Text style={{ color: colors.muted, marginVertical: 10 }}>
                  {permissionGranted ? 'Notifications allowed on this device' : 'Notification permission is needed'}
                </Text>
                <TouchableOpacity disabled={sendingTest} accessibilityRole="button" onPress={testNotifications}
                    style={{ backgroundColor: colors.primaryButton, padding: 13, borderRadius: 9, alignItems: 'center', opacity: sendingTest ? 0.6 : 1 }}>
                  <Text style={{ color: colors.onPrimary, fontWeight: '600' }}>{sendingTest ? 'Sending…' : 'Send test notification'}</Text>
                </TouchableOpacity>
                {!!testMessage && <Text accessibilityLiveRegion="polite" style={{ marginTop: 10, color: colors.muted }}>{testMessage}</Text>}
            </View>
            <Text style={styles.sectionTitle}>Safety & Security</Text>
            <View style={styles.section}>
                <PreferenceItem
                    icon="speedometer-outline"
                    title="Speeding Alerts"
                    description="Notify when vehicle exceeds limit"
                    value={settings.overspeed_alerts}
                    onToggle={() => handleToggle('overspeed_alerts', settings.overspeed_alerts)}
                />
                <PreferenceItem
                    icon="map-outline"
                    title="Geo-fence"
                    description="Arrival or departure from zones"
                    value={settings.geofence_alerts}
                    onToggle={() => handleToggle('geofence_alerts', settings.geofence_alerts)}
                />
            </View>

            <Text style={styles.sectionTitle}>Device Health</Text>
            <View style={styles.section}>
                <PreferenceItem
                    icon="battery-dead-outline"
                    title="Low Battery"
                    description="Alert when internal battery is low"
                    value={settings.low_battery_alerts}
                    color="#FF9500"
                    onToggle={() => handleToggle('low_battery_alerts', settings.low_battery_alerts)}
                />

                <PreferenceItem
                    icon="pulse-outline"
                    title="Vibration Alerts"
                    description="Alert when device is shaken or moved"
                    value={settings.vibration_alerts}
                    color="#FF9500"
                    onToggle={() => handleToggle('vibration_alerts', settings.vibration_alerts)}
                />

            </View>
            <Text style={styles.sectionTitle}>Device RED Alerts</Text>
                <View style={styles.section}>
                <PreferenceItem
                    icon="alert-circle-outline"
                    title="SOS Alerts"
                    description="Alert when SOS button is pressed"
                    value={settings.sos_alerts}
                    color="#FF3B30"
                    onToggle={() => handleToggle('sos_alerts', settings.sos_alerts)}
                />

                 <PreferenceItem
                    icon="flash-outline"
                    title="Power Disconnect"
                    description="Alert if tracker power is removed"
                    value={settings.power_cut_alerts}
                    color="#FF3B30"
                    onToggle={() => handleToggle('power_cut_alerts', settings.power_cut_alerts)}
                />
                </View>
        </ScrollView>
    );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    sectionTitle: { fontSize: 13, fontWeight: '700', color: '#8e8e93', marginHorizontal: 20, marginTop: 25, marginBottom: 10, textTransform: 'uppercase' },
    section: { backgroundColor: colors.surface, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border },
    item: { flexDirection: 'row', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderBottomColor: colors.border, marginLeft: 15, paddingLeft: 0 },
    iconContainer: { width: 40, height: 40, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    textContainer: { flex: 1 },
    itemTitle: { fontSize: 16, fontWeight: '500', color: colors.text },
    itemDescription: { fontSize: 13, color: '#8e8e93', marginTop: 2 },
});
