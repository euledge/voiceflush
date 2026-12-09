import type { FeedbackPopupData } from '../engine/types';

interface FeedbackPopupProps {
  popup: FeedbackPopupData | null;
}

export function FeedbackPopup({ popup }: FeedbackPopupProps) {
  if (!popup) return null;

  const styles = {
    correct:
      'from-emerald-400 via-cyan-300 to-lime-300 border-emerald-200/70 shadow-[0_0_45px_rgba(52,211,153,0.65)]',
    combo:
      'from-yellow-300 via-fuchsia-400 to-cyan-300 border-yellow-200/80 shadow-[0_0_55px_rgba(232,121,249,0.75)]',
    wrong:
      'from-rose-500 via-orange-400 to-rose-400 border-rose-200/60 shadow-[0_0_40px_rgba(244,63,94,0.55)]',
  }[popup.variant];

  return (
    <div
      key={popup.id}
      className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4"
    >
      <div
        className={`animate-pop-in rounded-3xl border-2 bg-gradient-to-r px-7 py-3.5 text-center ${styles}`}
      >
        {popup.badgeText && (
          <div className="mb-1 inline-block rounded-full bg-slate-950/85 px-3 py-0.5 text-xs font-black text-yellow-300">
            {popup.badgeText}
          </div>
        )}
        <div className="font-display text-2xl sm:text-4xl font-black tracking-wide text-slate-950 drop-shadow-[0_2px_0_rgba(255,255,255,0.65)]">
          {popup.headline}
        </div>
        {popup.subtext && (
          <div className="mt-0.5 text-sm sm:text-base font-extrabold text-slate-900/90">
            {popup.subtext}
          </div>
        )}
      </div>
    </div>
  );
}
