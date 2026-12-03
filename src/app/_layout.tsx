import { Stack } from 'expo-router';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ArcadeSession } from '../game/ArcadeSession';
import { color } from '../ui/theme';

export default function RootLayout() {
  const screens = (
    <Stack screenOptions={{ title: 'Redline Rebels', headerShown: false, contentStyle: { backgroundColor: color.background } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="race" options={{ orientation: 'landscape', gestureEnabled: false }} />
    </Stack>
  );
  return (
    <ArcadeSession>
      {Platform.OS === 'web' ? <SafeAreaProvider>{screens}</SafeAreaProvider> : screens}
    </ArcadeSession>
  );
}
