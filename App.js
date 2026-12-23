import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, AppState, Platform, AccessibilityInfo } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import HomeScreen from './src/screens/HomeScreen';
import ToolsScreen from './src/screens/ToolsScreen';
import AIAgentScreen from './src/screens/AIAgentScreen';
import CrisisScreen from './src/screens/CrisisScreen';
import ProgressScreen from './src/screens/ProgressScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import DisclaimerScreen from './src/screens/DisclaimerScreen';
import ResourcesScreen from './src/screens/ResourcesScreen';
import OnboardingTour from './src/components/OnboardingTour';
import BreathingExercise from './src/components/BreathingExercise';
import BreathingScreen from './src/screens/BreathingScreen';
import SafetyPlan from './src/components/SafetyPlan';

import { scheduleBreathingReminder, scheduleMoodReminder, cancelBreathingReminder, cancelMoodReminder, shouldResetNotifications, getReschedulePlan } from './src/utils/notifications';
import { storage } from './src/utils/storage';
import ErrorBoundary from './src/components/ErrorBoundary';
import ErrorLogger from './src/utils/errorLogger';
import OfflineIndicator from './src/components/OfflineIndicator';
import { ThemeProvider, useTheme, designTokens } from './src/context/ThemeContext';
import { BlurView } from 'expo-blur';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Honor the system "Reduce Transparency" accessibility setting
// (Settings > Accessibility > Display & Text Size). When enabled, glass
// surfaces fall back to solid backgrounds so they stay legible. Shared by the
// tab bar and the navigation headers.
function useReduceTransparency() {
  const [reduceTransparency, setReduceTransparency] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceTransparencyEnabled?.()
      .then((enabled) => { if (mounted) setReduceTransparency(!!enabled); })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(
      'reduceTransparencyChanged',
      (enabled) => setReduceTransparency(!!enabled)
    );
    return () => {
      mounted = false;
      sub?.remove?.();
    };
  }, []);
  return reduceTransparency;
}

// Solid bar color used when Reduce Transparency is on (and for the AI header,
// which can't be transparent because of its keyboard layout).
const solidBarColor = (isDark) => (isDark ? '#0F1115' : '#FFFFFF');

// Shared neutral Liquid Glass surface for every bar (tab bar + all headers),
// following Apple's iOS 26 guidance: bars stay neutral so content shows
// through, and brand color lives in titles, icons, and controls instead.
// One component so the top and bottom of the app can never drift apart.
function GlassBarBackground({ isDark, reduceTransparency }) {
  // Android: always solid. expo-blur doesn't actually blur on Android without
  // an experimental option, so content showed through sharply and made tab
  // labels hard to read. Android also has no Reduce Transparency setting.
  if (reduceTransparency || Platform.OS === 'android') {
    return <View style={[StyleSheet.absoluteFill, { backgroundColor: solidBarColor(isDark) }]} />;
  }
  return (
    <View style={StyleSheet.absoluteFill}>
      <BlurView
        tint={isDark ? 'dark' : 'light'}
        intensity={Platform.OS === 'ios' ? 70 : 100}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: isDark ? 'rgba(15, 17, 21, 0.3)' : 'rgba(255, 255, 255, 0.3)' },
        ]}
      />
    </View>
  );
}

function MainTabs() {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceTransparency = useReduceTransparency();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          // Use filled icons for bold appearance
          if (route.name === 'Home') iconName = 'home';
          else if (route.name === 'Tools') iconName = 'build';
          else if (route.name === 'AI') iconName = 'chatbubbles';
          else if (route.name === 'Crisis') iconName = 'medical';
          else if (route.name === 'Progress') iconName = 'analytics';
          else if (route.name === 'Settings') iconName = 'settings';
          return <Ionicons name={iconName} size={27} color={color} />;
        },
        tabBarActiveTintColor: isDark ? '#3FAF7F' : '#2E845D',
        tabBarInactiveTintColor: isDark ? '#9CA3AF' : '#94A3B8',
        // Neutral glass header (matches the tab bar), brand-green title.
        headerTransparent: true,
        headerStyle: { backgroundColor: 'transparent' },
        headerTintColor: theme.primary,
        headerTitleStyle: { fontWeight: 'bold' },
        headerBackground: () => (
          <GlassBarBackground isDark={isDark} reduceTransparency={reduceTransparency} />
        ),
        // iOS 26 Liquid Glass: translucent tab bar.
        // Height stays 64 + insets.bottom — the AI screen hardcodes this value
        // in three places (input bar, suggestions, conversation margin), so it
        // must not change. Only the background becomes glass.
        tabBarStyle: { 
          position: 'absolute',
          paddingBottom: insets.bottom,
          paddingTop: 8,
          paddingHorizontal: 4,
          height: 64 + insets.bottom,
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.15,
          shadowRadius: 8,
        },
        // Same neutral glass surface as the headers.
        tabBarBackground: () => (
          <GlassBarBackground isDark={isDark} reduceTransparency={reduceTransparency} />
        ),
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 4,
        },
        tabBarIconStyle: {
          marginBottom: 0,
        }
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Tools" component={ToolsScreen} />
      <Tab.Screen
        name="AI"
        component={AIAgentScreen}
        options={{
          tabBarLabel: 'AI',
          title: 'Support Chat',
          // The AI screen's KeyboardAvoidingView layout depends on a solid,
          // non-floating header, so it can't be transparent. It uses the same
          // neutral color as the glass bars so it still looks consistent.
          headerTransparent: false,
          headerStyle: { backgroundColor: solidBarColor(isDark) },
          headerBackground: undefined,
        }}
      />
      <Tab.Screen name="Crisis" component={CrisisScreen} />
      <Tab.Screen name="Progress" component={ProgressScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

function AppContent() {
  const { theme, isDark } = useTheme();
  const reduceTransparency = useReduceTransparency();
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(null);
  const [onboardingCompleted, setOnboardingCompleted] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    initializeApp();
    
    // Platform-specific notification rescheduling
    if (Platform.OS === 'ios') {
      // iOS: Check on app foreground + hourly timer backup
      let isRescheduling = false;
      
      const checkAndReschedule = async () => {
        if (isRescheduling) return;

        const now = new Date();
        const last = await storage.getItem("last_reset") || '';
        const prefs = await storage.getItem('user_preferences') || {};

        if (shouldResetNotifications(last, now)) {
          isRescheduling = true;
          console.log('🌙 [APP] iOS: Date changed, resetting notifications');
          try {
            await cancelBreathingReminder();
            await cancelMoodReminder();

            // Use saved custom settings, respecting the master notifications toggle
            const plan = getReschedulePlan(prefs);
            if (plan.breathing) {
              const interval = prefs.breathingInterval || 90;
              await scheduleBreathingReminder(interval);
            }
            if (plan.mood) {
              const timeString = prefs.moodReminderTime || '20:00';
              const [hour] = timeString.split(':').map(Number);
              await scheduleMoodReminder({ hour, minute: 0 });
            }

            await storage.setItem("last_reset", now.toDateString());
          } finally {
            isRescheduling = false;
          }
        }
      };

      // Check when app comes to foreground
      const subscription = AppState.addEventListener('change', (nextAppState) => {
        if (nextAppState === 'active') checkAndReschedule();
      });
      
      // Hourly backup check
      const timer = setInterval(checkAndReschedule, 3600000);

      return () => {
        subscription.remove();
        clearInterval(timer);
      };
    } else if (Platform.OS === 'android') {
      // Android: Check on app foreground with debounce
      let lastCheck = 0;
      const checkAndReschedule = async () => {
        const now = Date.now();
        // Debounce: only check once per 5 minutes
        if (now - lastCheck < 300000) {
          console.log('⏭️ [APP] Android: Skipping reschedule check (debounced)');
          return;
        }
        lastCheck = now;

        const nowDate = new Date();
        const currentDate = nowDate.toDateString();
        const last = await storage.getItem("last_reset") || '';
        const prefs = await storage.getItem('user_preferences') || {};

        if (shouldResetNotifications(last, nowDate)) {
          console.log('🌙 [APP] Android: Date changed, resetting notifications');
          await cancelBreathingReminder();
          await cancelMoodReminder();

          // Use saved custom settings, respecting the master notifications toggle
          const plan = getReschedulePlan(prefs);
          if (plan.breathing) {
            const interval = prefs.breathingInterval || 90;
            await scheduleBreathingReminder(interval);
          }
          if (plan.mood) {
            const timeString = prefs.moodReminderTime || '20:00';
            const [hour] = timeString.split(':').map(Number);
            await scheduleMoodReminder({ hour, minute: 0 });
          }

          await storage.setItem("last_reset", currentDate);
        } else {
          console.log('✅ [APP] Android: Date unchanged, no reschedule needed');
        }
      };

      const subscription = AppState.addEventListener('change', (nextAppState) => {
        if (nextAppState === 'active') {
          checkAndReschedule();
        }
      });

      return () => subscription.remove();
    }
  }, []);

  const initializeApp = async () => {
    try {
      await checkDisclaimer();
      await checkOnboarding();
      
      // Initialize last_reset if not set
      const lastReset = await storage.getItem("last_reset");
      if (!lastReset) {
        await storage.setItem("last_reset", new Date().toDateString());
      }
    } catch (error) {
      ErrorLogger.log(error, 'App initialization');
    } finally {
      setIsLoading(false);
    }
  };

  const checkDisclaimer = async () => {
    try {
      const accepted = await storage.getItem('disclaimer_accepted');
      setDisclaimerAccepted(accepted === true);
    } catch (error) {
      ErrorLogger.logStorageError(error, 'checkDisclaimer');
      setDisclaimerAccepted(false);
    }
  };

  const checkOnboarding = async () => {
    try {
      const completed = await storage.getItem('onboarding_completed');
      console.log('📋 [APP] Onboarding completed:', completed);
      setOnboardingCompleted(completed === true);
    } catch (error) {
      ErrorLogger.logStorageError(error, 'checkOnboarding');
      setOnboardingCompleted(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Loading Anchor...</Text>
      </View>
    );
  }

  return (
    <ErrorBoundary>
    <SafeAreaProvider>
    <OfflineIndicator />
    <NavigationContainer
      theme={{
        dark: theme.background === '#111418',
        colors: {
          primary: theme.primary,
          background: theme.background,
          card: theme.card,
          text: theme.text,
          border: theme.border,
          notification: theme.primary,
        },
      }}
    >
      <Stack.Navigator
        initialRouteName={
          !disclaimerAccepted ? 'Disclaimer' :
          !onboardingCompleted ? 'Onboarding' :
          'MainApp'
        }
        screenOptions={{
          // Neutral glass header (same as tab screens), brand-green title
          // and back arrow. Respects Reduce Transparency.
          headerTransparent: true,
          headerStyle: { backgroundColor: 'transparent' },
          headerTintColor: theme.primary,
          headerTitleStyle: { fontWeight: 'bold' },
          headerBackground: () => (
            <GlassBarBackground isDark={isDark} reduceTransparency={reduceTransparency} />
          ),
          cardStyle: { backgroundColor: theme.background }
        }}
      >
        <Stack.Screen 
          name="Disclaimer" 
          component={DisclaimerScreen} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="Onboarding" 
          component={OnboardingTour} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="MainApp" 
          component={MainTabs} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="Breathing" 
          component={BreathingExercise} 
          options={{ title: 'Breathing Exercise', headerBackTitle: 'Back' }}
        />
        <Stack.Screen 
          name="BreathingMethods" 
          component={BreathingScreen} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="Safety Plan" 
          component={SafetyPlan} 
          options={{ title: 'Safety Plan', headerBackTitle: 'Back' }}
        />
        <Stack.Screen 
          name="Resources" 
          component={ResourcesScreen} 
          options={{ title: 'Resources & Citations', headerBackTitle: 'Back' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
    </SafeAreaProvider>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
  },
});