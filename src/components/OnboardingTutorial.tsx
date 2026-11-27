import { useState } from 'react';
import {
  CloudSun,
  Compass,
  Hand,
  Navigation,
  X,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';

interface OnboardingTutorialProps {
  t: Translations;
  onClose: () => void;
}

const STEP_VISUALS = [
  { icon: Compass, bg: 'bg-sky-500', border: 'border-sky-700' },
  { icon: CloudSun, bg: 'bg-emerald-500', border: 'border-emerald-700' },
  { icon: Navigation, bg: 'bg-indigo-500', border: 'border-indigo-700' },
  { icon: Hand, bg: 'bg-violet-500', border: 'border-violet-700' },
];

export function OnboardingTutorial({ t, onClose }: OnboardingTutorialProps) {
  const [step, setStep] = useState(0);
  const steps = t.tutorialSteps;
  const current = steps[step];
  const visual = STEP_VISUALS[step % STEP_VISUALS.length];
  const Icon = visual.icon;
  const isLast = step === steps.length - 1;

  return (
    <div className="fixed inset-0 z-[1300] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
      <div className="pop-card w-full max-w-md overflow-hidden rounded-3xl border-2 border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        {/* Top visual banner */}
        <div className="relative flex flex-col items-center justify-center bg-gradient-to-br from-sky-50 via-indigo-50/70 to-emerald-50 px-6 py-8 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3.5 top-3.5 rounded-xl p-1.5 text-slate-400 hover:bg-white/80 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label={t.tutorialSkip}
          >
            <X className="h-4 w-4" />
          </button>

          <div
            className={`pop-card flex h-16 w-16 items-center justify-center rounded-3xl border-2 ${visual.border} ${visual.bg} text-white`}
          >
            <Icon className="h-8 w-8" strokeWidth={2.2} />
          </div>

          <div className="mt-4 flex items-center gap-1.5">
            {steps.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setStep(idx)}
                aria-label={`Step ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${
                  idx === step
                    ? 'w-6 bg-sky-500'
                    : 'w-2 bg-slate-300 dark:bg-slate-600'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-6 text-center">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            {current.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {current.body}
          </p>
          <p className="mt-3 rounded-2xl border border-sky-200/80 bg-sky-50/80 px-3.5 py-2 text-xs font-semibold text-sky-800 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300">
            💡 {current.tip}
          </p>

          <div className="mt-6 flex items-center justify-between gap-2">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="rounded-2xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {t.tutorialBack}
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-2xl px-4 py-2 text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {t.tutorialSkip}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  onClose();
                } else {
                  setStep((s) => s + 1);
                }
              }}
              className="pop-btn rounded-2xl border-2 border-sky-700 bg-sky-500 px-5 py-2 text-xs font-bold text-white hover:bg-sky-400"
            >
              {isLast ? t.tutorialGetStarted : t.tutorialNext}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
