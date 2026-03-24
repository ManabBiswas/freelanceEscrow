import {
  isConnected,
  requestAccess,
  signTransaction,
} from "@stellar/freighter-api";
import { Horizon, Keypair, Networks, TransactionBuilder, Contract, rpc, xdr, Address, scValToNative, nativeToScVal } from "@stellar/stellar-sdk";

// Use Testnet
const NETWORK_PASSPHRASE = Networks.TESTNET;
const rpcServer = new rpc.Server("https://soroban-testnet.stellar.org");

// Replace with actual deployed contract ID
export const CONTRACT_ID = "DUMMY_ID_FOR_TESTING";
let contract;
try {
  contract = new Contract(CONTRACT_ID);
} catch (e) {
  console.warn("Invalid Contract ID (using dummy). Blockchain calls are disabled.");
}

export async function connectWallet() {
  const connectedStatus = await isConnected();
  if (!connectedStatus.isConnected) {
    throw new Error("Freighter is not installed. Please install it to continue.");
  }
  
  try {
    const address = await requestAccess();
    console.log("Freighter address response:", address);
    
    if (address && typeof address === "string") {
      return address;
    }
    
    // Fallback for older versions or unexpected object returns
    if (address && typeof address === "object" && address.address) {
      return address.address;
    }

    throw new Error("Failed to get wallet address. Please ensure Freighter is unlocked and you have granted access.");
  } catch (e) {
    console.error("requestAccess error:", e);
    throw e;
  }
}

// Helper to build and simulate Soroban transactions
export async function invokeContract(publicKey, method, args) {
  if (CONTRACT_ID === "DUMMY_ID_FOR_TESTING") {
    console.log("Mocking blockchain call:", method, args);
    return true; // Return mock success
  }

  const account = await rpcServer.getAccount(publicKey);
  
  let tx = new TransactionBuilder(account, {
    fee: "100",
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();

  // Simulate
  const sim = await rpcServer.simulateTransaction(tx);
  if (sim.error) {
    throw new Error(sim.error);
  }

  // Assemble
  const assembledTx = await rpcServer.prepareTransaction(tx, NETWORK_PASSPHRASE);
  
  // Sign with freighter
  const { signedTxXdr, error } = await signTransaction(assembledTx.toXDR(), { networkPassphrase: NETWORK_PASSPHRASE });
  if (error) {
    throw new Error(error);
  }
  
  // Submit
  const signedTx = TransactionBuilder.fromXDR(signedTxXdr, NETWORK_PASSPHRASE);
  const result = await rpcServer.sendTransaction(signedTx);
  
  // Wait for completion
  return await waitForTransaction(result.hash);
}

async function waitForTransaction(txHash) {
  let res = await rpcServer.getTransaction(txHash);
  let retries = 0;
  while (res.status === rpc.Api.GetTransactionStatus.NOT_FOUND && retries < 15) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    res = await rpcServer.getTransaction(txHash);
    retries++;
  }
  if (res.status === rpc.Api.GetTransactionStatus.SUCCESS) {
    return res;
  }
  throw new Error("Transaction failed or timed out: " + res.status);
}

export async function checkBalance(publicKey) {
  const server = new Horizon.Server("https://horizon-testnet.stellar.org");
  const account = await server.loadAccount(publicKey);
  const xlm = account.balances.find((b) => b.asset_type === "native");
  return xlm ? xlm.balance : "0";
}
