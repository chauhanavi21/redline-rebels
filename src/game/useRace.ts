import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import type { Attack } from './combat';
import type { Bike, Course } from './courses';
import { advanceRace, Control, createRace, emptyControls, Race, readStatus } from './race';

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

export function useRace() {
  const race = useRef(createRace());
  const frame = useRef<((clock: number) => void) | null>(null);
  const touch = useRef(emptyControls());
  const keys = useRef(new Set<string>());
  const queuedAttacks = useRef(new Set<Attack>());
  const [status, setStatus] = useState(() => readStatus(createRace()));

  const registerFrame = useCallback((render: (clock: number) => void) => {
    frame.current = render;
    return () => { frame.current = null; };
  }, []);

  const clear = useCallback(() => {
    keys.current.clear();
    touch.current = emptyControls();
    queuedAttacks.current.clear();
  }, []);

  const reset = useCallback((phase: 'ready' | 'countdown', course?: Course, bike?: Bike) => {
    clear();
    race.current = createRace(phase, course ?? race.current.course, bike ?? race.current.bike);
    setStatus(readStatus(race.current));
  }, [clear]);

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

  const setControl = useCallback((control: Control, isDown: boolean) => {
    if (isAttack(control)) {
      if (isDown) queuedAttacks.current.add(control);
    } else touch.current[control] = isDown;
  }, []);

  useEffect(() => {
    let animation: number;
    let last = 0;
    let lastPaint = 0;
    let lastStatus = 0;

    function animate(now: number) {
      const current = race.current;
      const phase = current.phase;
      const active = phase === 'racing' || phase === 'countdown';
      if (active) {
        const input = { ...touch.current };
        for (const key of keys.current) input[keyBindings[key]] = true;
        for (const attack of queuedAttacks.current) input[attack] = true;
        queuedAttacks.current.clear();
        advanceRace(current, input, last ? Math.min((now - last) / 1000, 0.04) : 0);
        if (now - lastStatus > 85 || phase !== current.phase) {
          setStatus(readStatus(current));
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
    return () => cancelAnimationFrame(animation);
  }, []);

  useEffect(() => {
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
  }, [pause, resume]);

  return { status, surface: { raceRef: race, registerFrame }, reset, pause, resume, setControl };
}
