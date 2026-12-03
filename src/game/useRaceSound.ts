import { createAudioPlayer } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import { useEffect, useRef } from 'react';
import type { RaceStatus } from './race';

const shiftSpeeds = [0, 42, 81, 121, 166, 212, 262, 340];

function revRate(kmh: number, throttle: boolean, boosting: boolean) {
  const nextShift = shiftSpeeds.findIndex((speed) => speed > kmh);
  const gear = nextShift >= 1 ? nextShift : shiftSpeeds.length - 1;
  const low = shiftSpeeds[gear - 1];
  const progress = Math.min(1, (kmh - low) / (shiftSpeeds[gear] - low));
  return 0.66 + progress * 0.58 + (throttle ? 0.22 : 0.05) + (boosting ? 0.08 : 0);
}

export function useRaceSound(enabled: boolean, { phase, countdown, kmh, notice, throttle, boosting }: RaceStatus) {
  const players = useRef<{ engine: AudioPlayer; music: AudioPlayer; signal: AudioPlayer } | null>(null);
  const running = enabled && phase === 'racing';
  const musicPlaying = enabled && (phase === 'countdown' || phase === 'racing');
  const cue = musicPlaying && (phase === 'countdown' ? countdown : notice === 'GO!' ? 4
    : notice.endsWith('KNOCKDOWN') || notice.includes('CRASH') ? 5 : notice === 'POLICE PURSUIT' ? 6 : 0);

  useEffect(() => {
    if (!enabled) return;
    const engine = createAudioPlayer(require('../../assets/engine.wav'));
    const music = createAudioPlayer(require('../../assets/race-music.wav'));
    const signal = createAudioPlayer(require('../../assets/signal.wav'));
    engine.loop = true;
    engine.volume = 0.16;
    engine.shouldCorrectPitch = false;
    music.loop = true;
    music.volume = 0.21;
    signal.volume = 0.22;
    players.current = { engine, music, signal };
    return () => {
      players.current = null;
      engine.remove();
      music.remove();
      signal.remove();
    };
  }, [enabled]);

  useEffect(() => {
    const engine = players.current?.engine;
    if (running) engine?.play();
    else engine?.pause();
  }, [running]);

  useEffect(() => {
    const music = players.current?.music;
    if (musicPlaying) music?.play();
    else music?.pause();
  }, [musicPlaying]);

  useEffect(() => {
    const engine = players.current?.engine;
    if (running) engine?.setPlaybackRate(revRate(kmh, throttle, boosting));
  }, [boosting, kmh, running, throttle]);

  useEffect(() => {
    const signal = players.current?.signal;
    if (!cue || !signal) return;
    let current = true;
    signal.setPlaybackRate(cue === 4 ? 1.45 : cue === 5 ? 0.64 : cue === 6 ? 1.75 : 1);
    void signal.seekTo(0).then(() => { if (current) signal.play(); }).catch(() => {});
    return () => { current = false; };
  }, [cue]);
}
