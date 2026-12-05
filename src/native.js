// Native bridge for the iOS app (Capacitor). On the web every call is a safe no-op.
const Cap = window.Capacitor;
export const isNative = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
const P = (name) => (isNative && Cap.Plugins && Cap.Plugins[name]) || null;
export const PUBLIC_URL = 'https://salambek92-bit.github.io/let-go/';

// ---------- haptics ----------
export function haptic(kind) {
  const h = P('Haptics');
  try {
    if (h) {
      if (kind === 'grab') h.impact({ style: 'LIGHT' });
      else if (kind === 'release') h.selectionChanged ? h.selectionChanged() : h.impact({ style: 'LIGHT' });
      else if (kind === 'snap') h.impact({ style: 'MEDIUM' });
      else if (kind === 'dead') h.notification({ type: 'ERROR' });
      else if (kind === 'best') h.notification({ type: 'SUCCESS' });
    } else if (kind === 'dead' && navigator.vibrate) navigator.vibrate(60);
  } catch (_) {}
}

// ---------- share (native share sheet only) ----------
export async function nativeShare(text, blob) {
  const s = P('Share'); if (!s) return false;
  try {
    let files;
    const fs = P('Filesystem');
    if (blob && fs) {
      const data = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });
      const w = await fs.writeFile({ path: 'swing-rage.png', data, directory: 'CACHE' });
      files = [w.uri];
    }
    await s.share(files ? { text, files } : { text, url: PUBLIC_URL });
  } catch (_) {}
  return true;
}

// ---------- startup: status bar, splash ----------
export function boot() {
  if (!isNative) return;
  try { P('StatusBar')?.setStyle({ style: 'DARK' }); P('StatusBar')?.hide(); } catch (_) {}
  try { setTimeout(() => P('SplashScreen')?.hide({ fadeOutDuration: 250 }), 150); } catch (_) {}
}
