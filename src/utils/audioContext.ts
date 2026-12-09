/**
 * Shared singleton AudioContext for Web Audio API playback (SFX) and mic analysis.
 * Sharing a single AudioContext prevents iOS WebKit / AVAudioSession conflicts
 * where opening multiple AudioContexts causes one to become suspended/interrupted.
 */

let sharedAudioContext: AudioContext | null = null;
let stateListenerAttached = false;

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext ||
    null
  );
}

/**
 * Returns the shared AudioContext (creating it lazily if needed) and attempts
 * to resume it if suspended or interrupted.
 * Call this synchronously inside a user gesture handler (click/tap) on iOS.
 */
export function getSharedAudioContext(): AudioContext | null {
  const Ctor = getAudioContextCtor();
  if (!Ctor) return null;

  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    sharedAudioContext = new Ctor();
    stateListenerAttached = false;
  }

  if (!stateListenerAttached) {
    stateListenerAttached = true;
    sharedAudioContext.addEventListener('statechange', () => {
      const ctx = sharedAudioContext;
      if (!ctx) return;
      const state = ctx.state as string;
      if (state === 'interrupted') {
        void ctx.resume().catch(() => {});
      }
    });
  }

  const state = sharedAudioContext.state as string;
  if (state === 'suspended' || state === 'interrupted') {
    void sharedAudioContext.resume().catch(() => {});
  }

  return sharedAudioContext;
}

/**
 * Synchronously unlocks and resumes the shared AudioContext within a user gesture.
 */
export function unlockSharedAudioContext(): AudioContext | null {
  return getSharedAudioContext();
}
