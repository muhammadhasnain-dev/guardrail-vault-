"use client";

import { ArrowLeft, ArrowRight, Check, Sparkles, X } from "lucide-react";

export interface WalkthroughStep {
  title: string;
  body: string;
  target: "console" | "killswitch";
}

export const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    title: "Send a normal payment",
    body: "Click Normal payment (0.05 AVAX) or type a request to Ali. Gemini parses it, and the contract lets it through.",
    target: "console",
  },
  {
    title: "Try breaking the rules",
    body: "Click Too much money or Tricked AI attack. Gemini still asks to pay, and Avalanche blocks it on-chain.",
    target: "console",
  },
  {
    title: "Test the Kill Switch",
    body: "Freeze the vault with your Owner wallet. Once locked, even small payments to Ali get blocked until you unfreeze it.",
    target: "killswitch",
  },
];

interface DemoWalkthroughProps {
  stepIndex: number | null;
  onNext: () => void;
  onPrev: () => void;
  onClose: () => void;
}

export function DemoWalkthrough({
  stepIndex,
  onNext,
  onPrev,
  onClose,
}: DemoWalkthroughProps) {
  if (stepIndex === null) return null;

  const step = WALKTHROUGH_STEPS[stepIndex];
  if (!step) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === WALKTHROUGH_STEPS.length - 1;

  return (
    <aside
      aria-label="Interactive demo guide"
      className="fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-indigo-400/40 bg-[#111629]/95 p-4 shadow-2xl shadow-black/60 backdrop-blur-md sm:bottom-6 sm:right-6"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-200 ring-1 ring-indigo-400/30">
            <Sparkles className="h-3 w-3" />
            Step {stepIndex + 1} of {WALKTHROUGH_STEPS.length}
          </span>

          <div className="flex items-center gap-1">
            {WALKTHROUGH_STEPS.map((s, idx) => (
              <span
                key={s.title}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIndex
                    ? "w-4 bg-indigo-400"
                    : idx < stepIndex
                      ? "w-1.5 bg-indigo-400/50"
                      : "w-1.5 bg-white/15"
                }`}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
          aria-label="Close guide"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <h3 className="text-sm font-bold text-white">{step.title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-slate-300">{step.body}</p>

      <div className="mt-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-medium text-slate-400 transition hover:text-slate-200"
        >
          Skip guide
        </button>

        <div className="flex items-center gap-2">
          {!isFirst && (
            <button
              type="button"
              onClick={onPrev}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
          )}
          <button
            type="button"
            onClick={isLast ? onClose : onNext}
            className="inline-flex items-center gap-1 rounded-xl bg-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-400"
          >
            {isLast ? (
              <>
                Done
                <Check className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
