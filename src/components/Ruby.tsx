import { createContext, useContext } from 'react';

interface FuriganaContextValue {
  furiganaEnabled: boolean;
  toggleFurigana: () => void;
}

export const FuriganaContext = createContext<FuriganaContextValue>({
  furiganaEnabled: true,
  toggleFurigana: () => {},
});

export function useFurigana() {
  return useContext(FuriganaContext);
}

interface RubyProps {
  /** Base kanji text */
  text: string;
  /** Hiragana reading shown above when furiganaEnabled is true */
  reading: string;
}

/**
 * Renders furigana (<ruby>) when kid-friendly furigana mode is enabled.
 */
export function Ruby({ text, reading }: RubyProps) {
  const { furiganaEnabled } = useFurigana();
  if (!furiganaEnabled) return <>{text}</>;
  return (
    <ruby className="ruby-align-center">
      {text}
      <rp>(</rp>
      <rt className="text-[0.55em] font-bold opacity-85 select-none">{reading}</rt>
      <rp>)</rp>
    </ruby>
  );
}
