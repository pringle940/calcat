import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, space } from '../theme';

export type NavView = 'map' | 'timetable';

/** Map ⇄ Timetable toggle, plus the corner Widget Studio button (built in Milestone 4). */
export function TopNavSwitcher({ active }: { active: NavView }) {
  const go = (v: NavView) => {
    if (v !== active) router.replace(v === 'map' ? '/map' : '/timetable');
  };

  return (
    <View style={styles.bar}>
      <View style={styles.side}>
        <Text style={styles.logo}>CalCAT</Text>
      </View>
      <View style={styles.segment} accessibilityRole="tablist">
        {(['map', 'timetable'] as const).map((v) => (
          <Pressable
            key={v}
            onPress={() => go(v)}
            accessibilityRole="tab"
            accessibilityState={{ selected: v === active }}
            style={[styles.option, v === active && styles.optionActive]}
          >
            <Ionicons
              name={v === 'map' ? 'map-outline' : 'list-outline'}
              size={15}
              color={v === active ? colors.card : colors.inkMuted}
            />
            <Text style={[styles.optionText, v === active && styles.optionTextActive]}>
              {v === 'map' ? 'Map' : 'Timetable'}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={[styles.side, { alignItems: 'flex-end' }]}>
        <Pressable
          style={styles.widgetBtn}
          accessibilityLabel="Customize widgets"
          onPress={() => Alert.alert('Widget Studio', 'Custom animated widgets are coming in a later update.')}
        >
          <Ionicons name="sparkles-outline" size={20} color={colors.brand} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    gap: space.sm,
  },
  side: { flex: 1 },
  logo: { fontSize: 20, fontWeight: '900', color: colors.brand, letterSpacing: -0.5 },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.line,
    borderRadius: radius.pill,
    padding: 3,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  optionActive: { backgroundColor: colors.ink },
  optionText: { fontSize: 14, fontWeight: '600', color: colors.inkMuted },
  optionTextActive: { color: colors.card },
  widgetBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
