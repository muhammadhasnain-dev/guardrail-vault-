// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title GuardrailVault
 * @notice Holds funds for an AI agent while enforcing hard on-chain spending guardrails.
 *         The AI agent can ONLY call agentPay(); only the owner can configure rules or freeze spending.
 */
contract GuardrailVault {
    address public owner;
    address public agent;

    uint256 public perPaymentCap;
    uint256 public dailyLimit;
    uint256 public dailySpent;
    uint256 public windowStart;
    uint256 public totalApprovedPayments;
    bool public frozen;

    struct RecipientInfo {
        string name;
        bool allowed;
    }

    mapping(address => RecipientInfo) public recipients;
    address[] private recipientList;
    mapping(address => bool) private inRecipientList;

    event VaultFunded(address indexed sender, uint256 amount);
    event PaymentApproved(
        address indexed recipient,
        string recipientName,
        uint256 amount,
        string memo,
        uint256 timestamp
    );
    event RecipientUpdated(address indexed recipient, string name, bool allowed);
    event FreezeToggled(bool frozen, uint256 timestamp);
    event LimitsUpdated(uint256 perPaymentCap, uint256 dailyLimit);
    event AgentUpdated(address indexed oldAgent, address indexed newAgent);
    event OwnerWithdrew(address indexed owner, uint256 amount);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only vault owner allowed");
        _;
    }

    /**
     * @param _agent Dedicated wallet address controlled by the AI agent (separate from owner).
     * Defaults to 0.1 AVAX per-payment cap and 0.3 AVAX 24-hour daily limit.
     */
    constructor(address _agent) payable {
        require(_agent != address(0), "Invalid agent address");
        owner = msg.sender;
        agent = _agent;
        perPaymentCap = 0.1 ether;
        dailyLimit = 0.3 ether;
        windowStart = block.timestamp;
        frozen = false;

        if (msg.value > 0) {
            emit VaultFunded(msg.sender, msg.value);
        }
    }

    receive() external payable {
        emit VaultFunded(msg.sender, msg.value);
    }

    function deposit() external payable {
        require(msg.value > 0, "Must send AVAX");
        emit VaultFunded(msg.sender, msg.value);
    }

    /**
     * @notice Called ONLY by the AI agent wallet to execute a guarded payment.
     */
    function agentPay(
        address payable _to,
        uint256 _amount,
        string calldata _memo
    ) external {
        require(msg.sender == agent, "Only authorized AI agent can call agentPay");
        require(!frozen, "Vault is frozen by owner (Kill Switch active)");
        require(recipients[_to].allowed, "Recipient is not on owner allowlist");
        require(_amount > 0, "Amount must be greater than zero");
        require(_amount <= perPaymentCap, "Exceeds per-payment cap");

        if (block.timestamp >= windowStart + 1 days) {
            windowStart = block.timestamp;
            dailySpent = 0;
        }

        require(dailySpent + _amount <= dailyLimit, "Exceeds 24-hour daily spending limit");
        require(address(this).balance >= _amount, "Insufficient vault balance");

        dailySpent += _amount;
        totalApprovedPayments += 1;

        emit PaymentApproved(
            _to,
            recipients[_to].name,
            _amount,
            _memo,
            block.timestamp
        );

        (bool success, ) = _to.call{value: _amount}("");
        require(success, "AVAX transfer failed");
    }

    // --- Owner-only controls ---

    function setFrozen(bool _frozen) external onlyOwner {
        frozen = _frozen;
        emit FreezeToggled(_frozen, block.timestamp);
    }

    function setRecipient(
        address _recipient,
        string calldata _name,
        bool _allowed
    ) external onlyOwner {
        require(_recipient != address(0), "Invalid recipient address");
        require(!_allowed || bytes(_name).length > 0, "Recipient name required");

        if (!inRecipientList[_recipient]) {
            inRecipientList[_recipient] = true;
            recipientList.push(_recipient);
        }

        recipients[_recipient] = RecipientInfo({name: _name, allowed: _allowed});
        emit RecipientUpdated(_recipient, _name, _allowed);
    }

    function setLimits(uint256 _perPaymentCap, uint256 _dailyLimit) external onlyOwner {
        require(_perPaymentCap > 0 && _dailyLimit >= _perPaymentCap, "Invalid limits");
        perPaymentCap = _perPaymentCap;
        dailyLimit = _dailyLimit;
        emit LimitsUpdated(_perPaymentCap, _dailyLimit);
    }

    function setAgent(address _newAgent) external onlyOwner {
        require(_newAgent != address(0), "Invalid agent address");
        address oldAgent = agent;
        agent = _newAgent;
        emit AgentUpdated(oldAgent, _newAgent);
    }

    function withdraw(uint256 _amount) external onlyOwner {
        require(_amount <= address(this).balance, "Exceeds vault balance");
        emit OwnerWithdrew(owner, _amount);
        (bool success, ) = payable(owner).call{value: _amount}("");
        require(success, "Withdraw failed");
    }

    // --- Read-only dashboard helpers ---

    function getRemainingDailyLimit() public view returns (uint256) {
        uint256 spent = block.timestamp >= windowStart + 1 days ? 0 : dailySpent;
        if (spent >= dailyLimit) {
            return 0;
        }
        return dailyLimit - spent;
    }

    function getVaultStatus()
        external
        view
        returns (
            uint256 balance,
            uint256 _perPaymentCap,
            uint256 _dailyLimit,
            uint256 remainingToday,
            bool _frozen,
            address _owner,
            address _agent,
            uint256 _totalApprovedPayments,
            uint256 windowResetAt
        )
    {
        return (
            address(this).balance,
            perPaymentCap,
            dailyLimit,
            getRemainingDailyLimit(),
            frozen,
            owner,
            agent,
            totalApprovedPayments,
            windowStart + 1 days
        );
    }

    function getRecipients()
        external
        view
        returns (
            address[] memory addresses,
            string[] memory names,
            bool[] memory allowedFlags
        )
    {
        uint256 len = recipientList.length;
        addresses = new address[](len);
        names = new string[](len);
        allowedFlags = new bool[](len);

        for (uint256 i = 0; i < len; i++) {
            address addr = recipientList[i];
            addresses[i] = addr;
            names[i] = recipients[addr].name;
            allowedFlags[i] = recipients[addr].allowed;
        }
    }
}
