export interface RecipientItem {
  address: string;
  name: string;
  allowed: boolean;
}

export interface ApprovedTxItem {
  txHash: string;
  recipient: string;
  recipientName: string;
  amountAvax: string;
  memo: string;
  timestamp: number;
  blockNumber: number;
}

export interface OnChainSecurityEvent {
  id: string;
  type: "FreezeToggled" | "RecipientUpdated" | "VaultFunded" | "PaymentApproved";
  title: string;
  detail: string;
  txHash: string;
  blockNumber: number;
  timestamp?: number;
}

export interface VaultStatusData {
  balanceAvax: string;
  perPaymentCapAvax: string;
  dailyLimitAvax: string;
  remainingTodayAvax: string;
  frozen: boolean;
  owner: string;
  agent: string;
  agentGasBalanceAvax: string;
  totalApprovedPayments: number;
  windowResetAt: number;
}

export interface VaultStatusPayload {
  configured: boolean;
  missingEnv: string[];
  contractAddress: string | null;
  rpcConnected: boolean;
  latestBlock?: number;
  syncedAt?: number;
  rpcError?: string;
  status?: VaultStatusData;
  recipients: RecipientItem[];
  approvedPayments: ApprovedTxItem[];
  securityEvents: OnChainSecurityEvent[];
}

export interface AgentPaymentResult {
  kind: "payment";
  outcome: "approved" | "blocked";
  reason: string;
  txHash: string | null;
  recordedOnChain: boolean;
  recipientName: string;
  recipientAddress: string;
  amountAvax: string;
  memo: string;
  timestamp: number;
}

export interface AgentTextResult {
  kind: "status" | "info";
  message: string;
}

export type AgentResponse = AgentPaymentResult | AgentTextResult;

export interface BlockedLogItem {
  id: string;
  recipientName: string;
  recipientAddress: string;
  amountAvax: string;
  memo: string;
  reason: string;
  txHash: string | null;
  recordedOnChain: boolean;
  timestamp: number;
  status: "Blocked" | "Rejected";
}

export interface TransactionRecord {
  id: string;
  description: string;
  recipientName: string;
  recipientAddress: string;
  amountAvax: string;
  timestamp: number;
  status: "Approved" | "Blocked" | "Rejected";
  detail: string;
  txHash: string | null;
  blockNumber?: number;
}
