# Blackbox Architecture

Technical architecture for the Blackbox MVP: a confidential security oracle that lets DeFi protocols enforce withdrawal and access rules without exposing their security logic on-chain.

**Status:** Implementation complete.

## Core Principle

**Security rules stay private, only verified results go on-chain.** The **protocol** runs the risk check (protocol wallet and RLC); the **user** only requests transfer and signs one transaction.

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

## Code Organization

```
├── contracts/                 # Solidity
│   ├── contracts/
│   │   ├── BlackboxGateway.sol
│   │   └── MockProtocol.sol
│   ├── scripts/deploy.ts
│   ├── hardhat.config.ts
│   └── package.json
├── iexec-app/                 # TEE application
│   ├── src/app.js
│   ├── Dockerfile
│   ├── iapp.config.json
│   └── package.json
├── scripts/                   # Orchestration
│   ├── runRiskCheckForUser.js
│   ├── server.js              # API (POST /api/risk-check)
│   ├── bulkProcess.js
│   ├── sdk/
│   │   ├── blackbox-sdk.js
│   │   ├── example.js
│   │   └── README.md
│   └── package.json
├── iexec-react-starter/       # Frontend
│   ├── src/
│   │   ├── App.tsx
│   │   ├── components/
│   │   │   ├── DecisionPanel.tsx
│   │   │   ├── WithdrawalPanel.tsx
│   │   │   └── ...
│   │   └── contracts/abi.ts
│   └── package.json
├── README.md
├── QUICKSTART.md
├── DEPLOYMENT.md
└── ARCHITECTURE.md            # This file
```

## Technology Stack

| Layer | Stack |
|-------|--------|
| Blockchain | Solidity 0.8.24, Hardhat, Arbitrum Sepolia |
| Confidential computing | iExec, DataProtector SDK, iApp (Docker + SCONE TEE) |
| Frontend | React, Vite, TypeScript, Privy, Tailwind, ethers v6 |
| Backend / scripts | Node.js 20+, ES modules, dotenv |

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

**Modes:**
- **Single:** `runRiskCheckForUser.js` (or API `POST /api/risk-check`)
- **Bulk:** `bulkProcess.js`

### 5. Frontend (React + Vite)

**Purpose:** User interface for transfer (or withdrawal) requests and decision display. Frontend reads the decision from the contract; the protocol backend runs the risk check.

**Key Components:**
- **DecisionPanel:** Fetches decision from contract, shows score/decision/expiry; can trigger risk-check API.
- **WithdrawalPanel:** Deposit/transfer; locked until decision is valid; transfer gated by `canWithdraw`; user signs one tx if allowed.

### 6. SDK (Optional)

**Purpose:** Simplified API for integration (`scripts/sdk`).

```javascript
class BlackboxSDK {
  processFullRiskCheck(user, options)
  createProtectedRiskData(user, context)
  grantAccessToApp(data, user, options)
  processRiskAssessment(data, options)
  fetchTaskResult(taskId)
  updateContractDecision(user, riskData)
  getDecision(user)
  canWithdraw(user, amount)
  processBulkRiskChecks(datas[], users[], options)
}
```

## Data Flow

### Complete Risk Check Flow

Steps 1–5 are performed by the **protocol/backend**. Steps 6–8 are user-facing.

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

**Protected:** Risk logic, scoring thresholds, decision algorithms, raw input data (in TEE).

**Public:** Contract code, Gateway interface, decision outcomes, expiry times.

**Trust:** TEE hardware, iExec protocol, Ethereum/Arbitrum consensus, oracle wallet.

**Attack Vectors & Mitigations:**
- **Logic discovery:** Logic in TEE → only decisions on-chain.
- **Replay:** Decisions expire after 24h.
- **Oracle compromise:** Event logs for audit; multisig (future).
- **Front-running:** Decisions pre-computed, not reactive.
- **Data leakage:** TEE isolation, encrypted storage.

## Scalability

**MVP:** One user per task; oracle updates contract per decision; synchronous.

**Optimizations:** Bulk processing (one task for many users); batch `updateDecision`; off-chain decision cache; parallel workers.

**Gas:** Gateway deploy ~1.2M; MockProtocol ~800K. updateDecision ~50K; getDecision (view) ~10K; withdraw with check ~80K. Batch updates save ~20%.

## Monitoring

**Gateway events:** `RiskCheckRequested`, `RiskDecisionUpdated`. Monitor: task submission/completion, processing time, gas, decision distribution, expiry/refresh.

## Future Enhancements

Short-term: multisig oracle, batch contract updates, webhooks. Medium-term: ML risk models, configurable thresholds, admin dashboard. Long-term: multi-chain, decentralized oracle network, governance.

## Deployment Topology

```
Production (Arbitrum One)
├── Smart Contracts (Gateway, protocols)
├── iApp (Docker Hub, iExec Registry)
├── Orchestration (API, queue, DB)
└── Frontend (static + CDN)

Development (Arbitrum Sepolia)
└── Same structure, no HA
```

## Cost

**Mainnet per check:** ~0.01 RLC + gas ≈ ~$0.21. **1000 checks/month:** ~$210; with bulk and caching ~$10–20/month. Testnet: faucet RLC and ETH.

## Configuration

`.env.example` in `contracts/`, `scripts/`, `iexec-react-starter/`: private key, RPC, contract and iApp addresses, Privy App ID. Protocol wallet needs ETH (gas) and RLC (deposited in iExec for tasks).

## Demo Flow

1. **Protocol:** Deploy contracts and iApp; fund protocol wallet (ETH + RLC in iExec); configure scripts and frontend `.env`.
2. **User:** Connect wallet (Arbitrum Sepolia). Frontend requests risk check (API) or protocol runs `runRiskCheckForUser.js`. User sees decision when task completes and contract is updated.
3. **Withdrawal:** Withdrawal panel unlocks when decision is valid. User deposits (mock) and signs one transfer if allowed; Gateway enforces.

## Implementation Status

| Component     | Status    |
|--------------|-----------|
| Contracts    | Complete  |
| iApp         | Complete  |
| Orchestration| Complete (single + bulk + API) |
| Frontend     | Complete  |
| SDK          | Complete  |

## References

- [iExec Whitepaper](https://iex.ec/whitepaper/)
- [DataProtector Docs](https://docs.iex.ec/references/dataProtector/getting-started)
- [Solidity Docs](https://docs.soliditylang.org/)
