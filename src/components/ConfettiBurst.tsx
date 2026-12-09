import { useMemo, type CSSProperties } from 'react';

interface ConfettiBurstProps {
  /** Change this value to trigger a new burst (0 = none) */
  burstId: number;
  intensity?: 'normal' | 'mega';
}

const COLORS = [
  '#22d3ee',
  '#f472b6',
  '#facc15',
  '#34d399',
  '#fb923c',
  '#a78bfa',
  '#ffffff',
];

/**
 * Lightweight, pointer-events-none confetti explosion for celebratory feedback.
 */
export function ConfettiBurst({
  burstId,
  intensity = 'normal',
}: ConfettiBurstProps) {
  const pieces = useMemo(() => {
    if (burstId === 0) return [];
    const count = intensity === 'mega' ? 42 : 24;
    return Array.from({ length: count }).map((_, i) => {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const dist =
        (intensity === 'mega' ? 140 : 95) + Math.random() * (intensity === 'mega' ? 200 : 140);
      const tx = `${Math.round(Math.cos(angle) * dist)}px`;
      const ty = `${Math.round(Math.sin(angle) * dist - 40)}px`;
      const rot = `${Math.round((Math.random() - 0.5) * 720)}deg`;
      const color = COLORS[i % COLORS.length];
      const width = intensity === 'mega' ? 10 + (i % 6) : 8 + (i % 5);
      const height = 6 + (i % 4);
      const isCircle = i % 5 === 0;
      return { id: `${burstId}-${i}`, tx, ty, rot, color, width, height, isCircle };
    });
  }, [burstId, intensity]);

  if (burstId === 0 || pieces.length === 0) return null;

  return (
    <div
      key={burstId}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
    >
      {pieces.map((p) => (
        <span
          key={p.id}
          className="animate-confetti absolute block"
          style={
            {
              width: `${p.width}px`,
              height: `${p.isCircle ? p.width : p.height}px`,
              borderRadius: p.isCircle ? '9999px' : '2px',
              backgroundColor: p.color,
              boxShadow: `0 0 8px ${p.color}`,
              '--tx': p.tx,
              '--ty': p.ty,
              '--rot': p.rot,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
