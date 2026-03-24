# Stellar Freelance Escrow: Secure Milestone Payments 💸

A fully functional, decentralized Web3 application built on the **Stellar Soroban** blockchain. This dApp allows clients and freelancers to securely manage payments through a milestone-based escrow system, featuring a premium fintech frontend and an optimized Rust smart contract.

## Deployment Details

*   **Contract ID / Address:** `CCR4NOAV6DBP4LKDYL7JMV3G7XS6A25QUUXWVUALQXXOJMEWEVR4IMKR`
*   **Network:** Stellar Testnet
*   **Deployment Link:** `[Insert Deployment URL Here]` (e.g., Vercel / Netlify)

### Dashboard Preview

![Dashboard Screenshot](./frontend/src/assets/dashboard.png)

### On-Chain Verification

![Stellar Lab Explorer](./frontend/src/assets/labStellar.png)

## Features ✨

*   **Non-Custodial Wallet Integration:** Securely connect and sign transactions using the [Freighter Browser Extension](https://www.freighter.app/).
*   **Milestone-Based Escrow:** Initialize escrows with specific amounts, clients, and freelancers.
*   **Secure Fund Management:** Funds are held securely in the contract and only released upon client approval or refunded under specific conditions.
*   **Work Submission & Approval:** Streamlined flow for freelancers to submit work and clients to Approve/Refund.
*   **Real-time Status Tracking:** Monitor escrow states (Pending, Funded, Submitted, Completed, Refunded, Cancelled) directly from the blockchain.
*   **Premium Fintech UI:** A beautiful, responsive frontend built with React, Vite, and Vanilla CSS, offering a smooth user experience.

## Project Architecture 🏗️

The project is divided into two main components:

1.  **Smart Contract (`/contracts/escrow`)**: Written in Rust using the Soroban SDK (v25). It handles core escrow logic, including status transitions and secure token transfers.
2.  **Frontend (`/frontend`)**: A React + Vite Web3 application that interacts with the deployed contract on the Stellar Testnet.

---

## Getting Started 🚀

### Prerequisites

*   [Node.js](https://nodejs.org/) (v18+)
*   [Rust](https://www.rust-lang.org/) (v1.80+)
*   [Stellar CLI](https://developers.stellar.org/docs/build/smart-contracts/getting-started/setup)
*   [Freighter Wallet Extension](https://www.freighter.app/)

### 1. Smart Contract (Phase A)

The contract is already deployed, but if you wish to deploy it yourself:

1.  **Build and Optimize**:
    ```bash
    cargo build --target wasm32-unknown-unknown --release
    stellar contract optimize --wasm target/wasm32-unknown-unknown/release/escrow.wasm
    ```
2.  **Run Unit Tests**:
    ```bash
    cargo test
    ```
3.  **Deploy**:
    ```bash
    stellar contract deploy --wasm target/wasm32-unknown-unknown/release/escrow.optimized.wasm --source-account <your-account> --network testnet
    ```

### 2. Frontend Application (Phase B)

1.  Navigate to the frontend directory:
    ```bash
    cd frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the development server:
    ```bash
    npm run dev
    ```
4.  Open `http://localhost:5173`.

### Connecting your Wallet
1.  Install the **Freighter extension**.
2.  Switch the network to **Testnet**.
3.  Fund your account via [Stellar laboratory Friendbot](https://laboratory.stellar.org/#account-creator?network=test).
4.  Click **CONNECT WALLET** in the dashboard header.

## Automation & Tools 📜

The root directory contains a `Makefile` (if supported) and standard cargo tools to streamline the Soroban workflow:

*   `cargo build`: Compiles the contract to WASM.
*   `stellar contract optimize`: Generates the smaller, more efficient `.optimized.wasm` file.
*   `cargo test`: Runs all Rust unit tests for the smart contract.

---
Built with 🧡 on **Stellar Soroban**.
