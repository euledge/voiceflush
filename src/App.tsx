import { useCallback, useMemo, useState } from 'react';
import type { GameSessionResult, PlayableModeId } from './engine/types';
import {
  loadSaveData,
  writeSaveData,
  type VoiceFlashSaveData,
} from './utils/storage';
import { FuriganaContext } from './components/Ruby';
import { TopScreen } from './components/TopScreen';
import { FlashAnzanGame } from './components/FlashAnzanGame';
import { PrefectureFlashGame } from './components/PrefectureFlashGame';
import { ResultScreen } from './components/ResultScreen';

type AppView =
  | { screen: 'top' }
  | { screen: 'play'; modeId: PlayableModeId; sessionKey: number }
  | { screen: 'result'; result: GameSessionResult };

export default function App() {
  const [view, setView] = useState<AppView>({ screen: 'top' });
  const [saveData, setSaveData] = useState<VoiceFlashSaveData>(() =>
    loadSaveData()
  );

  const toggleFurigana = useCallback(() => {
    setSaveData((prev) => {
      const next = { ...prev, furiganaEnabled: !prev.furiganaEnabled };
      writeSaveData(next);
      return next;
    });
  }, []);

  const furiganaValue = useMemo(
    () => ({
      furiganaEnabled: saveData.furiganaEnabled,
      toggleFurigana,
    }),
    [saveData.furiganaEnabled, toggleFurigana]
  );

  const handleSelectMode = (modeId: PlayableModeId) => {
    setView({ screen: 'play', modeId, sessionKey: Date.now() });
  };

  const handleFinish = (result: GameSessionResult) => {
    setSaveData(loadSaveData());
    setView({ screen: 'result', result });
  };

  const handleRetry = () => {
    if (view.screen === 'result') {
      setView({
        screen: 'play',
        modeId: view.result.modeId,
        sessionKey: Date.now(),
      });
    }
  };

  const handleBackToTop = () => {
    setSaveData(loadSaveData());
    setView({ screen: 'top' });
  };

  return (
    <FuriganaContext.Provider value={furiganaValue}>
      {view.screen === 'top' && (
        <TopScreen saveData={saveData} onSelectMode={handleSelectMode} />
      )}
      {view.screen === 'result' && (
        <ResultScreen
          result={view.result}
          saveData={saveData}
          onRetry={handleRetry}
          onBackToTop={handleBackToTop}
        />
      )}
      {view.screen === 'play' && view.modeId === 'flash-anzan' && (
        <FlashAnzanGame
          key={view.sessionKey}
          onBack={handleBackToTop}
          onFinish={handleFinish}
        />
      )}
      {view.screen === 'play' && view.modeId === 'prefecture-flash' && (
        <PrefectureFlashGame
          key={view.sessionKey}
          onBack={handleBackToTop}
          onFinish={handleFinish}
        />
      )}
    </FuriganaContext.Provider>
  );
}
