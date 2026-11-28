# Guardrail Vault

**Give AI a wallet without handing over yours.**

Think of Guardrail Vault as a company card for your AI: a spending limit, approved recipients, and a kill switch it cannot override, enforced on **Avalanche Fuji**.

## Problem

Telling an AI *"never spend more than 0.1 AVAX"* in a prompt is a soft rule. Prompt injection, hallucinations, or bad tool calls can bypass it. Giving an AI agent your main wallet is too risky, and giving it no access makes it useless.

## Solution

**Guardrail Vault** holds funds inside a Solidity smart contract (`GuardrailVault.sol`) on Avalanche Fuji. The AI agent gets a separate, gas-only helper wallet that can only call `agentPay()`. Every payment is checked on-chain against rules set by the Owner.

### On-Chain Guardrails (`contracts/GuardrailVault.sol`)
- **Max per payment:** `0.1 AVAX` cap per transaction.
- **Daily budget:** `0.3 AVAX` rolling 24-hour spending limit.
- **Approved recipients:** On-chain allowlist of named addresses (e.g., `Ali`).
- **Emergency Kill Switch:** Owner-only `setFrozen()` circuit breaker signed via Core Wallet.
- **Owner-only governance:** The AI agent cannot edit limits, change recipients, or withdraw vault funds.

### Deployed Contract (Avalanche Fuji Testnet)
- **Contract Address:** `0xD157e7112A3D2D522EBe069B27Adf8C4F0CfAbbe`
- **Explorer:** https://explorer-test.avax.network/c-chain/address/0xD157e7112A3D2D522EBe069B27Adf8C4F0CfAbbe

## Tech Stack
- **Smart Contract:** Solidity `^0.8.20` on Avalanche Fuji C-Chain (deployed & verified via Remix + Core Wallet)
- **AI Agent:** Google Gemini (`@google/genai`, `gemini-3.8-flash` function calling)
- **Frontend & API:** Next.js 15, React 19, TypeScript, Tailwind CSS, `ethers` v6

## Local Setup
1. Copy `.env.local.example` to `.env.local` and fill in `NEXT_PUBLIC_VAULT_CONTRACT_ADDRESS`, `AGENT_PRIVATE_KEY`, and `GEMINI_API_KEY`.
2. Install dependencies and run:
   ```bash
   npm install
   npm run dev
   ```
3. Open `http://localhost:3000`.
