import { useAppTheme } from "@/src/theme/ThemeProvider";
import { useLiveAlerts } from "@/src/hooks/useLiveAlerts";
// app/(app)/_layout.tsx
import React ,{ useEffect }from 'react';
import { Drawer } from 'expo-router/drawer';
import { View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CustomDrawerContent from '../../components/CustomDrawerContent'; // We'll create this next
import { router } from 'expo-router';
import { UserProvider } from '../../src/context/UserContext';
import { enableNotificationsOnDevice } from '../../src/services/notificationService';
import {useNotificationNavigation} from '../../src/hooks/useNotificationNavigation';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
type SidebarButtonProps = {
  navigation: { openDrawer: () => void };
};


const SidebarButton = ({ navigation }: SidebarButtonProps) =>{
  const { colors } = useAppTheme();
  return (
            <TouchableOpacity
            onPress={() => navigation.openDrawer()}
            style={{ marginLeft: 15 }}
            >
              <View
                style={{
                  width: 45,
                  height: 45,
                  borderRadius: 20,
                  backgroundColor: colors.surfaceAlt,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Ionicons name="menu" size={24} color={colors.primary} />
              </View>
            </TouchableOpacity>
);
};


 function DrawerLayout() {
  const { colors } = useAppTheme();


  useNotificationNavigation();
  useLiveAlerts();

  useEffect(() => {
    enableNotificationsOnDevice().catch(error => console.warn('Could not enable notifications:', error.message));
  }, []);

return (
  <GestureHandlerRootView style={{ flex: 1 }}>
    <Drawer
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        drawerStyle: { backgroundColor: colors.surface },
        drawerInactiveTintColor: colors.muted,
        drawerActiveBackgroundColor: colors.primaryMuted,
        sceneStyle: { backgroundColor: colors.background },
        headerTintColor: colors.primary, // Color of header text/icons
        drawerActiveTintColor: colors.primary, // Color for active link in sidebar
      }}
      // Use the custom content component for the full sidebar UI
      drawerContent={(props) => <CustomDrawerContent {...props} />}
    >

      <Drawer.Screen
        name="index" // Corresponds to app/(app)/index.js
        options={({ navigation }) => ({
          title: 'Live Map Dashboard',
          drawerLabel: 'Dashboard',
          headerTitle: 'Live Tracker',

          // Remove the bottom line/shadow from the header
          headerStyle: { backgroundColor: colors.surface,
            //shadowColor: 'transparent',
            elevation: 0,
            borderBottomWidth: 0,
            shadowOpacity: 0,
            height: 110,
          },

          // Button to open the sidebar
          headerLeft:() => (
            <TouchableOpacity
            onPress={() => navigation.openDrawer()}
            style={{ marginLeft: 15 }}
            >
              <View
                style={{
                  width: 45,
                  height: 45,
                  borderRadius: 20,
                  backgroundColor: colors.surfaceAlt,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Ionicons name="menu" size={24} color={colors.primary} />
              </View>
            </TouchableOpacity>
          ) ,
          drawerIcon: ({ color, size }) => (
            <Ionicons name="map" size={size} color={typeof color === "number" ? undefined : color ?? undefined}  />
          ),
        })}
      />

      <Drawer.Screen
        name="settings"
        options={({ navigation }) => ({
          title: 'Settings',
          drawerLabel: 'Settings',
          headerStyle: { backgroundColor: colors.surface,
            height: 120,
          },
          headerLeft:() => <SidebarButton navigation={navigation} />,
          drawerIcon: ({ color, size }) => (
            <Ionicons name="settings-outline" size={size} color={typeof color === "number" ? undefined : color ?? undefined} />
          ),
        })}
        />

       <Drawer.Screen
        name="about"
        options={({ navigation }) => ({
          title: 'About Us',
          drawerLabel: 'About Us',
          headerStyle: { backgroundColor: colors.surface,
            height: 120,
          },
          headerLeft:() => <SidebarButton navigation={navigation} />,
          drawerIcon: ({ color, size }) => (
            <Ionicons name="information-circle-outline" size={size} color={typeof color === "number" ? undefined : color ?? undefined} />
          ),
        })}
        />

      <Drawer.Screen
        name="terms"
        options={({ navigation }) => ({
          title: 'Terms & Condition',
          drawerLabel: 'Terms & Condition',
          headerStyle: { backgroundColor: colors.surface,
            height: 120,
          },
          headerLeft:() => <SidebarButton navigation={navigation} />,
          drawerIcon: ({ color, size }) => (
            <Ionicons name="document-text-outline" size={size} color={typeof color === "number" ? undefined : color ?? undefined} />
          ),
        })}
        />

      <Drawer.Screen
        name="help"
        options={({ navigation }) => ({
          title: 'Help & Support',
          drawerLabel: 'Help & Support',
          headerStyle: { backgroundColor: colors.surface,
            height: 120,
          },
          headerLeft:() => <SidebarButton navigation={navigation} />,
          drawerIcon: ({ color, size }) => (
            <Ionicons name="help-circle-outline" size={size} color={typeof color === "number" ? undefined : color ?? undefined} />
          ),
        })}
        />


      {/* Placeholder for future screens linked in the sidebar*/}
      <Drawer.Screen
        name="alerts"
        options={({ navigation }) => ({
          title: 'Alerts & Events',
          drawerLabel: 'Alerts',
          headerStyle: { backgroundColor: colors.surface,
            height: 120,
          },
          headerLeft:() => <SidebarButton navigation={navigation} />,
          drawerIcon: ({ color, size }) => (
            <Ionicons name="notifications" size={size} color={typeof color === "number" ? undefined : color ?? undefined} />
          ),
        })}
      />


      {/*Non display in drawer screen- vehicle-registartion */}
      <Drawer.Screen
      name="register-vehicle"
      options={{
        title: 'Vehicle Registartion',
        headerStyle: { backgroundColor: colors.surface,height:120},
        headerLeft: () => (
        <TouchableOpacity style={{marginLeft:15}} onPress={() => router.replace("/(app)")}>
          <View
                style={{
                  width: 45,
                  height: 45,
                  borderRadius: 20,
                  backgroundColor: colors.surfaceAlt,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
          <Ionicons name="chevron-back" size={24} />
          </View>
        </TouchableOpacity>
        ),
        drawerItemStyle: {display:'none'},
      }}
      />


      <Drawer.Screen
      name="vehicle/[id]"
      options={{
        title: 'Vehicle Details',
        headerStyle: { backgroundColor: colors.surface,height:120},
        headerLeft: () => (
        <TouchableOpacity style={{marginLeft:15}} onPress={() => router.replace("/(app)")}>
          <View
                style={{
                  width: 45,
                  height: 45,
                  borderRadius: 20,
                  backgroundColor: colors.surfaceAlt,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
          <Ionicons name="chevron-back" size={24} />
          </View>
        </TouchableOpacity>
        ),
        drawerItemStyle:{display:'none'},
      }}
      />


      <Drawer.Screen
      name="profile/edit"
      options={{
        title: 'Profile Edit',
        headerStyle: { backgroundColor: colors.surface,height:120},
        headerLeft: () => (
        <TouchableOpacity style={{marginLeft:15}} onPress={() => router.replace("/(app)/settings")}>
          <View
                style={{
                  width: 45,
                  height: 45,
                  borderRadius: 20,
                  backgroundColor: colors.surfaceAlt,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
          <Ionicons name="chevron-back" size={24} />
          </View>
        </TouchableOpacity>
        ),
        drawerItemStyle:{display:'none'},
      }}
      />


      <Drawer.Screen
      name="settings/change-password"
      options={{
        title: 'Change Password',
        headerStyle: { backgroundColor: colors.surface,height:120},
        headerLeft: () => (
        <TouchableOpacity style={{marginLeft:15}} onPress={() => router.replace("/(app)/settings")}>
          <View
                style={{
                  width: 45,
                  height: 45,
                  borderRadius: 20,
                  backgroundColor: colors.surfaceAlt,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
          <Ionicons name="chevron-back" size={24} />
          </View>
        </TouchableOpacity>
        ),
        drawerItemStyle:{display:'none'},
      }}
      />

      <Drawer.Screen
      name="settings/notification"
      options={{
        title: 'Notification Settings',
        headerStyle: { backgroundColor: colors.surface,height:120},
        headerLeft: () => (
        <TouchableOpacity style={{marginLeft:15}} onPress={() => router.replace("/(app)/settings")}>
          <View
                style={{
                  width: 45,
                  height: 45,
                  borderRadius: 20,
                  backgroundColor: colors.surfaceAlt,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
          <Ionicons name="chevron-back" size={24} />
          </View>
        </TouchableOpacity>
        ),
        drawerItemStyle:{display:'none'},
      }}
      />

      <Drawer.Screen
      name="alerts/[id]"
      options={{
        title: 'Alert Details',
        headerStyle: { backgroundColor: colors.surface,height:120},
        headerLeft: () => (
        <TouchableOpacity style={{marginLeft:15}} onPress={() => router.replace("/(app)/alerts")}>
          <View
                style={{
                  width: 45,
                  height: 45,
                  borderRadius: 20,
                  backgroundColor: colors.surfaceAlt,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
          <Ionicons name="chevron-back" size={24} />
          </View>
        </TouchableOpacity>
        ),
        drawerItemStyle:{display:'none'},
      }}
      />

      </Drawer>
    </GestureHandlerRootView>







  );
}

export default function RootLayout() {
  return (
    <UserProvider>
      <DrawerLayout />
    </UserProvider>
  );
}
