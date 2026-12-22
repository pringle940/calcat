import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ServiceDate } from '../data/gtfs/types';
import { colors, radius, space } from '../theme';
import { addDays, formatClock, formatDayLabel } from '../utils/time';

interface Props {
  today: ServiceDate;
  date: ServiceDate;
  /** Seconds after midnight, or null for "leave now". */
  after: number | null;
  onDateChange: (d: ServiceDate) => void;
  onAfterChange: (sec: number | null) => void;
  nowSeconds: number;
}

const STEP = 30 * 60;

/** Day chips for the next week plus a "depart after" stepper. */
export function DateTimeBar({ today, date, after, onDateChange, onAfterChange, nowSeconds }: Props) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const isToday = date === today;
  const effective = after ?? (isToday ? nowSeconds : 0);
  // Snap to half-hour marks: 2:10 → later 2:30, earlier 2:00.
  const step = (dir: 1 | -1) => {
    const floor = Math.floor(effective / STEP) * STEP;
    const next = dir === 1 ? floor + STEP : floor === effective ? floor - STEP : floor;
    onAfterChange(Math.min(Math.max(next, 0), 24 * 3600 - STEP));
  };

  return (
    <View style={styles.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.days}>
        {days.map((d) => {
          const active = d === date;
          return (
            <Pressable
              key={d}
              onPress={() => onDateChange(d)}
              style={[styles.chip, active && styles.chipActive]}
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{formatDayLabel(d, today)}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.timeRow}>
        <Pressable onPress={() => step(-1)} style={styles.stepBtn} accessibilityLabel="Earlier">
          <Ionicons name="chevron-back" size={18} color={colors.ink} />
        </Pressable>
        <View style={styles.timeLabel}>
          <Text style={styles.timeCaption}>{after == null && isToday ? 'Leaving' : 'Departing after'}</Text>
          <Text style={styles.timeValue}>{after == null && isToday ? 'Now' : formatClock(effective)}</Text>
        </View>
        <Pressable onPress={() => step(1)} style={styles.stepBtn} accessibilityLabel="Later">
          <Ionicons name="chevron-forward" size={18} color={colors.ink} />
        </Pressable>
        {after != null && (
          <Pressable onPress={() => onAfterChange(null)} style={styles.nowBtn}>
            <Text style={styles.nowText}>{isToday ? 'Now' : 'All day'}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: space.md, gap: space.sm },
  days: { paddingHorizontal: space.lg, gap: space.sm },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
  },
  chipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  chipTextActive: { color: colors.card },
  timeRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, gap: space.sm },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeLabel: { alignItems: 'center', minWidth: 120 },
  timeCaption: { fontSize: 11, color: colors.inkMuted, fontWeight: '600', textTransform: 'uppercase' },
  timeValue: { fontSize: 17, fontWeight: '700', color: colors.ink },
  nowBtn: { marginLeft: 'auto', paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.brandSoft },
  nowText: { color: colors.brand, fontWeight: '700', fontSize: 13 },
});
