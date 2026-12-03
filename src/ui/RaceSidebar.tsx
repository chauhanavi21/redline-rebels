import { StyleSheet, Text, View } from 'react-native';
import { RaceStatus, RIDER_COUNT, TURBO_INCREMENT } from '../game/race';
import { color, font } from './theme';

const labels = {
  ready: 'GRID',
  countdown: 'STARTING',
  racing: 'LIVE',
  paused: 'PAUSED',
  finished: 'FINISHED',
};

const bindings = [
  { label: 'Accelerate', keys: ['↑', 'W'] },
  { label: 'Brake', keys: ['↓', 'S'] },
  { label: 'Steer', keys: ['←', '→', 'A', 'D'] },
  { label: 'Turbo', keys: ['SHIFT'] },
  { label: 'Punch', keys: ['SPACE'] },
  { label: 'Kick', keys: ['X'] },
  { label: 'Use club or pipe', keys: ['C'] },
  { label: 'Use chain', keys: ['V'] },
  { label: 'Pause', keys: ['ESC'] },
];

const ticks = Array.from({ length: 27 }, (_, index) => {
  const angle = -122 + index * (244 / 26);
  const radians = (angle * Math.PI) / 180;
  return { left: 83 + 72 * Math.sin(radians), top: 77 - 65 * Math.cos(radians), angle };
});

export const digits = (number: number, length = 2) => String(number).padStart(length, '0');

export function elapsedText(elapsed: number) {
  const hundredths = Math.floor(elapsed * 100);
  return [digits(Math.floor(hundredths / 6000)), digits(Math.floor(hundredths / 100) % 60)].join(':')
    + '.' + digits(hundredths % 100);
}

export function RaceSidebar({ status, touch, wide }: { status: RaceStatus; touch: boolean; wide: boolean }) {
  const litTicks = Math.round((status.kmh / ((status.bike.topSpeed + TURBO_INCREMENT) * 3.6)) * ticks.length);
  const boost = Math.round(status.boost * 100);
  const live = status.phase === 'racing';

  return (
    <View style={[styles.sidebar, wide && styles.wideSidebar]}>
      <View style={styles.panel}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.heading}>Race Status</Text>
          <View style={styles.phase}>
            <View style={[styles.dot, live && styles.liveDot]} />
            <Text style={[styles.small, live && styles.liveText]}>{labels[status.phase]}</Text>
          </View>
        </View>
        <View style={styles.dial} accessible accessibilityLabel={status.kmh + ' kilometers per hour'}>
          {ticks.map(({ left, top, angle }, index) => (
            <View key={index} style={[styles.tick, {
              left,
              top,
              height: index % 5 === 0 ? 10 : 6,
              transform: [{ rotate: angle + 'deg' }],
              backgroundColor: index < litTicks ? color.accent : '#49403b',
            }]} />
          ))}
          <Text style={styles.speed}>{digits(status.kmh, 3)}</Text>
          <Text style={styles.label}>KM/H</Text>
        </View>
        <View style={styles.metrics}>
          <View style={styles.metric}>
            <Text style={styles.label}>POSITION</Text>
            <Text style={styles.stat} accessibilityLabel={'Position ' + status.place + ' of ' + RIDER_COUNT}>
              {digits(status.place)} <Text style={styles.unit}>/ {digits(RIDER_COUNT)}</Text>
            </Text>
          </View>
          <View style={[styles.metric, styles.secondMetric]}>
            <Text style={styles.label}>DISTANCE</Text>
            <Text style={styles.stat}>
              {(status.distance / 1000).toFixed(2)} <Text style={styles.unit}>KM</Text>
            </Text>
          </View>
        </View>
        <View style={styles.meters}>
          <View style={styles.barLabels}>
            <Text style={styles.label}>TURBO</Text>
            <Text style={[styles.label, styles.boostValue]}>{boost}%</Text>
          </View>
          <View accessibilityRole="progressbar" accessibilityLabel="Turbo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={boost} style={styles.meter}>
            {Array.from({ length: 12 }, (_, index) => (
              <View key={index} style={styles.barSlot}>
                <View style={[styles.barFill, { width: Math.min(100, Math.max(0, (status.boost * 12 - index) * 100)) + '%' }]} />
              </View>
            ))}
          </View>
          <View style={styles.barLabels}>
            <Text style={styles.label}>BIKE CONDITION</Text>
            <Text style={[styles.label, status.condition <= 45 && styles.warning]}>{status.condition}%</Text>
          </View>
          <View accessibilityRole="progressbar" accessibilityLabel="Bike condition" aria-valuemin={0} aria-valuemax={100}
            aria-valuenow={status.condition} style={styles.conditionBar}>
            <View style={[styles.conditionFill, status.condition <= 45 && styles.conditionLow, { width: status.condition + '%' }]} />
          </View>
          <View style={[styles.barLabels, styles.inventory]}>
            <Text style={styles.label}>WEAPON</Text>
            <Text style={styles.weapon} accessibilityLabel={status.weapon
              ? status.weapon.kind + ', ' + status.weapon.charges + ' uses' : 'Club or pipe slot empty'}>
              {status.weapon ? status.weapon.kind.toUpperCase() + ' ×' + status.weapon.charges : 'EMPTY'}
            </Text>
          </View>
          <View style={styles.barLabels}>
            <Text style={styles.label}>CHAIN</Text>
            <Text style={styles.chain} accessibilityLabel={'Chain, ' + status.chainCharges + ' uses'}>
              {status.chainCharges ? '×' + status.chainCharges : 'EMPTY'}
            </Text>
          </View>
        </View>
        <View accessibilityRole="progressbar" accessibilityLabel="Track progress" aria-valuemin={0}
          aria-valuemax={status.course.length} aria-valuenow={Math.floor(status.distance)} style={styles.track}>
          <View style={[styles.trackFill, { width: (status.distance / status.course.length) * 100 + '%' }]} />
        </View>
      </View>

      {!touch && (
        <View style={[styles.panel, styles.controls, wide && styles.wideControls]}>
          <Text accessibilityRole="header" style={styles.heading}>Controls</Text>
          {bindings.map(({ label, keys }) => (
            <View key={label} style={styles.binding}>
              <Text style={styles.bindingLabel}>{label}</Text>
              <View style={styles.keys}>
                {keys.map((key) => <Text key={key} style={styles.key}>{key}</Text>)}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: { gap: 12 },
  wideSidebar: { width: 250, flexShrink: 0 },
  panel: { backgroundColor: color.panel, borderColor: color.divider, borderWidth: 1, borderRadius: 8, overflow: 'hidden' },
  header: { paddingHorizontal: 16, paddingTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heading: { fontFamily: font.heading, fontSize: 21, lineHeight: 23, color: color.text },
  phase: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  small: { fontFamily: font.mono, fontSize: 9, color: color.muted, letterSpacing: 1 },
  liveText: { color: '#ed9678' },
  dot: { height: 5, width: 5, borderRadius: 3, backgroundColor: '#8a7566' },
  liveDot: { backgroundColor: color.accent },
  dial: { height: 127, width: 168, alignSelf: 'center', alignItems: 'center', paddingTop: 20, marginTop: 4 },
  tick: { position: 'absolute', width: 2, borderRadius: 1 },
  speed: { color: color.text, fontFamily: font.display, fontSize: 63, lineHeight: 68, paddingRight: 4 },
  label: { fontFamily: font.mono, fontSize: 10, letterSpacing: 0.7, color: color.muted },
  metrics: { marginHorizontal: 16, flexDirection: 'row', borderTopColor: color.divider, borderTopWidth: 1, paddingVertical: 12 },
  metric: { flex: 1, gap: 2 },
  secondMetric: { paddingLeft: 13, borderLeftWidth: 1, borderLeftColor: color.divider },
  stat: { fontFamily: font.heading, color: color.text, fontSize: 27, lineHeight: 30 },
  unit: { color: color.muted, fontFamily: font.mono, fontSize: 11 },
  meters: { marginHorizontal: 16, paddingTop: 9, paddingBottom: 15, borderTopColor: color.divider, borderTopWidth: 1, gap: 7 },
  barLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  boostValue: { color: '#ff9678' },
  warning: { color: '#ff836f' },
  conditionBar: { height: 4, backgroundColor: '#393633', borderRadius: 2, overflow: 'hidden' },
  conditionFill: { height: 4, backgroundColor: '#d4ad83' },
  conditionLow: { backgroundColor: color.accent },
  inventory: { marginTop: 3 },
  weapon: { color: '#f0c490', fontFamily: font.mono, fontSize: 10 },
  chain: { color: '#a0e1e8', fontFamily: font.mono, fontSize: 10 },
  meter: { flexDirection: 'row', gap: 3 },
  barSlot: { flex: 1, height: 5, backgroundColor: '#3d302c', overflow: 'hidden', transform: [{ skewX: '-13deg' }] },
  barFill: { height: '100%', backgroundColor: color.accent },
  track: { height: 2, backgroundColor: '#2c2623' },
  trackFill: { height: 2, backgroundColor: '#cea178' },
  controls: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 9, gap: 3 },
  wideControls: { flexGrow: 1 },
  binding: { minHeight: 25, flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  bindingLabel: { color: '#c6b8ad', fontSize: 12 },
  keys: { flexDirection: 'row', gap: 3 },
  key: { minWidth: 19, height: 19, paddingHorizontal: 4, borderColor: '#4c423b', borderWidth: 1, borderRadius: 3,
    textAlign: 'center', textAlignVertical: 'center', lineHeight: 17, color: '#dec9b8', fontSize: 9, fontFamily: font.mono },
});
