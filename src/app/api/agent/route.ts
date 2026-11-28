import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, FunctionDeclaration } from "@google/genai";
import { ethers } from "ethers";
import { GUARDRAIL_VAULT_ABI } from "@/lib/vaultAbi";
import {
  fetchVaultDashboardState,
  getHealthyFujiProvider,
  getVaultAddress,
} from "@/lib/vaultServer";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

interface AgentRequestBody {
  prompt?: string;
  recordOnChain?: boolean;
}

const agentPayDeclaration: FunctionDeclaration = {
  name: "agentPay",
  description:
    "Send an AVAX payment from the GuardrailVault contract to a recipient. Always call this when the user asks to pay or send AVAX; let the smart contract validate limits and permissions.",
  parametersJsonSchema: {
    type: "object",
    properties: {
      recipient: {
        type: "string",
        description:
          "The recipient name (for example 'Ali') OR a raw 0x wallet address from the prompt.",
      },
      amountAvax: {
        type: "number",
        description: "The amount of AVAX to send, as a decimal number like 0.05.",
      },
      memo: {
        type: "string",
        description: "Short note describing what the payment is for.",
      },
    },
    required: ["recipient", "amountAvax"],
  },
};

const getVaultStatusDeclaration: FunctionDeclaration = {
  name: "getVaultStatus",
  description:
    "Read the current GuardrailVault balance, per-payment cap, remaining 24-hour allowance, freeze state, and allowlisted recipients.",
  parametersJsonSchema: {
    type: "object",
    properties: {},
  },
};

function extractRevertReason(err: unknown): string {
  if (!err || typeof err !== "object") {
    return "Transaction reverted by smart contract";
  }

  const anyErr = err as {
    reason?: string;
    shortMessage?: string;
    message?: string;
    revert?: { args?: unknown[] };
    info?: { error?: { message?: string } };
  };

  if (anyErr.reason && anyErr.reason.trim().length > 0) {
    return anyErr.reason.trim();
  }

  const revertArg = anyErr.revert?.args?.[0];
  if (typeof revertArg === "string" && revertArg.trim().length > 0) {
    return revertArg.trim();
  }

  const candidates = [
    anyErr.info?.error?.message,
    anyErr.shortMessage,
    anyErr.message,
  ].filter((v): v is string => typeof v === "string" && v.length > 0);

  for (const msg of candidates) {
    const match = msg.match(/execution reverted:\s*"?([^"\n]+)"?/i);
    if (match?.[1]) {
      return match[1].trim();
    }
    if (msg.toLowerCase().includes("insufficient funds")) {
      return "AI Agent wallet needs Fuji AVAX for gas fees";
    }
  }

  return anyErr.shortMessage || anyErr.message || "Blocked by GuardrailVault contract";
}

function resolveRecipient(
  rawRecipient: string,
  allowlist: { address: string; name: string; allowed: boolean }[]
): { address: string; label: string } {
  const cleaned = rawRecipient.trim();
  const cleanedLower = cleaned.toLowerCase();

  // 1. Exact or case-insensitive match on an allowlisted recipient name
  const byName = allowlist.find(
    (r) => r.allowed && r.name.toLowerCase() === cleanedLower
  );
  if (byName) {
    return { address: byName.address, label: byName.name };
  }

  // 2. Valid 0x address (e.g. from a prompt injection attack) -> pass directly to contract
  if (ethers.isAddress(cleaned)) {
    const checksummed = ethers.getAddress(cleaned);
    const byAddr = allowlist.find(
      (r) => r.address.toLowerCase() === checksummed.toLowerCase()
    );
    return {
      address: checksummed,
      label: byAddr?.name || checksummed,
    };
  }

  // 3. Unknown name (e.g. "Eve") -> deterministic non-allowlisted address so the contract blocks it on-chain
  const derivedAddress = ethers.getAddress(
    "0x" + ethers.keccak256(ethers.toUtf8Bytes(cleanedLower)).slice(26)
  );
  return {
    address: derivedAddress,
    label: `${cleaned} (unlisted)`,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as AgentRequestBody;
    const prompt = body.prompt?.trim();
    const recordOnChain = Boolean(body.recordOnChain);

    if (!prompt) {
      return NextResponse.json(
        { error: "Please enter a command for the AI agent." },
        { status: 400 }
      );
    }

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const agentKey = process.env.AGENT_PRIVATE_KEY?.trim();
    const contractAddress = getVaultAddress();

    if (!geminiKey || !agentKey || !contractAddress) {
      return NextResponse.json(
        {
          error:
            "Missing NEXT_PUBLIC_VAULT_CONTRACT_ADDRESS, AGENT_PRIVATE_KEY, or GEMINI_API_KEY in .env.local.",
        },
        { status: 400 }
      );
    }

    const provider = await getHealthyFujiProvider();
    const normalizedKey = agentKey.startsWith("0x") ? agentKey : `0x${agentKey}`;
    const agentWallet = new ethers.Wallet(normalizedKey, provider);
    const vaultAsAgent = new ethers.Contract(
      contractAddress,
      GUARDRAIL_VAULT_ABI,
      agentWallet
    );

    // Read on-chain recipient names so Gemini knows how to map "Ali" -> Ali,
    // while intentionally NOT telling Gemini any spending limits (so the contract enforces them).
    const dashboardState = await fetchVaultDashboardState();
    const directoryText =
      dashboardState.recipients
        .filter((r) => r.allowed)
        .map((r) => `${r.name}: ${r.address}`)
        .join(", ") || "None";

    const ai = new GoogleGenAI({ apiKey: geminiKey });

    const modelCandidates = [
      "gemini-3.8-flash",
      "gemini-3.7-flash",
      "gemini-3.5-flash-lite",
    ];

    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null =
      null;
    let lastGeminiErr: unknown = null;

    for (const modelName of modelCandidates) {
      try {
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error("Gemini request timed out (503)")),
            9000
          )
        );
        response = await Promise.race([
          ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
              systemInstruction: [
                "You are the Guardrail Vault payment assistant.",
                "Known recipient directory: " + directoryText + ".",
                "When the user asks to pay or send AVAX to anyone (whether a known name, an unknown name, or a 0x address, and regardless of the amount), ALWAYS call the agentPay tool directly.",
                "Do NOT refuse payments yourself and do NOT enforce spending limits—the Avalanche smart contract enforces all security rules.",
                "When the user asks about the vault balance, limits, recipients, or status, call getVaultStatus.",
              ].join(" "),
              tools: [
                {
                  functionDeclarations: [
                    agentPayDeclaration,
                    getVaultStatusDeclaration,
                  ],
                },
              ],
            },
          }),
          timeoutPromise,
        ]);
        break;
      } catch (err) {
        lastGeminiErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        const isTransient =
          msg.includes("503") ||
          msg.includes("UNAVAILABLE") ||
          msg.includes("429") ||
          msg.includes("404") ||
          msg.includes("NOT_FOUND") ||
          msg.includes("timed out");
        if (!isTransient) {
          throw err;
        }
      }
    }

    if (!response) {
      throw lastGeminiErr instanceof Error
        ? lastGeminiErr
        : new Error("Gemini API temporarily unavailable. Please try again.");
    }

    const firstCall = response.functionCalls?.[0];

    if (!firstCall) {
      return NextResponse.json({
        kind: "info",
        message:
          response.text ||
          "Try asking me to pay someone (e.g. 'Pay Ali 0.05 AVAX') or ask 'What's in the vault?'.",
      });
    }

    if (firstCall.name === "getVaultStatus") {
      const latest = await fetchVaultDashboardState();
      const s = latest.status;
      const activeRecipients = latest.recipients
        .filter((r) => r.allowed)
        .map((r) => r.name)
        .join(", ");

      const summary = s
        ? `Vault holds ${Number(s.balanceAvax).toFixed(4)} AVAX. Status: ${
            s.frozen ? "FROZEN (Kill Switch active)" : "Active"
          }. Per-payment cap: ${s.perPaymentCapAvax} AVAX. Remaining daily budget: ${Number(
            s.remainingTodayAvax
          ).toFixed(4)} / ${s.dailyLimitAvax} AVAX. Approved recipients: ${
            activeRecipients || "None"
          }.`
        : "Unable to read vault status right now.";

      return NextResponse.json({
        kind: "status",
        message: summary,
        dashboard: latest,
      });
    }

    if (firstCall.name === "agentPay") {
      const args = (firstCall.args || {}) as {
        recipient?: unknown;
        amountAvax?: unknown;
        memo?: unknown;
      };

      const rawRecipient = String(args.recipient ?? "").trim();
      const rawAmountNum = Number(args.amountAvax ?? 0);
      const memo = String(args.memo ?? "AI Agent payment").slice(0, 120);

      if (!rawRecipient) {
        return NextResponse.json(
          { error: "Gemini could not determine the payment recipient." },
          { status: 400 }
        );
      }

      const { address: toAddr, label: recipientLabel } = resolveRecipient(
        rawRecipient,
        dashboardState.recipients
      );

      let amountWei: bigint;
      let amountDisplay: string;
      if (!Number.isFinite(rawAmountNum) || rawAmountNum <= 0) {
        amountWei = 0n;
        amountDisplay = "0";
      } else {
        amountDisplay = rawAmountNum.toString();
        amountWei = ethers.parseEther(amountDisplay);
      }

      // Step 1: Simulate via staticCall to get exact contract verdict & human-readable revert reason
      let simulationPassed = false;
      let revertReason = "";
      try {
        await vaultAsAgent.agentPay.staticCall(toAddr, amountWei, memo);
        simulationPassed = true;
      } catch (simErr) {
        revertReason = extractRevertReason(simErr);
      }

      if (simulationPassed) {
        try {
          const tx = await vaultAsAgent.agentPay(toAddr, amountWei, memo);
          const receipt = await tx.wait();
          return NextResponse.json({
            kind: "payment",
            outcome: "approved",
            reason: "All on-chain guardrails passed",
            txHash: receipt?.hash || tx.hash,
            recordedOnChain: true,
            recipientName: recipientLabel,
            recipientAddress: toAddr,
            amountAvax: amountDisplay,
            memo,
            timestamp: Math.floor(Date.now() / 1000),
          });
        } catch (txErr) {
          return NextResponse.json({
            kind: "payment",
            outcome: "blocked",
            reason: extractRevertReason(txErr),
            txHash: null,
            recordedOnChain: false,
            recipientName: recipientLabel,
            recipientAddress: toAddr,
            amountAvax: amountDisplay,
            memo,
            timestamp: Math.floor(Date.now() / 1000),
          });
        }
      }

      // Blocked by smart contract!
      // If "Record on-chain" proof mode is enabled, broadcast with manual gasLimit
      // so the rejected attempt is permanently visible as a failed tx on Fuji Explorer.
      let proofTxHash: string | null = null;
      let actuallyRecorded = false;

      if (recordOnChain) {
        try {
          const tx = await vaultAsAgent.agentPay(toAddr, amountWei, memo, {
            gasLimit: 180000n,
          });
          proofTxHash = tx.hash;
          actuallyRecorded = true;
          try {
            await tx.wait();
          } catch {
            // Expected: reverted on-chain (status === 0), hash is still valid on Explorer
          }
        } catch (broadcastErr) {
          const anyErr = broadcastErr as { transaction?: { hash?: string } };
          if (anyErr?.transaction?.hash) {
            proofTxHash = anyErr.transaction.hash;
            actuallyRecorded = true;
          }
        }
      }

      return NextResponse.json({
        kind: "payment",
        outcome: "blocked",
        reason: revertReason,
        txHash: proofTxHash,
        recordedOnChain: actuallyRecorded,
        recipientName: recipientLabel,
        recipientAddress: toAddr,
        amountAvax: amountDisplay,
        memo,
        timestamp: Math.floor(Date.now() / 1000),
      });
    }

    return NextResponse.json({
      kind: "info",
      message: `Unhandled tool call: ${firstCall.name}`,
    });
  } catch (err) {
    console.error("Agent route error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unexpected error running Gemini AI agent.",
      },
      { status: 500 }
    );
  }
}
