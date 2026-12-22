import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Station } from '../data/gtfs/types';
import { colors, radius, space, typography as type } from '../theme';

interface Props {
  stations: Station[];
  from: Station;
  to: Station;
  onChange: (from: Station, to: Station) => void;
}

/** From / To card with a swap button; each row opens a searchable station list. */
export function StationPicker({ stations, from, to, onChange }: Props) {
  const [editing, setEditing] = useState<'from' | 'to' | null>(null);

  const pick = (s: Station) => {
    if (editing === 'from') onChange(s, s.id === to.id ? from : to);
    else if (editing === 'to') onChange(s.id === from.id ? to : from, s);
    setEditing(null);
  };

  return (
    <View style={styles.card}>
      <View style={styles.dots}>
        <View style={[styles.dot, { borderColor: colors.route }]} />
        <View style={styles.dotLine} />
        <View style={[styles.dot, { backgroundColor: colors.route, borderColor: colors.route }]} />
      </View>
      <View style={{ flex: 1 }}>
        <Row label="From" station={from} onPress={() => setEditing('from')} />
        <View style={styles.divider} />
        <Row label="To" station={to} onPress={() => setEditing('to')} />
      </View>
      <Pressable
        style={styles.swap}
        onPress={() => onChange(to, from)}
        accessibilityLabel="Swap origin and destination"
      >
        <Ionicons name="swap-vertical" size={20} color={colors.ink} />
      </Pressable>

      <StationListModal
        visible={editing !== null}
        title={editing === 'from' ? 'Leaving from' : 'Going to'}
        stations={stations}
        selectedId={editing === 'from' ? from.id : to.id}
        onPick={pick}
        onClose={() => setEditing(null)}
      />
    </View>
  );
}

function Row({ label, station, onPress }: { label: string; station: Station; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.row} accessibilityLabel={`${label}: ${station.name}`}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue} numberOfLines={1}>
        {station.name}
      </Text>
    </Pressable>
  );
}

function StationListModal(props: {
  visible: boolean;
  title: string;
  stations: Station[];
  selectedId: string;
  onPick: (s: Station) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState('');
  const list = useMemo(
    () => props.stations.filter((s) => s.name.toLowerCase().includes(q.trim().toLowerCase())),
    [props.stations, q],
  );

  return (
    <Modal visible={props.visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={props.onClose}>
      <SafeAreaView style={styles.modal} edges={['top', 'bottom']}>
        <View style={styles.modalHeader}>
          <Text style={type.heading}>{props.title}</Text>
          <Pressable onPress={props.onClose} accessibilityLabel="Close">
            <Ionicons name="close-circle" size={28} color={colors.inkMuted} />
          </Pressable>
        </View>
        <View style={styles.search}>
          <Ionicons name="search" size={16} color={colors.inkMuted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search stations"
            placeholderTextColor={colors.inkMuted}
            style={styles.searchInput}
            autoCorrect={false}
          />
        </View>
        <FlatList
          data={list}
          keyExtractor={(s) => s.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Pressable style={styles.stationItem} onPress={() => props.onPick(item)}>
              <Ionicons name="train-outline" size={18} color={colors.brand} />
              <Text style={[type.body, { flex: 1 }]}>{item.name}</Text>
              {item.id === props.selectedId && <Ionicons name="checkmark" size={18} color={colors.route} />}
            </Pressable>
          )}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    marginHorizontal: space.lg,
    paddingVertical: space.sm,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  dots: { alignItems: 'center', marginRight: space.md },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2.5, backgroundColor: colors.card },
  dotLine: { width: 2, height: 26, backgroundColor: colors.route, opacity: 0.4, marginVertical: 2 },
  row: { paddingVertical: space.sm },
  rowLabel: { ...type.small, marginBottom: 1 },
  rowValue: { fontSize: 17, fontWeight: '600', color: colors.ink },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  swap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: space.sm,
  },
  modal: { flex: 1, backgroundColor: colors.card },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: space.lg,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    marginHorizontal: space.lg,
    marginBottom: space.sm,
    paddingHorizontal: space.md,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 16, color: colors.ink },
  stationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
});
