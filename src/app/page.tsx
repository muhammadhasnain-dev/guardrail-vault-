"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  AgentResponse,
  BlockedLogItem,
  TransactionRecord,
  VaultStatusPayload,
} from "@/types/vault";
import { toggleVaultFreezeWithOwnerWallet } from "@/lib/ownerWallet";
import { TopNav } from "@/components/TopNav";
import { StatsAndBudget } from "@/components/StatsAndBudget";
import { PaymentConsole } from "@/components/PaymentConsole";
import { RecentTransactions } from "@/components/RecentTransactions";
import { EmergencyKillSwitch } from "@/components/EmergencyKillSwitch";
import { SecurityMonitoring } from "@/components/SecurityMonitoring";
import { DemoWalkthrough, WALKTHROUGH_STEPS } from "@/components/DemoWalkthrough";
import { toFriendlyContractError } from "@/lib/friendlyErrors";

const GUIDE_STORAGE_KEY = "guardrail_vault_guide_seen";

export default function HomePage() {
  const [data, setData] = useState<VaultStatusPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [prompt, setPrompt] = useState("");
  const [recordOnChain, setRecordOnChain] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [freezing, setFreezing] = useState(false);

  const [lastResult, setLastResult] = useState<AgentResponse | null>(null);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [freezeError, setFreezeError] = useState<string | null>(null);
  const [freezeTxHash, setFreezeTxHash] = useState<string | null>(null);
  const [blockedLogs, setBlockedLogs] = useState<BlockedLogItem[]>([]);
  const [sessionApprovedLogs, setSessionApprovedLogs] = useState<
    TransactionRecord[]
  >([]);
  const [guideStep, setGuideStep] = useState<number | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const consoleSectionRef = useRef<HTMLDivElement | null>(null);
  const killSwitchSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const seen = window.localStorage.getItem(GUIDE_STORAGE_KEY);
      if (seen !== "true") {
        setGuideStep(0);
      }
      const savedBlocked = window.localStorage.getItem(
        "guardrail_vault_blocked_logs"
      );
      if (savedBlocked) {
        const parsed = JSON.parse(savedBlocked) as BlockedLogItem[];
        if (Array.isArray(parsed)) {
          setBlockedLogs(parsed);
        }
      }
      const savedApproved = window.localStorage.getItem(
        "guardrail_vault_approved_logs"
      );
      if (savedApproved) {
        const parsedApproved = JSON.parse(savedApproved) as TransactionRecord[];
        if (Array.isArray(parsedApproved)) {
          setSessionApprovedLogs(parsedApproved);
        }
      }
    } catch {
      setGuideStep(0);
    }
  }, []);

  useEffect(() => {
    if (guideStep === null) return;
    const target = WALKTHROUGH_STEPS[guideStep]?.target;
    const node =
      target === "killswitch"
        ? killSwitchSectionRef.current
        : consoleSectionRef.current;
    node?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [guideStep]);

  function handleCloseGuide() {
    setGuideStep(null);
    try {
      window.localStorage.setItem(GUIDE_STORAGE_KEY, "true");
    } catch {
      // Ignore storage failures
    }
  }

  function handleOpenGuide() {
    setGuideStep(0);
  }

  const loadStatus = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetch("/api/status", { cache: "no-store" });
      const json: VaultStatusPayload = await res.json();
      setData(json);
    } catch (err) {
      console.error("Failed to fetch vault status:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadStatus(false);
    const intervalId = setInterval(() => {
      loadStatus(false);
    }, 30000);
    return () => clearInterval(intervalId);
  }, [loadStatus]);

  async function runAgentPrompt(inputPrompt: string) {
    const trimmed = inputPrompt.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setAgentError(null);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed, recordOnChain }),
        signal: controller.signal,
      });

      const json = await res.json();

      if (!res.ok) {
        setAgentError(json.error || "Could not process the agent request.");
        return;
      }

      const result = json as AgentResponse;
      setLastResult(result);

      if (result.kind === "payment" && result.outcome === "approved") {
        setSessionApprovedLogs((prev) => {
          const next: TransactionRecord[] = [
            {
              id: `approved-${result.txHash || Date.now()}`,
              description: result.memo || "Approved payment",
              recipientName: result.recipientName,
              recipientAddress: result.recipientAddress,
              amountAvax: result.amountAvax,
              timestamp: result.timestamp,
              status: "Approved",
              detail: "Confirmed on Fuji",
              txHash: result.txHash,
            },
            ...prev,
          ];
          try {
            window.localStorage.setItem(
              "guardrail_vault_approved_logs",
              JSON.stringify(next)
            );
          } catch {
            // Ignore storage failures
          }
          return next;
        });
      }

      if (result.kind === "payment" && result.outcome === "blocked") {
        const friendlyReason = toFriendlyContractError(result.reason);
        setLastResult({
          ...result,
          reason: friendlyReason,
        });
        setBlockedLogs((prev) => {
          const next: BlockedLogItem[] = [
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              recipientName: result.recipientName,
              recipientAddress: result.recipientAddress,
              amountAvax: result.amountAvax,
              memo: result.memo,
              reason: friendlyReason,
              txHash: result.txHash,
              recordedOnChain: result.recordedOnChain,
              timestamp: result.timestamp,
              status: "Blocked",
            },
            ...prev,
          ];
          try {
            window.localStorage.setItem(
              "guardrail_vault_blocked_logs",
              JSON.stringify(next)
            );
          } catch {
            // Ignore storage failures
          }
          return next;
        });
      }

      await loadStatus(false);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setAgentError("Request timed out waiting for Gemini or Fuji RPC. Please try again.");
      } else {
        setAgentError(
          err instanceof Error ? err.message : "Network error calling agent."
        );
      }
    } finally {
      clearTimeout(timeoutId);
      setSubmitting(false);
    }
  }

  async function handleToggleFreeze() {
    if (!data?.contractAddress || !data.status || freezing) return;

    setFreezing(true);
    setFreezeError(null);
    setFreezeTxHash(null);

    try {
      const res = await toggleVaultFreezeWithOwnerWallet(
        data.contractAddress,
        data.status.owner,
        !data.status.frozen
      );
      setFreezeTxHash(res.txHash);
      await loadStatus(false);
    } catch (err) {
      setFreezeError(
        err instanceof Error ? err.message : "Could not update Kill Switch state."
      );
    } finally {
      setFreezing(false);
    }
  }

  const status = data?.status;
  const isConfigured = Boolean(
    data?.contractAddress && data?.missingEnv.length === 0 && !data?.rpcError
  );

  const transactions = useMemo<TransactionRecord[]>(() => {
    const onChainApproved: TransactionRecord[] = (
      data?.approvedPayments ?? []
    ).map((tx) => ({
      id: `approved-${tx.txHash}`,
      description: tx.memo || "Approved payment",
      recipientName: tx.recipientName,
      recipientAddress: tx.recipient,
      amountAvax: tx.amountAvax,
      timestamp: tx.timestamp,
      status: "Approved",
      detail: `Block #${tx.blockNumber}`,
      txHash: tx.txHash,
      blockNumber: tx.blockNumber,
    }));

    const seenHashes = new Set(
      onChainApproved.map((t) => t.txHash).filter(Boolean)
    );
    const liveApproved = sessionApprovedLogs.filter(
      (t) => !t.txHash || !seenHashes.has(t.txHash)
    );

    const blocked: TransactionRecord[] = blockedLogs.map((item) => ({
      id: `blocked-${item.id}`,
      description: item.memo || "Attempted transfer",
      recipientName: item.recipientName,
      recipientAddress: item.recipientAddress,
      amountAvax: item.amountAvax,
      timestamp: item.timestamp,
      status: item.status,
      detail: item.reason,
      txHash: item.txHash,
    }));

    return [...blocked, ...liveApproved, ...onChainApproved].sort(
      (a, b) => b.timestamp - a.timestamp
    );
  }, [blockedLogs, data?.approvedPayments, sessionApprovedLogs]);

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <div className="ambient-backdrop pointer-events-none fixed inset-0 -z-10" />

      <main className="mx-auto w-full max-w-[1680px] px-6 pb-12 pt-4 lg:px-10">
        <TopNav
          data={data}
          loading={loading}
          refreshing={refreshing}
          onSync={() => loadStatus(true)}
          onOpenGuide={handleOpenGuide}
        />

        {/* Tight Hero Line */}
        <section className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight text-white lg:text-4xl">
            <span className="bg-gradient-to-r from-indigo-300 via-blue-200 to-white bg-clip-text text-transparent">
              Give AI a wallet
            </span>{" "}
            without handing over yours.
          </h1>
          <p className="mt-2 max-w-2xl text-base leading-relaxed text-slate-300">
            Think of it as a company card for your AI: a spending limit, approved recipients, and a kill switch it can&apos;t override.
          </p>
        </section>

        {/* Main Dashboard Workspace */}
        <div className="space-y-6">
          <StatsAndBudget
            status={status}
            blockedCount={blockedLogs.length}
            loading={loading}
          />

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            {/* Left Column: Command Console & Recent Transactions */}
            <div className="space-y-6">
              <div
                ref={consoleSectionRef}
                className={`rounded-2xl transition-all ${
                  guideStep !== null &&
                  WALKTHROUGH_STEPS[guideStep]?.target === "console"
                    ? "ring-2 ring-indigo-400/80 ring-offset-2 ring-offset-[#06080f]"
                    : ""
                }`}
              >
                <PaymentConsole
                  prompt={prompt}
                  onPromptChange={setPrompt}
                  recordOnChain={recordOnChain}
                  onRecordOnChainChange={setRecordOnChain}
                  submitting={submitting}
                  isConfigured={isConfigured}
                  isFrozen={Boolean(status?.frozen)}
                  lastResult={lastResult}
                  errorMessage={agentError}
                  inputRef={inputRef}
                  onRunPrompt={runAgentPrompt}
                />
              </div>

              <RecentTransactions
                transactions={transactions}
                isConfigured={isConfigured}
                approvedCount={status?.totalApprovedPayments ?? 0}
              />
            </div>

            {/* Right Column: Emergency Kill Switch & Tabbed Security Monitoring */}
            <div className="space-y-6">
              <div
                ref={killSwitchSectionRef}
                className={`rounded-2xl transition-all ${
                  guideStep !== null &&
                  WALKTHROUGH_STEPS[guideStep]?.target === "killswitch"
                    ? "ring-2 ring-indigo-400/80 ring-offset-2 ring-offset-[#06080f]"
                    : ""
                }`}
              >
                <EmergencyKillSwitch
                  status={status}
                  freezing={freezing}
                  freezeTxHash={freezeTxHash}
                  freezeError={freezeError}
                  onToggleFreeze={handleToggleFreeze}
                />
              </div>

              <SecurityMonitoring
                status={status}
                recipients={data?.recipients ?? []}
                blockedLogs={blockedLogs}
                securityEvents={data?.securityEvents ?? []}
              />
            </div>
          </div>
        </div>
      </main>

      <DemoWalkthrough
        stepIndex={guideStep}
        onNext={() =>
          setGuideStep((prev) =>
            prev === null
              ? 0
              : Math.min(WALKTHROUGH_STEPS.length - 1, prev + 1)
          )
        }
        onPrev={() =>
          setGuideStep((prev) =>
            prev === null ? 0 : Math.max(0, prev - 1)
          )
        }
        onClose={handleCloseGuide}
      />
    </div>
  );
}
