import { useSyncExternalStore } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getRaceState, subscribeToRaceState, releaseSubscription } from './race-gate';

export function RaceScreen({ title, target }) {
  const state = useSyncExternalStore(subscribeToRaceState, getRaceState);
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>EXPO ROUTER · iOS</Text>
        <Text testID="route" style={[styles.title, { color: target ? '#147a48' : '#24364a' }]}>{title}</Text>
        <Text style={styles.description}>External URL: linking-race://target</Text>
        <View style={styles.panel}>
          <Text style={styles.label}>Initial URL snapshot</Text>
          <Text testID="snapshot" style={styles.value}>{state.snapshot}</Text>
          <Text style={styles.label}>Native React Native URL notification</Text>
          <Text testID="native-receipt" style={styles.value}>{state.receipt}</Text>
          <Text testID="receipt-count" style={styles.label}>Receipts: {state.receiptCount}</Text>
          <Text style={styles.label}>Router deliveries: {state.deliveries.length}</Text>
          <Text style={styles.label}>Router subscription</Text>
          <Text testID="subscription" style={styles.value}>{state.subscription}</Text>
        </View>
        {state.subscription === 'held' ? (
          <Pressable accessibilityRole="button" onPress={releaseSubscription} style={styles.button}>
            <Text style={styles.buttonText}>Attach listener now (control)</Text>
          </Pressable>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f6f8fb' }, content: { flex: 1, padding: 24, justifyContent: 'center', gap: 12 },
  eyebrow: { fontSize: 13, fontWeight: '700', letterSpacing: 1.4, color: '#53667c' }, title: { fontSize: 54, fontWeight: '700' },
  description: { fontSize: 16, color: '#425363' }, panel: { backgroundColor: '#fff', borderRadius: 16, padding: 18, gap: 7 },
  label: { color: '#53667c', fontSize: 13, marginTop: 6 }, value: { color: '#1b2b3c', fontSize: 18, fontWeight: '600' },
  button: { padding: 15, backgroundColor: '#24364a', borderRadius: 12, alignItems: 'center' }, buttonText: { color: 'white', fontWeight: '600' },
});
