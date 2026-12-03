import { useRef, useState } from 'react';
import { color } from './theme';

export type TouchControlProps = {
  label: string;
  caption: string;
  primary?: boolean;
  accent?: string;
  setPressed: (pressed: boolean) => void;
};

export default function TouchControl({ label, caption, primary, accent, setPressed }: TouchControlProps) {
  const pointer = useRef<number | null>(null);
  const [active, setActive] = useState(false);

  function release() {
    pointer.current = null;
    setPressed(false);
    setActive(false);
  }

  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(event) => {
        if (pointer.current !== null) return;
        event.preventDefault();
        pointer.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        setPressed(true);
        setActive(true);
      }}
      onLostPointerCapture={(event) => { if (event.pointerId === pointer.current) release(); }}
      style={{
        touchAction: 'none', userSelect: 'none', padding: '0 5px', minWidth: 48, height: 48,
        borderRadius: 6, border: '1px solid ' + (accent ?? '#e6c9ae80'), fontSize: caption.length > 1 ? 10 : 18, fontWeight: 700,
        color: color.text, background: active ? '#d94530' : primary ? '#a83a2bea' : '#211b24e8',
      }}
    >{caption}</button>
  );
}
