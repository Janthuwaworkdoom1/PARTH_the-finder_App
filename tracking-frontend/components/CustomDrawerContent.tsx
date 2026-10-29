import { Text } from "@/src/theme/ThemedControls";
import { useThemedStyles, type ThemeColors } from "@/src/theme/ThemeProvider";
import { resolveImageUrl } from "@/src/config/api";
// components/CustomDrawerContent.js
import React from 'react';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View, StyleSheet, Image, TouchableOpacity } from "react-native";
import { DrawerContentScrollView, DrawerItemList } from 'expo-router/drawer';
import { clearAuthToken } from '@/src/services/authService';
import { useUser } from '@/src/context/UserContext';



export default function CustomDrawerContent(props:any) {
  const styles = useThemedStyles(createStyles);

  const { user } = useUser();


   const profileImageUrl = user?.profile_image
    ? resolveImageUrl(user.profile_image)
    : 'https://i.pravatar.cc/150?img=12';
      //const isDrawerOpen = useDrawerStatus() === 'open';
//const isDrawerOpen = useDrawerStatus() === 'open';


// const [name, setName] = useState('');
// const [email, setEmail] = useState('');
// const [phone, setPhone] = useState('');
// const [image, setImage] = useState<string | null>(null);


// useEffect(() => {
//   // Listen for the 'profileUpdated' event
//   const subscription = DeviceEventEmitter.addListener('profileUpdated', () => {
//     loadUserdata(); // Refresh data when the event hits
//   });

//   return () => subscription.remove(); // Clean up
// }, []);

// useEffect(() => {
//     if (isDrawerOpen) {
//       loadUserdata();
//     }
//   }, [isDrawerOpen]);


//     const loadUserdata = async () => {
//       console.log("Loading user data in drawer...");
//         try {
//             const response = await getProfile();
//             if (response.success) {
//                 const user = response.user;
//                 setName(user.name || '');
//                 setEmail(user.email || '');
//                 setPhone(user.phone_number || '');
//                 if (user.profile_image) {
//                     const fullImageUrl = `http://172.20.10.3:5000${user.profile_image}?t=${Date.now()}`;
//                     setImage(fullImageUrl);
//                 }
//             }
//         } catch (error) {
//             Alert.alert("Error", "Failed to load user data.");
//         }

//     };


  const handleLogout = async () => {
    // 1. Clear AsyncStorage (token)
    await clearAuthToken();
    // 2. Redirect to the login screen
    router.replace('/(auth)/Login');
  };

  return (
    <View style={styles.container}>

     {/* ---- profile Section ----- */}

      <View style={styles.profileContainer}>
      <Image
        key={user?.profile_image}
        source={{uri: profileImageUrl}}
        style={styles.profileImage}
        />

        <Text style={styles.profileName}>{user?.name} </Text>
        <Text style={styles.profileEmail}>User : {user?.email} </Text>
      </View>

          {/* The standard list of links defined in app/(app)/_layout.js */}
          <DrawerContentScrollView {...props}>
            <DrawerItemList {...props} />

        </DrawerContentScrollView>

            {/* ----- Logout Button ----- */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.logoutRow} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={22} color="#FF3B30" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>Version 1.0.0</Text>
      </View>

    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1,
    backgroundColor: colors.surface,
   },
  profileContainer: {
    marginTop:30,
    paddingVertical: 30,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: -10,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.muted,
    marginTop: 5,
  },
  profileImage: {
    width: 70,
    height: 70,
    borderRadius: 35,
    marginBottom: 10,
  },
  profileName: {
    fontSize: 19,
    fontWeight: '600',
    color:colors.text
  },
  profileEmail: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 3,
  },
   /* Footer */
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: 20,
  },
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoutText: {
    marginLeft: 10,
    color: '#FF3B30',
    fontSize: 16,
    fontWeight: '500',
  },

  versionText: {
    textAlign: 'center',
    fontSize: 12,
    color: colors.muted,
    marginTop: 20,
  },
});
