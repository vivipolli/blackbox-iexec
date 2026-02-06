// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./BlackboxGateway.sol";

/// @notice Demo contract simulating exchange custody: users deposit, withdraw gated by BlackboxGateway (CeFi use case).
contract MockProtocol {
    BlackboxGateway public gateway;

    mapping(address => uint256) public balances;

    event Deposited(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);

    constructor(address _gateway) {
        gateway = BlackboxGateway(_gateway);
    }

    function deposit() external payable {
        require(msg.value > 0, "Must deposit something");
        balances[msg.sender] += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    function withdraw(uint256 amount) external {
        require(balances[msg.sender] >= amount, "Insufficient balance");

        (bool allowed, string memory reason) = gateway.canWithdraw(
            msg.sender,
            amount
        );
        require(allowed, reason);

        balances[msg.sender] -= amount;
        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "Transfer failed");

        emit Withdrawn(msg.sender, amount);
    }

    function getBalance() external view returns (uint256) {
        return balances[msg.sender];
    }
}
