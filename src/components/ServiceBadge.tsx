import { StyleSheet, Text, View } from 'react-native';
import type { ServiceType } from '../data/gtfs/types';
import { radius, serviceColors } from '../theme';

export function ServiceBadge({ type, label }: { type: ServiceType; label?: string }) {
  const c = serviceColors[type];
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <Text style={[styles.text, { color: c.fg }]}>{label ?? type}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm, alignSelf: 'flex-start' },
  text: { fontSize: 12, fontWeight: '700' },
});
