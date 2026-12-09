interface VoiceFrameGlowProps {
  volume: number;
  isSpeaking: boolean;
  accent?: 'cyan' | 'fuchsia' | 'emerald';
}

/**
 * Reactive glowing viewport frame that lights up when the player speaks.
 */
export function VoiceFrameGlow({
  volume,
  isSpeaking,
  accent = 'fuchsia',
}: VoiceFrameGlowProps) {
  const intensity = isSpeaking ? Math.min(1, Math.max(0.25, volume / 75)) : 0;

  const colorMap = {
    cyan: `rgba(34, 211, 238, ${intensity * 0.7})`,
    fuchsia: `rgba(232, 121, 249, ${intensity * 0.75})`,
    emerald: `rgba(52, 211, 153, ${intensity * 0.75})`,
  };

  const borderColorMap = {
    cyan: `rgba(34, 211, 238, ${intensity * 0.9})`,
    fuchsia: `rgba(244, 114, 182, ${intensity * 0.9})`,
    emerald: `rgba(52, 211, 153, ${intensity * 0.9})`,
  };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 transition-all duration-100"
      style={{
        boxShadow: isSpeaking
          ? `inset 0 0 ${24 + volume * 0.55}px ${colorMap[accent]}, inset 0 0 6px ${borderColorMap[accent]}`
          : 'inset 0 0 0px transparent',
      }}
    />
  );
}
