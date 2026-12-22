import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DateTimeBar } from '../../src/components/DateTimeBar';
import { StationPicker } from '../../src/components/StationPicker';
import { TopNavSwitcher } from '../../src/components/TopNavSwitcher';
import { TrainRow } from '../../src/components/TrainRow';
import { loadStatic } from '../../src/data/gtfs/loadStatic';
import type { ServiceDate, Station } from '../../src/data/gtfs/types';
import { liveInfo } from '../../src/data/realtime/merge';
import { defaultStations } from '../../src/data/stations';
import { useNow } from '../../src/hooks/useNow';
import { useRealtime } from '../../src/hooks/useRealtime';
import { useTrains } from '../../src/hooks/useTrains';
import { colors, radius, space, typography as type } from '../../src/theme';

/** Keep trains that left in the last couple of minutes visible (they may be running late). */
const GRACE = 2 * 60;

export default function TimetableScreen() {
  const bundle = loadStatic();
  const now = useNow();
  const initial = useMemo(() => defaultStations(bundle), [bundle]);
  const [from, setFrom] = useState<Station>(initial.from);
  const [to, setTo] = useState<Station>(initial.to);
  const [date, setDate] = useState<ServiceDate>(now.date);
  const [after, setAfter] = useState<number | null>(null);

  const isToday = date === now.date;
  // Round "now" to the minute so the list doesn't recompute every tick.
  const effectiveAfter = after ?? (isToday ? Math.max(0, Math.floor(now.seconds / 60) * 60 - GRACE) : 0);
  const trains = useTrains(from.id, to.id, date, effectiveAfter);
  const { enabled: liveEnabled, updates, error } = useRealtime();

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopNavSwitcher active="timetable" />

      {bundle.isSample && (
        <View style={styles.sample}>
          <Ionicons name="information-circle" size={16} color={colors.sampleBannerInk} />
          <Text style={styles.sampleText}>Sample schedule — run `npm run gtfs` for real Caltrain times.</Text>
        </View>
      )}

      <StationPicker
        stations={bundle.stations}
        from={from}
        to={to}
        onChange={(f, t) => {
          setFrom(f);
          setTo(t);
        }}
      />

      <DateTimeBar
        today={now.date}
        date={date}
        after={after}
        nowSeconds={now.seconds}
        onDateChange={setDate}
        onAfterChange={setAfter}
      />

      <View style={styles.listHeader}>
        <Text style={type.label}>
          {trains.length} {trains.length === 1 ? 'train' : 'trains'}
        </Text>
        <View style={styles.liveTag}>
          <View style={[styles.liveDot, { backgroundColor: liveEnabled && !error ? colors.onTime : colors.canceled }]} />
          <Text style={type.small}>{liveEnabled ? (error ? 'Live data unavailable' : 'Live') : 'Schedule only'}</Text>
        </View>
      </View>

      <FlatList
        data={trains}
        keyExtractor={(j) => `${j.serviceDate}-${j.trip.id}`}
        contentContainerStyle={{ paddingBottom: space.xxl }}
        renderItem={({ item }) => (
          <TrainRow
            journey={item}
            live={liveInfo(item, updates)}
            nowSeconds={isToday ? now.seconds : undefined}
            onPress={() =>
              router.push({
                pathname: '/timetable/[tripId]',
                params: { tripId: item.trip.id, from: from.id, to: to.id, date: item.serviceDate },
              })
            }
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🚂💤</Text>
            <Text style={type.heading}>No more trains</Text>
            <Text style={[type.small, { textAlign: 'center' }]}>
              Nothing runs from {from.name} to {to.name} after this time. Try an earlier time or another day.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  sample: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.sampleBanner,
    marginHorizontal: space.lg,
    marginBottom: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.sm,
  },
  sampleText: { flex: 1, fontSize: 12, color: colors.sampleBannerInk, fontWeight: '600' },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space.lg + 4,
    paddingTop: space.lg,
    paddingBottom: space.sm,
  },
  liveTag: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
  empty: { alignItems: 'center', gap: space.sm, padding: space.xxl },
  emptyEmoji: { fontSize: 40 },
});
