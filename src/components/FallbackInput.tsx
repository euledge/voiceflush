import { useState, type FormEvent } from 'react';
import { Keyboard, Send, ChevronDown, ChevronUp } from 'lucide-react';

interface FallbackInputProps {
  placeholder: string;
  disabled?: boolean;
  quickChoices?: string[];
  onSubmitAnswer: (value: string) => void;
  inputMode?: 'text' | 'numeric';
}

/**
 * Corner fallback & debug input panel for environments without mic/Speech API
 * or when recognition fails.
 */
export function FallbackInput({
  placeholder,
  disabled = false,
  quickChoices,
  onSubmitAnswer,
  inputMode = 'text',
}: FallbackInputProps) {
  const [open, setOpen] = useState(true);
  const [text, setText] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSubmitAnswer(trimmed);
    setText('');
  };

  return (
    <div className="fixed bottom-4 right-4 z-30 w-72 sm:w-80">
      <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-950/90 shadow-2xl backdrop-blur-lg">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center justify-between px-3.5 py-2 text-xs font-bold text-slate-300 hover:bg-white/5 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <Keyboard className="h-3.5 w-3.5 text-cyan-400" />
            代替入力 / デバッグ入力
          </span>
          {open ? (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {open && (
          <div className="border-t border-white/10 p-3 space-y-2.5">
            <form onSubmit={handleSubmit} className="flex gap-1.5">
              <input
                type="text"
                inputMode={inputMode}
                value={text}
                disabled={disabled}
                onChange={(e) => setText(e.target.value)}
                placeholder={placeholder}
                className="flex-1 rounded-xl border border-white/15 bg-slate-900 px-3 py-1.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-40"
              />
              <button
                type="submit"
                disabled={disabled || !text.trim()}
                className="flex items-center justify-center rounded-xl bg-cyan-500 px-3 py-1.5 text-slate-950 font-black hover:bg-cyan-400 disabled:opacity-40 cursor-pointer transition-colors"
                aria-label="回答を送信"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>

            {quickChoices && quickChoices.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {quickChoices.map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    disabled={disabled}
                    onClick={() => onSubmitAnswer(choice)}
                    className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-bold text-slate-200 hover:border-fuchsia-400 hover:bg-fuchsia-500/20 disabled:opacity-40 cursor-pointer transition-colors"
                  >
                    {choice}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
