import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TopNavSwitcher } from '../src/components/TopNavSwitcher';
import { colors, space, typography as type } from '../src/theme';

// Placeholder until Milestone 2 (interactive map + 3D train engine).
export default function MapScreen() {
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <TopNavSwitcher active="map" />
      <View style={styles.body}>
        <Text style={styles.train}>🚆</Text>
        <Text style={type.heading}>The live map is on its way</Text>
        <Text style={[type.small, { textAlign: 'center' }]}>
          A little 3D train will chug along the Peninsula here. For now, use the Timetable.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm, padding: space.xxl },
  train: { fontSize: 64 },
});
