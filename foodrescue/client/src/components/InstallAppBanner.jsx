import { useState, useEffect } from 'react';
import { Download, Smartphone, Share, X } from 'lucide-react';

export default function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isIosHint, setIsIosHint] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('foodrescue_install_dismissed') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    if (isStandalone) return;

    const ua = window.navigator.userAgent || '';
    const isIos = /iphone|ipad|ipod/i.test(ua) && !window.MSStream;
    if (isIos) {
      setIsIosHint(true);
    }

    function handleBeforeInstall(e) {
      e.preventDefault();
      setDeferredPrompt(e);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  function handleDismiss() {
    setDismissed(true);
    try {
      sessionStorage.setItem('foodrescue_install_dismissed', '1');
    } catch {
      // ignore storage failure
    }
  }

  async function handleInstallClick() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  }

  if (dismissed || (!deferredPrompt && !isIosHint)) {
    return null;
  }

  return (
    <div className="bg-brand-900 text-white border-b border-brand-800 px-4 py-2.5 text-xs">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center shrink-0">
            <Smartphone size={15} />
          </div>
          {deferredPrompt ? (
            <span>
              <strong>Install FoodRescue App</strong> for instant access to live drops & ride tracking!
            </span>
          ) : (
            <span className="flex items-center gap-1 flex-wrap">
              <strong>Add FoodRescue to Home Screen:</strong> tap <Share size={12} className="inline" /> then <strong>"Add to Home Screen"</strong>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {deferredPrompt && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-gray-950 font-bold inline-flex items-center gap-1 transition-colors"
            >
              <Download size={13} /> Install App
            </button>
          )}
          <button
            type="button"
            onClick={handleDismiss}
            className="text-brand-200 hover:text-white p-1"
            aria-label="Dismiss install banner"
          >
            <X size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
