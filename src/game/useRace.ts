import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import type { Attack } from './combat';
import type { Bike, Course } from './courses';
import { advanceRace, Control, createRace, emptyControls, Race, RaceStatus, readStatus, retireRace } from './race';

export type SceneSurfaceProps = {
  raceRef: React.RefObject<Race>;
  registerFrame: (render: (clock: number) => void) => () => void;
};

const keyBindings: Record<string, Control> = {
  ArrowUp: 'accelerate', KeyW: 'accelerate',
  ArrowDown: 'brake', KeyS: 'brake',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'boost', ShiftRight: 'boost', Space: 'punch', KeyX: 'kick', KeyC: 'weapon',
};

function isAttack(control: Control): control is Attack {
  return control === 'punch' || control === 'kick' || control === 'weapon';
}

export function useRace(course: Course, bike: Bike, onFinish: (status: RaceStatus) => void, focused: boolean, canDrive: boolean) {
  const race = useRef(createRace('ready', course, bike));
  const frame = useRef<((clock: number) => void) | null>(null);
  const touch = useRef(emptyControls());
  const keys = useRef(new Set<string>());
  const queuedAttacks = useRef(new Set<Attack>());
  const [status, setStatus] = useState(() => readStatus(createRace('ready', course, bike)));

  const registerFrame = useCallback((render: (clock: number) => void) => {
    frame.current = render;
    return () => { frame.current = null; };
  }, []);

  const clear = useCallback(() => {
    keys.current.clear();
    touch.current = emptyControls();
    queuedAttacks.current.clear();
  }, []);

  const startNextRace = useCallback(() => {
    clear();
    race.current = createRace('countdown', course, bike);
    setStatus(readStatus(race.current));
  }, [bike, clear, course]);

  const pause = useCallback(() => {
    const current = race.current;
    if (current.phase !== 'racing' && current.phase !== 'countdown') return;
    clear();
    current.phase = 'paused';
    current.boosting = false;
    setStatus(readStatus(current));
  }, [clear]);

  const resume = useCallback(() => {
    const current = race.current;
    if (current.phase !== 'paused') return;
    current.phase = current.countdown > 0 ? 'countdown' : 'racing';
    setStatus(readStatus(current));
  }, []);

  const retire = useCallback(() => {
    const current = race.current;
    if (current.phase !== 'paused') return;
    retireRace(current);
    const result = readStatus(current);
    onFinish(result);
    setStatus(result);
  }, [onFinish]);

  const setControl = useCallback((control: Control, isDown: boolean) => {
    if (isAttack(control)) {
      if (isDown) queuedAttacks.current.add(control);
    } else touch.current[control] = isDown;
  }, []);

  useEffect(() => {
    if (!focused) return;
    let animation: number;
    let last = 0;
    let lastPaint = 0;
    let lastStatus = 0;

    function animate(now: number) {
      if (race.current.phase === 'ready' && (canDrive || race.current.course !== course || race.current.bike !== bike)) {
        race.current = createRace(canDrive ? 'countdown' : 'ready', course, bike);
        setStatus(readStatus(race.current));
      }
      const current = race.current;
      const phase = current.phase;
      const active = phase === 'racing' || phase === 'countdown';
      if (active && canDrive) {
        const input = { ...touch.current };
        for (const key of keys.current) input[keyBindings[key]] = true;
        for (const attack of queuedAttacks.current) input[attack] = true;
        queuedAttacks.current.clear();
        advanceRace(current, input, last ? Math.min((now - last) / 1000, 0.04) : 0);
        if (now - lastStatus > 85 || phase !== current.phase) {
          const next = readStatus(current);
          if (next.phase === 'finished') {
            clear();
            onFinish(next);
          }
          setStatus(next);
          lastStatus = now;
        }
      }
      if (active || now - lastPaint > 80) {
        frame.current?.(now / 1000);
        lastPaint = now;
      }
      last = now;
      animation = requestAnimationFrame(animate);
    }
    animation = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(animation);
      clear();
    };
  }, [bike, canDrive, clear, course, focused, onFinish]);

  useEffect(() => {
    if (!focused || !canDrive) return;
    const appState = AppState.addEventListener('change', (state) => {
      if (state !== 'active') pause();
    });
    if (Platform.OS !== 'web') return () => appState.remove();

    function keyDown(event: KeyboardEvent) {
      const phase = race.current.phase;
      const active = phase === 'racing' || phase === 'countdown';
      if (event.code === 'Escape' || event.code === 'KeyP') {
        if (!event.repeat && active) pause();
        else if (!event.repeat && phase === 'paused') resume();
        return;
      }
      const control = keyBindings[event.code];
      if (!active || !control || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault();
      if (isAttack(control)) {
        if (!event.repeat) queuedAttacks.current.add(control);
      } else keys.current.add(event.code);
    }

    function keyUp(event: KeyboardEvent) {
      keys.current.delete(event.code);
    }

    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', pause);
    return () => {
      appState.remove();
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', pause);
    };
  }, [canDrive, focused, pause, resume]);

  return { status, surface: { raceRef: race, registerFrame }, startNextRace, pause, resume, retire, setControl };
}
