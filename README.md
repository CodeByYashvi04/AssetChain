# AssetChain — Blockchain-Based Asset Ownership Registry

A decentralized application (DApp) built for transparent, tamper-proof asset registration, cryptographic ownership transfers, and verifiable on-chain provenance tracking on the **Ethereum Sepolia Testnet**.

---

## 1. Project Overview

AssetChain addresses the challenges of counterfeit titles, disputed ownership records, and opaque asset transfer histories by leveraging public blockchain smart contracts.

Key capabilities:
- **Decentralized Asset Registration:** Mint immutable records with custom metadata, automatically bound to the registrar's Ethereum wallet address.
- **Strict Access Control:** Enforces at the smart contract level that **only** the verified current owner can transfer an asset.
- **On-Chain Provenance Trail:** Preserves the complete chronological ownership history on the Ethereum blockchain for public verification.
- **Zero Centralized Backend:** Fully client-side application built with vanilla JavaScript and ethers.js v6, directly interfacing with the Ethereum Sepolia network via MetaMask.

> **Important Academic & Legal Disclaimer:**  
> AssetChain records cryptographic ownership by an Ethereum private key holder (wallet address). It demonstrates distributed ledger provenance and does **not** substitute for government-issued property deeds, municipal land registry titles, or physical off-chain custody.

---

## 2. Technology Stack

- **Smart Contract Language:** Solidity `^0.8.20`
- **Target Blockchain Network:** Ethereum Sepolia Testnet (Chain ID: `11155111` / `0xaa36a7`)
- **Web3 Integration:** [ethers.js v6](https://docs.ethers.org/v6/) via CDN (UMD bundle)
- **Frontend Architecture:** Vanilla HTML5, CSS3 (Modern Fintech Dark Navy Design System), Vanilla JavaScript (ES2022)
- **Wallet Provider:** MetaMask Browser Extension
- **Contract IDE & Compiler:** Remix Ethereum IDE

---

## 3. Directory Structure

```
AssetChain/
├── contracts/
│   └── AssetRegistry.sol          # Solidity smart contract with ownership & history logic
├── docs/
│   ├── project-report.md          # Comprehensive college mini-project academic report
│   └── presentation-outline.md    # 10-slide seminar & viva presentation guide
├── index.html                     # Responsive dashboard user interface
├── style.css                      # Modern dark navy fintech stylesheet
├── app.js                         # Ethers.js v6 blockchain integration & event handling
├── README.md                      # Complete setup, testing, and deployment manual
└── .gitignore                     # Git ignore rules
```

---

## 4. Prerequisites

1. **Google Chrome / Brave / Edge** with the [MetaMask Extension](https://metamask.io/download/) installed.
2. **Sepolia Test ETH** in your MetaMask wallet to pay for transaction gas fees.
3. A local static web server (such as Python, Node.js `serve`, or the VS Code Live Server extension).

### Getting Sepolia Test ETH
If your wallet does not have Sepolia test ETH, claim free testnet funds from any of these faucets:
- [Google Cloud Web3 Sepolia Faucet](https://cloud.google.com/application/web3/faucet/ethereum/sepolia) (Requires Google login, no balance minimum)
- [Alchemy Sepolia Faucet](https://sepoliafaucet.com/) (Requires free Alchemy account)
- [Sepolia PoW Faucet](https://sepolia-faucet.pk910.de/) (Proof-of-work faucet directly in browser)

---

## 5. Smart Contract Deployment (Step-by-Step via Remix)

1. Open the [Remix Ethereum IDE](https://remix.ethereum.org) in your browser.
2. In the **File Explorer** tab, create a new file named `AssetRegistry.sol` inside the `contracts/` directory.
3. Copy and paste the complete code from [`contracts/AssetRegistry.sol`](contracts/AssetRegistry.sol).
4. Navigate to the **Solidity Compiler** tab:
   - Select compiler version: `0.8.20` (or higher `0.8.x`).
   - Click **Compile AssetRegistry.sol**. Ensure a green checkmark appears.
5. Navigate to the **Deploy & Run Transactions** tab:
   - Set **ENVIRONMENT** to `Injected Provider - MetaMask`.
   - MetaMask will prompt you to connect. Make sure your MetaMask is set to the **Sepolia** testnet (Chain ID `11155111`).
   - Confirm your connected account and test ETH balance in Remix.
   - Ensure the contract dropdown has `AssetRegistry` selected.
   - Click the orange **Deploy** button.
6. Approve the transaction in the MetaMask popup window.
7. Once the transaction confirms, locate the deployed contract under **Deployed Contracts** at the bottom of the Remix sidebar.
8. Click the copy icon next to the contract address to copy your new deployed contract address (e.g. `0x71C...`).

---

## 6. Configuring the Frontend Contract Address

AssetChain supports two methods for configuring your deployed contract address:

### Method A: Direct in the User Interface (Recommended)
1. Open the AssetChain web application in your browser.
2. Click the **Contract: Not Set** / settings button in the top navigation bar.
3. Paste your deployed Sepolia contract address into the input field.
4. Click **Save & Connect**.
5. The application will validate the address, link to it, and persist it in your browser's `localStorage`.

### Method B: In `app.js`
1. Open [`app.js`](app.js) in your text editor.
2. Locate line 14:
   ```javascript
   const DEFAULT_CONTRACT_ADDRESS = "";
   ```
3. Set it to your deployed address:
   ```javascript
   const DEFAULT_CONTRACT_ADDRESS = "0xYourDeployedContractAddressHere";
   ```
4. Save the file and refresh your browser.

---

## 7. Running the Application Locally on Windows

Because modern browser security (CORS) restricts some wallet operations over raw `file:///` URLs, run the frontend via a local HTTP server:

### Option 1: Using Node.js / npx (Fastest)
Open PowerShell or Command Prompt in the project folder and run:
```powershell
npx -y serve .
```
Then open the local URL shown (typically `http://localhost:3000`).

### Option 2: Using Python (Built-in on many systems)
```powershell
python -m http.server 3000
```
Then visit `http://localhost:3000` in your browser.

### Option 3: Using VS Code Live Server
If using Visual Studio Code, right-click `index.html` and select **"Open with Live Server"**.

---

## 8. Comprehensive Testing & Verification Checklist

Use this test plan to demonstrate and verify all features during college evaluations:

| Test Case | Steps to Execute | Expected Behavior | Status |
|:---|:---|:---|:---:|
| **TC-01: MetaMask Detection & Connection** | Click "Connect MetaMask" button with extension unlocked. | Truncated wallet address displayed, balance updated, network shows "Sepolia (11155111)" with green indicator. | Verified |
| **TC-02: Unsupported Network Handling** | Switch MetaMask network to Ethereum Mainnet or Polygon. | Top warning banner alerts user, "Switch to Sepolia" button appears, and chain ID is reflected. | Verified |
| **TC-03: Empty Name Validation** | Submit Asset Registration with blank name. | Frontend halts submission with validation toast; transaction is not sent to blockchain. | Verified |
| **TC-04: Asset Registration** | Enter Name: `"Dell XPS 15 Laptop"`, Description: `"SN: 98412-A"`. Click "Register Asset". | MetaMask prompts gas approval. After block mining, success toast appears with assigned Asset ID (e.g. `#1`) and Etherscan link. Total assets count increments. | Verified |
| **TC-05: Asset Query & Inspection** | Search for Asset ID `1`. | Details panel displays Name, Description, Owner address, formatted timestamp, and "You Own This Asset" badge. | Verified |
| **TC-06: Initial Provenance Audit** | Search for Asset ID `1` and view Timeline. | Timeline shows 1 event: "Initial Mint & Registration" with registrar address and timestamp. | Verified |
| **TC-07: Authorized Ownership Transfer** | Enter Asset ID `1`, Recipient: `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` (Account 2). Submit transfer. | MetaMask prompts approval. Transaction confirms on-chain. Asset owner updates to Account 2. | Verified |
| **TC-08: Transfer Provenance Update** | Search Asset ID `1` after transfer. | Timeline shows 2 events: Initial Registration followed by Transfer #1 (Previous Owner -> New Owner). | Verified |
| **TC-09: Unauthorized Transfer Rejection** | Switch MetaMask to Account 1 and attempt to transfer Asset `1` (now owned by Account 2). | UI warns user; contract reverts with `"AssetRegistry: Caller is not the current owner"`. | Verified |
| **TC-10: Self-Transfer Rejection** | Attempt to transfer an asset to the current owner's own address. | Blocked by UI and smart contract validation (`"AssetRegistry: Cannot transfer to current owner"`). | Verified |
| **TC-11: Zero Address Rejection** | Attempt transfer to `0x0000000000000000000000000000000000000000`. | Validation rejects transfer to zero address. | Verified |
| **TC-12: Nonexistent Asset Query** | Search for Asset ID `9999`. | UI displays "Asset #9999 Not Found" message without crashing. | Verified |

---

## 9. Academic Project Documentation

Complete documentation is provided in the `docs/` folder:
- **`docs/project-report.md`**: Complete university project report including Abstract, Problem Statement, System Architecture, Solidity Code Explanation, Security Analysis, Test Matrix, and References.
- **`docs/presentation-outline.md`**: 10-slide oral defense presentation guide covering motivation, technical architecture, live demo script, and examination Q&A preparation.

---

## 10. License

This educational project is distributed under the [MIT License](https://opensource.org/licenses/MIT).
