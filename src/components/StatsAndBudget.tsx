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

  const balanceDisplay = hasChainData
    ? `${formatAvax(status!.balanceAvax, 4)} AVAX`
    : loading
      ? "Loading"
      : "—";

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
    <section className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#0e1220] to-[#0a0d16]">
      {/* Top Row: Key Vault Statistics */}
      <div className="grid grid-cols-1 divide-y divide-white/[0.07] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
              Money in the vault
              <InfoTooltip
                label="Money in the vault"
                text="Total AVAX held safely inside the smart contract, separate from your personal wallet."
              />
            </span>
            <Wallet className="h-4 w-4 text-indigo-300" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-white tabular-nums">
            {balanceDisplay}
          </p>
          <p className="mt-1 text-xs text-slate-300">
            {hasChainData
              ? "Held in GuardrailVault on Fuji"
              : "Connect your contract to read live balance"}
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
              Payments allowed
              <InfoTooltip
                label="Payments allowed"
                text="Requests that followed every rule and were paid out by the smart contract."
              />
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-white tabular-nums">
            {approvedDisplay}
          </p>
          <p className="mt-1 text-xs text-slate-300">
            {hasChainData
              ? "Approved by the smart contract"
              : "Synced from on-chain counter"}
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
              Bad payments stopped
              <InfoTooltip
                label="Bad payments stopped"
                text="Requests blocked by the smart contract because they broke a limit, recipient, or freeze rule."
              />
            </span>
            <ShieldAlert className="h-4 w-4 text-red-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-white tabular-nums">
            {blockedCount}
          </p>
          <p className="mt-1 text-xs text-slate-300">
            {blockedCount === 0
              ? "Try the Tricked AI attack above."
              : "Stopped by the smart contract this session"}
          </p>
        </div>
      </div>

      {/* Bottom Row: Spending Budget Progress Bars */}
      <div className="grid grid-cols-1 gap-4 rounded-b-2xl border-t border-white/[0.07] bg-black/25 px-4 py-4 sm:px-5 md:grid-cols-3">
        <div>
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
              Left to spend today
              <InfoTooltip
                label="Left to spend today"
                text="How much more the AI can spend before the 24-hour daily budget resets."
              />
            </span>
            <span className="font-mono font-semibold text-emerald-300 tabular-nums">
              {hasChainData ? `${remainingNum.toFixed(4)} AVAX` : "—"}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                remainingPct <= 20 ? "bg-amber-400" : "bg-emerald-400"
              }`}
              style={{ width: `${hasChainData ? Math.max(3, remainingPct) : 0}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-300">
            {hasChainData
              ? `${remainingPct}% of ${dailyLimitNum.toFixed(2)} AVAX left today`
              : "Resets every 24 hours on-chain"}
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
              Max per payment
              <InfoTooltip
                label="Max per payment"
                text="Max per payment: no single payment can go above this, even if the AI is tricked."
              />
            </span>
            <span className="font-mono font-semibold text-indigo-300 tabular-nums">
              {hasChainData ? `${perCapNum.toFixed(2)} AVAX` : "—"}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="h-full rounded-full bg-indigo-400 transition-all duration-500"
              style={{ width: `${hasChainData ? capSharePct : 0}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-300">
            No single payment can go above this
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
              Today&apos;s Spending
              <InfoTooltip
                label="Today's Spending"
                text="Total AVAX the AI has spent during the current 24-hour window."
              />
            </span>
            <span className="font-mono font-semibold text-slate-200 tabular-nums">
              {hasChainData
                ? `${spentTodayNum.toFixed(4)} / ${dailyLimitNum.toFixed(2)} AVAX`
                : "—"}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="h-full rounded-full bg-blue-400 transition-all duration-500"
              style={{ width: `${hasChainData ? spentPct : 0}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-300">
            {hasChainData
              ? `${spentPct}% of daily limit used`
              : "Tracked inside the contract"}
          </p>
        </div>
      </div>
    </section>
  );
}
