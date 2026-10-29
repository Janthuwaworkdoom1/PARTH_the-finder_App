import { Text, TextInput } from "@/src/theme/ThemedControls";
import { useAppTheme, useThemedStyles, type ThemeColors } from "@/src/theme/ThemeProvider";
// import react, { useState } from 'react';
// import { View, Text, TextInput, Button, StyleSheet, Alert, ActivityIndicator } from 'react-native';
// import AsyncStorage from '@react-native-async-storage/async-storage';
// import { Link, router } from 'expo-router';
// import { register } from '../../src/services/authService';

// export default function Register() {
//     const [name, setName] = useState('');
//     const [email, setEmail] = useState('');
//     const [password, setPassword] = useState('');
//     const [phone, setPhone] = useState('');
//     const [loading, setLoading] = useState(false);

//     const handleRegister = async () => {
//         if (!name || !email || !password || !phone) {
//             Alert.alert('Error', 'Please fill in all fields.');
//             return;
//         }

//         setLoading(true);
//         try {
//             await register(name, email, password, phone);
//             Alert.alert("Success", "Registration complete! Please log in.");
//             router.replace('/(auth)/Login');
//         } catch (err) {
//             Alert.alert("Registration Failed.", (err as Error).message);
//         }
//         setLoading(false);
//     };

//     return (
//         <View style={styles.container}>

//             <Text style={styles.title}>GPS Register</Text>
//             <TextInput
//                 style={styles.input}
//                 placeholder="Name"
//                 placeholderTextColor="#888"
//                 value={name}
//                 onChangeText={setName}
//             />
//             <TextInput
//                 style={styles.input}
//                 placeholder="Email"
//                 placeholderTextColor="#888"
//                 keyboardType="email-address"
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
//             <TextInput
//                 style={styles.input}
//                 placeholder="Phone"
//                 placeholderTextColor="#888"
//                 value={phone}
//                 onChangeText={setPhone}
//                 keyboardType="phone-pad"
//             />
//             <Button title="Register" onPress={handleRegister} disabled={loading} />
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

//     }
// });



import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from "react-native";
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { register } from '../../src/services/authService';

export default function Register() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleRegister = async () => {
    if (!name || !email || !password || !phone) {
      Alert.alert('Error', 'Please fill in all fields.');
      return;
    }

    if (password.length < 8) {
      Alert.alert('Weak Password', 'Password must be at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      await register(name, email, password, phone);
      Alert.alert("Success", "Registration complete! Please log in.");
      router.replace('/(auth)/Login');
    } catch (err) {
      Alert.alert("Registration Failed.", (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="location-sharp" size={50} color={colors.primary} />
        <Text style={styles.title}>GPS Tracker</Text>
        <Text style={styles.subtitle}>Create your account</Text>
      </View>

      {/* Name Input */}
      <View style={styles.inputContainer}>
        <Ionicons name="person-outline" size={20} color={colors.muted} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Full Name"
          value={name}
          onChangeText={setName}
          placeholderTextColor={colors.muted}
        />
      </View>

      {/* Email Input */}
      <View style={styles.inputContainer}>
        <Ionicons name="mail-outline" size={20} color={colors.muted} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Email Address"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
        />
      </View>

      {/* Password Input */}
      <View style={styles.inputContainer}>
        <Ionicons name="lock-closed-outline" size={20} color={colors.muted} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
          placeholderTextColor={colors.muted}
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

      {/* Phone Input */}
      <View style={styles.inputContainer}>
        <Ionicons name="call-outline" size={20} color={colors.muted} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Phone Number"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholderTextColor={colors.muted}
        />
      </View>

      {/* Register Button */}
      <TouchableOpacity
        style={[styles.button, loading && { opacity: 0.7 }]}
        onPress={handleRegister}
        disabled={loading}
      >
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Register</Text>}
      </TouchableOpacity>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Already have an account? </Text>
        <TouchableOpacity onPress={() => router.push('/(auth)/Login')}>
          <Text style={styles.signInText}>Login here.</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, padding: 30, backgroundColor: colors.background },
  header: { alignItems: 'center', marginBottom: 40 },
  title: { fontSize: 28, fontWeight: 'bold', color: colors.text, marginTop: 10 },
  subtitle: { fontSize: 14, color: colors.muted, marginTop: 5 },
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
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 16, color: colors.text },
  eyeIcon: { padding: 5 },
  button: {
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
    marginTop: 10,
  },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 25 },
  footerText: { color: colors.muted, fontSize: 14 },
  signInText: { color: colors.primary, fontWeight: 'bold', fontSize: 14 },
});
