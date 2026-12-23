import {useState} from 'react';
import {COACH_NAME, COACH_PORTRAIT_URL, COACH_ROLE, type CoachMood} from '../game/coach';

interface CoachCardProps {
  text: string;
  mood?: CoachMood;
  compact?: boolean;
  label?: string;
  className?: string;
}

const MOOD_ACCENT: Record<CoachMood, string> = {
  encourage: '#F59E0B',
  tactic: '#38BDF8',
  warn: '#EF4444',
  hype: '#22C55E',
};

const MOOD_LABEL: Record<CoachMood, string> = {
  encourage: 'Corner Encouragement',
  tactic: 'Fight Strategy',
  warn: 'Heads Up',
  hype: 'Big Moment',
};

export function CoachCard({
  text,
  mood = 'encourage',
  compact = false,
  label,
  className = '',
}: CoachCardProps) {
  const [imgErr, setImgErr] = useState(false);
  const accent = MOOD_ACCENT[mood];

  if (compact) {
    return (
      <div
        className={`w-full max-w-full min-w-0 shrink-0 overflow-visible border-y border-white/15 bg-[#121621]/95 px-2.5 py-1 text-left sm:px-4 sm:py-1.5 ${className}`}
      >
        <div className="mx-auto flex w-full max-w-6xl min-w-0 items-start gap-2 sm:items-center sm:gap-2.5">
          <div
            className="h-6 w-6 shrink-0 overflow-hidden border border-white/60 bg-[#1E2433] sm:h-8 sm:w-8"
            style={{borderColor: accent}}
          >
            {!imgErr ? (
              <img
                src={COACH_PORTRAIT_URL}
                alt="Coach Mac corner advice"
                referrerPolicy="no-referrer"
                onError={() => setImgErr(true)}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-[9px] font-black text-white sm:text-[10px]">
                CM
              </span>
            )}
          </div>
          <p className="min-w-0 max-w-full flex-1 whitespace-normal break-words text-[clamp(10.5px,2.6vw,13px)] font-medium leading-snug text-white/95">
            <span className="mr-1.5 font-bold" style={{color: accent}}>
              {COACH_NAME}:
            </span>
            {text}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full max-w-full min-w-0 overflow-visible border-2 border-[#10131A] bg-white p-2.5 manga-shadow-sm sm:p-3.5 ${className}`}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3.5">
        <div className="flex items-center gap-2.5 sm:block sm:shrink-0">
          <div className="h-10 w-10 shrink-0 overflow-hidden border-2 border-[#10131A] bg-[#14171F] sm:h-14 sm:w-14">
            {!imgErr ? (
              <img
                src={COACH_PORTRAIT_URL}
                alt="Coach Mac veteran boxing trainer portrait"
                referrerPolicy="no-referrer"
                onError={() => setImgErr(true)}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center font-display text-base font-black text-[#F59E0B] sm:text-xl">
                CM
              </span>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] font-bold sm:hidden">
            <span className="text-[#10131A]">{COACH_NAME}</span>
            <span aria-hidden="true" className="text-[#525866]">·</span>
            <span className="text-[#525866]">{COACH_ROLE}</span>
            <span aria-hidden="true" className="text-[#525866]">·</span>
            <span className="break-words" style={{color: accent}}>
              {label ?? MOOD_LABEL[mood]}
            </span>
          </div>
        </div>
        <div className="min-w-0 max-w-full flex-1">
          <div className="hidden flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold sm:flex">
            <span className="text-[#10131A]">{COACH_NAME}</span>
            <span aria-hidden="true" className="text-[#525866]">·</span>
            <span className="text-[#525866]">{COACH_ROLE}</span>
            <span aria-hidden="true" className="text-[#525866]">·</span>
            <span className="break-words" style={{color: accent}}>
              {label ?? MOOD_LABEL[mood]}
            </span>
          </div>
          <p className="w-full max-w-full whitespace-normal break-words text-[clamp(12px,2.9vw,14px)] leading-snug text-[#232836] sm:mt-1">
            &ldquo;{text}&rdquo;
          </p>
        </div>
      </div>
    </div>
  );
}
