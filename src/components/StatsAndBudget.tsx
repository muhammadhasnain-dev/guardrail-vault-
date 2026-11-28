"use client";

import { Wallet, CheckCircle2, ShieldAlert } from "lucide-react";
import type { VaultStatusData } from "@/types/vault";
import { formatAvax } from "@/lib/format";
import { InfoTooltip } from "@/components/InfoTooltip";

interface StatsAndBudgetProps {
  status?: VaultStatusData;
  blockedCount: number;
  loading: boolean;
}

export function StatsAndBudget({
  status,
  blockedCount,
  loading,
}: StatsAndBudgetProps) {
  const hasChainData = Boolean(status);

  const balanceNum = hasChainData ? Number(status!.balanceAvax) : 0;
  const isLowBalance = hasChainData && Number.isFinite(balanceNum) && balanceNum < 0.1;

  const approvedDisplay = hasChainData
    ? String(status!.totalApprovedPayments)
    : "—";

  const perCapNum = status ? Number(status.perPaymentCapAvax) : 0;
  const dailyLimitNum = status ? Number(status.dailyLimitAvax) : 0;
  const remainingNum = status ? Number(status.remainingTodayAvax) : 0;
  const spentTodayNum = hasChainData
    ? Math.max(0, dailyLimitNum - remainingNum)
    : 0;

  const remainingPct =
    hasChainData && dailyLimitNum > 0
      ? Math.max(0, Math.min(100, Math.round((remainingNum / dailyLimitNum) * 100)))
      : 0;
  const spentPct =
    hasChainData && dailyLimitNum > 0
      ? Math.max(0, Math.min(100, Math.round((spentTodayNum / dailyLimitNum) * 100)))
      : 0;
  const capSharePct =
    hasChainData && dailyLimitNum > 0
      ? Math.max(8, Math.min(100, Math.round((perCapNum / dailyLimitNum) * 100)))
      : 0;

  return (
    <section className="space-y-6">
      {/* Row 1: Three Independent Stat Cards */}
      <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-3 lg:gap-6">
        <div className="flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#0e1220] to-[#0a0d16] p-5 lg:p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="inline-flex min-w-0 items-center gap-2 text-base font-semibold text-slate-200">
                Money in the vault
                <InfoTooltip
                  label="Money in the vault"
                  text="Total AVAX held safely inside the smart contract, separate from your personal wallet."
                />
              </h2>
              <Wallet className="h-5 w-5 shrink-0 text-indigo-300" aria-hidden="true" />
            </div>
            <p className="mt-4 whitespace-nowrap font-mono text-[clamp(1.75rem,2.6vw,3rem)] font-semibold leading-none tracking-tight text-white tabular-nums">
              {hasChainData ? (
                <>
                  {formatAvax(status!.balanceAvax, 2)}
                  <span className="ml-1.5 font-sans text-[0.4em] font-medium text-slate-300">
                    AVAX
                  </span>
                </>
              ) : loading ? (
                "Loading"
              ) : (
                "—"
              )}
            </p>
          </div>
          <div className="mt-2 space-y-2">
            <p className="text-sm text-slate-300">
              {hasChainData
                ? "Held in GuardrailVault on Fuji"
                : "Connect your contract to read live balance"}
            </p>
            {isLowBalance && (
              <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm leading-snug text-amber-200">
                The vault is running low. Top up with Fuji test AVAX from the faucet to run more demos.
              </p>
            )}
          </div>
        </div>

        <div className="flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#0e1220] to-[#0a0d16] p-5 lg:p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="inline-flex min-w-0 items-center gap-2 text-base font-semibold text-slate-200">
                Payments allowed
                <InfoTooltip
                  label="Payments allowed"
                  text="Requests that followed every rule and were paid out by the smart contract."
                />
              </h2>
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
            </div>
            <p className="mt-4 whitespace-nowrap font-mono text-[clamp(1.75rem,2.6vw,3rem)] font-semibold leading-none tracking-tight text-white tabular-nums">
              {approvedDisplay}
            </p>
          </div>
          <p className="mt-2 text-sm text-slate-300">
            {hasChainData
              ? "Approved by the smart contract"
              : "Synced from on-chain counter"}
          </p>
        </div>

        <div className="flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#0e1220] to-[#0a0d16] p-5 lg:p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="inline-flex min-w-0 items-center gap-2 text-base font-semibold text-slate-200">
                Bad payments stopped
                <InfoTooltip
                  label="Bad payments stopped"
                  text="Requests blocked by the smart contract because they broke a limit, recipient, or freeze rule."
                />
              </h2>
              <ShieldAlert className="h-5 w-5 shrink-0 text-red-400" aria-hidden="true" />
            </div>
            <p className="mt-4 whitespace-nowrap font-mono text-[clamp(1.75rem,2.6vw,3rem)] font-semibold leading-none tracking-tight text-white tabular-nums">
              {blockedCount}
            </p>
          </div>
          <p className="mt-2 text-sm text-slate-300">
            {blockedCount === 0
              ? "Try the Tricked AI attack above."
              : "Stopped by the smart contract this session"}
          </p>
        </div>
      </div>

      {/* Row 2: Three Independent Budget Cards */}
      <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-3 lg:gap-6">
        <div className="flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#0e1220] to-[#0a0d16] p-5 lg:p-6">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-200">
                Left to spend today
                <InfoTooltip
                  label="Left to spend today"
                  text="How much more the AI can spend before the 24-hour daily budget resets."
                />
              </span>
              <span className="whitespace-nowrap font-mono text-base font-semibold text-emerald-300 tabular-nums">
                {hasChainData ? `${remainingNum.toFixed(2)} AVAX` : "—"}
              </span>
            </div>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  remainingPct <= 20 ? "bg-amber-400" : "bg-emerald-400"
                }`}
                style={{ width: `${hasChainData ? Math.max(3, remainingPct) : 0}%` }}
              />
            </div>
          </div>
          <p className="mt-2 text-sm text-slate-300">
            {hasChainData
              ? `${remainingPct}% of ${dailyLimitNum.toFixed(2)} AVAX left today`
              : "Resets every 24 hours on-chain"}
          </p>
        </div>

        <div className="flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#0e1220] to-[#0a0d16] p-5 lg:p-6">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-200">
                Max per payment
                <InfoTooltip
                  label="Max per payment"
                  text="Max per payment: no single payment can go above this, even if the AI is tricked."
                />
              </span>
              <span className="whitespace-nowrap font-mono text-base font-semibold text-indigo-300 tabular-nums">
                {hasChainData ? `${perCapNum.toFixed(2)} AVAX` : "—"}
              </span>
            </div>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-indigo-400 transition-all duration-500"
                style={{ width: `${hasChainData ? capSharePct : 0}%` }}
              />
            </div>
          </div>
          <p className="mt-2 text-sm text-slate-300">
            No single payment can go above this
          </p>
        </div>

        <div className="flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#0e1220] to-[#0a0d16] p-5 lg:p-6">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-200">
                Today&apos;s Spending
                <InfoTooltip
                  label="Today's Spending"
                  text="Total AVAX the AI has spent during the current 24-hour window."
                />
              </span>
              <span className="whitespace-nowrap font-mono text-base font-semibold text-slate-200 tabular-nums">
                {hasChainData
                  ? `${spentTodayNum.toFixed(2)} / ${dailyLimitNum.toFixed(2)} AVAX`
                  : "—"}
              </span>
            </div>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-blue-400 transition-all duration-500"
                style={{ width: `${hasChainData ? spentPct : 0}%` }}
              />
            </div>
          </div>
          <p className="mt-2 text-sm text-slate-300">
            {hasChainData
              ? `${spentPct}% of daily limit used`
              : "Tracked inside the contract"}
          </p>
        </div>
      </div>
    </section>
  );
}
