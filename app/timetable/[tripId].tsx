import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ServiceBadge } from '../../src/components/ServiceBadge';
import { LiveStatusPill } from '../../src/components/TrainRow';
import { loadStatic } from '../../src/data/gtfs/loadStatic';
import { journeyForTrip, stationById, tripById } from '../../src/data/gtfs/schedule';
import { liveInfo } from '../../src/data/realtime/merge';
import { useRealtime } from '../../src/hooks/useRealtime';
import { colors, radius, space, typography as type } from '../../src/theme';
import { formatClock, formatDuration } from '../../src/utils/time';

export default function TripDetailScreen() {
  const { tripId, from, to, date } = useLocalSearchParams<{ tripId: string; from: string; to: string; date: string }>();
  const bundle = loadStatic();
  const trip = tripById(bundle, tripId);
  const journey = trip ? journeyForTrip(bundle, trip, from, to, date) : null;
  const { updates } = useRealtime();

  if (!trip || !journey) {
    return (
      <SafeAreaView style={styles.screen}>
        <BackButton />
        <Text style={[type.heading, { padding: space.lg }]}>This train isn’t in the schedule anymore.</Text>
      </SafeAreaView>
    );
  }

  const live = liveInfo(journey, updates);
  const delay = live.status === 'delayed' ? live.departDelay ?? 0 : 0;
  const origin = stationById(bundle, from)!;
  const dest = stationById(bundle, to)!;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <BackButton />
      <ScrollView contentContainerStyle={{ paddingBottom: space.xxl }}>
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Text style={type.title}>Train {trip.trainNumber}</Text>
            <LiveStatusPill live={live} />
          </View>
          <View style={styles.titleRow}>
            <ServiceBadge type={journey.route?.serviceType ?? 'Other'} label={journey.route?.longName || undefined} />
            <Text style={type.small}>to {trip.headsign || bundle.stations.find((s) => s.id === trip.stops[trip.stops.length - 1][0])?.name}</Text>
          </View>
        </View>

        {/* Summary card, modeled on the Apple Maps transit leg */}
        <View style={styles.summary}>
          <SummaryStop name={origin.name} time={journey.depart + delay} hollow />
          <View style={styles.summaryMid}>
            <View style={styles.summaryLine} />
            <Text style={styles.ride}>
              Ride {journey.stopCount} {journey.stopCount === 1 ? 'stop' : 'stops'}, {formatDuration(journey.duration)}
            </Text>
          </View>
          <SummaryStop name={dest.name} time={journey.arrive + (live.arriveDelay && live.status === 'delayed' ? live.arriveDelay : 0)} />
        </View>

        <Text style={[type.label, styles.sectionLabel]}>All stops</Text>
        <View style={styles.timeline}>
          {trip.stops.map(([stationId, arr, dep], i) => {
            const ridden = i >= journey.fromIndex && i <= journey.toIndex;
            const endpoint = i === journey.fromIndex || i === journey.toIndex;
            const t = (i === journey.toIndex ? arr : dep) + (ridden ? delay : 0);
            const name = stationById(bundle, stationId)?.name ?? stationId;
            const lineAbove = i > 0 && i > journey.fromIndex && i <= journey.toIndex;
            const lineBelow = i < trip.stops.length - 1 && i >= journey.fromIndex && i < journey.toIndex;
            return (
              <View key={`${stationId}-${i}`} style={styles.stopRow}>
                <View style={styles.rail}>
                  <View style={[styles.railSeg, { backgroundColor: lineAbove ? colors.route : i === 0 ? 'transparent' : colors.line }]} />
                  <View
                    style={[
                      styles.node,
                      ridden ? { borderColor: colors.route } : { borderColor: colors.line },
                      endpoint && { width: 14, height: 14, borderRadius: 7, backgroundColor: i === journey.toIndex ? colors.route : colors.card },
                    ]}
                  />
                  <View
                    style={[
                      styles.railSeg,
                      { backgroundColor: lineBelow ? colors.route : i === trip.stops.length - 1 ? 'transparent' : colors.line },
                    ]}
                  />
                </View>
                <Text style={[styles.stopName, !ridden && styles.dim, endpoint && styles.bold]} numberOfLines={1}>
                  {name}
                </Text>
                <Text style={[styles.stopTime, !ridden && styles.dim, endpoint && { color: colors.brand }]}>{formatClock(t)}</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryStop({ name, time, hollow }: { name: string; time: number; hollow?: boolean }) {
  return (
    <View style={styles.summaryStop}>
      <View style={[styles.summaryDot, hollow ? { backgroundColor: colors.card } : { backgroundColor: colors.route }]} />
      <Text style={[type.heading, { flex: 1 }]}>{name}</Text>
      <Text style={[type.heading, { color: colors.brand }]}>{formatClock(time)}</Text>
    </View>
  );
}

function BackButton() {
  return (
    <Pressable onPress={() => router.back()} style={styles.back} accessibilityLabel="Back">
      <Ionicons name="chevron-back" size={22} color={colors.ink} />
      <Text style={type.body}>Timetable</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  back: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, paddingVertical: space.sm },
  header: { paddingHorizontal: space.lg, gap: space.sm, marginBottom: space.lg },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  summary: {
    backgroundColor: colors.card,
    marginHorizontal: space.lg,
    borderRadius: radius.lg,
    padding: space.lg,
  },
  summaryStop: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  summaryDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 3, borderColor: colors.route },
  summaryMid: { flexDirection: 'row', alignItems: 'center', minHeight: 40 },
  summaryLine: { width: 3, alignSelf: 'stretch', backgroundColor: colors.route, marginLeft: 5.5, marginRight: space.lg },
  ride: { color: colors.route, fontSize: 15, fontWeight: '500' },
  sectionLabel: { paddingHorizontal: space.lg + 4, paddingTop: space.xl, paddingBottom: space.sm },
  timeline: { backgroundColor: colors.card, marginHorizontal: space.lg, borderRadius: radius.lg, paddingHorizontal: space.lg },
  stopRow: { flexDirection: 'row', alignItems: 'center', height: 44 },
  rail: { width: 20, alignItems: 'center', alignSelf: 'stretch', marginRight: space.md },
  railSeg: { width: 3, flex: 1 },
  node: { width: 10, height: 10, borderRadius: 5, borderWidth: 2.5, backgroundColor: colors.card },
  stopName: { flex: 1, fontSize: 15, color: colors.ink },
  stopTime: { fontSize: 14, color: colors.ink, fontVariant: ['tabular-nums'] },
  dim: { color: colors.inkMuted, opacity: 0.7 },
  bold: { fontWeight: '700' },
});
