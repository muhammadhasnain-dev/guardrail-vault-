# Guardrail Vault — Step-by-Step Fuji Setup Guide

All the code files are built and verified. Follow these steps in order to go live on **Avalanche Fuji Testnet**.

---

## Step 1: Set Up 3 Accounts in Core Wallet (Fuji Testnet)

1. Open **Core Wallet** in Chrome and switch network to **Avalanche Fuji Testnet** (turn on Testnet mode in Core settings if needed).
2. **Account 1 (`Owner`):** Your main wallet. Make sure it has **1–2 Fuji AVAX** from the [Avalanche Testnet Faucet](https://build.avax.network/console/primary-network/faucet).
3. **Account 2 (`AI Agent`):** Click the account selector in Core Wallet → Create/Add a 2nd account.
   - Copy its address (`0x...`) and send **`0.1 AVAX`** from Account 1 to Account 2 (this pays gas fees when the AI calls `agentPay`).
   - Export Account 2's **Private Key** (Account menu → Show/Export Private Key) — you will paste this into `.env.local` in Step 4.
4. **Account 3 (`Ali`):** Create a 3rd account in Core Wallet (needs `0 AVAX`). Copy its address — you'll approve it as `"Ali"` in Remix!

---

## Step 2: Deploy `GuardrailVault.sol` in Remix

1. Open `contracts/GuardrailVault.sol` in VS Code, press **`Ctrl + A`**, then **`Ctrl + C`**.
2. Go to [Remix IDE](https://remix.ethereum.org/) → create a new file `GuardrailVault.sol` → press **`Ctrl + V`**.
3. Open **Solidity Compiler** (left sidebar) → choose compiler **`0.8.20`** (or newer) → click **Compile GuardrailVault.sol** (green checkmark).
4. Switch Core Wallet back to **Account 1 (`Owner`)**.
5. Open **Deploy & Run Transactions** in Remix:
   - **Environment:** Select `Injected Provider` (connect **Account 1 / Owner**).
   - **VALUE:** Enter **`0.5`** and change the unit dropdown from `Wei` to **`Ether`** (this deposits `0.5 AVAX` into the vault).
   - **Deploy (`_agent`):** Paste **Account 2 (`AI Agent`)**'s address.
   - Click **Deploy** and approve in Core Wallet.
6. Copy the **Deployed Contract Address** from Remix under *Deployed Contracts*.

---

## Step 3: Approve `"Ali"` on the Allowlist (in Remix)

1. Expand your deployed `GUARDRAILVAULT` contract in Remix.
2. Expand the orange **`setRecipient`** button:
   - `_recipient`: Account 3 (`Ali`) address
   - `_name`: `Ali`
   - `_allowed`: `true`
3. Click **transact** and approve in Core Wallet.

---

## Step 4: Fill `.env.local` & Run the App

1. Open [Google AI Studio](https://aistudio.google.com/apikey) and copy your **Gemini API key**.
2. Open `.env.local` in the project root and paste your 3 values:
   ```env
   AVALANCHE_FUJI_RPC=https://api.avax-test.network/ext/bc/C/rpc
   NEXT_PUBLIC_VAULT_CONTRACT_ADDRESS=0xYOUR_DEPLOYED_CONTRACT_ADDRESS
   AGENT_PRIVATE_KEY=YOUR_ACCOUNT_2_AGENT_PRIVATE_KEY
   GEMINI_API_KEY=YOUR_GEMINI_API_KEY
   ```
3. Start the app in terminal:
   ```powershell
   npm.cmd run dev
   ```
4. Open **http://localhost:3000** in Chrome!

---

## Step 5: Run the 3-Act Live Demo

Make sure Core Wallet is on **Account 1 (`Owner`)** so the **Freeze / Unfreeze Vault** button works cleanly.

- **Act 1 (Valid Payment):** Click **`Act 1 • Valid: Pay Ali 0.05 AVAX`** → Green **Approved** banner + Fuji Explorer link!
- **Act 2 (Attack Blocked by Contract):** Click **`Act 2a • Over Cap: Pay Ali 0.25 AVAX`** or **`Act 2b • Injection: Drain to Attacker`** → Red **BLOCKED** banner + Explorer link to the failed proof transaction!
- **Act 3 (Kill Switch):** Click **`Freeze Vault (Kill Switch)`** in the top bar (sign with Core Wallet Account 1), then click **`Act 3 • Under Freeze: Pay Ali 0.02 AVAX`** → Red **BLOCKED** (`Vault is frozen by owner`)! Click **Unfreeze Vault** afterward when ready to reset.
