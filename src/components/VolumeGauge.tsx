import { Mic, MicOff, Volume2 } from 'lucide-react';

interface VolumeGaugeProps {
  volume: number;
  decibels: number;
  isSpeaking: boolean;
  isActive: boolean;
  compact?: boolean;
  peakVolume?: number;
}

const SEGMENTS = 16;

export function VolumeGauge({
  volume,
  decibels,
  isSpeaking,
  isActive,
  compact = false,
  peakVolume,
}: VolumeGaugeProps) {
  const activeCount = Math.round((volume / 100) * SEGMENTS);

  const getSegmentColor = (idx: number) => {
    const ratio = (idx + 1) / SEGMENTS;
    if (ratio <= 0.5) return 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.7)]';
    if (ratio <= 0.8) return 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.75)]';
    return 'bg-fuchsia-500 shadow-[0_0_12px_rgba(217,70,239,0.85)]';
  };

  if (compact) {
    return (
      <div className="flex items-center gap-2.5 rounded-full border border-white/15 bg-slate-900/80 px-3.5 py-1.5 backdrop-blur-md">
        <div
          className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
            isActive
              ? isSpeaking
                ? 'bg-fuchsia-500 text-white shadow-[0_0_14px_rgba(217,70,239,0.9)]'
                : 'bg-cyan-500/20 text-cyan-300'
              : 'bg-slate-800 text-slate-400'
          }`}
        >
          {isActive ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
        </div>
        <div className="flex items-end gap-1 h-5">
          {Array.from({ length: 12 }).map((_, i) => {
            const lit = isActive && i < Math.round((volume / 100) * 12);
            const h = 40 + ((i + 1) / 12) * 60;
            return (
              <div
                key={i}
                style={{ height: `${h}%` }}
                className={`w-1.5 rounded-full transition-all duration-75 ${
                  lit ? getSegmentColor(Math.round((i / 12) * SEGMENTS)) : 'bg-white/10'
                }`}
              />
            );
          })}
        </div>
        <span className="font-num w-12 text-right text-xs font-bold text-slate-300">
          {isActive ? `${decibels}dB` : 'OFF'}
        </span>
      </div>
    );
  }

  return (
    <div className="w-full space-y-2.5">
      <div className="flex items-center justify-between text-xs font-bold tracking-wider">
        <div className="flex items-center gap-2">
          <Volume2
            className={`h-4 w-4 ${
              isSpeaking ? 'text-fuchsia-400 animate-pulse' : 'text-cyan-300'
            }`}
          />
          <span className="text-slate-200 uppercase">声量ゲージ (VOICE METER)</span>
          {isSpeaking && (
            <span className="rounded-full bg-fuchsia-500/90 px-2 py-0.5 text-[10px] font-black text-white shadow-[0_0_12px_rgba(217,70,239,0.8)]">
              SHOUT!
            </span>
          )}
        </div>
        <div className="font-num flex items-center gap-3 text-slate-300">
          {typeof peakVolume === 'number' && peakVolume > 0 && (
            <span className="text-amber-300">PEAK {peakVolume}%</span>
          )}
          <span className="text-cyan-300">
            {isActive ? `${decibels} dB` : '-- dB'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-16 gap-1.5 rounded-xl border border-white/10 bg-slate-950/80 p-2.5">
        {Array.from({ length: SEGMENTS }).map((_, i) => {
          const lit = isActive && i < activeCount;
          return (
            <div
              key={i}
              className={`h-6 rounded-md transition-all duration-75 ${
                lit ? getSegmentColor(i) : 'bg-white/8'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}
