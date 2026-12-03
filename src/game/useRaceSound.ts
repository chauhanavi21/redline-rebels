import { createAudioPlayer } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import { useEffect, useRef } from 'react';
import type { RaceStatus } from './race';

export function useRaceSound(enabled: boolean, { phase, countdown, kmh, notice }: RaceStatus) {
  const players = useRef<{ engine: AudioPlayer; signal: AudioPlayer } | null>(null);
  const running = enabled && phase === 'racing';
  const cue = enabled && (phase === 'countdown' ? countdown : notice === 'GO!' ? 4
    : notice.endsWith('KNOCKDOWN') || notice.includes('CRASH') ? 5 : notice === 'POLICE PURSUIT' ? 6 : 0);

  useEffect(() => {
    const engine = createAudioPlayer(require('../../assets/engine.wav'));
    const signal = createAudioPlayer(require('../../assets/signal.wav'));
    engine.loop = true;
    engine.volume = 0.16;
    engine.shouldCorrectPitch = false;
    signal.volume = 0.22;
    players.current = { engine, signal };
    return () => {
      players.current = null;
      engine.remove();
      signal.remove();
    };
  }, []);

  useEffect(() => {
    const engine = players.current?.engine;
    if (running) engine?.play();
    else engine?.pause();
  }, [running]);

  useEffect(() => {
    const engine = players.current?.engine;
    if (running) engine?.setPlaybackRate(0.62 + kmh / 224);
  }, [kmh, running]);

  useEffect(() => {
    const signal = players.current?.signal;
    if (!cue || !signal) return;
    let current = true;
    signal.setPlaybackRate(cue === 4 ? 1.45 : cue === 5 ? 0.64 : cue === 6 ? 1.75 : 1);
    void signal.seekTo(0).then(() => { if (current) signal.play(); }).catch(() => {});
    return () => { current = false; };
  }, [cue]);
}
