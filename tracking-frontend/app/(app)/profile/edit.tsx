import { Text, TextInput } from "@/src/theme/ThemedControls";
import { useThemedStyles, type ThemeColors } from "@/src/theme/ThemeProvider";
import { resolveImageUrl } from "@/src/config/api";
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Image, Alert, ActivityIndicator } from "react-native";
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { updateProfile,getProfile } from '@/src/services/userService';
import { useUser } from '@/src/context/UserContext';


export default function EditProfileScreen() {
  const styles = useThemedStyles(createStyles);

    // These would ideally be initialized with data from your Auth Context or API
    const [name, setName] = useState('');
    //const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [image, setImage] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const { refreshUser } = useUser();

    useEffect(() => {
        let active = true;
        getProfile().then(response => {
            if (!active || !response.success) return;
            setName(response.user.name || '');
            setPhone(response.user.phone_number || '');
            setImage(resolveImageUrl(response.user.profile_image));
        }).catch(() => {
            if (active) Alert.alert('Error', 'Failed to load user data.');
        });
        return () => { active = false; };
    }, []);

    // Function to handle image selection
    const pickImage = async () => {
        // Ask for permission
        const { status} = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission Denied', 'We need permission to access your photos to update your profile picture.');
            return;
        }
        // Launch image picker
        const result = await ImagePicker.launchImageLibraryAsync({
           mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 0.75],
            quality: 1,
        });

        if (!result.canceled) {
            console.log("Selected image URI:", result.assets[0].uri);
            setImage(result.assets[0].uri);
        }
    };

    // // Function to handle profile update

    const handleSave = async () => {
        setLoading(true);
        try {

            const response = await updateProfile( name, phone, image);

            if (response.success) {
                Alert.alert("Success", "Profile updated successfully!", [
                    { text: "OK", onPress: () => router.back() }
                ]);
                await refreshUser();
            } else {
                Alert.alert("Error", response.error || "Update failed.");
            }
        } catch (error) {
            Alert.alert("Connection Error", "Ensure your backend server is running.");
        } finally {
             setLoading(false);
        }

        //DeviceEventEmitter.emit('profileUpdated');
  //Alert.alert("Success", "Profile updated!");

    };

    return (
        <ScrollView style={styles.container}>

            {/* Profile Picture Section */}
            <View style={styles.avatarContainer}>
                <View style={styles.imageWrapper}>
                    <Image
                        source={{ uri: image ? image : 'https://via.placeholder.com/150' }}
                        style={styles.avatar}
                    />
                    <TouchableOpacity style={styles.editBadge} onPress={pickImage}>
                        <Ionicons name="camera" size={20} color="#fff" />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Form Fields */}
            <View style={styles.form}>
                <Text style={styles.label}>Full Name</Text>
                <TextInput
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    placeholder="Enter your name"
                />

                {/* <Text style={styles.label}>Email Address</Text>
                <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    placeholder="Enter your email"
                /> */}

                <Text style={styles.label}>Phone Number</Text>
                <TextInput
                    style={styles.input}
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    placeholder="Enter your phone number"
                />

                <TouchableOpacity style={[styles.saveButton, loading && { opacity: 0.7 }]} onPress={handleSave} disabled={loading}>
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.saveButtonText}>Save Changes</Text>
                    )}
                </TouchableOpacity>
            </View>
        </ScrollView>
    );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.surface },
    avatarContainer: { alignItems: 'center', marginVertical: 30 },
    imageWrapper: { position: 'relative' },
    avatar: { width: 120, height: 120, borderRadius: 60, backgroundColor: colors.surfaceAlt },
    editBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: colors.primaryButton,
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#fff',
    },
    form: { paddingHorizontal: 25 },
    label: { fontSize: 14, color: colors.muted, marginBottom: 8, fontWeight: '500' },
    input: {
        backgroundColor: colors.background,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        marginBottom: 20,
        color: colors.text,
    },
    saveButton: {
        backgroundColor: colors.primaryButton,
        paddingVertical: 15,
        borderRadius: 10,
        alignItems: 'center',
        marginTop: 10,
    },
    saveButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
