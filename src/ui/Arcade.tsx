import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold';
import { BarlowCondensed_800ExtraBold_Italic } from '@expo-google-fonts/barlow-condensed/800ExtraBold_Italic';
import { IBMPlexMono_500Medium } from '@expo-google-fonts/ibm-plex-mono/500Medium';
import { useFonts } from 'expo-font';
import { Redirect, useIsFocused, usePreventRemove, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useArcadeSession } from '../game/ArcadeSession';
import SceneSurface from '../game/SceneSurface';
import { BIKES, COURSES } from '../game/courses';
import type { Control } from '../game/race';
import { useRace } from '../game/useRace';
import { useRaceSound } from '../game/useRaceSound';
import { cashText, Garage, RaceStatement } from './CareerPanel';
import { digits, elapsedText, RaceSidebar } from './RaceSidebar';
import { color, font } from './theme';
import TouchControl from './TouchControl';

const web = Platform.OS === 'web';
const ordinal = ['', '1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH'];

function Action({ label, onPress, secondary = false }: { label: string; onPress: () => void; secondary?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [
      styles.action, secondary && styles.secondaryAction,
      pressed && (secondary ? styles.secondaryHover : styles.actionHover),
    ]}>
      <Text style={[styles.actionText, secondary && styles.secondaryText]}>{label.toUpperCase()}</Text>
      {!secondary && <Text style={styles.arrow}>→</Text>}
    </Pressable>
  );
}

function FullscreenIcon() {
  return (
    <View style={styles.fullscreenIcon}>
      <View style={[styles.corner, styles.topLeft]} />
      <View style={[styles.corner, styles.topRight]} />
      <View style={[styles.corner, styles.bottomLeft]} />
      <View style={[styles.corner, styles.bottomRight]} />
    </View>
  );
}

export default function Arcade({ raceScreen = false }: { raceScreen?: boolean }) {
  const router = useRouter();
  const focused = useIsFocused();
  const arenaID = raceScreen ? 'redline-race' : 'redline-menu';
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [loaded, fontError] = useFonts({ BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold_Italic, IBMPlexMono_500Medium });
  const [touch, setTouch] = useState(() => !web || (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches));
  const [fullscreen, setFullscreen] = useState(false);
  const [garage, setGarage] = useState(false);
  const supportsFullscreen = web && typeof document !== 'undefined' && document.fullscreenEnabled;
  const { career, ready, statement, finish, buyOrEquip, restart, saveFailed, sound, toggleSound } = useArcadeSession();
  const course = COURSES[career.round];
  const bike = BIKES[career.equipped];
  const careerEnded = career.state !== 'active';
  const touchRace = raceScreen && touch;
  const rotateRequired = touchRace && width <= height;
  const canDrive = raceScreen && ready && !careerEnded && !rotateRequired;
  const { status, surface, startNextRace, pause, resume, retire, setControl } = useRace(course, bike, finish, focused, canDrive);
  const active = status.phase === 'racing' || status.phase === 'countdown';
  useRaceSound(sound && raceScreen && focused && !rotateRequired, status);
  usePreventRemove(raceScreen && (active || status.phase === 'paused'), pause);

  useEffect(() => {
    if (!web) return;
    const media = window.matchMedia('(pointer: coarse)');
    const updateTouch = () => setTouch(media.matches);
    const updateFullscreen = () => setFullscreen(document.fullscreenElement?.id === arenaID);
    media.addEventListener('change', updateTouch);
    document.addEventListener('fullscreenchange', updateFullscreen);
    return () => {
      media.removeEventListener('change', updateTouch);
      document.removeEventListener('fullscreenchange', updateFullscreen);
    };
  }, [arenaID]);

  useEffect(() => {
    if (!web || !garage || !focused) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setGarage(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [focused, garage]);

  async function toggleFullscreen() {
    if (!web) return;
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.getElementById(arenaID)?.requestFullscreen();
  }

  const availableWidth = width - insets.left - insets.right;
  const availableHeight = height - insets.top - insets.bottom;
  const shortTouch = touch && width > height && availableHeight < 480;
  const shortMenu = shortTouch && !raceScreen;
  const compact = availableWidth < 620 || shortTouch;
  const wide = availableWidth >= 920 && !shortTouch;
  const gutter = shortMenu ? 12 : compact ? 16 : 36;
  const shellWidth = Math.max(0, Math.min(1348, availableWidth - gutter * 2));
  const stageWidth = shellWidth - (wide ? 266 : 0);
  const stageHeight = fullscreen
    ? Math.min(availableHeight - 32, stageWidth / 1.48)
    : shortMenu ? Math.max(156, availableHeight - 60)
      : compact ? Math.max(330, stageWidth * 0.93) : Math.min(610, Math.max(400, stageWidth / 1.68));
  const title = career.state === 'champion' ? 'SERIES\nWON'
    : career.state === 'bankrupt' ? 'OUT OF\nCASH' : course.name.toUpperCase().replace(' ', '\n');
  const resultTitle = status.outcome === 'busted' ? 'BUSTED' : status.outcome === 'wrecked' ? 'BIKE WRECKED'
    : status.outcome === 'retired' ? 'RETIRED' : ordinal[status.place] + ' PLACE';
  const finishLabel = careerEnded ? 'Start new career' : statement?.qualified ? 'Next race' : 'Race again';
  const finishDetail = career.state === 'bankrupt' ? 'OUT OF CASH' : career.state === 'champion' ? 'SERIES WON'
    : statement?.qualified ? 'NEXT ROUND · ' + course.name.toUpperCase() : 'TOP THREE ADVANCE';

  function newRun() {
    restart();
    if (raceScreen) returnToMenu();
  }

  function startRace() {
    if (fullscreen) void toggleFullscreen().catch(() => {});
    router.navigate('/race');
  }

  function returnToMenu() {
    if (fullscreen) void toggleFullscreen().catch(() => {});
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  const control = (type: Control, label: string, caption: string, appearance?: { primary?: boolean; accent?: string }) => (
    <TouchControl label={label} caption={caption} {...appearance} setPressed={(pressed) => setControl(type, pressed)} />
  );

  if ((!loaded && !fontError) || !ready) return <View style={styles.screen} />;
  if (raceScreen && careerEnded && status.phase === 'ready') return <Redirect href="/" />;

  const content = (
        <View style={touchRace ? styles.fill : [styles.shell, { width: shellWidth }]}>
          {!touchRace && (
          <View style={[styles.header, compact && styles.compactHeader, shortMenu && styles.shortHeader]}>
            <View style={styles.brand}>
              <View style={styles.mark}>
                <View style={styles.slash} />
                <View style={[styles.slash, styles.secondSlash]} />
                <View style={[styles.slash, styles.thirdSlash]} />
              </View>
              <Text accessibilityRole="header" style={[styles.brandText, compact && styles.compactBrand]}>
                REDLINE <Text style={styles.brandSecond}>REBELS</Text>
              </Text>
            </View>
            <View style={styles.headerButtons}>
              <Pressable accessibilityRole="button" accessibilityLabel={sound ? 'Mute sound' : 'Enable sound'} onPress={toggleSound}
                style={({ pressed }) => [styles.iconButton, pressed && styles.iconHover]}>
                <Text style={[styles.soundMark, sound && styles.soundActive]}>♫</Text>
                <Text style={styles.buttonLabel}>SOUND {sound ? 'ON' : 'OFF'}</Text>
              </Pressable>
              {supportsFullscreen && !compact && (
                <Pressable accessibilityRole="button" accessibilityLabel="Enter fullscreen" onPress={() => void toggleFullscreen().catch(() => {})}
                  style={({ pressed }) => [styles.iconButton, pressed && styles.iconHover]}>
                  <FullscreenIcon />
                </Pressable>
              )}
            </View>
          </View>
          )}

          <View nativeID={arenaID} style={touchRace ? styles.fill : [
            styles.arenaWrapper, shortMenu && styles.shortArena, fullscreen && styles.fullscreen,
          ]}>
            <View style={touchRace ? styles.fill : [styles.arena, { width: shellWidth }, wide && styles.wideArena]}>
              <View style={touchRace ? [styles.stage, styles.touchStage] : [styles.stage, { height: stageHeight }, wide && styles.wideStage]}>
                <SceneSurface {...surface} />

                {!raceScreen && !garage && (
                  <View style={[styles.hero, compact && styles.heroCompact]} pointerEvents="box-none">
                    <View style={[styles.eyebrow, shortMenu && styles.shortEyebrow]}>
                      <View style={styles.eyebrowLine} />
                      <Text style={styles.eyebrowText}>{careerEnded ? 'CAREER RESULT' : 'ROUND ' + (career.round + 1) + ' / ' + COURSES.length}</Text>
                    </View>
                    <Text accessibilityRole="header" style={[styles.title, { fontSize: compact ? 56 : stageWidth < 690 ? 76 : 94,
                      lineHeight: compact ? 47 : stageWidth < 690 ? 66 : 81 }, shortMenu && styles.shortTitle]}>
                      {shortMenu ? title.replace('\n', ' ') : title}
                    </Text>
                    <Text style={[styles.subtitle, shortMenu && styles.shortSubtitle]}>{careerEnded ? cashText(career.cash) + ' FINAL BALANCE'
                      : course.region + ' · ' + cashText(career.cash) + ' · Top three advance'}</Text>
                    <View style={styles.heroActions}>
                      {careerEnded ? <Action label="Start new career" onPress={newRun} />
                        : <>
                          <Action label="Start race" onPress={startRace} />
                          <Action label="Garage" onPress={() => setGarage(true)} secondary />
                        </>}
                    </View>
                  </View>
                )}

                {rotateRequired && (
                  <View style={styles.modal}>
                    <Text accessibilityRole="header" style={[styles.modalTitle, styles.compactResultTitle]}>Rotate your phone</Text>
                    <Text style={styles.rotateText}>{status.phase === 'ready' ? 'Countdown starts in landscape.' : 'The race is on hold.'}</Text>
                    {(status.phase === 'ready' || status.phase === 'finished') && (
                      <Action label="Main menu" onPress={returnToMenu} secondary />
                    )}
                  </View>
                )}

                {!rotateRequired && status.phase === 'countdown' && (
                  <View style={styles.centerNotice} pointerEvents="none">
                    <Text accessibilityLabel={'Race starts in ' + status.countdown} style={styles.countdown}>{status.countdown}</Text>
                  </View>
                )}

                {!rotateRequired && active && (
                  <>
                    {touch && (
                      <View style={styles.mobileHud} pointerEvents="none">
                        <View style={styles.mobileReadout}>
                          <Text style={styles.mobileStat}>{digits(status.kmh, 3)} <Text style={styles.mobileUnit}>KM/H</Text></Text>
                          <Text style={styles.mobileStat}>{digits(status.place)} <Text style={styles.mobileUnit}>/ 08</Text></Text>
                          <View style={styles.miniBar}><View style={[styles.miniFill, { width: status.boost * 100 + '%' }]} /></View>
                          <Text style={styles.mobileUnit}>{status.condition}% BIKE</Text>
                        </View>
                        <View accessibilityRole="progressbar" accessibilityLabel="Track progress" aria-valuemin={0}
                          aria-valuemax={status.course.length} aria-valuenow={Math.floor(status.distance)} style={styles.miniTrack}>
                          <View style={[styles.miniFill, { width: status.distance / status.course.length * 100 + '%' }]} />
                        </View>
                      </View>
                    )}
                    <View style={styles.gameActions}>
                      {touchRace && (
                        <Pressable accessibilityRole="button" accessibilityLabel={sound ? 'Mute sound' : 'Enable sound'} onPress={toggleSound}
                          style={styles.gameButton}>
                          <Text style={[styles.soundMark, sound && styles.soundActive]}>♫</Text>
                        </Pressable>
                      )}
                      <Pressable accessibilityRole="button" accessibilityLabel="Pause race" onPress={pause} style={styles.gameButton}>
                        <Text style={styles.gameButtonText}>Ⅱ</Text>
                      </Pressable>
                    </View>
                    {status.police && (
                      <View style={[styles.pursuit, touch && styles.pursuitTouch]} pointerEvents="none">
                        <View style={[styles.pursuitLamp, status.police === 'nearby' && styles.pursuitClose]} />
                        <Text style={styles.pursuitText}>{status.police === 'nearby' ? 'POLICE CLOSE' : 'POLICE PURSUIT'}</Text>
                      </View>
                    )}
                    {status.notice !== '' && status.notice !== 'POLICE PURSUIT' && (
                      <View style={styles.notice} pointerEvents="none">
                        <Text style={status.notice === 'GO!' ? styles.goText : styles.noticeText}>{status.notice}</Text>
                      </View>
                    )}
                    {touch && (
                      <View style={styles.touchPad} pointerEvents="box-none">
                        <View style={[styles.touchGroup, styles.touchCombat]}>
                          {control('punch', 'Punch', 'HIT')}
                          {control('kick', 'Kick', 'KICK', { accent: '#ff856e' })}
                          {control('weapon', 'Use weapon', status.weapon
                            ? status.weapon.kind.toUpperCase() + ' ×' + status.weapon.charges : 'WEAPON', { accent: '#e7ae66' })}
                          {control('chain', 'Use chain', status.chainCharges ? 'CHAIN ×' + status.chainCharges : 'CHAIN', { accent: '#8ad5df' })}
                        </View>
                        <View style={styles.touchSteering} pointerEvents="box-none">
                          <View style={styles.touchGroup}>
                            {control('left', 'Steer left', '←')}
                            {control('right', 'Steer right', '→')}
                          </View>
                          <View style={styles.touchGroup}>
                            {control('boost', 'Turbo boost', 'TURBO')}
                            {control('brake', 'Brake', '↓')}
                            {control('accelerate', 'Accelerate', '↑', { primary: true })}
                          </View>
                        </View>
                      </View>
                    )}
                  </>
                )}

                {!rotateRequired && status.phase === 'paused' && (
                  <View style={styles.modal}>
                    <Text style={styles.eyebrowText}>{status.course.name.toUpperCase()}</Text>
                    <Text accessibilityRole="header" style={styles.modalTitle}>PAUSED</Text>
                    <View style={styles.modalActions}>
                      <Action label="Resume" onPress={resume} />
                      <Action label="Retire" onPress={retire} secondary />
                    </View>
                  </View>
                )}

                {!rotateRequired && status.phase === 'finished' && !garage && (
                  <View style={styles.result}>
                    <ScrollView contentContainerStyle={styles.resultContent}>
                      <Text style={styles.eyebrowText}>{status.course.name.toUpperCase()}</Text>
                      <Text accessibilityRole="header" style={[styles.modalTitle, compact && styles.compactResultTitle]}>{resultTitle}</Text>
                      <Text style={styles.resultTime}>{elapsedText(status.elapsed)} {' · '} {status.knockdowns} KNOCKDOWNS</Text>
                      {statement && <RaceStatement statement={statement} />}
                      <Text style={styles.finishDetail}>{finishDetail}</Text>
                      <View style={styles.modalActions}>
                        <Action label={finishLabel} onPress={careerEnded ? newRun : startNextRace} />
                        {!careerEnded && <Action label="Garage" onPress={() => setGarage(true)} secondary />}
                        <Action label="Main menu" onPress={returnToMenu} secondary />
                      </View>
                    </ScrollView>
                  </View>
                )}

                {!rotateRequired && garage && <Garage career={career} wide={(touchRace ? availableWidth : stageWidth) >= 520}
                  onEquip={buyOrEquip} onClose={() => setGarage(false)} />}

                {fullscreen && (
                  <Pressable accessibilityRole="button" accessibilityLabel="Exit fullscreen"
                    onPress={() => void toggleFullscreen().catch(() => {})} style={[styles.gameButton, styles.exitFull]}>
                    <FullscreenIcon />
                  </Pressable>
                )}
              </View>
              {!touchRace && <RaceSidebar status={status} touch={touch} wide={wide} />}
            </View>
          </View>

          {!touchRace && <View style={styles.footer}>
            <Text style={styles.footerText}>INSPIRED BY ROAD RASH</Text>
            <Text style={styles.footerText}>{status.course.name.toUpperCase()} <Text style={styles.footerSlash}>/</Text> {(status.course.length / 1000).toFixed(2)} KM</Text>
          </View>}
          {saveFailed && <Text accessibilityRole="alert" style={styles.saveWarning}>Progress could not be saved on this device.</Text>}
        </View>
  );

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="light" hidden={touchRace && !rotateRequired} />
      {touchRace ? content : <ScrollView style={styles.fill} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">{content}</ScrollView>}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: color.background, flex: 1 },
  fill: { flex: 1 },
  scroll: { alignItems: 'center', paddingBottom: 22 },
  shell: { maxWidth: 1348 },
  header: { minHeight: 83, borderBottomWidth: 1, borderBottomColor: color.divider, alignItems: 'center',
    flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  compactHeader: { minHeight: 65 },
  shortHeader: { minHeight: 48 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  mark: { width: 35, height: 28, flexDirection: 'row', alignItems: 'center', gap: 3, paddingLeft: 4 },
  slash: { backgroundColor: color.accent, height: 22, width: 7, transform: [{ skewX: '-24deg' }], borderRadius: 0.5 },
  secondSlash: { backgroundColor: '#e4553e', height: 19 },
  thirdSlash: { backgroundColor: '#9e382d', height: 15 },
  brandText: { color: color.text, fontFamily: font.display, fontSize: 34, letterSpacing: 0.6, lineHeight: 37, paddingRight: 4 },
  compactBrand: { fontSize: 26, lineHeight: 30 },
  brandSecond: { color: color.accent },
  headerButtons: { flexDirection: 'row', gap: 8 },
  iconButton: { height: 35, minWidth: 36, borderWidth: 1, borderRadius: 5, borderColor: color.divider,
    flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 9, backgroundColor: color.panel },
  iconHover: { backgroundColor: '#332a26' },
  buttonLabel: { fontFamily: font.mono, color: '#d8cabc', fontSize: 9, letterSpacing: 0.3 },
  soundMark: { color: '#c6b19e', fontSize: 17, lineHeight: 18 },
  soundActive: { color: color.accent },
  fullscreenIcon: { width: 13, height: 13 },
  corner: { position: 'absolute', height: 5, width: 5, borderColor: '#d8cabc' },
  topLeft: { left: 0, top: 0, borderLeftWidth: 1.3, borderTopWidth: 1.3 },
  topRight: { right: 0, top: 0, borderRightWidth: 1.3, borderTopWidth: 1.3 },
  bottomLeft: { left: 0, bottom: 0, borderLeftWidth: 1.3, borderBottomWidth: 1.3 },
  bottomRight: { right: 0, bottom: 0, borderRightWidth: 1.3, borderBottomWidth: 1.3 },
  arenaWrapper: { paddingTop: 23 },
  shortArena: { paddingTop: 12 },
  fullscreen: { flex: 1, height: '100%', width: '100%', backgroundColor: color.background,
    paddingTop: 0, alignItems: 'center', justifyContent: 'center' },
  arena: { gap: 16 },
  wideArena: { flexDirection: 'row' },
  stage: { backgroundColor: '#6d4c54', borderColor: '#533932', borderWidth: 1, borderRadius: 9, overflow: 'hidden' },
  wideStage: { flex: 1 },
  touchStage: { flex: 1, borderWidth: 0, borderRadius: 0 },
  hero: { flex: 1, alignItems: 'flex-start', justifyContent: 'center', paddingHorizontal: '6.4%', paddingBottom: 5 },
  heroCompact: { paddingHorizontal: 17 },
  eyebrow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 9 },
  shortEyebrow: { marginBottom: 5 },
  eyebrowLine: { backgroundColor: '#fe9676', width: 19, height: 2 },
  eyebrowText: { color: '#ffc5a7', fontFamily: font.mono, fontSize: 10, letterSpacing: 2 },
  title: { fontFamily: font.display, color: '#fff1dc', paddingRight: 11, letterSpacing: 0.4, includeFontPadding: false },
  shortTitle: { fontSize: 48, lineHeight: 46 },
  subtitle: { color: '#f2d9c8', fontSize: 13, marginTop: 15, marginBottom: 22 },
  shortSubtitle: { marginTop: 6, marginBottom: 11 },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7 },
  action: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 22,
    height: 47, paddingHorizontal: 16, borderRadius: 5, backgroundColor: color.accent, borderWidth: 1, borderColor: '#ffa285' },
  actionHover: { backgroundColor: '#ff846c' },
  actionText: { fontFamily: font.mono, fontSize: 12, color: color.ink, letterSpacing: 0.7 },
  arrow: { color: color.ink, fontSize: 20, lineHeight: 24 },
  secondaryAction: { backgroundColor: '#211c23', borderColor: '#6f5754' },
  secondaryHover: { backgroundColor: '#3d2d34' },
  secondaryText: { color: color.text },
  centerNotice: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', paddingBottom: 80 },
  countdown: { fontFamily: font.display, fontSize: 116, color: '#ffead0', textShadowColor: '#271b2c',
    textShadowRadius: 10, textShadowOffset: { width: 2, height: 4 } },
  gameActions: { position: 'absolute', top: 12, right: 12, flexDirection: 'row', gap: 7 },
  gameButton: { backgroundColor: '#231c26df', borderColor: '#d9b4a065', borderWidth: 1,
    borderRadius: 5, width: 37, height: 35, justifyContent: 'center', alignItems: 'center' },
  gameButtonText: { color: color.text, fontFamily: font.heading, fontSize: 17 },
  exitFull: { position: 'absolute', top: 12, right: 57 },
  notice: { position: 'absolute', top: '13%', alignSelf: 'center' },
  pursuit: { position: 'absolute', top: 12, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 7,
    backgroundColor: '#241b2adf', borderRadius: 5, paddingHorizontal: 10, paddingVertical: 6 },
  pursuitTouch: { top: 51, alignSelf: 'flex-start', left: 12 },
  pursuitLamp: { backgroundColor: '#5eacff', width: 6, height: 6, borderRadius: 3 },
  pursuitClose: { backgroundColor: '#ff6e67' },
  pursuitText: { color: '#fff1dd', fontFamily: font.mono, fontSize: 9 },
  noticeText: { color: '#ffe0aa', fontFamily: font.display, fontSize: 26, textShadowColor: '#372238',
    textShadowRadius: 6, textShadowOffset: { width: 1, height: 2 } },
  goText: { color: '#ffe0aa', fontFamily: font.display, fontSize: 68, textShadowColor: '#372238',
    textShadowRadius: 8, textShadowOffset: { width: 1, height: 3 } },
  mobileHud: { position: 'absolute', top: 12, left: 12, backgroundColor: '#231c26df', borderRadius: 5, overflow: 'hidden' },
  mobileReadout: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, minHeight: 34 },
  mobileStat: { fontFamily: font.heading, color: color.text, fontSize: 18 },
  mobileUnit: { fontFamily: font.mono, color: '#e2c4ad', fontSize: 8 },
  miniBar: { width: 27, height: 3, backgroundColor: '#654341' },
  miniTrack: { height: 2, backgroundColor: '#654341' },
  miniFill: { height: '100%', backgroundColor: color.accent },
  touchPad: { position: 'absolute', bottom: 12, left: 12, right: 12, gap: 6 },
  touchGroup: { flexDirection: 'row', gap: 5 },
  touchCombat: { alignSelf: 'flex-start' },
  touchSteering: { flexDirection: 'row', justifyContent: 'space-between' },
  modal: { ...StyleSheet.absoluteFill, backgroundColor: '#1e1823c9', alignItems: 'center', justifyContent: 'center', gap: 11 },
  modalTitle: { color: color.text, fontFamily: font.display, fontSize: 60, lineHeight: 68, paddingRight: 4, textAlign: 'center' },
  modalActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 7 },
  result: { ...StyleSheet.absoluteFill, backgroundColor: '#1e1823e6' },
  resultContent: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, paddingHorizontal: 5 },
  compactResultTitle: { fontSize: 44, lineHeight: 50 },
  rotateText: { color: color.text, fontSize: 14, marginBottom: 4 },
  resultTime: { color: '#fbd1ba', fontFamily: font.mono, fontSize: 11, letterSpacing: 0.6, marginBottom: 4 },
  finishDetail: { color: '#f7c08f', fontFamily: font.mono, fontSize: 10, marginBottom: 4 },
  footer: { borderTopColor: color.divider, borderTopWidth: 1, marginTop: 17, paddingTop: 13, gap: 10,
    flexDirection: 'row', justifyContent: 'space-between' },
  footerText: { color: color.muted, fontFamily: font.mono, fontSize: 10, letterSpacing: 0.55 },
  footerSlash: { color: color.accent },
  saveWarning: { color: '#f0a38c', fontSize: 12, paddingTop: 8 },
});
