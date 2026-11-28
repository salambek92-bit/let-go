// Native bridge for the iOS app (Capacitor). On the web every call is a safe no-op.
// Ads: one interstitial after every 3rd game over, shown only on the game-over screen.
import ADS from './ads-config.js';

const Cap = window.Capacitor;
export const isNative = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
const P = (name) => (isNative && Cap.Plugins && Cap.Plugins[name]) || null;
export const PUBLIC_URL = 'https://salambek92-bit.github.io/let-go/';

function log(msg, extra) {
  try {
    if (extra !== undefined) console.log('[SwingRage ads]', msg, extra);
    else console.log('[SwingRage ads]', msg);
  } catch (_) {}
}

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
  if (!isNative) { log('not native — ads off'); return; }
  try { P('StatusBar')?.setStyle({ style: 'DARK' }); P('StatusBar')?.hide(); } catch (_) {}
  try { setTimeout(() => P('SplashScreen')?.hide({ fadeOutDuration: 250 }), 150); } catch (_) {}
  log('boot', { hasAdMob: !!P('AdMob'), testMode: ADS.testMode, everyNth: ADS.everyNthGameOver || 3 });
  initAds();
}

// ---------- ads ----------
let adsReady = false, loaded = false, loading = false, showing = false;
let gamesOver = 0, pending = false, pendingSince = 0, initStarted = false;
const WAIT_FOR_FILL_MS = 5000;

async function initAds() {
  const ad = P('AdMob');
  if (!ad) { log('AdMob plugin missing — cannot show ads'); return; }
  if (initStarted && !adsReady) return;
  initStarted = true;
  try {
    // 1) Google UMP consent (GDPR — required in Norway/EEA)
    let info = await ad.requestConsentInfo();
    log('consent', { status: info?.status, form: info?.isConsentFormAvailable, canRequestAds: info?.canRequestAds, privacy: info?.privacyOptionsRequirementStatus });
    if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') {
      info = await ad.showConsentForm();
      log('consent after form', { status: info?.status, canRequestAds: info?.canRequestAds });
    }
    // 2) Apple ATT (if UMP did not already show it)
    try {
      const t = await ad.trackingAuthorizationStatus();
      log('ATT', t);
      if (t && t.status === 'notDetermined') {
        await ad.requestTrackingAuthorization();
        log('ATT after prompt', await ad.trackingAuthorizationStatus());
      }
    } catch (e) { log('ATT error', String(e && e.message || e)); }

    if (info && info.canRequestAds === false) {
      // Do not request ads — policy. Typical in the EEA if the GDPR message is unpublished,
      // or before the AdMob app is approved. Retry later in case status changes.
      log('canRequestAds=false — not requesting ads. If this is Norway/EEA, publish a GDPR message in AdMob → Privacy & messaging, and wait for the AdMob app to be approved.');
      initStarted = false;
      setTimeout(initAds, 30000);
      return;
    }
    await ad.initialize({});
    adsReady = true;
    log('initialized', { testMode: ADS.testMode, unit: ADS.interstitialUnitId });
    ad.addListener('interstitialAdLoaded', () => { loaded = true; loading = false; log('interstitial loaded'); });
    ad.addListener('interstitialAdFailedToLoad', (err) => {
      loaded = false; loading = false;
      log('interstitial failed to load (no fill, account under review, or bad unit)', err || '');
      setTimeout(load, 30000);
    });
    preload();
  } catch (e) {
    initStarted = false;
    log('initAds error', String(e && e.message || e));
    setTimeout(initAds, 15000);
  }
}
function load() {
  const ad = P('AdMob');
  if (!ad || !adsReady || loaded || loading) return;
  loading = true;
  log('prepareInterstitial', { unit: ADS.interstitialUnitId, isTesting: !!ADS.testMode });
  ad.prepareInterstitial({ adId: ADS.interstitialUnitId, isTesting: !!ADS.testMode })
    .then(() => { loaded = true; loading = false; log('prepareInterstitial ok'); })
    .catch((e) => {
      loading = false;
      log('prepareInterstitial failed', String(e && e.message || e));
      setTimeout(load, 30000);
    });
}
function preload() { load(); }

// Call once per game over. Marks an ad as due every Nth game.
export function noteGameOver() {
  gamesOver++;
  const nth = ADS.everyNthGameOver || 3;
  if (gamesOver % nth === 0) {
    pending = true;
    pendingSince = Date.now();
    log('ad due after game over', { gamesOver, nth });
  }
  if (pending) preload();
}
export function adDue() { return isNative && adsReady && pending && loaded && !showing; }
export function isShowingAd() { return showing; }
// Block retry for a few seconds while a due ad is still loading, so a slow fill is not skipped.
export function isWaitingForDueAd() {
  if (!isNative || !pending || showing) return false;
  if (loaded && adsReady) return true; // about to show
  if (!adsReady) return false; // cannot request ads — do not trap the player
  return (Date.now() - pendingSince) < WAIT_FOR_FILL_MS;
}
export function showDueAd() {
  const ad = P('AdMob');
  if (!adDue() || !ad) return Promise.resolve(false);
  showing = true; pending = false; loaded = false;
  log('showInterstitial');
  return new Promise((done) => {
    let finished = false; const hs = [];
    const end = (why) => {
      if (finished) return; finished = true; showing = false;
      log('interstitial closed', why || 'dismissed');
      hs.forEach((h) => h && h.remove && h.remove());
      setTimeout(preload, 500);
      done(true);
    };
    Promise.resolve(ad.addListener('interstitialAdDismissed', () => end('dismissed'))).then((h) => hs.push(h));
    Promise.resolve(ad.addListener('interstitialAdFailedToShow', (err) => { log('interstitial failed to show', err || ''); end('failed-to-show'); })).then((h) => hs.push(h));
    ad.showInterstitial().catch((e) => { log('showInterstitial threw', String(e && e.message || e)); end('threw'); });
    setTimeout(() => end('timeout'), 120000);
  });
}
