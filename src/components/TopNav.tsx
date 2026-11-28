"use client";

import { useEffect, useState } from "react";
import {
  RefreshCw,
  ExternalLink,
  KeyRound,
  Lock,
  Clock,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import type { VaultStatusPayload } from "@/types/vault";
import { explorerAddressUrl } from "@/lib/vaultAbi";
import { shortAddr } from "@/lib/format";

function formatSyncedAgo(syncedAtMs: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((nowMs - syncedAtMs) / 1000));
  if (diffSec < 3) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ago`;
}

interface TopNavProps {
  data: VaultStatusPayload | null;
  loading: boolean;
  refreshing: boolean;
  onSync: () => void;
  onOpenGuide: () => void;
}

const SETUP_REQUIREMENTS = [
  {
    key: "NEXT_PUBLIC_VAULT_CONTRACT_ADDRESS",
    label: "Deployed Contract Address",
    description: "Your GuardrailVault address on Avalanche Fuji from Remix.",
  },
  {
    key: "AGENT_PRIVATE_KEY",
    label: "AI Agent Wallet Key",
    description: "Private key for Account 2. Separate from your Owner wallet.",
  },
  {
    key: "GEMINI_API_KEY",
    label: "Gemini API Key",
    description: "Your Google AI Studio key for parsing plain-English commands.",
  },
];

export function TopNav({
  data,
  loading,
  refreshing,
  onSync,
  onOpenGuide,
}: TopNavProps) {
  const [setupOpen, setSetupOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const missingSet = new Set(data?.missingEnv ?? []);
  const isConfigured = Boolean(
    data?.contractAddress && missingSet.size === 0 && !data?.rpcError
  );
  const status = data?.status;

  const vaultBadge = loading
    ? { label: "Checking", style: "bg-white/[0.06] text-slate-300 ring-white/10" }
    : !data?.contractAddress || !status
      ? {
          label: "Pending Setup",
          style: "bg-amber-500/10 text-amber-200 ring-amber-500/25",
        }
      : status.frozen
        ? {
            label: "Frozen",
            style: "bg-red-500/15 text-red-200 ring-red-500/35",
          }
        : {
            label: "Active",
            style: "bg-emerald-500/15 text-emerald-200 ring-emerald-500/35",
          };

  const syncStatus = loading
    ? { label: "Connecting", dot: "bg-slate-400" }
    : data?.rpcError
      ? { label: "RPC Error", dot: "bg-red-400" }
      : data?.rpcConnected
        ? { label: "Connected", dot: "bg-emerald-400" }
        : { label: "Unconfigured", dot: "bg-amber-400" };

  return (
    <header className="mb-5 space-y-3">
      <nav className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#0b0e17]/90 px-4 py-3 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <svg
            width="40"
            height="40"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
            className="h-10 w-10 shrink-0"
          >
            <defs>
              <linearGradient
                id="gv-header-bg"
                x1="0"
                y1="0"
                x2="64"
                y2="64"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#3730a3" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill="url(#gv-header-bg)" />
            <path
              d="M32 12l16 6v13c0 10-6.6 17.6-16 21.5C22.6 48.6 16 41 16 31V18z"
              fill="#ffffff"
              fillOpacity="0.12"
              stroke="#ffffff"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <path
              d="M24.5 32.5l5.5 5.5 9.5-10.5"
              stroke="#ffffff"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div className="flex items-center gap-2">
            <span className="text-base font-bold tracking-tight text-white sm:text-lg">
              Guardrail Vault
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] px-3 py-1 text-xs font-medium text-slate-300 ring-1 ring-white/10">
              <span
                className={`h-2 w-2 rounded-full ${
                  data?.rpcConnected ? "bg-emerald-400" : "bg-slate-400"
                }`}
              />
              Avalanche Fuji
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${vaultBadge.style}`}
          >
            {status?.frozen ? (
              <Lock className="h-3 w-3" />
            ) : status ? (
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            ) : (
              <Clock className="h-3 w-3" />
            )}
            Vault: {vaultBadge.label}
          </span>

          {!loading && data && missingSet.size > 0 && (
            <button
              type="button"
              onClick={() => setSetupOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-200 ring-1 ring-amber-500/30 transition hover:bg-amber-500/20"
            >
              <KeyRound className="h-3.5 w-3.5 text-amber-300" />
              Setup Pending ({data.missingEnv.length})
              {setupOpen ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </button>
          )}

          {data?.contractAddress && (
            <a
              href={explorerAddressUrl(data.contractAddress)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] px-3 py-1 font-mono text-xs text-slate-200 ring-1 ring-white/10 transition hover:bg-white/10"
            >
              {shortAddr(data.contractAddress)}
              <ExternalLink className="h-3 w-3 text-slate-400" />
            </a>
          )}

          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] p-1 pl-3">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-300">
              <span className={`h-1.5 w-1.5 rounded-full ${syncStatus.dot}`} />
              <span className="hidden sm:inline">{syncStatus.label}</span>
              {data?.syncedAt && (
                <span className="hidden text-slate-400 tabular-nums md:inline">
                  · {formatSyncedAgo(data.syncedAt, nowMs)}
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={onSync}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-200 ring-1 ring-indigo-400/30 transition hover:bg-indigo-500/30 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`}
              />
              Sync Chain
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-slate-200 transition hover:bg-white/10"
            title="Replay 3-step demo guide"
          >
            <HelpCircle className="h-3.5 w-3.5 text-indigo-300" />
            Guide
          </button>
        </div>
      </nav>

      {!loading && data && (setupOpen || data.rpcError) && (
        <div className="rounded-2xl border border-amber-500/25 bg-[#10131e] p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Missing Setup Items in .env.local
              </h2>
              <p className="text-xs text-slate-400">
                Add these 3 values and restart npm.cmd run dev to connect Avalanche Fuji.
              </p>
            </div>
            {data.latestBlock && (
              <span className="font-mono text-xs text-slate-400">
                Fuji Block #{data.latestBlock}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {SETUP_REQUIREMENTS.map((req) => {
              const isMissing = missingSet.has(req.key);
              return (
                <div
                  key={req.key}
                  className={`rounded-xl border p-3.5 ${
                    isMissing
                      ? "border-amber-500/25 bg-amber-500/[0.05]"
                      : "border-emerald-500/25 bg-emerald-500/[0.05]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">
                      {req.label}
                    </span>
                    {isMissing ? (
                      <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    )}
                  </div>
                  <p className="mt-1 break-all font-mono text-[11px] text-slate-300">
                    {req.key}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {req.description}
                  </p>
                </div>
              );
            })}
          </div>

          {data.rpcError && (
            <p className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
              Avalanche Fuji RPC Error: {data.rpcError}
            </p>
          )}
        </div>
      )}
    </header>
  );
}
