/**
 * Browser / platform detection helpers for Safari & iOS WebKit audio/speech quirks.
 */

export function isIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  if (/iP(hone|ad|od)/i.test(ua)) return true;
  // iPadOS 13+ reports Macintosh in UA with touch support
  if (
    navigator.platform === 'MacIntel' &&
    typeof navigator.maxTouchPoints === 'number' &&
    navigator.maxTouchPoints > 1
  ) {
    return true;
  }
  return false;
}

/**
 * True when running on iOS inside a non-Safari browser (Chrome, Firefox, Edge, etc.).
 * Due to Apple's WKWebView restrictions, Web Speech API (webkitSpeechRecognition)
 * is unavailable in third-party iOS browsers and only works in Safari.
 */
export function isIOSNonSafari(): boolean {
  if (!isIOS() || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|GSA/i.test(ua);
}

/**
 * True when running in Safari (both iOS Safari and macOS Safari).
 */
export function isSafari(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (isIOS()) return !isIOSNonSafari();
  const ua = navigator.userAgent;
  return /^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(ua);
}
