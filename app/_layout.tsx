import fontSizes from '@/assets/font-sizes';
import React, { useEffect } from 'react';
import { useToggle } from '../hooks/useToggle';
import { Image, LogBox, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useFonts } from 'expo-font';
import { Link, Stack, DarkTheme, ThemeProvider } from 'expo-router';
import { MaterialIcons } from "@expo/vector-icons";
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { initialize } from '@/database/db';
import '../service/BackgroundTaskService'; // registers OVERDUE_REMINDER_UPGRADE task at module scope
import { registerOverdueReminderTask } from '../service/BackgroundTaskService';
import { ToastProvider } from 'react-native-toast-notifications';
import NetworkStatus from '@/components/NetworkStatus';
import ErrorBoundary from '@/components/ErrorBoundary';
import { useTheme } from '@/context/ThemeContext';
import { useNotificationDeepLink } from '@/hooks/useNotificationDeepLink';

LogBox.ignoreLogs([
  'SafeAreaView has been deprecated',
  'Non-serializable values were found in the navigation state',
]);

const _warn = console.warn;
console.warn = (...args: Parameters<typeof console.warn>) => {
  if (typeof args[0] === 'string' && args[0].includes('SafeAreaView has been deprecated')) return;
  if (args[0].message) {
    _warn(...args);
  }
};

let Notifications: typeof import('expo-notifications') | null = null;
try {
  // Guarded require: the notifications native module may be unavailable (e.g. Expo Go)
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Notifications = require('expo-notifications');
  Notifications?.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
} catch {
  // Native module not available
}

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

const LogoTitle = () => (
  <Image
    source={require("../assets/images/full-white-logo-transparent-no-buffer.png")}
    style={{ width: 120, height: 40, resizeMode: "contain" }}
  />
);

function ThemedToastProvider({ children }: { children: React.ReactNode }) {
  const { colours } = useTheme();

  return (
    <ToastProvider
      placement="bottom"
      offset={80}
      duration={1000}
      style={{ maxWidth: '100%' }}
      renderType={{
        success: (toast) => (
          <TouchableOpacity
            testID="toast-success"
            activeOpacity={0.9}
            onPress={toast.onHide}
            style={[{ backgroundColor: colours.primary, borderLeftColor: colours.green }, toastStyles.container]}
          >
            <Text style={[toastStyles.message, { color: colours.background }]}>{toast.message}</Text>
            <View testID="toast-thumbs-up" style={toastStyles.closeButton}>
              <MaterialIcons name="thumb-up" size={20} color={colours.background} />
            </View>
          </TouchableOpacity>
        ),
        danger: (toast) => (
          <TouchableOpacity
            testID="toast-danger"
            activeOpacity={0.9}
            onPress={toast.onHide}
            style={[{ backgroundColor: colours.primary, borderLeftColor: colours.red }, toastStyles.container]}
          >
            <Text style={[toastStyles.message, { color: colours.background }]}>{toast.message}</Text>
            <View testID="toast-thumbs-up" style={toastStyles.closeButton}>
              <MaterialIcons name="thumb-up" size={20} color={colours.background} />
            </View>
          </TouchableOpacity>
        ),
      }}
    >
      {children}
    </ToastProvider>
  );
}

function ThemedApp() {
  const { colours } = useTheme();
  useNotificationDeepLink();

  return (
    <ThemeProvider value={DarkTheme}>
      <Stack>
        <Stack.Screen
          name="(tabs)"
          options={{
            headerTitle: () => <LogoTitle />,
            headerTitleAlign: "center",
            headerRight: () => (
              <Link href='../settings' testID="home-settings-link" accessibilityLabel="Settings">
                <MaterialIcons name="settings" size={24} color={colours.background} style={{ marginRight: 15 }} />
              </Link>
            ),
            headerStyle: {
              backgroundColor: colours.primary,
            },
          }} />
        <Stack.Screen
          name="challenges/putting-simulation"
          options={{
            headerTitle: () => <LogoTitle />,
            headerTitleAlign: "center",
            headerStyle: {
              backgroundColor: colours.primary,
            },
            headerTintColor: colours.background,
            headerBackButtonDisplayMode: 'minimal',
          }} />
        <Stack.Screen
          name="challenges/up-and-down"
          options={{
            headerTitle: () => <LogoTitle />,
            headerTitleAlign: "center",
            headerStyle: {
              backgroundColor: colours.primary,
            },
            headerTintColor: colours.background,
            headerBackButtonDisplayMode: 'minimal',
          }} />
        <Stack.Screen
          name="challenges/short-putting-ladder"
          options={{
            headerTitle: () => <LogoTitle />,
            headerTitleAlign: "center",
            headerStyle: {
              backgroundColor: colours.primary,
            },
            headerTintColor: colours.background,
            headerBackButtonDisplayMode: 'minimal',
          }} />
        <Stack.Screen
          name="challenges/lag-putting"
          options={{
            headerTitle: () => <LogoTitle />,
            headerTitleAlign: "center",
            headerStyle: {
              backgroundColor: colours.primary,
            },
            headerTintColor: colours.background,
            headerBackButtonDisplayMode: 'minimal',
          }} />
        <Stack.Screen
          name="tools/random"
          options={{
            headerTitle: () => <LogoTitle />,
            headerTitleAlign: "center",
            headerStyle: {
              backgroundColor: colours.primary,
            },
            headerTintColor: colours.background,
            headerBackVisible: false,
            headerBackButtonDisplayMode: 'minimal',
          }} />
        <Stack.Screen
          name="tools/tempo"
          options={{
            headerTitle: () => <LogoTitle />,
            headerTitleAlign: "center",
            headerStyle: {
              backgroundColor: colours.primary,
            },
            headerTintColor: colours.background,
            headerBackVisible: false,
            headerBackButtonDisplayMode: 'minimal',
          }} />
        <Stack.Screen
          name="tools/reminders"
          options={{
            headerTitle: () => <LogoTitle />,
            headerTitleAlign: "center",
            headerStyle: {
              backgroundColor: colours.primary,
            },
            headerTintColor: colours.background,
            headerBackVisible: false,
            headerBackButtonDisplayMode: 'minimal',
          }} />
        <Stack.Screen
          name="tools/wind"
          options={{
            headerTitle: () => <LogoTitle />,
            headerTitleAlign: "center",
            headerStyle: {
              backgroundColor: colours.primary,
            },
            headerTintColor: colours.background,
            headerBackVisible: false,
            headerBackButtonDisplayMode: 'minimal',
          }} />
        <Stack.Screen
          name="play/distances"
          options={{
            headerBackVisible: false,
            headerTitle: () => <LogoTitle />,
            headerTitleAlign: "center",
            headerStyle: {
              backgroundColor: colours.primary,
            },
            headerTintColor: colours.background,
            headerBackButtonDisplayMode: 'minimal',
          }} />
        <Stack.Screen
          name="play/wedge-chart"
          options={{
            headerBackVisible: false,
            headerTitle: () => <LogoTitle />,
            headerTitleAlign: "center",
            headerStyle: {
              backgroundColor: colours.primary,
            },
            headerTintColor: colours.background,
            headerBackButtonDisplayMode: 'minimal',
          }} />
        <Stack.Screen
          name="play/scorecard"
          options={{
            headerTitle: () => <LogoTitle />,
            headerTitleAlign: "center",
            headerStyle: {
              backgroundColor: colours.primary,
            },
            headerTintColor: colours.background,
            headerBackVisible: false,
            headerBackButtonDisplayMode: 'minimal',
          }} />
        <Stack.Screen
          name="play/deadly-sin-trend"
          options={{
            headerBackVisible: false,
            headerTitle: () => <LogoTitle />,
            headerTitleAlign: "center",
            headerStyle: {
              backgroundColor: colours.primary,
            },
            headerTintColor: colours.background,
            headerBackButtonDisplayMode: 'minimal',
          }} />
        <Stack.Screen
          name="settings"
          options={{
            headerTitle: () => <LogoTitle />,
            headerTitleAlign: "center",
            headerStyle: {
              backgroundColor: colours.primary,
            },
            headerTintColor: colours.background,
            headerBackVisible: false,
            headerBackButtonDisplayMode: 'minimal',
          }} />
        <Stack.Screen
          name="+not-found"
          options={{
            headerTitle: () => <LogoTitle />,
            headerTitleAlign: "center",
            headerStyle: {
              backgroundColor: colours.primary,
            },
          }} />
      </Stack>
      <StatusBar style="light" />
      <NetworkStatus />
    </ThemeProvider>
  );
}

// Minimum time the splash logo stays on screen, measured from the start of setup
const SPLASH_MIN_MS = 1000;

export default function RootLayout() {
  const [appIsReady, , setAppIsReady] = useToggle(false);
  useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    async function prepareApp() {
      try {
        // The splash stays up for at least SPLASH_MIN_MS from the start of setup; slower setup adds no extra wait
        const startedAt = Date.now();
        await initialize();
        // Nothing waits on the reminder task, so a slow or failed registration does not hold up the first screen
        registerOverdueReminderTask().catch(error => console.warn(error));

        const remaining = SPLASH_MIN_MS - (Date.now() - startedAt);
        if (remaining > 0) {
            await new Promise(resolve => setTimeout(resolve, remaining));
        }
        await SplashScreen.hideAsync();
      } catch (e) {
        console.warn(e);
      } finally {
        setAppIsReady(true);
      }
    }

    prepareApp();
  }, [setAppIsReady]);

  if (!appIsReady) {
    return null;
  }

  return (
    <ErrorBoundary>
      <ThemedToastProvider>
        <ThemedApp />
      </ThemedToastProvider>
    </ErrorBoundary>
  );
};

const toastStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 10,
    borderRadius: 4,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: 8,
    maxWidth: '100%',
  },
  message: {
    flex: 1,
    fontSize: fontSizes.smallestText,
  },
  closeButton: {
    marginLeft: 12,
    padding: 4,
  },
});
