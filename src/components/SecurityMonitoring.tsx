"use client";

import { useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Users,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Activity,
} from "lucide-react";
import type {
  BlockedLogItem,
  OnChainSecurityEvent,
  RecipientItem,
  VaultStatusData,
} from "@/types/vault";
import { explorerAddressUrl, explorerTxUrl } from "@/lib/vaultAbi";
import { formatTime, shortAddr } from "@/lib/format";

interface SecurityMonitoringProps {
  status?: VaultStatusData;
  recipients: RecipientItem[];
  blockedLogs: BlockedLogItem[];
  securityEvents: OnChainSecurityEvent[];
}

type SecurityTab = "rules" | "attacks" | "events" | "allowlist";

export function SecurityMonitoring({
  status,
  recipients,
  blockedLogs,
  securityEvents,
}: SecurityMonitoringProps) {
  const [activeTab, setActiveTab] = useState<SecurityTab>("rules");
  const [expandedBlockId, setExpandedBlockId] = useState<string | null>(null);

  const trustedRecipients = recipients.filter((r) => r.allowed);
  const hasStatus = Boolean(status);

  const protectionRules = [
    {
      name: "Per-Transaction Cap",
      value: hasStatus
        ? `${Number(status!.perPaymentCapAvax).toFixed(2)} AVAX max`
        : "0.10 AVAX default",
      active: hasStatus,
    },
    {
      name: "24h Rolling Budget",
      value: hasStatus
        ? `${Number(status!.remainingTodayAvax).toFixed(2)} / ${Number(
            status!.dailyLimitAvax
          ).toFixed(2)} AVAX left`
        : "0.30 AVAX default",
      active: hasStatus,
    },
    {
      name: "Allowlist-Only Routing",
      value: hasStatus
        ? `${trustedRecipients.length} approved recipient${trustedRecipients.length === 1 ? "" : "s"}`
        : "Owner-managed",
      active: hasStatus && trustedRecipients.length > 0,
    },
    {
      name: "Agent Permission Scope",
      value: "agentPay() only, no rule or admin access",
      active: hasStatus,
    },
  ];

  const tabs: { id: SecurityTab; label: string; count?: number }[] = [
    { id: "rules", label: "Rules" },
    { id: "attacks", label: "Attacks", count: blockedLogs.length },
    { id: "events", label: "Events", count: securityEvents.length },
    { id: "allowlist", label: "Approved recipients", count: trustedRecipients.length },
  ];

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#0b0e17]/90 p-5">
      {/* Header & Vault Posture */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
          <ShieldCheck className="h-5 w-5 text-indigo-300" aria-hidden="true" />
          Security &amp; Monitoring
        </h2>
        <span className="text-sm font-medium text-slate-300">
          {hasStatus
            ? status!.frozen
              ? "Vault locked"
              : "Protection is on"
            : "Pending contract"}
        </span>
      </div>

      {/* Tab Bar */}
      <div className="mb-4 flex flex-wrap gap-2 rounded-xl border border-white/[0.07] bg-black/40 p-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-[36px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                isActive
                  ? "bg-indigo-500/25 text-white ring-1 ring-indigo-400/35"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === "number" && (
                <span
                  className={`rounded-full px-1.5 text-xs ${
                    tab.id === "attacks" && tab.count > 0
                      ? "bg-red-500/25 text-red-200"
                      : "bg-white/10 text-slate-200"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Active Protection Rules */}
      {activeTab === "rules" && (
        <div className="space-y-2">
          {protectionRules.map((rule) => (
            <div
              key={rule.name}
              className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-black/30 px-4 py-3 text-sm"
            >
              <div>
                <p className="font-medium text-slate-200">{rule.name}</p>
                <p className="text-xs text-slate-400">{rule.value}</p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  rule.active
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-white/[0.06] text-slate-300"
                }`}
              >
                {rule.active ? "Enforced" : "Standby"}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Blocked Attack Inspector */}
      {activeTab === "attacks" && (
        <div>
          {blockedLogs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 bg-black/25 p-4 text-center text-xs text-slate-400">
              <ShieldAlert className="mx-auto mb-2 h-4 w-4 text-slate-500" />
              No blocked attacks this session. Trigger an over-cap, unlisted address, or frozen-vault test to inspect the contract revert details here.
            </div>
          ) : (
            <div className="space-y-2">
              {blockedLogs.map((item) => {
                const isOpen = expandedBlockId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-red-500/25 bg-red-500/[0.06] p-3 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedBlockId(isOpen ? null : item.id)
                      }
                      className="flex w-full items-center justify-between gap-2 text-left"
                    >
                      <div>
                        <p className="font-semibold text-white">
                          {item.amountAvax} AVAX to {item.recipientName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-red-200/90">
                          {item.reason}
                        </p>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="mt-2.5 space-y-1.5 border-t border-red-500/20 pt-2.5 text-[11px] text-slate-300">
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Target address:</span>
                          <span className="font-mono">
                            {shortAddr(item.recipientAddress)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Memo:</span>
                          <span>{item.memo || "None"}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Timestamp:</span>
                          <span>{formatTime(item.timestamp)}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Proof mode:</span>
                          {item.txHash ? (
                            <a
                              href={explorerTxUrl(item.txHash)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-red-200 underline"
                            >
                              On-chain failed tx
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <span>Pre-flight simulation only</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: On-Chain Security Events */}
      {activeTab === "events" && (
        <div>
          {securityEvents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 bg-black/25 p-4 text-center text-xs text-slate-400">
              <Activity className="mx-auto mb-2 h-4 w-4 text-slate-500" />
              No recent contract events found in the current Fuji block window.
            </div>
          ) : (
            <div className="space-y-2">
              {securityEvents.slice(0, 6).map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-black/30 px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-medium text-white">{ev.title}</p>
                    <p className="text-[11px] text-slate-400">
                      {ev.detail} · Block #{ev.blockNumber}
                    </p>
                  </div>
                  <a
                    href={explorerTxUrl(ev.txHash)}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                    title="Inspect event on Fuji Explorer"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Allowlisted Recipients & Wallets */}
      {activeTab === "allowlist" && (
        <div className="space-y-3">
          {trustedRecipients.length > 0 ? (
            <ul className="space-y-2">
              {trustedRecipients.map((person) => (
                <li
                  key={person.address}
                  className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-black/30 px-3 py-2"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-300 ring-1 ring-emerald-500/30">
                      {person.name.slice(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white">
                        {person.name}
                      </p>
                      <p className="font-mono text-[11px] text-slate-400">
                        {shortAddr(person.address)}
                      </p>
                    </div>
                  </div>
                  <a
                    href={explorerAddressUrl(person.address)}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                    title="View on Fuji Explorer"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-xl border border-dashed border-white/10 bg-black/25 p-4 text-center text-xs text-slate-400">
              <Users className="mx-auto mb-2 h-4 w-4 text-slate-500" />
              No allowlisted recipients loaded yet. Approve recipients in Remix via{" "}
              <code className="text-slate-300">setRecipient</code>.
            </div>
          )}

          {status && (
            <div className="space-y-1.5 border-t border-white/[0.08] pt-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Owner Wallet</span>
                <a
                  href={explorerAddressUrl(status.owner)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-slate-200 hover:underline"
                >
                  {shortAddr(status.owner)}
                </a>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">AI Agent Wallet</span>
                <a
                  href={explorerAddressUrl(status.agent)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-slate-200 hover:underline"
                >
                  {shortAddr(status.agent)}
                </a>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Agent Gas Balance</span>
                <span className="font-mono text-slate-200">
                  {Number(status.agentGasBalanceAvax).toFixed(2)} AVAX
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
