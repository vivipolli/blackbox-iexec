# Blackbox Architecture

Comprehensive technical architecture documentation for the Blackbox MVP.

## System Overview

Blackbox is a confidential security oracle that leverages iExec's Trusted Execution Environment (TEE) to execute private risk assessment logic while maintaining verifiable on-chain enforcement.

### Core Principle

**Security rules stay private, only verified results go on-chain.**

## High-Level Architecture

```
┌─────────────┐
│   User      │  requests transfer (or withdrawal)
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────────────────────┐
│              Frontend (React)                    │
│  - Wallet connection (Privy)                    │
│  - UI for transfer/withdrawal & decision display │
│  - Does NOT run DataProtector with user wallet  │
│    in intended flow; protocol backend does that  │
└──────┬──────────────────────────────────────────┘
       │
       ├──────────────┐
       │              │
       ▼              ▼
┌─────────────┐  ┌──────────────────┐
│  Gateway    │  │  Mock Protocol   │
│  Contract   │  │  Contract        │
│ - Stores    │◄─┤ - Uses Gateway   │
│   decisions │  │   for transfer   │
│ - Enforces  │  │   checks         │
└──────▲──────┘  └──────────────────┘
       │
       │ updateDecision (protocol wallet)
       │
┌──────┴──────────────────────────────────────────┐
│  Protocol Backend / Orchestration                │
│  - Creates protected data (user/context)          │
│  - Grants iApp access                            │
│  - processProtectedData (protocol RLC/wallet)    │
│  - Fetches result, updates Gateway               │
└──────┬──────────────────────────────────────────┘
       │
       │ iExec task
       ▼
┌───────────────────────────────────────┐
│         iExec Network                 │
│  ┌─────────────────────────────┐    │
│  │   iApp (TEE)                 │    │
│  │   Private Risk Logic         │    │
│  │   Input: Protected Data      │    │
│  │   Output: Score + Decision   │    │
│  └─────────────────────────────┘    │
└───────────────────────────────────────┘
```

## Component Details

### 1. Smart Contracts (Arbitrum Sepolia)

#### BlackboxGateway

**Purpose:** Central hub for risk decisions and enforcement.

**State Variables:**
```solidity
mapping(address => RiskDecision) public decisions;
address public oracle;
uint256 public defaultExpiry;
```

**Key Functions:**
- `requestRiskCheck()`: Emits event for off-chain processing
- `updateDecision(address, score, decision, maxAllowed)`: Oracle updates decision
- `getDecision(address)`: Query current decision
- `canWithdraw(address, amount)`: Check withdrawal permission

**Decision Logic:**
- ALLOW (0): Full access
- LIMIT (1): Capped amount
- BLOCK (2): No access

**Security:**
- Only oracle can update decisions
- Decisions expire after 24h
- All logic is transparent and auditable

#### MockProtocol

**Purpose:** Demonstrate integration with Gateway.

**Functions:**
- `deposit()`: Add funds
- `withdraw(amount)`: Withdraw with risk check
- `getBalance()`: Query balance

**Integration:**
```solidity
function withdraw(uint256 amount) external {
    (bool allowed, string memory reason) = gateway.canWithdraw(msg.sender, amount);
    require(allowed, reason);
    // ... transfer logic
}
```

### 2. iApp (TEE Application)

**Purpose:** Execute private risk assessment logic in isolated environment.

**Environment:** Docker container running in SCONE TEE

**Input Format:**
```json
{
  "userHash": "0x...",
  "context": "withdrawal",
  "timestamp": 1234567890
}
```

**Processing Logic:**
```javascript
1. Calculate base score from user hash characteristics
2. Add context multiplier (withdrawal = +10)
3. Add age penalty (old data = +15)
4. Determine decision based on score:
   - 0-40  → ALLOW
   - 41-70 → LIMIT
   - 71-100 → BLOCK
5. Set max allowed based on decision
```

**Output Format:**
```json
{
  "userHash": "0x...",
  "score": 42,
  "decision": "LIMIT",
  "decisionCode": 1,
  "maxAllowed": "100000000000000000000",
  "timestamp": 1234567890,
  "version": "1.0.0"
}
```

**Security Properties:**
- Logic never leaves TEE
- Input data encrypted
- Output signed by TEE
- No external dependencies during execution

### 3. DataProtector Flow

**Purpose:** Manage confidential data lifecycle.

```
┌──────────────────────────────────────────────────┐
│  1. Protect Data                                 │
│     ┌─────────┐                                  │
│     │  Data   │ ──AES──► [Encrypted]            │
│     └─────────┘          └─────┬────┘            │
│                                 │                 │
│                          Store on IPFS            │
│                          Key in SMS (TEE)         │
│                          NFT for ownership        │
└──────────────────────────────────────────────────┘
                      │
                      ▼
┌──────────────────────────────────────────────────┐
│  2. Grant Access                                 │
│     - Authorize iApp address                     │
│     - Authorize user address                     │
│     - Set number of accesses                     │
│     - Optional: Enable bulk processing           │
└──────────────────────────────────────────────────┘
                      │
                      ▼
┌──────────────────────────────────────────────────┐
│  3. Process                                      │
│     - iApp requests data                         │
│     - SMS verifies authorization                 │
│     - Decryption key provided to TEE             │
│     - iApp processes in isolation                │
│     - Result encrypted and returned              │
└──────────────────────────────────────────────────┘
```

### 4. Orchestration Layer

**Purpose:** Bridge between off-chain computation and on-chain state. Run by the **protocol** (or backend/keeper), not by the end user. When a user requests a transfer, the protocol runs this flow using the protocol's wallet and RLC.

**Flow:**
```
1. Receive protected data reference (protocol creates it for the user/context)
2. Call DataProtector.processProtectedData()
3. Wait for task completion
4. Fetch and parse result
5. Call Gateway.updateDecision()
6. Return confirmation
```

**Two Modes:**

**Single Processing:**
```javascript
processRiskCheck(userAddress, protectedDataAddress)
```

**Bulk Processing:**
```javascript
processBulkRiskChecks(dataAddresses[], userAddresses[])
```

### 5. Frontend (React + Vite)

**Purpose:** User interface for transfer (or withdrawal) requests and decision display. In the intended product flow, the frontend shows the transfer UI and reads the decision from the contract; it does **not** trigger protectData / grantAccess / processProtectedData with the user's wallet. The protocol backend runs the risk check.

**Key Components:**

**DecisionPanel:**
- Fetch current decision from contract
- Display score, decision, expiry
- Real-time updates

**WithdrawalPanel / Transfer:**
- Deposit simulation (mock protocol)
- Transfer/withdrawal request with risk enforcement
- Balance management
- User signs **one** transfer tx if allowed

**RiskCheckPanel (demo mode):**
- In the MVP, optional flow where user can create protected data, grant access, and trigger processing (for demo). In production, only the protocol/backend does this.

**State Management:**
```typescript
- Wallet connection (Privy)
- Contract instances (ethers)
- Chain selection
- (DataProtector in frontend only for demo mode)
```

### 6. SDK (Optional)

**Purpose:** Simplified API for developers.

**Core Class:**
```javascript
class BlackboxSDK {
  // High-level
  processFullRiskCheck(user, options)
  
  // Low-level
  createProtectedRiskData(user, context)
  grantAccessToApp(data, user, options)
  processRiskAssessment(data, options)
  fetchTaskResult(taskId)
  updateContractDecision(user, riskData)
  
  // Query
  getDecision(user)
  canWithdraw(user, amount)
  
  // Bulk
  processBulkRiskChecks(datas[], users[], options)
}
```

## Data Flow

### Complete Risk Check Flow

Steps 1–5 are performed by the **protocol/backend** (not the end user). Step 6–7 are user-facing.

```
Protocol/Backend
    │
    ├─► 1. Create Protected Data
    │      └─► DataProtector.protectData() (protocol wallet)
    │          └─► IPFS storage + SMS key storage
    │
    ├─► 2. Grant Access
    │      └─► DataProtector.grantAccess()
    │          └─► Marketplace order + authorization
    │
    ├─► 3. Trigger Processing (Orchestration)
    │      └─► DataProtector.processProtectedData()
    │          │
    │          ├─► iExec creates task
    │          ├─► Workerpool assigns to TEE
    │          ├─► iApp fetches encrypted data
    │          ├─► SMS provides decryption key
    │          ├─► iApp processes in TEE
    │          └─► Result encrypted and published
    │
    ├─► 4. Fetch Result (Orchestration)
    │      └─► DataProtector.fetchTaskResult()
    │          └─► Decrypt and parse result
    │
    └─► 5. Update Contract (Orchestration)
           └─► Gateway.updateDecision()
               └─► Transaction + Event emission

User (Frontend)
    │
    ├─► 6. Request transfer (or withdrawal)
    │      └─► Frontend shows transfer UI
    │
    ├─► 7. View Decision
    │      └─► Gateway.getDecision()
    │          └─► Display allowed / limit / block
    │
    └─► 8. Sign transfer tx (if allowed)
           └─► One transaction; Gateway enforces
```

## Security Model

### Threat Model

**Protected:**
- Risk assessment logic
- Scoring thresholds
- Decision algorithms
- Raw input data

**Public:**
- Contract code
- Gateway interface
- Decision outcomes
- Expiry times

**Trust Assumptions:**
- TEE hardware (Intel SGX / AMD SEV)
- iExec protocol
- Ethereum / Arbitrum consensus
- Oracle wallet (controlled by deployer)

### Attack Vectors & Mitigations

**1. Logic Discovery**
- ❌ Attack: Analyze contract to reverse-engineer rules
- ✅ Mitigation: Logic stays in TEE, only decisions on-chain

**2. Replay Attacks**
- ❌ Attack: Reuse old risk checks
- ✅ Mitigation: Decisions expire after 24h

**3. Oracle Compromise**
- ❌ Attack: Malicious oracle updates decisions
- ✅ Mitigation: Multisig oracle (future), event logs for audit

**4. Front-running**
- ❌ Attack: Monitor transactions and act before confirmation
- ✅ Mitigation: Decisions pre-computed, not reactive

**5. Data Leakage**
- ❌ Attack: Extract protected data during processing
- ✅ Mitigation: TEE isolation, encrypted storage

## Scalability Considerations

### Current Limitations (MVP)
- One user processed per task
- Oracle must update contract individually
- No caching of decisions
- Synchronous processing

### Optimization Strategies

**1. Bulk Processing**
```
Before: N tasks for N users
After:  1 task for up to 100 users
Improvement: 100x throughput
```

**2. Batch Contract Updates**
```solidity
function batchUpdateDecisions(
    address[] users,
    uint8[] scores,
    Decision[] decisions,
    uint256[] maxAlloweds
)
```

**3. Decision Caching**
- Store decisions off-chain
- Only update contract on changes
- Periodic refresh for expired decisions

**4. Parallel Processing**
- Multiple orchestration workers
- Task queue management
- Load balancing

## Gas Optimization

**Contract Deployment:**
- Gateway: ~1.2M gas
- MockProtocol: ~800K gas

**Operations:**
- updateDecision: ~50K gas
- getDecision: ~10K gas (view)
- withdraw (with check): ~80K gas

**Bulk Updates:**
- 10 decisions: ~400K gas (40K per decision)
- Batching saves ~20% gas

## Monitoring & Observability

### Events

**Gateway Events:**
```solidity
event RiskCheckRequested(address indexed user, uint256 timestamp);
event RiskDecisionUpdated(address indexed user, uint8 score, Decision decision, uint256 expiry, uint256 maxAllowed);
```

**Monitoring Points:**
- Task submission rate
- Task completion rate
- Average processing time
- Gas costs per operation
- Decision distribution (ALLOW/LIMIT/BLOCK)
- Expiry and refresh rates

### Health Checks

```javascript
// System health
- iExec workerpool status
- Oracle wallet balance (ETH & RLC)
- Contract state (valid oracle, correct addresses)
- Protected data accessibility
- Task success rate

// Business metrics
- Active users with decisions
- Average risk score
- Enforcement actions (blocks, limits)
- Decision lifetime before expiry
```

## Future Enhancements

**Short-term:**
1. Multi-signature oracle
2. Batch contract updates
3. Frontend decision caching
4. Webhook notifications
5. Better error messages

**Medium-term:**
1. Machine learning risk models
2. Historical risk tracking
3. Configurable thresholds
4. Multiple risk contexts
5. Admin dashboard

**Long-term:**
1. Multi-chain deployment
2. Decentralized oracle network
3. On-chain governance
4. Advanced cryptographic proofs
5. Risk marketplace

## Deployment Topology

```
Production Environment (Arbitrum One)
├── Smart Contracts
│   ├── Gateway (upgradeable proxy)
│   └── Protocols (many)
├── iApp
│   ├── Docker Hub
│   └── iExec Registry
├── Orchestration
│   ├── API Server (Node.js)
│   ├── Task Queue (Redis)
│   └── Database (PostgreSQL)
└── Frontend
    ├── Static hosting (Vercel/Netlify)
    └── CDN

Development/Testing (Arbitrum Sepolia)
├── Same structure
└── No high availability requirements
```

## Cost Analysis

**Per Risk Check (Testnet):**
- RLC cost: ~0 (subsidized workerpool)
- Gas cost: ~0.001 ETH (~$2 at $2000/ETH)
- Total: ~$2

**Per Risk Check (Mainnet):**
- RLC cost: ~0.01 RLC (~$0.01)
- Gas cost: ~0.0001 ETH (~$0.20)
- Total: ~$0.21

**Monthly (1000 checks):**
- Testnet: Free (faucet tokens)
- Mainnet: ~$210

**Optimization:**
- Bulk processing: 10x cost reduction
- Caching: 50% fewer checks needed
- Combined: ~$10/month for 1000 users

## References

- [iExec Whitepaper](https://iex.ec/whitepaper/)
- [TEE Security](https://en.wikipedia.org/wiki/Trusted_execution_environment)
- [DataProtector Docs](https://docs.iex.ec/references/dataProtector/getting-started)
- [Solidity Docs](https://docs.soliditylang.org/)

---

**Document Version:** 1.0  
**Last Updated:** 2024  
**Status:** MVP Implementation Complete
