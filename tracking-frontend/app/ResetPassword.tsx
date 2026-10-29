import { Text, TextInput } from "@/src/theme/ThemedControls";
import { useAppTheme, useThemedStyles, type ThemeColors } from "@/src/theme/ThemeProvider";
import { API_URL } from "@/src/config/api";
import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function ResetPassword() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();

  // This automatically captures "?token=..." from the email link
  const { token } = useLocalSearchParams();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

const handleUpdate = async () => {
  if (!token) {
    Alert.alert("Invalid Link", "Reset link is invalid or expired.");
    return;
  }

  if (password.length < 8) {
    Alert.alert("Weak Password", "Password must be at least 8 characters.");
    return;
  }

  if (password !== confirmPassword) {
    Alert.alert("Error", "Passwords do not match.");
    return;
  }

  try {
    const response = await fetch(`${API_URL}/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password })
    });

    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "Password reset failed");
    Alert.alert("Success", "Your password has been reset!", [
      { text: "Login", onPress: () => router.replace('/(auth)/Login') }
    ]);
  } catch (err) {
    Alert.alert("Error", "Link may be expired or invalid.");
  }
};





  return (
    <View style={styles.container}>
      <Text style={styles.title}>New Password</Text>
      <Text style={styles.subtitle}>Token received: {token ? "Valid" : "Missing"}</Text>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Enter New Password"
          secureTextEntry={!showPassword}
          value={password}
          onChangeText={setPassword}
        />
        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
          <Ionicons name={showPassword ? "eye-off" : "eye"} size={22} color={colors.muted} />
        </TouchableOpacity>
      </View>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Confirm New Password"
          secureTextEntry={!showPassword}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
      </View>

      <TouchableOpacity style={styles.button} onPress={handleUpdate}>
        <Text style={styles.buttonText}>Reset Password</Text>
      </TouchableOpacity>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, padding: 30, justifyContent: 'center', backgroundColor: colors.surface },
  title: { fontSize: 26, fontWeight: 'bold', marginBottom: 5 },
  subtitle: { fontSize: 14, color: colors.muted, marginBottom: 30 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 55,
    marginBottom: 15
  },
  input: { flex: 1, fontSize: 16 },
  button: {
    backgroundColor: colors.primaryButton,
    height: 55,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});
