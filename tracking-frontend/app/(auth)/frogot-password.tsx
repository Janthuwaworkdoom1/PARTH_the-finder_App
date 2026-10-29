import { Text, TextInput } from "@/src/theme/ThemedControls";
import { useAppTheme, useThemedStyles, type ThemeColors } from "@/src/theme/ThemeProvider";
import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from "react-native";
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {requestPasswordReset} from '@/src/services/authService';

export default function ForgotPassword() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();

    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const handleResetRequest = async () => {
        if (!email) {
            Alert.alert('Error', 'Please enter your email address.');
            return;
        }

        setLoading(true);
        try {
            // Replace this with your actual API call: await requestPasswordReset(email);
            await requestPasswordReset(email);



            setSubmitted(true);
        } catch (err) {
            Alert.alert("Error", (err as Error).message);
        } finally {
            setLoading(false);
        }
    };

    if (submitted) {
        return (
            <View style={styles.container}>
                <View style={styles.header}>
                    <View style={styles.successCircle}>
                        <Ionicons name="checkmark-done" size={50} color="#4CAF50" />
                    </View>
                    <Text style={styles.title}>Check Your Email</Text>
                    <Text style={styles.subtitle}>
                        We have sent password recovery instructions to: {"\n"}
                        <Text style={{fontWeight: 'bold', color: colors.text}}>{email}</Text>
                    </Text>
                </View>

                <TouchableOpacity
                    style={styles.loginButton}
                    onPress={() => router.back()}
                >
                    <Text style={styles.loginButtonText}>Back to Login</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Back Button */}
            {/* <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                <Ionicons name="arrow-back" size={24} color="#333" />
            </TouchableOpacity> */}

            <View style={styles.header}>
                <Ionicons name="lock-open-outline" size={60} color={colors.primary} />
                <Text style={styles.title}>Forgot Password?</Text>
                <Text style={styles.subtitle}>
                    Enter your email address and we will send you instructions to reset your password.
                </Text>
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

            {/* Reset Button */}
            <TouchableOpacity
                style={[styles.loginButton, loading && { opacity: 0.7 }]}
                onPress={handleResetRequest}
                disabled={loading}
            >
                {loading ? (
                    <ActivityIndicator color="#fff" />
                ) : (
                    <Text style={styles.loginButtonText}>Send Reset Link</Text>
                )}
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.footer}
                onPress={() => router.back()}
            >
                <Text style={styles.footerText}>Remember password? </Text>
                <Text style={styles.loginText}>Login</Text>
            </TouchableOpacity>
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
    backButton: {
        position: 'absolute',
        top: 50,
        left: 20,
        padding: 10,
    },
    header: {
        alignItems: 'center',
        marginBottom: 40,
    },
    successCircle: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#e8f5e9',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 26,
        fontWeight: 'bold',
        color: colors.text,
        marginTop: 10
    },
    subtitle: {
        fontSize: 15,
        color: colors.muted,
        marginTop: 10,
        textAlign: 'center',
        lineHeight: 22,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        marginBottom: 25,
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
    loginText: {
        color: colors.primary,
        fontWeight: 'bold',
        fontSize: 14,
    },
});
