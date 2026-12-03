import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { Career, equipBike, newCareer, readCareer, settleCareer, Statement } from './career';
import type { RaceStatus } from './race';

const saveKey = 'redline-rebels/career-v1';

type Session = { career: Career; ready: boolean; statement: Statement | null };
type Action =
  | { type: 'loaded'; career: Career | null }
  | { type: 'equip'; model: number }
  | { type: 'settle'; status: RaceStatus }
  | { type: 'new' };

function reducer(session: Session, action: Action): Session {
  switch (action.type) {
    case 'loaded':
      return { ...session, ready: true, career: action.career ?? session.career };
    case 'equip': {
      const career = equipBike(session.career, action.model);
      return career === session.career ? session : { ...session, career };
    }
    case 'settle': {
      const settled = settleCareer(session.career, action.status);
      return settled ? { ...session, ...settled } : session;
    }
    case 'new':
      return { ...session, career: newCareer(), statement: null };
  }
}

export function useCareer() {
  const [session, dispatch] = useReducer(reducer, undefined, () => ({
    career: newCareer(),
    ready: false,
    statement: null,
  }));
  const writes = useRef(Promise.resolve());
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      let career: Career | null = null;
      try {
        const saved = await AsyncStorage.getItem(saveKey);
        if (saved) career = readCareer(saved);
      } catch {
        if (active) setSaveFailed(true);
      }
      if (active) dispatch({ type: 'loaded', career });
    }
    void load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!session.ready) return;
    let active = true;
    const serialized = JSON.stringify(session.career);
    writes.current = writes.current.then(() => AsyncStorage.setItem(saveKey, serialized)).then(
      () => { if (active) setSaveFailed(false); },
      () => { if (active) setSaveFailed(true); },
    );
    return () => { active = false; };
  }, [session.career, session.ready]);

  const finish = useCallback((status: RaceStatus) => dispatch({ type: 'settle', status }), []);

  return {
    ...session,
    saveFailed,
    finish,
    buyOrEquip: (model: number) => dispatch({ type: 'equip', model }),
    restart: () => dispatch({ type: 'new' }),
  };
}
