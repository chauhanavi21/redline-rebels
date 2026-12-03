import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Career, Statement } from '../game/career';
import { BIKES } from '../game/courses';
import { color, font } from './theme';

export const cashText = (value: number) => '$' + value.toLocaleString('en-US');

export function Garage({ career, wide, onEquip, onClose }: {
  career: Career; wide: boolean; onEquip: (model: number) => void; onClose: () => void;
}) {
  return (
    <View style={styles.garage}>
      <View style={styles.garageHeader}>
        <View>
          <Text accessibilityRole="header" style={styles.title}>Garage</Text>
          <Text style={styles.cash}>{cashText(career.cash)} AVAILABLE</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Close garage" onPress={onClose} style={styles.close}>
          <Text style={styles.buttonText}>CLOSE</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={[styles.bikeList, wide && styles.wideList]}>
        {BIKES.map((bike, index) => {
          const equipped = career.equipped === index;
          const owned = career.owned.includes(index);
          const affordable = career.cash >= bike.price || owned;
          const label = equipped ? 'Equipped' : owned ? 'Equip ' + bike.name : 'Buy ' + bike.name;
          return (
            <View key={bike.name} style={[styles.bike, wide && styles.wideBike, equipped && styles.equipped]}>
              <View style={[styles.swatch, { backgroundColor: bike.color }]} />
              <Text accessibilityRole="header" style={styles.bikeName}>{bike.name}</Text>
              <Text style={styles.speed}>{Math.round(bike.topSpeed * 3.6)} <Text style={styles.label}>KM/H</Text></Text>
              <Text style={styles.label}>{owned ? 'OWNED' : cashText(bike.price)}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={label}
                disabled={equipped || !affordable}
                onPress={() => onEquip(index)}
                style={({ pressed }) => [styles.buy, equipped && styles.current, !affordable && styles.unavailable, pressed && styles.pressed]}
              >
                <Text style={[styles.buyText, equipped && styles.currentText, !affordable && styles.currentText]}>
                  {equipped ? 'EQUIPPED' : !affordable ? 'INSUFFICIENT CASH' : owned ? 'EQUIP' : 'BUY & EQUIP'}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function RaceStatement({ statement }: { statement: Statement }) {
  const entries = [
    { label: 'Prize', value: statement.prize, expense: false },
    { label: 'Repairs', value: statement.repairs, expense: true },
    { label: 'Hospital', value: statement.hospital, expense: true },
    { label: 'Fine', value: statement.fine, expense: true },
  ];
  return (
    <View style={styles.statement}>
      <View style={styles.entries}>
        {entries.map(({ label, value, expense }) => (
          <View key={label} style={styles.entry}>
            <Text style={styles.label}>{label.toUpperCase()}</Text>
            <Text style={[styles.amount, value > 0 && (expense ? styles.debit : styles.credit)]}>
              {value > 0 ? (expense ? '−' : '+') : ''}{cashText(value)}
            </Text>
          </View>
        ))}
      </View>
      <View style={styles.balance}>
        <Text style={styles.label}>BALANCE</Text>
        <Text style={styles.amount}>{cashText(statement.balance)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  garage: { ...StyleSheet.absoluteFill, backgroundColor: '#20191cec', padding: 16, gap: 13 },
  garageHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  title: { color: color.text, fontFamily: font.display, fontSize: 38, lineHeight: 43, paddingRight: 5 },
  cash: { color: '#f3c28d', fontFamily: font.mono, fontSize: 11, letterSpacing: 0.8 },
  close: { padding: 11, borderWidth: 1, borderRadius: 5, borderColor: '#61504d', backgroundColor: '#2c2427' },
  buttonText: { color: color.text, fontFamily: font.mono, fontSize: 11 },
  bikeList: { gap: 8, paddingBottom: 6 },
  wideList: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  bike: { backgroundColor: '#241f22', borderColor: '#563f42', borderWidth: 1, borderRadius: 6, padding: 11, gap: 4 },
  wideBike: { flex: 1, minWidth: 135 },
  equipped: { borderColor: '#c9715c' },
  swatch: { width: 23, height: 4, borderRadius: 2 },
  bikeName: { color: color.text, fontFamily: font.heading, fontSize: 23, lineHeight: 27 },
  speed: { color: color.text, fontFamily: font.display, fontSize: 27, lineHeight: 30 },
  label: { color: '#c8aca1', fontFamily: font.mono, fontSize: 9, letterSpacing: 0.35 },
  buy: { minHeight: 35, justifyContent: 'center', alignItems: 'center', backgroundColor: color.accent, borderRadius: 4, marginTop: 3 },
  pressed: { backgroundColor: '#ff8e77' },
  current: { backgroundColor: '#3f3334' },
  unavailable: { backgroundColor: '#30292a' },
  buyText: { color: color.ink, fontFamily: font.mono, fontSize: 9 },
  currentText: { color: '#dec0b9' },
  statement: { alignSelf: 'center', width: '94%', maxWidth: 410, gap: 6 },
  entries: { flexDirection: 'row', gap: 3 },
  entry: { flex: 1, paddingHorizontal: 5, paddingVertical: 6, gap: 2, borderWidth: 1, borderColor: '#5b4445',
    borderRadius: 4, alignItems: 'center', backgroundColor: '#2b2327' },
  amount: { color: color.text, fontFamily: font.heading, fontSize: 21, lineHeight: 24 },
  debit: { color: '#ff9a87' },
  credit: { color: '#c5dc8e' },
  balance: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 3 },
});
