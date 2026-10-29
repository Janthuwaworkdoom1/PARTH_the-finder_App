import { Text } from "@/src/theme/ThemedControls";
import { useAppTheme, useThemedStyles, type ThemeColors } from "@/src/theme/ThemeProvider";
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Image } from "react-native";
import { Stack, router } from 'expo-router';
import * as Font from 'expo-font';

const TARGET_TEXT = 'THE PARTH FINDER';
const FONT_NAME = 'PlaywriteNorge';

// 1. Define the font loading function
const loadFonts = () => {
    // Note: It's better to use relative paths like '../assets/fonts/...'
    // instead of absolute paths like 'D:/Project/...'
    return Font.loadAsync({
        [FONT_NAME]: require('../assets/font/PlaywriteNO-Regular.ttf'),
    });
};

export default function Home() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useAppTheme();

    const [textIndex, setTextIndex] = useState(0);
    const [fontLoaded, setFontLoaded] = useState(false);

    // The text being displayed, revealed one character at a time
    const displayedText = TARGET_TEXT.substring(0, textIndex);

    // 🚀 NEW EFFECT 1: Handle Font Loading and Initialization
    useEffect(() => {
        // Use an async function inside the effect to await Font loading
        const initApp = async () => {
            try {
                // Wait for the font to load
                await loadFonts();
                setFontLoaded(true);
            } catch (error) {
                console.error("Font loading error:", error);
                // Handle font load failure (e.g., skip animation, proceed anyway)
                setFontLoaded(true);
            }
        };

        initApp();
    }, []); // Run only once on mount

    // 🚀 NEW EFFECT 2: Handle Writing Animation and Redirection
    useEffect(() => {
        if (!fontLoaded) {
            return; // Wait until font is loaded
        }

        // A. Writing Animation
        if (textIndex < TARGET_TEXT.length) {
            const writeTimer = setTimeout(() => {
                setTextIndex(prevIndex => prevIndex + 1);
            }, 65);

            return () => clearTimeout(writeTimer);
        }

        // B. Redirection after writing is complete
        if (textIndex === TARGET_TEXT.length) {
            const redirectTimer = setTimeout(() => {
                // Ensure the path matches your Expo Router file structure
                router.replace('/(auth)/Login');
            }, 1000); // 1-second delay after writing finishes

            return () => clearTimeout(redirectTimer);
        }

    }, [fontLoaded, textIndex]); // Depends on fontLoaded (trigger) and textIndex (animation step)


    // 3. Render
    if (!fontLoaded) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={{ marginTop: 10 }}>Loading Assets...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>

            <Stack.Screen options={{ title: "Welcome" }} />

            <Image source={require('../assets/images/parth-logo.png')} style={styles.logo} resizeMode="contain" accessibilityLabel="THE PARTH FINDER logo" />

            {/* Use the dynamically loaded font */}
            <Text style={[styles.animatedText, { fontFamily: FONT_NAME }]}>
                {displayedText}
            </Text>

            <Text style={styles.subText}>GPS Tracker</Text>

        </View>
    );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: colors.surface,
    },
    animatedText: {
        fontSize: 26,
        textAlign: "center",
        color: colors.primary,
        marginBottom: 10,
    },
    subText: {
        fontSize: 24,
        color: colors.muted,
    },
    logo: { width: 220, height: 220 },
});
