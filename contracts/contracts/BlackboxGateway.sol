// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract BlackboxGateway {
    enum Decision {
        ALLOW,
        LIMIT,
        BLOCK
    }

    struct RiskDecision {
        uint8 score;
        Decision decision;
        uint256 expiry;
        uint256 maxAllowed;
    }

    mapping(address => RiskDecision) public decisions;

    address public oracle;
    uint256 public defaultExpiry = 1 days;

    event RiskDecisionUpdated(
        address indexed user,
        uint8 score,
        Decision decision,
        uint256 expiry,
        uint256 maxAllowed
    );

    event RiskCheckRequested(address indexed user, uint256 timestamp);

    modifier onlyOracle() {
        require(msg.sender == oracle, "Only oracle can update decisions");
        _;
    }

    constructor(address _oracle) {
        oracle = _oracle;
    }

    function requestRiskCheck() external {
        emit RiskCheckRequested(msg.sender, block.timestamp);
    }

    function updateDecision(
        address user,
        uint8 score,
        Decision decision,
        uint256 maxAllowed
    ) external onlyOracle {
        require(score <= 100, "Score must be 0-100");

        decisions[user] = RiskDecision({
            score: score,
            decision: decision,
            expiry: block.timestamp + defaultExpiry,
            maxAllowed: maxAllowed
        });

        emit RiskDecisionUpdated(
            user,
            score,
            decision,
            decisions[user].expiry,
            maxAllowed
        );
    }

    function getDecision(
        address user
    )
        external
        view
        returns (
            uint8 score,
            Decision decision,
            uint256 expiry,
            uint256 maxAllowed,
            bool isValid
        )
    {
        RiskDecision memory rd = decisions[user];
        isValid = rd.expiry > block.timestamp;
        return (rd.score, rd.decision, rd.expiry, rd.maxAllowed, isValid);
    }

    function canWithdraw(
        address user,
        uint256 amount
    ) public view returns (bool, string memory) {
        RiskDecision memory rd = decisions[user];

        if (rd.expiry <= block.timestamp) {
            return (false, "Decision expired - request new risk check");
        }

        if (rd.decision == Decision.BLOCK) {
            return (false, "Withdrawal blocked by risk assessment");
        }

        if (rd.decision == Decision.LIMIT && amount > rd.maxAllowed) {
            return (false, "Amount exceeds risk limit");
        }

        return (true, "Withdrawal allowed");
    }

    function setOracle(address newOracle) external onlyOracle {
        oracle = newOracle;
    }

    function setDefaultExpiry(uint256 newExpiry) external onlyOracle {
        defaultExpiry = newExpiry;
    }
}
