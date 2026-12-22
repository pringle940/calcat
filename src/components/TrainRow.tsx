import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Journey } from '../data/gtfs/schedule';
import type { LiveInfo } from '../data/realtime/merge';
import { colors, radius, space, typography as type } from '../theme';
import { formatClock, formatDuration } from '../utils/time';
import { ServiceBadge } from './ServiceBadge';

interface Props {
  journey: Journey;
  live: LiveInfo;
  /** Seconds since midnight today, when the row is for today (enables the countdown). */
  nowSeconds?: number;
  onPress: () => void;
}

export function LiveStatusPill({ live }: { live: LiveInfo }) {
  if (live.status === 'scheduled') return null;
  const map = {
    'on-time': { bg: colors.onTimeSoft, fg: colors.onTime, text: 'On time' },
    delayed: { bg: colors.lateSoft, fg: colors.late, text: `+${Math.round((live.departDelay ?? 0) / 60)} min` },
    canceled: { bg: colors.line, fg: colors.canceled, text: 'Canceled' },
  } as const;
  const s = map[live.status];
  return (
    <View style={[styles.pill, { backgroundColor: s.bg }]}>
      <View style={[styles.pulse, { backgroundColor: s.fg }]} />
      <Text style={[styles.pillText, { color: s.fg }]}>{s.text}</Text>
    </View>
  );
}

function countdown(departIn: number): string | null {
  if (departIn < 0) return 'Departed';
  const m = Math.floor(departIn / 60);
  if (m === 0) return 'Now';
  if (m < 60) return `in ${m} min`;
  return null;
}

export function TrainRow({ journey, live, nowSeconds, onPress }: Props) {
  const delay = live.status === 'delayed' ? live.departDelay ?? 0 : 0;
  const arrDelay = live.status === 'delayed' ? live.arriveDelay ?? delay : 0;
  const canceled = live.status === 'canceled';
  const cd = nowSeconds != null ? countdown(journey.depart + delay - nowSeconds) : null;
  const service = journey.route?.serviceType ?? 'Other';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
      accessibilityLabel={`Train ${journey.trip.trainNumber}, departs ${formatClock(journey.depart)}, arrives ${formatClock(journey.arrive)}`}
    >
      <View style={{ flex: 1, gap: 6 }}>
        <View style={styles.times}>
          <Text style={[type.time, canceled && styles.struck]}>{formatClock(journey.depart + delay)}</Text>
          <Ionicons name="arrow-forward" size={16} color={colors.inkMuted} />
          <Text style={[type.time, canceled && styles.struck]}>{formatClock(journey.arrive + arrDelay)}</Text>
        </View>
        {delay > 0 && (
          <Text style={styles.scheduled}>
            Scheduled {formatClock(journey.depart)} → {formatClock(journey.arrive)}
          </Text>
        )}
        <View style={styles.meta}>
          <ServiceBadge type={service} />
          <Text style={type.small}>
            #{journey.trip.trainNumber} · {formatDuration(journey.duration)} · {journey.stopCount}{' '}
            {journey.stopCount === 1 ? 'stop' : 'stops'}
          </Text>
        </View>
      </View>
      <View style={styles.right}>
        {cd && <Text style={[styles.countdown, cd === 'Departed' && { color: colors.inkMuted }]}>{cd}</Text>}
        <LiveStatusPill live={live} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: space.lg,
    marginHorizontal: space.lg,
    marginBottom: space.sm,
  },
  times: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  struck: { textDecorationLine: 'line-through', color: colors.canceled },
  scheduled: { fontSize: 12, color: colors.inkMuted, textDecorationLine: 'line-through' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  right: { alignItems: 'flex-end', gap: 6, marginLeft: space.sm },
  countdown: { fontSize: 15, fontWeight: '800', color: colors.brand },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  pulse: { width: 6, height: 6, borderRadius: 3 },
  pillText: { fontSize: 12, fontWeight: '700' },
});
