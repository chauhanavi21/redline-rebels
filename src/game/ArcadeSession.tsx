import { createContext, useContext, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { useCareer } from './useCareer';

const Session = createContext<(ReturnType<typeof useCareer> & {
  sound: boolean;
  toggleSound: () => void;
}) | null>(null);

export function ArcadeSession({ children }: PropsWithChildren) {
  const career = useCareer();
  const [sound, setSound] = useState(false);
  return (
    <Session.Provider value={{ ...career, sound, toggleSound: () => setSound((enabled) => !enabled) }}>
      {children}
    </Session.Provider>
  );
}

export function useArcadeSession() {
  const session = useContext(Session);
  if (!session) throw new Error('Arcade screens require an ArcadeSession.');
  return session;
}
