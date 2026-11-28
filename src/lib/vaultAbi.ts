export const FUJI_CHAIN_ID = 43113;
export const FUJI_CHAIN_ID_HEX = "0xa869";
export const DEFAULT_FUJI_RPC = "https://api.avax-test.network/ext/bc/C/rpc";
export const FUJI_EXPLORER_BASE = "https://testnet.snowtrace.io";
export const FUJI_AVAX_EXPLORER_BASE = "https://explorer-test.avax.network/c-chain";

export function explorerTxUrl(txHash: string): string {
  return `${FUJI_AVAX_EXPLORER_BASE}/tx/${txHash}`;
}

export function explorerAddressUrl(address: string): string {
  return `${FUJI_AVAX_EXPLORER_BASE}/address/${address}`;
}

export const GUARDRAIL_VAULT_ABI = [
  "function owner() view returns (address)",
  "function agent() view returns (address)",
  "function frozen() view returns (bool)",
  "function perPaymentCap() view returns (uint256)",
  "function dailyLimit() view returns (uint256)",
  "function dailySpent() view returns (uint256)",
  "function totalApprovedPayments() view returns (uint256)",
  "function getRemainingDailyLimit() view returns (uint256)",
  "function getVaultStatus() view returns (uint256 balance, uint256 _perPaymentCap, uint256 _dailyLimit, uint256 remainingToday, bool _frozen, address _owner, address _agent, uint256 _totalApprovedPayments, uint256 windowResetAt)",
  "function getRecipients() view returns (address[] addresses, string[] names, bool[] allowedFlags)",
  "function agentPay(address payable _to, uint256 _amount, string _memo)",
  "function setFrozen(bool _frozen)",
  "function setRecipient(address _recipient, string _name, bool _allowed)",
  "function deposit() payable",
  "event PaymentApproved(address indexed recipient, string recipientName, uint256 amount, string memo, uint256 timestamp)",
  "event FreezeToggled(bool frozen, uint256 timestamp)",
  "event VaultFunded(address indexed sender, uint256 amount)",
  "event RecipientUpdated(address indexed recipient, string name, bool allowed)"
] as const;
