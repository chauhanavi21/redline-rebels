import { Stack } from 'expo-router';
import { ArcadeSession } from '../game/ArcadeSession';
import { color } from '../ui/theme';

export default function RootLayout() {
  return (
    <ArcadeSession>
      <Stack screenOptions={{ title: 'Redline Rebels', headerShown: false, contentStyle: { backgroundColor: color.background } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="race" options={{ orientation: 'landscape', gestureEnabled: false }} />
      </Stack>
    </ArcadeSession>
  );
}
