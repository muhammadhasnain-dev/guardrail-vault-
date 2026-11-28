# Guardrail Vault

Give AI a wallet without handing over yours.

Think of it as a company card for your AI. It has a spending limit, approved recipients and a kill switch it cannot override, all enforced on Avalanche Fuji.

## The problem

AI agents are starting to spend money. But telling an AI never to spend more than 0.1 AVAX in a prompt is only a soft rule. Prompt injection, hallucinations or a bad tool call can break it. Giving the AI your main wallet is too risky, and giving it no access makes it useless.

## My idea

Don't trust the AI, trust the rules.

I keep the funds inside a smart contract, not in the AI's hands. The AI only gets a small helper wallet that holds gas and can do one thing, call agentPay. Every payment is checked on-chain against rules that only the owner can change.

## What the contract enforces

Max per payment. No single payment can go above 0.1 AVAX.

Daily budget. Total spending is capped at 0.3 AVAX per rolling 24 hours.

Approved recipients. Only addresses on the owner's list can be paid, for example Ali.

Kill switch. The owner can freeze all AI spending with one signature using setFrozen.

Owner-only control. The AI cannot change limits, edit recipients or withdraw funds.

## How it works

1. You set the rules in the contract
2. You type a request in plain English like Pay Ali 0.05 AVAX for design work
3. Gemini turns it into a payment call and is never told the spending rules
4. The contract checks the payment. Safe ones go through and everything else is blocked

Blocked attempts can also be recorded on-chain so anyone can verify them on the Fuji Explorer.

## Try it

The dashboard has four demo buttons.

Normal payment goes through.
Too much money is blocked by the max per payment rule.
Tricked AI attack is blocked even though the AI was fooled.
Payment while frozen is blocked by the kill switch.

## Live contract

Network: Avalanche Fuji C-Chain
Address: 0xD157e7112A3D2D522EBe069B27Adf8C4F0CfAbbe
Explorer: https://explorer-test.avax.network/c-chain/address/0xD157e7112A3D2D522EBe069B27Adf8C4F0CfAbbe

## Where it fits

- AI agents paying for APIs and tools with a daily budget
- Company bots handling invoices and payouts to approved vendors only
- DAO treasuries giving an AI a daily allowance while the rest stays locked

## Tech stack

- Smart contract in Solidity ^0.8.20, deployed and verified on Fuji with Remix and Core Wallet
- AI agent using Google Gemini with function calling
- Frontend and API built with Next.js 15, React 19, TypeScript and Tailwind CSS
- Blockchain access with ethers v6

## Run it locally

1. Copy .env.local.example to .env.local and fill in NEXT_PUBLIC_VAULT_CONTRACT_ADDRESS, AGENT_PRIVATE_KEY and GEMINI_API_KEY
2. Use a gas-only helper wallet for AGENT_PRIVATE_KEY, never your main wallet
3. Install and start with the commands below

```bash
npm install
npm run dev
```

4. Open http://localhost:3000

## Project structure

- contracts/GuardrailVault.sol is the smart contract
- app/ has the Next.js pages and API routes

## Built by

Muhammad Hasnain for the Team1 Pakistan Basecamp Hackathon

Let the AI act, but keep the limits where it can't touch them.
