import { Text, TextInput } from "@/src/theme/ThemedControls";
import { useAppTheme, useThemedStyles, type ThemeColors } from "@/src/theme/ThemeProvider";
// import React, { useState } from 'react';
// import { View, Text, TextInput, Button, StyleSheet, Alert, ActivityIndicator } from 'react-native';
// import AsyncStorage from '@react-native-async-storage/async-storage';
// import { Link, router } from 'expo-router';
// import { login } from '../../src/services/authService';
// import { ColorProperties } from 'react-native-reanimated/lib/typescript/Colors';

// export default function Login() {
//     const [email, setEmail] = useState('');
//     const [password, setPassword] = useState('');
//     const [loading, setLoading] = useState(false);

//     const handleLogin = async () => {
//         if (!email || !password) {
//             Alert.alert('Error', 'Please enter both fields.');
//             return;
//         }

//         setLoading(true);
//         try {
//             const response = await login(email, password);
//             await AsyncStorage.setItem('token', response.token);
//             Alert.alert("Success", "Logged in!");

//             router.replace('/(app)');// Navigate to main app layout
//         } catch (err) {
//             Alert.alert("Login Failed.", (err as Error).message);
//         } finally{
//         setLoading(false);
//         }

//     };

//     return (
//         <View style={styles.container}>
//             <Text style={styles.title}>GPS Login</Text>

//             <TextInput
//                 style={styles.input}
//                 placeholder="Email"
//                 keyboardType="email-address"
//                 placeholderTextColor="#888"
//                 value={email}
//                 onChangeText={setEmail}
//             />

//             <TextInput
//                 style={styles.input}
//                 placeholder="Password"
//                 placeholderTextColor="#888"
//                 value={password}
//                 onChangeText={setPassword}
//                 secureTextEntry
//             />

//             <Button title="Login" onPress={handleLogin} disabled={loading} />
//             <Text>Not registered?<Link href="/(auth)/Register" style={styles.span}> Sign up here.</Link></Text>

//             {loading && <ActivityIndicator style={{ marginTop: 10 }} />}
//         </View>
//     );
// }

// const styles = StyleSheet.create({
//     container: { flex: 1, justifyContent: 'center', padding: 20 },
//     title: { fontSize: 24, textAlign: 'center', marginBottom: 20 },
//     input: {
//         borderWidth: 1,
//         borderColor: '#ccc',
//         marginBottom: 10,
//         borderRadius: 5,
//         padding: 10,
//         backgroundColor: '#fff',
//         color: '#000',
//     },
//     span: { color: 'red' },
// });




import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from "react-native";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Link, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons'; // Import icons
import { login } from '../../src/services/authService';

export default function Login() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false); // Eye toggle state

    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert('Error', 'Please enter both fields.');
            return;
        }

        setLoading(true);
        try {
            const response = await login(email, password);
            await AsyncStorage.setItem('token', response.token);
            // Optional: Remove success alert for smoother UX
            router.replace('/(app)');
        } catch (err) {
            Alert.alert("Login Failed", (err as Error).message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Ionicons name="location-sharp" size={50} color={colors.primary} />
                <Text style={styles.title}>GPS Tracker</Text>
                <Text style={styles.subtitle}>Welcome back, please login</Text>
            </View>

            {/* Email Input */}
            <View style={styles.inputContainer}>
                <Ionicons name="mail-outline" size={20} color={colors.muted} style={styles.inputIcon} />
                <TextInput
                    style={styles.input}
                    placeholder="Email Address"
                    keyboardType="email-address"
                    placeholderTextColor={colors.muted}
                    autoCapitalize="none"
                    value={email}
                    onChangeText={setEmail}
                />
            </View>

            {/* Password Input with Eye */}
            <View style={styles.inputContainer}>
                <Ionicons name="lock-closed-outline" size={20} color={colors.muted} style={styles.inputIcon} />
                <TextInput
                    style={styles.input}
                    placeholder="Password"
                    placeholderTextColor={colors.muted}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                />
                <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeIcon}
                >
                    <Ionicons
                        name={showPassword ? "eye-off-outline" : "eye-outline"}
                        size={20}
                        color={colors.muted}
                    />
                </TouchableOpacity>
            </View>

            {/* Forgot Password Link */}
            <TouchableOpacity
                onPress={() => router.push('/(auth)/frogot-password')}
                style={styles.forgotContainer}
            >
                <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>

            {/* Login Button */}
            <TouchableOpacity
                style={[styles.loginButton, loading && { opacity: 0.7 }]}
                onPress={handleLogin}
                disabled={loading}
            >
                {loading ? (
                    <ActivityIndicator color="#fff" />
                ) : (
                    <Text style={styles.loginButtonText}>Login</Text>
                )}
            </TouchableOpacity>

            <View style={styles.footer}>
                <Text style={styles.footerText}>Not registered? </Text>
                <Link href="/(auth)/Register" asChild>
                    <TouchableOpacity>
                        <Text style={styles.signUpText}>Sign up here.</Text>
                    </TouchableOpacity>
                </Link>
            </View>
        </View>
    );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        padding: 30,
        backgroundColor: colors.background
    },
    header: {
        alignItems: 'center',
        marginBottom: 40,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: colors.text,
        marginTop: 10
    },
    subtitle: {
        fontSize: 14,
        color: colors.muted,
        marginTop: 5,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        marginBottom: 15,
        paddingHorizontal: 15,
        height: 55,
    },
    inputIcon: {
        marginRight: 10,
    },
    input: {
        flex: 1,
        color: colors.text,
        fontSize: 16,
    },
    eyeIcon: {
        padding: 5,
    },
    forgotContainer: {
        alignSelf: 'flex-end',
        marginBottom: 25,
    },
    forgotText: {
        color: colors.primary,
        fontWeight: '600',
        fontSize: 14,
    },
    loginButton: {
        backgroundColor: colors.primaryButton,
        height: 55,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 3,
        shadowColor: '#3f51b5',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
    },
    loginButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 30,
    },
    footerText: {
        color: colors.muted,
        fontSize: 14,
    },
    signUpText: {
        color: '#f44336',
        fontWeight: 'bold',
        fontSize: 14,
    },
});
