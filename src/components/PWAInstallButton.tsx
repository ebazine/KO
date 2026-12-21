import {Download, X} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="touch-btn inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap shrink-0 border-2 border-[#10131A] bg-[#F59E0B] px-3.5 py-1.5 text-xs font-bold text-[#10131A] manga-shadow-sm transition-transform hover:-translate-y-0.5 active:translate-y-0"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="touch-btn inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap shrink-0 border-2 border-[#10131A] bg-white px-3 py-1.5 text-xs font-semibold text-[#10131A] hover:bg-[#F4F1EA]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Install
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-sm border-2 border-[#10131A] bg-[#F4F1EA] p-6 manga-shadow">
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-display text-3xl font-black tracking-tight text-[#10131A]">
                  Install on iPhone
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="flex h-9 w-9 items-center justify-center border-2 border-[#10131A] bg-white text-[#10131A]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2 text-sm text-[#232836]">
                <li>1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</li>
                <li>2. Scroll down and select <strong>Add to Home Screen</strong>.</li>
                <li>3. Launch <strong>Iron Ink KO</strong> fullscreen anytime.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] border-2 border-[#10131A] bg-[#DC2626] px-4 py-2 text-sm font-bold text-white"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
