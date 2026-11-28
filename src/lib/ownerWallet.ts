import { ethers } from "ethers";
import {
  DEFAULT_FUJI_RPC,
  FUJI_CHAIN_ID,
  FUJI_CHAIN_ID_HEX,
  GUARDRAIL_VAULT_ABI,
} from "./vaultAbi";

interface EthereumProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
}

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

export async function toggleVaultFreezeWithOwnerWallet(
  contractAddress: string,
  expectedOwnerAddress: string,
  targetFrozen: boolean
): Promise<{ txHash: string; ownerAddress: string }> {
  if (typeof window === "undefined" || !window.ethereum) {
    throw new Error(
      "Core Wallet (or MetaMask) not detected in this browser. Install or unlock Core Wallet."
    );
  }

  const browserProvider = new ethers.BrowserProvider(window.ethereum);
  await browserProvider.send("eth_requestAccounts", []);

  // Ensure wallet is on Avalanche Fuji Testnet (43113)
  const network = await browserProvider.getNetwork();
  if (Number(network.chainId) !== FUJI_CHAIN_ID) {
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: FUJI_CHAIN_ID_HEX }],
      });
    } catch (switchErr: unknown) {
      const code = (switchErr as { code?: number })?.code;
      if (code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: FUJI_CHAIN_ID_HEX,
              chainName: "Avalanche Fuji C-Chain",
              nativeCurrency: {
                name: "Avalanche",
                symbol: "AVAX",
                decimals: 18,
              },
              rpcUrls: [DEFAULT_FUJI_RPC],
              blockExplorerUrls: ["https://explorer-test.avax.network/c-chain"],
            },
          ],
        });
      } else {
        throw new Error("Please switch Core Wallet to Avalanche Fuji Testnet.");
      }
    }
  }

  const refreshedProvider = new ethers.BrowserProvider(window.ethereum);
  const signer = await refreshedProvider.getSigner();
  const connectedAddress = await signer.getAddress();

  if (connectedAddress.toLowerCase() !== expectedOwnerAddress.toLowerCase()) {
    throw new Error(
      `Wrong wallet selected (${connectedAddress.slice(0, 6)}...${connectedAddress.slice(
        -4
      )}). Switch Core Wallet to the Owner account (${expectedOwnerAddress.slice(
        0,
        6
      )}...${expectedOwnerAddress.slice(-4)}).`
    );
  }

  const vault = new ethers.Contract(contractAddress, GUARDRAIL_VAULT_ABI, signer);
  const tx = await vault.setFrozen(targetFrozen);
  const receipt = await tx.wait();

  return {
    txHash: receipt?.hash || tx.hash,
    ownerAddress: connectedAddress,
  };
}
