export const GATEWAY_ABI = [
  "function updateDecision(address user, uint8 score, uint8 decision, uint256 maxAllowed) external",
  "function getDecision(address user) external view returns (uint8 score, uint8 decision, uint256 expiry, uint256 maxAllowed, bool isValid)",
  "function canWithdraw(address user, uint256 amount) public view returns (bool, string memory)",
  "function requestRiskCheck() external",
  "event RiskDecisionUpdated(address indexed user, uint8 score, uint8 decision, uint256 expiry, uint256 maxAllowed)",
  "event RiskCheckRequested(address indexed user, uint256 timestamp)"
] as const;

export const MOCK_PROTOCOL_ABI = [
  "function deposit() external payable",
  "function withdraw(uint256 amount) external",
  "function getBalance() external view returns (uint256)",
  "function balances(address) external view returns (uint256)",
  "event Deposited(address indexed user, uint256 amount)",
  "event Withdrawn(address indexed user, uint256 amount)"
] as const;

export const Decision = {
  ALLOW: 0,
  LIMIT: 1,
  BLOCK: 2,
} as const;

export type Decision = (typeof Decision)[keyof typeof Decision];

export const DecisionLabels: Record<Decision, string> = {
  [Decision.ALLOW]: "ALLOW",
  [Decision.LIMIT]: "LIMIT",
  [Decision.BLOCK]: "BLOCK",
};
