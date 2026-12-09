/**
 * AssetChain — Blockchain Asset Ownership Registry
 * Frontend Logic (Vanilla JavaScript + Ethers.js v6)
 * Target Network: Ethereum Sepolia Testnet (Chain ID: 11155111 / 0xaa36a7)
 */

// ============================================================================
// 1. CONFIGURATION & CONTRACT ABI
// ============================================================================

/**
 * Configure your deployed contract address here, or paste it in the UI settings bar.
 * Leave empty ("") if you haven't deployed yet; the application UI will guide you.
 */
const DEFAULT_CONTRACT_ADDRESS = "0x90C7DF7db6108551cd706002Da34AeAB3e64224c";

// Sepolia Chain Configuration
const SEPOLIA_CHAIN_ID_DEC = 11155111n;
const SEPOLIA_CHAIN_ID_HEX = "0xaa36a7";
const SEPOLIA_EXPLORER_BASE = "https://sepolia.etherscan.io";

const SEPOLIA_NETWORK_PARAMS = {
    chainId: SEPOLIA_CHAIN_ID_HEX,
    chainName: "Ethereum Sepolia Testnet",
    nativeCurrency: {
        name: "Sepolia Ether",
        symbol: "SEP",
        decimals: 18
    },
    rpcUrls: ["https://rpc.sepolia.org", "https://ethereum-sepolia-rpc.publicnode.com"],
    blockExplorerUrls: [SEPOLIA_EXPLORER_BASE]
};

// Full ABI for AssetRegistry.sol matching contracts/AssetRegistry.sol
const ASSET_REGISTRY_ABI = [
    {
        "inputs": [
            { "internalType": "string", "name": "_name", "type": "string" },
            { "internalType": "string", "name": "_description", "type": "string" }
        ],
        "name": "registerAsset",
        "outputs": [
            { "internalType": "uint256", "name": "assetId", "type": "uint256" }
        ],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "uint256", "name": "_assetId", "type": "uint256" },
            { "internalType": "address", "name": "_newOwner", "type": "address" }
        ],
        "name": "transferAsset",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "uint256", "name": "_assetId", "type": "uint256" }
        ],
        "name": "getAsset",
        "outputs": [
            { "internalType": "uint256", "name": "id", "type": "uint256" },
            { "internalType": "string", "name": "name", "type": "string" },
            { "internalType": "string", "name": "description", "type": "string" },
            { "internalType": "address", "name": "owner", "type": "address" },
            { "internalType": "uint256", "name": "registrationTimestamp", "type": "uint256" },
            { "internalType": "bool", "name": "exists", "type": "bool" }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "uint256", "name": "_assetId", "type": "uint256" }
        ],
        "name": "getOwnershipHistory",
        "outputs": [
            {
                "components": [
                    { "internalType": "address", "name": "previousOwner", "type": "address" },
                    { "internalType": "address", "name": "newOwner", "type": "address" },
                    { "internalType": "uint256", "name": "timestamp", "type": "uint256" },
                    { "internalType": "string", "name": "activityType", "type": "string" }
                ],
                "internalType": "struct AssetRegistry.OwnershipRecord[]",
                "name": "",
                "type": "tuple[]"
            }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            { "internalType": "uint256", "name": "_assetId", "type": "uint256" }
        ],
        "name": "assetExists",
        "outputs": [
            { "internalType": "bool", "name": "", "type": "bool" }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "getTotalAssets",
        "outputs": [
            { "internalType": "uint256", "name": "", "type": "uint256" }
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "anonymous": false,
        "inputs": [
            { "indexed": true, "internalType": "uint256", "name": "assetId", "type": "uint256" },
            { "indexed": false, "internalType": "string", "name": "name", "type": "string" },
            { "indexed": true, "internalType": "address", "name": "owner", "type": "address" },
            { "indexed": false, "internalType": "uint256", "name": "timestamp", "type": "uint256" }
        ],
        "name": "AssetRegistered",
        "type": "event"
    },
    {
        "anonymous": false,
        "inputs": [
            { "indexed": true, "internalType": "uint256", "name": "assetId", "type": "uint256" },
            { "indexed": true, "internalType": "address", "name": "previousOwner", "type": "address" },
            { "indexed": true, "internalType": "address", "name": "newOwner", "type": "address" },
            { "indexed": false, "internalType": "uint256", "name": "timestamp", "type": "uint256" }
        ],
        "name": "OwnershipTransferred",
        "type": "event"
    }
];

// ============================================================================
// 2. STATE MANAGEMENT
// ============================================================================

const AppState = {
    provider: null,
    signer: null,
    userAddress: null,
    chainId: null,
    contractAddress: null,
    contractReadOnly: null,
    contractWithSigner: null,
    isConnected: false,
    isSepolia: false
};

// ============================================================================
// 3. DOM ELEMENT REFERENCES
// ============================================================================

const DOM = {
    // Top Bar & Controls
    connectWalletBtn: document.getElementById("connectWalletBtn"),
    connectWalletText: document.getElementById("connectWalletText"),
    networkPill: document.getElementById("networkPill"),
    networkNameText: document.getElementById("networkNameText"),
    toggleConfigBtn: document.getElementById("toggleConfigBtn"),
    contractStatusBadge: document.getElementById("contractStatusBadge"),
    configBar: document.getElementById("configBar"),
    contractAddressInput: document.getElementById("contractAddressInput"),
    saveContractBtn: document.getElementById("saveContractBtn"),
    resetContractBtn: document.getElementById("resetContractBtn"),
    bannerContainer: document.getElementById("bannerContainer"),

    // Overview Stats
    statTotalAssets: document.getElementById("statTotalAssets"),
    statTotalAssetsSub: document.getElementById("statTotalAssetsSub"),
    statWalletAddress: document.getElementById("statWalletAddress"),
    statWalletBalance: document.getElementById("statWalletBalance"),
    statNetworkInfo: document.getElementById("statNetworkInfo"),
    statBlockNumber: document.getElementById("statBlockNumber"),
    statContractDisplay: document.getElementById("statContractDisplay"),
    contractExplorerLink: document.getElementById("contractExplorerLink"),
    contractStatusNote: document.getElementById("contractStatusNote"),

    // Register Form
    registerAssetForm: document.getElementById("registerAssetForm"),
    assetNameInput: document.getElementById("assetNameInput"),
    assetDescriptionInput: document.getElementById("assetDescriptionInput"),
    registerOwnerPreview: document.getElementById("registerOwnerPreview"),
    submitRegisterBtn: document.getElementById("submitRegisterBtn"),
    registerSpinner: document.getElementById("registerSpinner"),
    registerBtnText: document.getElementById("registerBtnText"),

    // Transfer Form
    transferAssetForm: document.getElementById("transferAssetForm"),
    transferAssetIdInput: document.getElementById("transferAssetIdInput"),
    verifyOwnershipQuickBtn: document.getElementById("verifyOwnershipQuickBtn"),
    transferNewOwnerInput: document.getElementById("transferNewOwnerInput"),
    submitTransferBtn: document.getElementById("submitTransferBtn"),
    transferSpinner: document.getElementById("transferSpinner"),
    transferBtnText: document.getElementById("transferBtnText"),
    transferAssetHint: document.getElementById("transferAssetHint"),

    // Search Form & Details Card
    searchAssetForm: document.getElementById("searchAssetForm"),
    searchAssetIdInput: document.getElementById("searchAssetIdInput"),
    submitSearchBtn: document.getElementById("submitSearchBtn"),
    searchSpinner: document.getElementById("searchSpinner"),
    searchBtnText: document.getElementById("searchBtnText"),
    searchEmptyState: document.getElementById("searchEmptyState"),
    activeAssetCard: document.getElementById("activeAssetCard"),
    detailAssetId: document.getElementById("detailAssetId"),
    ownerStatusPill: document.getElementById("ownerStatusPill"),
    detailAssetName: document.getElementById("detailAssetName"),
    detailAssetDescription: document.getElementById("detailAssetDescription"),
    detailAssetOwner: document.getElementById("detailAssetOwner"),
    detailOwnerEtherscanLink: document.getElementById("detailOwnerEtherscanLink"),
    detailAssetTimestamp: document.getElementById("detailAssetTimestamp"),
    quickPreloadTransferBtn: document.getElementById("quickPreloadTransferBtn"),

    // Timeline
    timelineEmptyState: document.getElementById("timelineEmptyState"),
    timelineEventsList: document.getElementById("timelineEventsList"),

    // Quick Browse
    quickBrowseList: document.getElementById("quickBrowseList"),
    refreshBrowseBtn: document.getElementById("refreshBrowseBtn"),

    // Toast Container
    toastContainer: document.getElementById("toastContainer")
};

// ============================================================================
// 4. UI HELPER & NOTIFICATION FUNCTIONS
// ============================================================================

/**
 * Format an Ethereum address for display (e.g. 0x1234...5678)
 */
function truncateAddress(address) {
    if (!address || address.length < 10) return address || "—";
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
}

/**
 * Format a UNIX timestamp (seconds) into local readable format
 */
function formatTimestamp(timestampSec) {
    if (!timestampSec) return "—";
    const date = new Date(Number(timestampSec) * 1000);
    return date.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZoneName: 'short'
    });
}

/**
 * Show a floating Toast notification
 */
function showToast(type, title, message, txHash = null, duration = 7000) {
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;

    let iconSvg = '';
    if (type === 'success') {
        iconSvg = `<svg class="toast-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
    } else if (type === 'error') {
        iconSvg = `<svg class="toast-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
    } else if (type === 'warning') {
        iconSvg = `<svg class="toast-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`;
    } else {
        iconSvg = `<svg class="toast-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#06b6d4" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
    }

    let linkHtml = '';
    if (txHash) {
        linkHtml = `<a href="${SEPOLIA_EXPLORER_BASE}/tx/${txHash}" target="_blank" rel="noopener noreferrer" class="toast-link">View on Sepolia Etherscan ↗</a>`;
    }

    toast.innerHTML = `
        ${iconSvg}
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${message}</div>
            ${linkHtml}
        </div>
        <button class="toast-close" aria-label="Close">&times;</button>
    `;

    toast.querySelector(".toast-close").addEventListener("click", () => {
        toast.remove();
    });

    DOM.toastContainer.appendChild(toast);

    if (duration > 0) {
        setTimeout(() => {
            if (toast.parentNode) {
                toast.style.opacity = '0';
                toast.style.transform = 'translateY(10px)';
                setTimeout(() => toast.remove(), 250);
            }
        }, duration);
    }
}

/**
 * Display top persistent alert banner
 */
function setBanner(type, message, actionBtn = null) {
    DOM.bannerContainer.innerHTML = '';
    if (!message) return;

    const banner = document.createElement("div");
    banner.className = `alert-banner ${type}`;

    const textGroup = document.createElement("div");
    textGroup.className = "alert-text-group";
    textGroup.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <span>${message}</span>
    `;

    banner.appendChild(textGroup);

    if (actionBtn) {
        banner.appendChild(actionBtn);
    }

    DOM.bannerContainer.appendChild(banner);
}

function clearBanner() {
    DOM.bannerContainer.innerHTML = '';
}

/**
 * Extract clean human-readable error messages from ethers.js or Solidity revert
 */
function parseErrorMessage(error) {
    if (!error) return "An unknown error occurred.";
    if (error.code === "ACTION_REJECTED" || error.code === 4001) {
        return "Transaction rejected by user in MetaMask.";
    }
    if (error.reason) {
        return error.reason.replace("execution reverted: ", "");
    }
    if (error.data && error.data.message) {
        return error.data.message;
    }
    if (error.shortMessage) {
        return error.shortMessage;
    }
    if (error.message) {
        if (error.message.includes("user rejected")) {
            return "Transaction cancelled by user.";
        }
        if (error.message.includes("AssetRegistry:")) {
            const match = error.message.match(/AssetRegistry:[^"]+/);
            if (match) return match[0];
        }
        return error.message.length > 120 ? error.message.substring(0, 120) + "..." : error.message;
    }
    return "Transaction failed on blockchain.";
}

// ============================================================================
// 5. CONTRACT ADDRESS CONFIGURATION
// ============================================================================

function initContractAddress() {
    // Check localStorage first, otherwise fallback to DEFAULT_CONTRACT_ADDRESS
    const stored = localStorage.getItem("assetchain_contract_address");
    const activeAddress = stored ? stored.trim() : DEFAULT_CONTRACT_ADDRESS.trim();

    DOM.contractAddressInput.value = activeAddress;
    updateContractAddress(activeAddress, false);
}

function updateContractAddress(address, saveToStorage = true) {
    const trimmed = (address || "").trim();

    if (trimmed && window.ethers && window.ethers.isAddress(trimmed)) {
        AppState.contractAddress = trimmed;
        if (saveToStorage) {
            localStorage.setItem("assetchain_contract_address", trimmed);
        }

        DOM.contractStatusBadge.textContent = `Contract: ${truncateAddress(trimmed)}`;
        DOM.contractStatusBadge.className = "status-indicator-inline status-ready";
        DOM.statContractDisplay.textContent = truncateAddress(trimmed);
        DOM.statContractDisplay.title = trimmed;
        DOM.contractExplorerLink.href = `${SEPOLIA_EXPLORER_BASE}/address/${trimmed}`;
        DOM.contractExplorerLink.classList.remove("hidden");
        DOM.contractStatusNote.textContent = "Active Sepolia Registry";

        initContractInstances();
        refreshRegistryOverview();
    } else {
        AppState.contractAddress = null;
        if (saveToStorage && !trimmed) {
            localStorage.removeItem("assetchain_contract_address");
        }
        DOM.contractStatusBadge.textContent = "Contract: Not Configured";
        DOM.contractStatusBadge.className = "status-indicator-inline status-pending";
        DOM.statContractDisplay.textContent = "Not Configured";
        DOM.contractExplorerLink.classList.add("hidden");
        DOM.contractStatusNote.textContent = "Paste deployed address in settings";
        AppState.contractReadOnly = null;
        AppState.contractWithSigner = null;

        updateNetworkAndBannerState();
    }
}

function initContractInstances() {
    if (!AppState.contractAddress || !AppState.provider) return;

    try {
        AppState.contractReadOnly = new ethers.Contract(
            AppState.contractAddress,
            ASSET_REGISTRY_ABI,
            AppState.provider
        );

        if (AppState.signer) {
            AppState.contractWithSigner = new ethers.Contract(
                AppState.contractAddress,
                ASSET_REGISTRY_ABI,
                AppState.signer
            );
        }
    } catch (err) {
        console.error("Error creating contract instances:", err);
    }
}

// ============================================================================
// 6. METAMASK & NETWORK INTEGRATION
// ============================================================================

async function checkMetaMaskAvailability() {
    if (typeof window.ethereum === "undefined") {
        setBanner("warning", "MetaMask extension is not detected. Please install MetaMask to interact with Sepolia.", null);
        DOM.networkNameText.textContent = "MetaMask Missing";
        DOM.networkPill.className = "network-badge not-connected";
        DOM.connectWalletBtn.disabled = true;
        return false;
    }
    return true;
}

async function initProvider() {
    if (!await checkMetaMaskAvailability()) return;

    try {
        // Ethers v6 BrowserProvider
        AppState.provider = new ethers.BrowserProvider(window.ethereum);

        // Fetch current network
        const network = await AppState.provider.getNetwork();
        AppState.chainId = network.chainId;
        AppState.isSepolia = (AppState.chainId === SEPOLIA_CHAIN_ID_DEC);

        // Check if accounts already authorized
        const accounts = await window.ethereum.request({ method: "eth_accounts" });
        if (accounts.length > 0) {
            await handleAccountsChanged(accounts);
        } else {
            updateUIForDisconnected();
        }

        updateNetworkAndBannerState();

        // Clear ownership status when the connected wallet changes
        if (DOM.transferAssetHint) {
            DOM.transferAssetHint.textContent = "";
        }

        // Recheck the currently entered asset for the new wallet
        if (AppState.userAddress && DOM.transferAssetIdInput.value.trim()) {
            DOM.verifyOwnershipQuickBtn.click();
        }

        initContractInstances();
    } catch (err) {
        console.error("Failed to initialize provider:", err);
    }
}

async function connectWallet() {
    if (!await checkMetaMaskAvailability()) {
        showToast("error", "MetaMask Missing", "Please install MetaMask extension from metamask.io");
        return;
    }

    try {
        DOM.connectWalletBtn.disabled = true;
        DOM.connectWalletText.textContent = "Connecting...";

        const accounts = await window.ethereum.request({
            method: "eth_requestAccounts"
        });

        await handleAccountsChanged(accounts);

        // Check network after connection
        if (!AppState.isSepolia) {
            await promptSwitchToSepolia();
        }

        showToast("success", "Wallet Connected", `Connected to ${truncateAddress(AppState.userAddress)}`);
    } catch (err) {
        console.error("Connection failed:", err);
        showToast("error", "Connection Failed", parseErrorMessage(err));
    } finally {
        DOM.connectWalletBtn.disabled = false;
        updateConnectButtonLabel();
    }
}

async function handleAccountsChanged(accounts) {
    if (accounts.length === 0) {
        updateUIForDisconnected();
    } else {
        AppState.userAddress = accounts[0];
        AppState.isConnected = true;
        AppState.signer = await AppState.provider.getSigner();

        DOM.statWalletAddress.textContent = truncateAddress(AppState.userAddress);
        DOM.statWalletAddress.title = AppState.userAddress;
        DOM.registerOwnerPreview.textContent = truncateAddress(AppState.userAddress);
        DOM.registerOwnerPreview.title = AppState.userAddress;

        await updateBalance();
        initContractInstances();
        refreshRegistryOverview();
    }
    updateConnectButtonLabel();
    updateNetworkAndBannerState();
}

async function handleChainChanged(chainIdHex) {
    // Chain changed, re-init provider & state
    AppState.provider = new ethers.BrowserProvider(window.ethereum);
    const network = await AppState.provider.getNetwork();
    AppState.chainId = network.chainId;
    AppState.isSepolia = (AppState.chainId === SEPOLIA_CHAIN_ID_DEC);

    if (AppState.isConnected) {
        AppState.signer = await AppState.provider.getSigner();
        await updateBalance();
    }

    initContractInstances();
    updateNetworkAndBannerState();
    refreshRegistryOverview();
}

async function updateBalance() {
    if (!AppState.userAddress || !AppState.provider) return;
    try {
        const balanceBigInt = await AppState.provider.getBalance(AppState.userAddress);
        const ethVal = parseFloat(ethers.formatEther(balanceBigInt)).toFixed(4);
        DOM.statWalletBalance.textContent = `Sepolia ETH Balance: ${ethVal} ETH`;
    } catch (e) {
        DOM.statWalletBalance.textContent = `Sepolia ETH Balance: Error reading`;
    }

    try {
        const block = await AppState.provider.getBlockNumber();
        DOM.statBlockNumber.textContent = `Latest Block: #${block}`;
    } catch (e) {
        DOM.statBlockNumber.textContent = `Latest Block: —`;
    }
}

function updateUIForDisconnected() {
    AppState.isConnected = false;
    AppState.userAddress = null;
    AppState.signer = null;
    AppState.contractWithSigner = null;

    DOM.statWalletAddress.textContent = "Not Connected";
    DOM.statWalletAddress.title = "";
    DOM.statWalletBalance.textContent = "Sepolia ETH Balance: —";
    DOM.registerOwnerPreview.textContent = "Connect wallet first";
    DOM.registerOwnerPreview.title = "";
    updateConnectButtonLabel();
}

function updateConnectButtonLabel() {
    if (AppState.isConnected && AppState.userAddress) {
        DOM.connectWalletText.textContent = truncateAddress(AppState.userAddress);
        DOM.connectWalletBtn.classList.remove("btn-primary");
        DOM.connectWalletBtn.classList.add("btn-secondary");
    } else {
        DOM.connectWalletText.textContent = "Connect MetaMask";
        DOM.connectWalletBtn.classList.add("btn-primary");
        DOM.connectWalletBtn.classList.remove("btn-secondary");
    }
}

async function promptSwitchToSepolia() {
    if (!window.ethereum) return;
    try {
        await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: SEPOLIA_CHAIN_ID_HEX }]
        });
    } catch (switchError) {
        // Chain not added to MetaMask, request to add it
        if (switchError.code === 4902) {
            try {
                await window.ethereum.request({
                    method: "wallet_addEthereumChain",
                    params: [SEPOLIA_NETWORK_PARAMS]
                });
            } catch (addError) {
                console.error("Failed to add Sepolia network:", addError);
                showToast("error", "Network Error", "Could not add Sepolia network to MetaMask.");
            }
        } else {
            console.error("Failed to switch network:", switchError);
        }
    }
}

function updateNetworkAndBannerState() {
    if (!window.ethereum) {
        setBanner("warning", "MetaMask extension not installed. AssetChain requires MetaMask on Ethereum Sepolia.");
        return;
    }

    if (AppState.isSepolia) {
        DOM.networkNameText.textContent = "Sepolia (11155111)";
        DOM.networkPill.className = "network-badge connected-sepolia";
        DOM.statNetworkInfo.textContent = "Sepolia (11155111)";

        // Check if contract configured
        if (!AppState.contractAddress) {
            const openSettingsBtn = document.createElement("button");
            openSettingsBtn.className = "btn btn-secondary btn-xs";
            openSettingsBtn.textContent = "Configure Contract Address";
            openSettingsBtn.onclick = () => {
                DOM.configBar.classList.remove("hidden");
                DOM.contractAddressInput.focus();
            };
            setBanner("info", "Smart contract not yet linked. Compile & deploy AssetRegistry.sol on Sepolia, then provide its address.", openSettingsBtn);
        } else {
            clearBanner();
        }
    } else {
        const chainDisplay = AppState.chainId ? `Chain ID: ${AppState.chainId}` : "Unknown Network";
        DOM.networkNameText.textContent = chainDisplay;
        DOM.networkPill.className = "network-badge wrong-network";
        DOM.statNetworkInfo.textContent = chainDisplay;

        const switchBtn = document.createElement("button");
        switchBtn.className = "btn btn-secondary btn-xs";
        switchBtn.textContent = "Switch to Sepolia";
        switchBtn.onclick = promptSwitchToSepolia;

        setBanner("warning", `Unsupported network detected (${chainDisplay}). Please switch MetaMask to Ethereum Sepolia Testnet.`, switchBtn);
    }
}

// ============================================================================
// 7. SMART CONTRACT INTERACTIONS
// ============================================================================

/**
 * Register a new asset on-chain
 */
async function handleRegisterAsset(e) {
    e.preventDefault();

    if (!ensureReadyForWrite()) return;

    const name = DOM.assetNameInput.value.trim();
    const description = DOM.assetDescriptionInput.value.trim();

    if (!name) {
        showToast("warning", "Validation Error", "Asset name is required and cannot be empty.");
        DOM.assetNameInput.focus();
        return;
    }

    setRegisterLoading(true);

    try {
        showToast("info", "Submitting Transaction", "Please approve the asset registration in MetaMask...");

        const tx = await AppState.contractWithSigner.registerAsset(name, description);

        showToast("info", "Transaction Submitted", `Transaction broadcasted to Sepolia. Mining block...`, tx.hash, 10000);

        // Wait for 1 confirmation
        const receipt = await tx.wait(1);

        // Extract assigned assetId from event log
        let assignedId = null;
        for (const log of receipt.logs) {
            try {
                const parsed = AppState.contractWithSigner.interface.parseLog(log);
                if (parsed && parsed.name === "AssetRegistered") {
                    assignedId = parsed.args.assetId.toString();
                    break;
                }
            } catch (_) {
                // Ignore logs from other contracts if any
            }
        }

        const successMsg = assignedId
            ? `Asset successfully registered with ID #${assignedId} on Sepolia!`
            : "Asset registered successfully on Sepolia!";

        showToast("success", "Registration Confirmed!", successMsg, receipt.hash);

        // Reset registration form
        DOM.registerAssetForm.reset();

        // Refresh overview counts and browse list
        await refreshRegistryOverview();

        // Automatically load and display the newly created asset
        if (assignedId) {
            DOM.searchAssetIdInput.value = assignedId;
            await executeSearch(assignedId);
        }
    } catch (err) {
        console.error("Asset registration failed:", err);
        showToast("error", "Registration Failed", parseErrorMessage(err));
    } finally {
        setRegisterLoading(false);
    }
}

/**
 * Transfer asset ownership to a new Ethereum address
 */
async function handleTransferAsset(e) {
    e.preventDefault();

    if (!ensureReadyForWrite()) return;

    const assetIdStr = DOM.transferAssetIdInput.value.trim();
    const newOwner = DOM.transferNewOwnerInput.value.trim();

    if (!assetIdStr || isNaN(assetIdStr) || parseInt(assetIdStr) < 1) {
        showToast("warning", "Validation Error", "Please provide a valid numeric Asset ID.");
        DOM.transferAssetIdInput.focus();
        return;
    }

    if (!ethers.isAddress(newOwner)) {
        showToast("warning", "Invalid Address", "Recipient address must be a valid 42-character Ethereum address (0x...).");
        DOM.transferNewOwnerInput.focus();
        return;
    }

    if (newOwner.toLowerCase() === ethers.ZeroAddress.toLowerCase()) {
        showToast("warning", "Invalid Address", "Cannot transfer asset ownership to the zero address (0x0).");
        return;
    }

    if (AppState.userAddress && newOwner.toLowerCase() === AppState.userAddress.toLowerCase()) {
        showToast("warning", "Redundant Transfer", "Recipient address is your own address. Cannot transfer to current owner.");
        return;
    }

    const assetId = BigInt(assetIdStr);
    setTransferLoading(true);

    try {
        // Pre-check on-chain existence & current owner to provide instantaneous friendly feedback
        const exists = await AppState.contractReadOnly.assetExists(assetId);
        if (!exists) {
            throw new Error(`AssetRegistry: Asset #${assetIdStr} does not exist on blockchain.`);
        }

        const assetData = await AppState.contractReadOnly.getAsset(assetId);
        const currentOwner = assetData[3]; // owner is 4th element

        if (currentOwner.toLowerCase() !== AppState.userAddress.toLowerCase()) {
            throw new Error(`AssetRegistry: You are not the owner of Asset #${assetIdStr}. Current owner is ${truncateAddress(currentOwner)}.`);
        }

        showToast("info", "Approving Transfer", "Please confirm the ownership transfer transaction in MetaMask...");

        const tx = await AppState.contractWithSigner.transferAsset(assetId, newOwner);
        showToast("info", "Transfer Submitted", "Ownership transfer transaction broadcasted. Waiting for block confirmation...", tx.hash, 10000);

        const receipt = await tx.wait(1);

        showToast("success", "Ownership Transferred!", `Asset #${assetIdStr} successfully transferred to ${truncateAddress(newOwner)}!`, receipt.hash);


        // Reset recipient after successful transfer
        DOM.transferNewOwnerInput.value = "";

        // Refresh registry statistics and quick browse
        await refreshRegistryOverview();

        // Refresh selected asset and its ownership history
        if (DOM.searchAssetIdInput.value.trim() === assetIdStr) {
            await executeSearch(assetIdStr);
        }

        // Recheck ownership using the existing Check Status button
        await DOM.verifyOwnershipQuickBtn.click();

    } catch (err) {
        console.error("Asset transfer failed:", err);
        showToast("error", "Transfer Failed", parseErrorMessage(err));
    } finally {
        setTransferLoading(false);
    }
}

/**
 * Search and load asset details & ownership timeline by Asset ID
 */
async function handleSearchAsset(e) {
    e.preventDefault();
    const assetIdStr = DOM.searchAssetIdInput.value.trim();

    if (!assetIdStr || isNaN(assetIdStr) || parseInt(assetIdStr) < 1) {
        showToast("warning", "Invalid Input", "Please enter a valid numeric Asset ID (e.g. 1).");
        DOM.searchAssetIdInput.focus();
        return;
    }

    await executeSearch(assetIdStr);
}

async function executeSearch(assetIdStr) {
    if (!ensureReadyForRead()) return;

    setSearchLoading(true);

    try {
        const assetId = BigInt(assetIdStr);

        // Check existence
        const exists = await AppState.contractReadOnly.assetExists(assetId);
        if (!exists) {
            renderAssetNotFound(assetIdStr);
            return;
        }

        // Fetch asset struct & ownership history in parallel
        const [assetData, historyData] = await Promise.all([
            AppState.contractReadOnly.getAsset(assetId),
            AppState.contractReadOnly.getOwnershipHistory(assetId)
        ]);

        renderAssetDetails(assetData);
        renderTimeline(historyData);
    } catch (err) {
        console.error("Search failed:", err);
        showToast("error", "Search Error", parseErrorMessage(err));
    } finally {
        setSearchLoading(false);
    }
}

/**
 * Render asset details onto the UI
 */
function renderAssetDetails(assetData) {
    // getAsset returns (id, name, description, owner, registrationTimestamp, exists)
    const id = assetData[0].toString();
    const name = assetData[1];
    const description = assetData[2] || "No description provided.";
    const owner = assetData[3];
    const timestamp = assetData[4];

    DOM.searchEmptyState.classList.add("hidden");
    DOM.activeAssetCard.classList.remove("hidden");

    DOM.detailAssetId.textContent = id;
    DOM.detailAssetName.textContent = name;
    DOM.detailAssetDescription.textContent = description;
    DOM.detailAssetOwner.textContent = owner;
    DOM.detailAssetOwner.title = owner;
    DOM.detailOwnerEtherscanLink.href = `${SEPOLIA_EXPLORER_BASE}/address/${owner}`;
    DOM.detailAssetTimestamp.textContent = formatTimestamp(timestamp);

    // Owner badge
    const isOwner = AppState.userAddress && (owner.toLowerCase() === AppState.userAddress.toLowerCase());
    if (isOwner) {
        DOM.ownerStatusPill.className = "owner-status-badge is-owner";
        DOM.ownerStatusPill.innerHTML = `★ You Own This Asset`;
        DOM.quickPreloadTransferBtn.disabled = false;
        DOM.quickPreloadTransferBtn.textContent = "Transfer This Asset →";
    } else {
        DOM.ownerStatusPill.className = "owner-status-badge external-owner";
        DOM.ownerStatusPill.textContent = "External Titleholder";
        DOM.quickPreloadTransferBtn.disabled = true;
        DOM.quickPreloadTransferBtn.textContent = "Not Owner";
    }

    // Pre-populate quick transfer button action
    DOM.quickPreloadTransferBtn.onclick = () => {
        DOM.transferAssetIdInput.value = id;
        DOM.transferNewOwnerInput.focus();
        showToast("info", "Asset Selected", `Asset #${id} selected for transfer.`);
    };
}

/**
 * Render timeline of ownership events
 */
function renderTimeline(historyList) {
    if (!historyList || historyList.length === 0) {
        DOM.timelineEmptyState.classList.remove("hidden");
        DOM.timelineEventsList.classList.add("hidden");
        return;
    }

    DOM.timelineEmptyState.classList.add("hidden");
    DOM.timelineEventsList.classList.remove("hidden");
    DOM.timelineEventsList.innerHTML = "";

    // Iterate through chronological records
    historyList.forEach((record, index) => {
        const prevOwner = record[0]; // previousOwner
        const newOwner = record[1];  // newOwner
        const timestamp = record[2]; // timestamp
        const activityType = record[3]; // activityType

        const isInitial = (activityType === "INITIAL_REGISTRATION" || prevOwner === ethers.ZeroAddress);
        const item = document.createElement("div");
        item.className = "timeline-item";

        const markerClass = isInitial ? "initial" : "transfer";
        const badgeClass = isInitial ? "reg" : "xfer";
        const badgeLabel = isInitial ? "Initial Mint & Registration" : `Transfer #${index}`;

        let partyContent = "";
        if (isInitial) {
            partyContent = `
                <div class="timeline-party-row">
                    <span>Registered to:</span>
                    <a href="${SEPOLIA_EXPLORER_BASE}/address/${newOwner}" target="_blank" rel="noopener noreferrer" class="address mono-text link-external">
                        ${truncateAddress(newOwner)} ↗
                    </a>
                </div>
            `;
        } else {
            partyContent = `
                <div class="timeline-party-row">
                    <span>From:</span>
                    <a href="${SEPOLIA_EXPLORER_BASE}/address/${prevOwner}" target="_blank" rel="noopener noreferrer" class="address mono-text link-external">
                        ${truncateAddress(prevOwner)} ↗
                    </a>
                    <span>➔ To:</span>
                    <a href="${SEPOLIA_EXPLORER_BASE}/address/${newOwner}" target="_blank" rel="noopener noreferrer" class="address mono-text link-external">
                        ${truncateAddress(newOwner)} ↗
                    </a>
                </div>
            `;
        }

        item.innerHTML = `
            <div class="timeline-marker ${markerClass}"></div>
            <div class="timeline-header">
                <span class="timeline-badge ${badgeClass}">${badgeLabel}</span>
                <span class="timeline-time">${formatTimestamp(timestamp)}</span>
            </div>
            <div class="timeline-body">
                ${partyContent}
            </div>
        `;

        DOM.timelineEventsList.appendChild(item);
    });
}

function renderAssetNotFound(assetIdStr) {
    DOM.activeAssetCard.classList.add("hidden");
    DOM.searchEmptyState.classList.remove("hidden");
    DOM.searchEmptyState.querySelector(".empty-state-title").textContent = `Asset #${assetIdStr} Not Found`;
    DOM.searchEmptyState.querySelector(".empty-state-text").textContent = `No asset with ID #${assetIdStr} exists on the smart contract registry.`;

    DOM.timelineEventsList.classList.add("hidden");
    DOM.timelineEmptyState.classList.remove("hidden");
    DOM.timelineEmptyState.querySelector(".empty-state-title").textContent = "No History Found";
    DOM.timelineEmptyState.querySelector(".empty-state-text").textContent = `Asset #${assetIdStr} has no registered history.`;

    showToast("warning", "Asset Not Found", `Asset ID #${assetIdStr} is not registered on-chain.`);
}

/**
 * Refresh top-level overview and browse recent assets
 */
async function refreshRegistryOverview() {
    if (!ensureReadyForRead(false)) return;

    try {
        const total = await AppState.contractReadOnly.getTotalAssets();
        const totalNum = Number(total);
        DOM.statTotalAssets.textContent = totalNum.toString();
        DOM.statTotalAssetsSub.textContent = totalNum === 1 ? "1 asset registered" : `${totalNum} assets registered`;

        // Render Quick Browse list
        if (totalNum === 0) {
            DOM.quickBrowseList.innerHTML = `<p class="text-muted text-sm">No assets registered yet. Be the first to register one above!</p>`;
            return;
        }

        DOM.quickBrowseList.innerHTML = `<div class="btn-spinner" style="margin: 10px auto;"></div>`;

        // Fetch the latest up to 8 assets in descending order
        const fetchCount = Math.min(totalNum, 8);
        const assetPromises = [];

        for (let i = totalNum; i > totalNum - fetchCount; i--) {
            assetPromises.push(AppState.contractReadOnly.getAsset(BigInt(i)));
        }

        const assets = await Promise.all(assetPromises);

        DOM.quickBrowseList.innerHTML = "";
        assets.forEach(asset => {
            const id = asset[0].toString();
            const name = asset[1];
            const owner = asset[3];
            const isMine = AppState.userAddress && (owner.toLowerCase() === AppState.userAddress.toLowerCase());

            const item = document.createElement("div");
            item.className = "browse-item";
            item.innerHTML = `
                <div class="browse-item-info">
                    <span class="browse-item-id">#${id}</span>
                    <span class="browse-item-name truncate">${escapeHtml(name)}</span>
                </div>
                <div>
                    ${isMine ? '<span class="badge badge-accent" style="font-size:0.65rem;">Owned</span>' : ''}
                    <span class="mono-text text-dim text-sm" style="margin-left: 6px;">${truncateAddress(owner)}</span>
                </div>
            `;

            item.addEventListener("click", () => {
                DOM.searchAssetIdInput.value = id;
                executeSearch(id);
            });

            DOM.quickBrowseList.appendChild(item);
        });

    } catch (err) {
        console.warn("Could not load registry overview:", err);
        DOM.statTotalAssets.textContent = "—";
    }
}

function escapeHtml(string) {
    if (!string) return "";
    return String(string)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// ============================================================================
// 8. VALIDATION & STATE GUARDS
// ============================================================================

function ensureReadyForRead(showNotification = true) {
    if (!AppState.provider) {
        if (showNotification) showToast("warning", "Provider Missing", "MetaMask is not available.");
        return false;
    }
    if (!AppState.contractAddress) {
        if (showNotification) {
            showToast("warning", "Contract Unset", "Please configure the deployed Sepolia contract address in settings.");
            DOM.configBar.classList.remove("hidden");
            DOM.contractAddressInput.focus();
        }
        return false;
    }
    if (!AppState.isSepolia) {
        if (showNotification) promptSwitchToSepolia();
        return false;
    }
    return true;
}

function ensureReadyForWrite() {
    if (!checkMetaMaskAvailability()) return false;

    if (!AppState.isConnected || !AppState.signer) {
        showToast("warning", "Wallet Not Connected", "Please connect your MetaMask wallet first.");
        connectWallet();
        return false;
    }

    if (!AppState.isSepolia) {
        showToast("warning", "Wrong Network", "Please switch MetaMask to Ethereum Sepolia Testnet.");
        promptSwitchToSepolia();
        return false;
    }

    if (!AppState.contractAddress || !AppState.contractWithSigner) {
        showToast("warning", "Contract Unset", "Please configure your deployed Sepolia contract address.");
        DOM.configBar.classList.remove("hidden");
        DOM.contractAddressInput.focus();
        return false;
    }

    return true;
}

// Button loading state toggles
function setRegisterLoading(loading) {
    DOM.submitRegisterBtn.disabled = loading;
    if (loading) {
        DOM.registerSpinner.classList.remove("hidden");
        DOM.registerBtnText.textContent = "Processing on Sepolia...";
    } else {
        DOM.registerSpinner.classList.add("hidden");
        DOM.registerBtnText.textContent = "Register Asset on Blockchain";
    }
}

function setTransferLoading(loading) {
    DOM.submitTransferBtn.disabled = loading;
    if (loading) {
        DOM.transferSpinner.classList.remove("hidden");
        DOM.transferBtnText.textContent = "Transferring Title...";
    } else {
        DOM.transferSpinner.classList.add("hidden");
        DOM.transferBtnText.textContent = "Transfer Ownership";
    }
}

function setSearchLoading(loading) {
    DOM.submitSearchBtn.disabled = loading;
    if (loading) {
        DOM.searchSpinner.classList.remove("hidden");
        DOM.searchBtnText.textContent = "Verifying...";
    } else {
        DOM.searchSpinner.classList.add("hidden");
        DOM.searchBtnText.textContent = "Verify Asset";
    }
}

// ============================================================================
// 9. EVENT LISTENERS & INITIALIZATION
// ============================================================================

function setupEventListeners() {
    // Wallet Connect Button
    DOM.connectWalletBtn.addEventListener("click", () => {
        if (!AppState.isConnected) {
            connectWallet();
        } else {
            // If already connected, clicking toggles an option or reminds status
            showToast("info", "Connected Wallet", `Active wallet: ${AppState.userAddress}`);
        }
    });

    // Contract Configuration Toggle
    DOM.toggleConfigBtn.addEventListener("click", () => {
        DOM.configBar.classList.toggle("hidden");
        if (!DOM.configBar.classList.contains("hidden")) {
            DOM.contractAddressInput.focus();
        }
    });

    // Save Contract Address
    DOM.saveContractBtn.addEventListener("click", () => {
        const val = DOM.contractAddressInput.value.trim();
        if (!val) {
            showToast("warning", "Address Empty", "Please enter a deployed contract address.");
            return;
        }
        if (!ethers.isAddress(val)) {
            showToast("error", "Invalid Address", "Must be a valid 42-character Ethereum address (0x...).");
            return;
        }
        updateContractAddress(val, true);
        showToast("success", "Contract Connected", `Updated registry contract to ${truncateAddress(val)}`);
        DOM.configBar.classList.add("hidden");
    });

    // Reset Contract Address
    DOM.resetContractBtn.addEventListener("click", () => {
        localStorage.removeItem("assetchain_contract_address");
        DOM.contractAddressInput.value = DEFAULT_CONTRACT_ADDRESS;
        updateContractAddress(DEFAULT_CONTRACT_ADDRESS, true);
        showToast("info", "Contract Reset", "Reset contract configuration to default.");
    });

    // Form Submissions
    DOM.registerAssetForm.addEventListener("submit", handleRegisterAsset);
    DOM.transferAssetForm.addEventListener("submit", handleTransferAsset);
    DOM.searchAssetForm.addEventListener("submit", handleSearchAsset);

    // Quick ownership verification button on transfer card
    DOM.verifyOwnershipQuickBtn.addEventListener("click", async () => {
        const assetIdStr = DOM.transferAssetIdInput.value.trim();
        if (!assetIdStr || isNaN(assetIdStr)) {
            showToast("warning", "Input Required", "Enter an Asset ID to verify ownership status.");
            DOM.transferAssetIdInput.focus();
            return;
        }
        if (!ensureReadyForRead()) return;

        try {
            const exists = await AppState.contractReadOnly.assetExists(BigInt(assetIdStr));
            if (!exists) {
                DOM.transferAssetHint.textContent = `❌ Asset #${assetIdStr} does not exist on blockchain.`;
                DOM.transferAssetHint.style.color = "var(--accent-rose)";
                return;
            }

            const data = await AppState.contractReadOnly.getAsset(BigInt(assetIdStr));
            const owner = data[3];
            const isMine = AppState.userAddress && (owner.toLowerCase() === AppState.userAddress.toLowerCase());

            if (isMine) {
                DOM.transferAssetHint.textContent = `✓ You own Asset #${assetIdStr} ("${data[1]}"). Eligible for transfer.`;
                DOM.transferAssetHint.style.color = "var(--accent-emerald)";
            } else {
                DOM.transferAssetHint.textContent = `⚠️ Asset #${assetIdStr} is owned by ${truncateAddress(owner)}. Only current owner can transfer.`;
                DOM.transferAssetHint.style.color = "var(--accent-amber)";
            }
        } catch (e) {
            console.error(e);
            DOM.transferAssetHint.textContent = "Error checking asset status.";
        }
    });

    // Quick Browse refresh
    DOM.refreshBrowseBtn.addEventListener("click", () => {
        refreshRegistryOverview();
        showToast("info", "Registry Refreshed", "Updated on-chain assets list.");
    });

    // MetaMask Provider Events
    if (window.ethereum) {
        window.ethereum.on("accountsChanged", handleAccountsChanged);
        window.ethereum.on("chainChanged", handleChainChanged);
    }
}

// Application Entrypoint
window.addEventListener("DOMContentLoaded", async () => {
    setupEventListeners();
    initContractAddress();
    await initProvider();
});
