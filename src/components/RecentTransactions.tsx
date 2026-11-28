"use client";

import { ExternalLink, ArrowUpRight, ShieldX, CheckCircle2 } from "lucide-react";
import type { TransactionRecord } from "@/types/vault";
import { explorerTxUrl } from "@/lib/vaultAbi";
import { formatTime, shortAddr } from "@/lib/format";

interface RecentTransactionsProps {
  transactions: TransactionRecord[];
  isConfigured: boolean;
  approvedCount: number;
}

const STATUS_BADGES: Record<TransactionRecord["status"], string> = {
  Approved:
    "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30",
  Blocked: "bg-red-500/15 text-red-300 ring-1 ring-red-500/30",
  Rejected: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30",
};

export function RecentTransactions({
  transactions,
  isConfigured,
  approvedCount,
}: RecentTransactionsProps) {
  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#0b0e17]/90 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Recent Transactions
          </h2>
          <p className="text-sm text-slate-300">
            Approved on-chain payments and contract-blocked attempts.
          </p>
        </div>
        <span className="rounded-full bg-white/[0.05] px-3 py-1 text-xs font-medium text-slate-300">
          {transactions.length} {transactions.length === 1 ? "entry" : "entries"}
        </span>
      </div>

      {transactions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 bg-black/25 px-4 py-8 text-center">
          <p className="text-base font-medium text-slate-200">
            {isConfigured
              ? approvedCount > 0
                ? `${approvedCount} payment${approvedCount === 1 ? "" : "s"} approved on-chain earlier.`
                : "No transactions recorded yet"
              : "Connect your Fuji contract to load transaction history"}
          </p>
          <p className="mt-1 text-sm text-slate-400">
            {isConfigured
              ? "New payments and blocked attempts appear here live with Explorer links."
              : "Real on-chain payments and blocked attempts will appear here."}
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] text-slate-300">
                  <th className="pb-2.5 font-medium">Description / Recipient</th>
                  <th className="pb-2.5 font-medium">Amount</th>
                  <th className="pb-2.5 font-medium">Time</th>
                  <th className="pb-2.5 font-medium">Status</th>
                  <th className="pb-2.5 text-right font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2">
                        {tx.status === "Approved" ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                        ) : (
                          <ShieldX className="h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                        )}
                        <div className="min-w-0">
                          <p className="break-all font-medium text-white">
                            {tx.description &&
                            tx.description
                              .toLowerCase()
                              .includes(tx.recipientName.toLowerCase())
                              ? tx.description
                              : `${tx.description || "AI agent transfer"} to ${tx.recipientName}`}
                          </p>
                          <p className="font-mono text-xs text-slate-400">
                            {shortAddr(tx.recipientAddress)} · {tx.detail}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-3 font-mono font-semibold text-white tabular-nums">
                      {tx.amountAvax} AVAX
                    </td>
                    <td className="py-3 pr-3 text-slate-300 tabular-nums">
                      {formatTime(tx.timestamp)}
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGES[tx.status]}`}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      {tx.txHash ? (
                        <a
                          href={explorerTxUrl(tx.txHash)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-white/[0.05] px-2.5 py-1 text-xs font-medium text-slate-200 ring-1 ring-white/10 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                        >
                          Explorer
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">
                          Simulated revert
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2.5 md:hidden">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="rounded-xl border border-white/[0.08] bg-black/30 p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-white">
                      {tx.description || "AI Agent transfer"} to {tx.recipientName}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                      {shortAddr(tx.recipientAddress)} · {formatTime(tx.timestamp)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_BADGES[tx.status]}`}
                  >
                    {tx.status}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-300">{tx.detail}</p>
                <div className="mt-2.5 flex items-center justify-between border-t border-white/[0.06] pt-2">
                  <span className="font-mono text-xs font-semibold text-white">
                    {tx.amountAvax} AVAX
                  </span>
                  {tx.txHash ? (
                    <a
                      href={explorerTxUrl(tx.txHash)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-300 hover:underline"
                    >
                      Fuji Explorer
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="text-[11px] text-slate-400">
                      Pre-flight blocked
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
