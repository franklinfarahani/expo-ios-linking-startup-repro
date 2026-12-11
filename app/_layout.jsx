import { Stack, usePathname } from 'expo-router';
import { useEffect } from 'react';
import { markRoute } from '../race-gate';

export default function Layout() {
  const pathname = usePathname();
  useEffect(() => markRoute(pathname), [pathname]);
  return <Stack screenOptions={{ headerShown: false, animation: 'none' }} />;
}
