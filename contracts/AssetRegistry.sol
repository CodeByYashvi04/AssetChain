// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title AssetRegistry
 * @dev Decentralized asset ownership registry with immutable transfer history.
 * Designed for Ethereum Sepolia testnet deployment and educational demonstrations.
 */
contract AssetRegistry {
    // Structure representing an asset registered on-chain
    struct Asset {
        uint256 id;
        string name;
        string description;
        address owner;
        uint256 registrationTimestamp;
        bool exists;
    }

    // Structure recording each ownership event in chronological order
    struct OwnershipRecord {
        address previousOwner;
        address newOwner;
        uint256 timestamp;
        string activityType; // "INITIAL_REGISTRATION" or "TRANSFERRED"
    }

    // Counter for assigning incremental unique asset identifiers
    uint256 private _assetIdCounter;

    // Mapping from unique asset ID to Asset data
    mapping(uint256 => Asset) private _assets;

    // Mapping from unique asset ID to its list of historical ownership records
    mapping(uint256 => OwnershipRecord[]) private _ownershipHistory;

    // Events emitted for off-chain indexing and UI notifications
    event AssetRegistered(
        uint256 indexed assetId,
        string name,
        address indexed owner,
        uint256 timestamp
    );

    event OwnershipTransferred(
        uint256 indexed assetId,
        address indexed previousOwner,
        address indexed newOwner,
        uint256 timestamp
    );

    /**
     * @dev Modifier to check that an asset with the given ID exists.
     */
    modifier onlyExistingAsset(uint256 _assetId) {
        require(_assets[_assetId].exists, "AssetRegistry: Asset does not exist");
        _;
    }

    /**
     * @dev Modifier to enforce that only the current owner of the asset can perform the action.
     */
    modifier onlyCurrentOwner(uint256 _assetId) {
        require(
            _assets[_assetId].owner == msg.sender,
            "AssetRegistry: Caller is not the current owner"
        );
        _;
    }

    /**
     * @notice Registers a new asset and assigns ownership to caller.
     * @param _name Non-empty human-readable name of the asset.
     * @param _description Detailed description or metadata about the asset.
     * @return assetId The uniquely assigned ID of the registered asset.
     */
    function registerAsset(
        string calldata _name,
        string calldata _description
    ) external returns (uint256 assetId) {
        require(bytes(_name).length > 0, "AssetRegistry: Asset name cannot be empty");

        // Increment ID counter (starts from 1 for clear distinction from uninitialized state)
        _assetIdCounter += 1;
        assetId = _assetIdCounter;

        // Store asset record
        _assets[assetId] = Asset({
            id: assetId,
            name: _name,
            description: _description,
            owner: msg.sender,
            registrationTimestamp: block.timestamp,
            exists: true
        });

        // Initialize ownership history with registration event
        _ownershipHistory[assetId].push(
            OwnershipRecord({
                previousOwner: address(0),
                newOwner: msg.sender,
                timestamp: block.timestamp,
                activityType: "INITIAL_REGISTRATION"
            })
        );

        emit AssetRegistered(assetId, _name, msg.sender, block.timestamp);
    }

    /**
     * @notice Transfers asset ownership to a new Ethereum address.
     * @dev Enforces caller is current owner, target is not zero address, and not self-transfer.
     * @param _assetId The unique ID of the asset.
     * @param _newOwner Ethereum address of the recipient.
     */
    function transferAsset(
        uint256 _assetId,
        address _newOwner
    ) external onlyExistingAsset(_assetId) onlyCurrentOwner(_assetId) {
        require(_newOwner != address(0), "AssetRegistry: Cannot transfer to zero address");
        require(
            _newOwner != msg.sender,
            "AssetRegistry: Cannot transfer to current owner"
        );

        address previousOwner = _assets[_assetId].owner;
        _assets[_assetId].owner = _newOwner;

        // Record transfer in chronological history
        _ownershipHistory[_assetId].push(
            OwnershipRecord({
                previousOwner: previousOwner,
                newOwner: _newOwner,
                timestamp: block.timestamp,
                activityType: "TRANSFERRED"
            })
        );

        emit OwnershipTransferred(_assetId, previousOwner, _newOwner, block.timestamp);
    }

    /**
     * @notice Fetches details of a registered asset.
     * @param _assetId The unique ID of the asset.
     * @return id The asset ID.
     * @return name The asset name.
     * @return description The asset description.
     * @return owner The current owner address.
     * @return registrationTimestamp Registration timestamp (UNIX seconds).
     * @return exists Boolean flag indicating existence.
     */
    function getAsset(
        uint256 _assetId
    )
        external
        view
        onlyExistingAsset(_assetId)
        returns (
            uint256 id,
            string memory name,
            string memory description,
            address owner,
            uint256 registrationTimestamp,
            bool exists
        )
    {
        Asset memory a = _assets[_assetId];
        return (
            a.id,
            a.name,
            a.description,
            a.owner,
            a.registrationTimestamp,
            a.exists
        );
    }

    /**
     * @notice Returns the full chronological ownership history of an asset.
     * @param _assetId The unique ID of the asset.
     * @return Array of OwnershipRecord structs.
     */
    function getOwnershipHistory(
        uint256 _assetId
    ) external view onlyExistingAsset(_assetId) returns (OwnershipRecord[] memory) {
        return _ownershipHistory[_assetId];
    }

    /**
     * @notice Checks if an asset ID is currently registered.
     * @param _assetId The unique ID to check.
     * @return bool True if asset exists, false otherwise.
     */
    function assetExists(uint256 _assetId) external view returns (bool) {
        return _assets[_assetId].exists;
    }

    /**
     * @notice Returns the total number of assets registered to date.
     * @return uint256 The latest counter value.
     */
    function getTotalAssets() external view returns (uint256) {
        return _assetIdCounter;
    }
}
