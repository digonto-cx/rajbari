import { useRef, useState } from 'react';

interface TouchJoystickProps {
  onMove: (x: number, y: number) => void;
}

const MAX_RADIUS = 38;

export function TouchJoystick({ onMove }: TouchJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    // Send normalized joystick vector (-1..1). Note: screen up is negative Y.
    onMove(dx / MAX_RADIUS, dy / MAX_RADIUS);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setActive(true);
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== e.pointerId) return;
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== e.pointerId) return;
    resetStick();
  };

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="হাঁটার জয়স্টিক"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative w-[104px] h-[104px] rounded-full border touch-none flex items-center justify-center transition-colors shadow-[0_8px_24px_rgba(0,0,0,0.42)] ${
        active
          ? 'bg-[#0b1322]/[0.72] border-[#cfe2ff]/65'
          : 'bg-[#0b1322]/[0.48] border-[#cfe2ff]/32'
      }`}
    >
      {/* Inner subtle guide ring */}
      <span className="absolute inset-4 rounded-full border border-[#cfe2ff]/14 pointer-events-none" />

      {/* Minimal directional chevrons */}
      <span className="absolute top-2.5 w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[5px] border-b-[#dceaff]/50 pointer-events-none" />
      <span className="absolute bottom-2.5 w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[5px] border-t-[#dceaff]/50 pointer-events-none" />
      <span className="absolute left-2.5 w-0 h-0 border-t-[4px] border-t-transparent border-b-[4px] border-b-transparent border-r-[5px] border-r-[#dceaff]/50 pointer-events-none" />
      <span className="absolute right-2.5 w-0 h-0 border-t-[4px] border-t-transparent border-b-[4px] border-b-transparent border-l-[5px] border-l-[#dceaff]/50 pointer-events-none" />

      {/* Sleek draggable thumb knob */}
      <div
        className={`w-11 h-11 rounded-full border pointer-events-none will-change-transform transition-colors ${
          active
            ? 'border-[#ffe4b5]/95 bg-[#d9a857]/[0.88] shadow-[0_0_18px_rgba(242,199,115,0.45)]'
            : 'border-[#dceaff]/75 bg-[#9ec1ef]/[0.52] shadow-[0_4px_14px_rgba(0,0,0,0.45)]'
        }`}
        style={{
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
      />
    </div>
  );
}
