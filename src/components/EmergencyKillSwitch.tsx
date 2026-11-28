"use client";

import { useState } from "react";
import {
  Lock,
  Unlock,
  ShieldAlert,
  Loader2,
  ExternalLink,
  X,
} from "lucide-react";
import type { VaultStatusData } from "@/types/vault";
import { explorerTxUrl } from "@/lib/vaultAbi";
import { InfoTooltip } from "@/components/InfoTooltip";
import { toFriendlyContractError } from "@/lib/friendlyErrors";

interface EmergencyKillSwitchProps {
  status?: VaultStatusData;
  freezing: boolean;
  freezeTxHash: string | null;
  freezeError: string | null;
  onToggleFreeze: () => Promise<void>;
}

export function EmergencyKillSwitch({
  status,
  freezing,
  freezeTxHash,
  freezeError,
  onToggleFreeze,
}: EmergencyKillSwitchProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const hasStatus = Boolean(status);
  const isFrozen = status?.frozen ?? false;

  async function handleConfirmFreeze() {
    setConfirmOpen(false);
    await onToggleFreeze();
  }

  return (
    <>
      <section
        className={`rounded-2xl border p-5 transition-colors ${
          isFrozen
            ? "border-red-500/45 bg-gradient-to-b from-red-950/35 to-[#0b0e17]"
            : "border-white/[0.08] bg-gradient-to-b from-[#111525] to-[#0b0e17]"
        }`}
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-500/15 text-red-300">
              {isFrozen ? (
                <Lock className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <div>
              <h2 className="inline-flex items-center gap-2 text-lg font-semibold text-white">
                Emergency Kill Switch
                <InfoTooltip
                  label="Emergency Kill Switch"
                  text="Freezes all AI spending immediately with one signature from your Owner wallet."
                />
              </h2>
              <p className="text-sm text-slate-300">
                Owner-only circuit breaker
              </p>
            </div>
          </div>

          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${
              !hasStatus
                ? "bg-amber-500/10 text-amber-200 ring-amber-500/30"
                : isFrozen
                  ? "bg-red-500/20 text-red-200 ring-red-500/40"
                  : "bg-emerald-500/15 text-emerald-200 ring-emerald-500/35"
            }`}
          >
            {!hasStatus ? "Pending" : isFrozen ? "Frozen" : "Active"}
          </span>
        </div>

        <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
          {!hasStatus
            ? "Connect your deployed contract to use the on-chain Kill Switch with your Owner wallet."
            : isFrozen
              ? "Vault spending is locked on-chain. Every agentPay() call will fail until your Owner wallet unfreezes it."
              : "Stop all AI spending on Avalanche Fuji with one signature from your Owner wallet in Core Wallet."}
        </p>

        <button
          type="button"
          disabled={!hasStatus || freezing}
          onClick={() => {
            if (isFrozen) {
              onToggleFreeze();
            } else {
              setConfirmOpen(true);
            }
          }}
          className={`mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-45 ${
            isFrozen
              ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40 hover:bg-emerald-500/30"
              : "bg-red-600/90 text-white ring-1 ring-red-500/50 hover:bg-red-600"
          }`}
        >
          {freezing ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Waiting for Core Wallet
            </>
          ) : isFrozen ? (
            <>
              <Unlock className="h-3.5 w-3.5" />
              Unfreeze Vault (Owner)
            </>
          ) : (
            <>
              <Lock className="h-3.5 w-3.5" />
              Freeze Vault (Kill Switch)
            </>
          )}
        </button>

        {freezeTxHash && (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
            <span>
              Vault state updated ({isFrozen ? "Frozen" : "Active"}).
            </span>
            <a
              href={explorerTxUrl(freezeTxHash)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold underline"
            >
              Explorer
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        {freezeError && (
          <p className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
            {toFriendlyContractError(freezeError)}
          </p>
        )}
      </section>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="freeze-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-red-500/35 bg-[#0e111b] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/15 text-red-300">
                  <ShieldAlert className="h-5 w-5" />
                </span>
                <div>
                  <h3
                    id="freeze-modal-title"
                    className="text-base font-bold text-white"
                  >
                    Confirm Vault Freeze
                  </h3>
                  <p className="text-xs text-slate-400">
                    On-chain action on Avalanche Fuji
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close confirmation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              Freezing calls <code className="text-red-200">setFrozen(true)</code> on your contract. All AI agent payments, even to allowlisted recipients, will be blocked until you unfreeze it from your Owner wallet.
            </p>

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmFreeze}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500"
              >
                <Lock className="h-3.5 w-3.5" />
                Confirm Freeze in Core Wallet
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
