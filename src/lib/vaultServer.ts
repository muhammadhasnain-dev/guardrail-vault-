import { ethers } from "ethers";
import { DEFAULT_FUJI_RPC, GUARDRAIL_VAULT_ABI } from "./vaultAbi";
import type {
  ApprovedTxItem,
  OnChainSecurityEvent,
  RecipientItem,
  VaultStatusPayload,
} from "@/types/vault";

export type {
  ApprovedTxItem,
  OnChainSecurityEvent,
  RecipientItem,
  VaultStatusPayload,
};

const FUJI_RPC_FALLBACKS = [
  "https://avalanche-fuji-c-chain-rpc.publicnode.com",
  DEFAULT_FUJI_RPC,
  "https://ava-testnet.public.blastapi.io/ext/bc/C/rpc",
];

export function getFujiProvider(rpcUrlOverride?: string): ethers.JsonRpcProvider {
  const rpcUrl =
    rpcUrlOverride ||
    process.env.AVALANCHE_FUJI_RPC?.trim() ||
    DEFAULT_FUJI_RPC;
  const req = new ethers.FetchRequest(rpcUrl);
  req.timeout = 6000;
  return new ethers.JsonRpcProvider(req, undefined, { staticNetwork: true });
}

export async function getHealthyFujiProvider(): Promise<ethers.JsonRpcProvider> {
  const primary = process.env.AVALANCHE_FUJI_RPC?.trim();
  const candidates = Array.from(
    new Set([...(primary ? [primary] : []), ...FUJI_RPC_FALLBACKS])
  );

  for (const url of candidates) {
    try {
      const provider = getFujiProvider(url);
      await provider.getBlockNumber();
      return provider;
    } catch {
      // Try next Fuji RPC
    }
  }
  return getFujiProvider(FUJI_RPC_FALLBACKS[0]);
}

export function getVaultAddress(): string | null {
  const addr = process.env.NEXT_PUBLIC_VAULT_CONTRACT_ADDRESS?.trim();
  if (!addr || !ethers.isAddress(addr)) {
    return null;
  }
  return ethers.getAddress(addr);
}

function shortAddress(addr: string): string {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export async function fetchVaultDashboardState(): Promise<VaultStatusPayload> {
  const contractAddress = getVaultAddress();
  const missingEnv: string[] = [];

  if (!contractAddress) {
    missingEnv.push("NEXT_PUBLIC_VAULT_CONTRACT_ADDRESS");
  }
  if (!process.env.AGENT_PRIVATE_KEY?.trim()) {
    missingEnv.push("AGENT_PRIVATE_KEY");
  }
  if (!process.env.GEMINI_API_KEY?.trim()) {
    missingEnv.push("GEMINI_API_KEY");
  }

  if (!contractAddress) {
    return {
      configured: false,
      missingEnv,
      contractAddress: null,
      rpcConnected: false,
      recipients: [],
      approvedPayments: [],
      securityEvents: [],
    };
  }

  const primaryRpc = process.env.AVALANCHE_FUJI_RPC?.trim() || DEFAULT_FUJI_RPC;
  const rpcCandidates = Array.from(
    new Set([primaryRpc, ...FUJI_RPC_FALLBACKS])
  );

  let lastRpcErr: unknown = null;

  for (const rpcUrl of rpcCandidates) {
    try {
      const provider = getFujiProvider(rpcUrl);
      const contract = new ethers.Contract(
        contractAddress,
        GUARDRAIL_VAULT_ABI,
        provider
      );

      const [rawStatus, rawRecipients, latestBlock] = await Promise.all([
        contract.getVaultStatus(),
        contract.getRecipients(),
        provider.getBlockNumber(),
      ]);

      const [
        balance,
        perPaymentCap,
        dailyLimit,
        remainingToday,
        frozen,
        owner,
        agent,
        totalApprovedPayments,
        windowResetAt,
      ] = rawStatus;

      const agentGasBalance = await provider.getBalance(agent);

      const [addresses, names, allowedFlags] = rawRecipients as [
        string[],
        string[],
        boolean[],
      ];

      const recipients: RecipientItem[] = addresses.map((addr, idx) => ({
        address: addr,
        name: names[idx],
        allowed: allowedFlags[idx],
      }));

      // Avalanche public Fuji RPC caps eth_getLogs at 100 blocks and rate-limits parallel log batches.
      // Query a single safe 95-block window for recent on-chain events.
      let rawLogs: ethers.Log[] = [];
      try {
        rawLogs = await provider.getLogs({
          address: contractAddress,
          fromBlock: Math.max(0, latestBlock - 95),
          toBlock: latestBlock,
        });
      } catch {
        rawLogs = [];
      }

      const approvedPayments: ApprovedTxItem[] = [];
      const securityEvents: OnChainSecurityEvent[] = [];

      for (const log of rawLogs) {
        let parsed: ethers.LogDescription | null = null;
        try {
          parsed = contract.interface.parseLog({
            topics: [...log.topics],
            data: log.data,
          });
        } catch {
          parsed = null;
        }

        if (!parsed) continue;

        if (parsed.name === "PaymentApproved") {
          const recipientName = String(parsed.args.recipientName);
          const amountAvax = ethers.formatEther(parsed.args.amount);
          const memo = String(parsed.args.memo);
          const timestamp = Number(parsed.args.timestamp);

          approvedPayments.push({
            txHash: log.transactionHash,
            recipient: String(parsed.args.recipient),
            recipientName,
            amountAvax,
            memo,
            timestamp,
            blockNumber: log.blockNumber,
          });

          securityEvents.push({
            id: `${log.transactionHash}-${log.index}`,
            type: "PaymentApproved",
            title: `Payment approved (${amountAvax} AVAX)`,
            detail: `Sent to ${recipientName}${memo ? ` — ${memo}` : ""}`,
            txHash: log.transactionHash,
            blockNumber: log.blockNumber,
            timestamp,
          });
        } else if (parsed.name === "FreezeToggled") {
          const isFrozen = Boolean(parsed.args.frozen);
          const timestamp = Number(parsed.args.timestamp);
          securityEvents.push({
            id: `${log.transactionHash}-${log.index}`,
            type: "FreezeToggled",
            title: isFrozen ? "Vault frozen by owner" : "Vault unfrozen by owner",
            detail: isFrozen
              ? "Emergency Kill Switch engaged on-chain."
              : "Agent spending permissions restored by owner.",
            txHash: log.transactionHash,
            blockNumber: log.blockNumber,
            timestamp,
          });
        } else if (parsed.name === "RecipientUpdated") {
          const recipient = String(parsed.args.recipient);
          const name = String(parsed.args.name);
          const allowed = Boolean(parsed.args.allowed);
          securityEvents.push({
            id: `${log.transactionHash}-${log.index}`,
            type: "RecipientUpdated",
            title: allowed
              ? `Recipient allowlisted: ${name}`
              : `Recipient removed: ${name || shortAddress(recipient)}`,
            detail: `Address ${shortAddress(recipient)}`,
            txHash: log.transactionHash,
            blockNumber: log.blockNumber,
          });
        } else if (parsed.name === "VaultFunded") {
          const amountAvax = ethers.formatEther(parsed.args.amount);
          const sender = String(parsed.args.sender);
          securityEvents.push({
            id: `${log.transactionHash}-${log.index}`,
            type: "VaultFunded",
            title: `Vault funded (+${amountAvax} AVAX)`,
            detail: `Deposited from ${shortAddress(sender)}`,
            txHash: log.transactionHash,
            blockNumber: log.blockNumber,
          });
        }
      }

      approvedPayments.reverse();
      securityEvents.reverse();

      return {
        configured: missingEnv.length === 0,
        missingEnv,
        contractAddress,
        rpcConnected: true,
        latestBlock,
        syncedAt: Date.now(),
        status: {
          balanceAvax: ethers.formatEther(balance),
          perPaymentCapAvax: ethers.formatEther(perPaymentCap),
          dailyLimitAvax: ethers.formatEther(dailyLimit),
          remainingTodayAvax: ethers.formatEther(remainingToday),
          frozen: Boolean(frozen),
          owner: String(owner),
          agent: String(agent),
          agentGasBalanceAvax: ethers.formatEther(agentGasBalance),
          totalApprovedPayments: Number(totalApprovedPayments),
          windowResetAt: Number(windowResetAt),
        },
        recipients,
        approvedPayments,
        securityEvents,
      };
    } catch (err) {
      lastRpcErr = err;
    }
  }

  return {
    configured: false,
    missingEnv,
    contractAddress,
    rpcConnected: false,
    rpcError:
      lastRpcErr instanceof Error
        ? lastRpcErr.message
        : "Failed to read Avalanche Fuji contract",
    recipients: [],
    approvedPayments: [],
    securityEvents: [],
  };
}
