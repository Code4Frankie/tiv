import { useEffect, useState } from 'react';
import ReadMore from './ReadMore.jsx';

// Optional download buttons. Set these on Vercel when you have the files (see the Set-up Guide).
const APK = import.meta.env.VITE_ANDROID_APK_URL || '';
const PLAY = import.meta.env.VITE_PLAY_STORE_URL || '';

const isStandalone = () => !!(window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true);
// Browsers inside other apps (WhatsApp, Facebook, Instagram...) cannot add a site to the home screen.
const inAppBrowser = () => /FBAN|FBAV|Instagram|WhatsApp|Line\/|MicroMessenger|Twitter|TikTok|Snapchat|LinkedInApp/i.test(navigator.userAgent || '');
const notSafariOnIos = () => /CriOS|FxiOS|EdgiOS|OPiOS/i.test(navigator.userAgent || '');
function detectPlatform() {
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

export default function InstallApp() {
  const [deferred, setDeferred] = useState(null);   // the browser's own install prompt, when it offers one
  const [installed, setInstalled] = useState(false);
  const [plat, setPlat] = useState('desktop');
  const [note, setNote] = useState('');
  const [inApp, setInApp] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setPlat(detectPlatform());
    setInstalled(isStandalone());
    setInApp(inAppBrowser());
    const before = (e) => { e.preventDefault(); setDeferred(e); };
    const done = () => { setInstalled(true); setDeferred(null); setNote(''); };
    window.addEventListener('beforeinstallprompt', before);
    window.addEventListener('appinstalled', done);
    return () => { window.removeEventListener('beforeinstallprompt', before); window.removeEventListener('appinstalled', done); };
  }, []);

  const install = async () => {
    if (!deferred) return;
    deferred.prompt();
    const choice = await deferred.userChoice;
    setNote(choice.outcome === 'accepted' ? 'Installing. Look for Tiv People on your home screen.' : 'No problem. You can install it any time.');
    setDeferred(null);
  };

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(`${window.location.origin}/#app`); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { setNote(`Copy this address: ${window.location.origin}`); }
  };
  const steps = {
    android: ['Android (Chrome)', 'Tap the \u22EE menu at the top right, then <b>Install app</b> (or <b>Add to Home screen</b>), then <b>Install</b>.'],
    ios: ['iPhone and iPad (Safari)', 'Tap <b>Share</b>, scroll down, tap <b>Add to Home Screen</b>, then <b>Add</b>. Use Safari, not a browser inside WhatsApp or Facebook.'],
    desktop: ['Computer (Chrome or Edge)', 'Click the <b>install</b> icon at the right end of the address bar, then <b>Install</b>.'],
  };
  const order = [plat, ...['android', 'ios', 'desktop'].filter((k) => k !== plat)];

  return (
    <section id="app" className="wrap" aria-labelledby="app-h">
      <div className="app-band">
        <div className="app-copy">
          <p className="eyebrow">Get the app</p>
          <h2 id="app-h">Take Tiv People in your pocket</h2>
          <ReadMore lead text="Install Tiv People on your phone. It opens like a normal app, with its own icon on your home screen, and WASEM is one tap away. There is no App Store version yet, but on iPhone you can add it to your home screen in three taps." />
          <ul className="ticks">
            <li>Opens full screen, like any other app</li>
            <li>Small and light on data: no big download</li>
            <li>Updates itself, so you always have the newest version</li>
            <li>Works on Android, iPhone and computers</li>
          </ul>

          {installed ? (
            <p className="app-note" role="status"><strong>You already have the app.</strong> Open it from your home screen.</p>
          ) : (
            <div className="actions">
              {deferred && <button className="btn primary big" onClick={install}>Install the app</button>}
              {PLAY && <a className="btn big" href={PLAY} target="_blank" rel="noopener noreferrer">Get it on Google Play</a>}
              {APK && <a className="btn big" href={APK} download>Download for Android (APK)</a>}
            </div>
          )}
          {note && <p className="app-note" role="status">{note}</p>}

          {!installed && plat === 'ios' && (
            <div className="ios-guide" role="group" aria-label="Add Tiv People to your iPhone home screen">
              <p className="how-title">Add it to your iPhone in 3 taps</p>
              {inApp && (
                <div className="ios-warn" role="alert">
                  <p><strong>You are inside another app.</strong> Open this page in Safari first.</p>
                  <button type="button" className="btn small" onClick={copyLink}>{copied ? 'Link copied' : 'Copy the link'}</button>
                  <span> then paste it into Safari.</span>
                </div>
              )}
              <ol className="ios-steps">
                <li><span className="ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg></span><span>Tap <b>Share</b> at the bottom (or top) of Safari</span></li>
                <li><span className="ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M12 8v8M8 12h8" /></svg></span><span>Scroll and tap <b>Add to Home Screen</b></span></li>
                <li><span className="ico" aria-hidden="true"><b>3</b></span><span>Tap <b>Add</b>. Tiv People now sits on your home screen</span></li>
              </ol>
              {!inApp && notSafariOnIos() && <p className="small-text">Using Chrome or another browser? Safari is the most reliable for this.</p>}
              <p className="small-text">There is no App Store version yet. This adds the real app to your home screen, and it works the same way.</p>
            </div>
          )}

          {!installed && (
            <div className="how">
              <p className="how-title">{deferred ? 'Prefer to do it yourself?' : 'How to install'}</p>
              {order.map((k, i) => (
                <details key={k} open={i === 0 && !deferred}>
                  <summary>{steps[k][0]}</summary>
                  <p dangerouslySetInnerHTML={{ __html: steps[k][1] }} />
                </details>
              ))}
              {APK && <p className="small-text">For the Android file, your phone may ask you to allow installs from this website. That is normal for apps outside Google Play.</p>}
            </div>
          )}
        </div>

        <div className="phone" aria-hidden="true">
          <div className="phone-screen">
            <div className="ph-top"><img src="/logo-icon.png" alt="" width="26" height="26" /><span>Tiv People</span></div>
            <div className="ph-msg me">How do I say welcome?</div>
            <div className="ph-msg bot"><b>WASEM</b><br />M sugh u za van = Welcome</div>
            <div className="ph-bar">Ask WASEM</div>
          </div>
        </div>
      </div>
    </section>
  );
}
