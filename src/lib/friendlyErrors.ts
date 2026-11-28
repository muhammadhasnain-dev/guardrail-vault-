/**
 * Maps raw smart-contract / RPC error strings into plain-English sentences.
 * Never exposes raw "execution reverted" or hex calldata text to the user.
 */
export function toFriendlyContractError(rawMessage: string | null | undefined): string {
  if (!rawMessage || typeof rawMessage !== "string") {
    return "Blocked by the smart contract";
  }

  const trimmed = rawMessage.trim();
  const lower = trimmed.toLowerCase();

  if (
    lower.includes("exceedsperTxcap".toLowerCase()) ||
    lower.includes("per-payment cap") ||
    lower.includes("per payment cap")
  ) {
    return "Blocked: over the max per payment";
  }

  if (
    lower.includes("exceedsdailylimit") ||
    lower.includes("daily spending limit") ||
    lower.includes("daily limit")
  ) {
    return "Blocked: the daily budget is used up. It resets as the 24-hour window rolls.";
  }

  if (
    lower.includes("recipientnotapproved") ||
    lower.includes("not on owner allowlist") ||
    lower.includes("allowlist")
  ) {
    return "Blocked: recipient isn't on the approved list";
  }

  if (
    lower.includes("vaultfrozen") ||
    lower.includes("vault is frozen") ||
    lower.includes("kill switch active")
  ) {
    return "Blocked: vault is frozen, no payments allowed";
  }

  if (lower.includes("insufficient vault balance")) {
    return "Blocked: not enough money in the vault";
  }

  if (lower.includes("amount must be greater than zero")) {
    return "Blocked: payment amount must be greater than zero";
  }

  if (lower.includes("only authorized ai agent")) {
    return "Blocked: only the authorized AI wallet can request payments";
  }

  if (lower.includes("gas fees") || lower.includes("insufficient funds")) {
    return "AI helper wallet needs a little AVAX for gas fees";
  }

  if (lower.includes("user rejected") || lower.includes("action_rejected")) {
    return "Action cancelled in Core Wallet";
  }

  if (
    lower.includes("execution reverted") ||
    lower.includes("call_exception") ||
    lower.includes("0x")
  ) {
    return "Blocked by the smart contract";
  }

  return trimmed;
}
