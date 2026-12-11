import { Stack } from 'expo-router';
import { colors } from '../../theme';

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="movement/new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="product/new" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
