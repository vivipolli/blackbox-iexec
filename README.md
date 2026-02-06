# 🛡️ Blackbox - Confidential Security Oracle

**Keeping security rules off-chain without centralization.**

Blackbox is a confidential security oracle that enforces **withdrawal and transfer rules** without exposing security logic on-chain. The **primary use case is CeFi and exchanges**: when a hot wallet or operator key is compromised, confidential limits in a TEE cap how much can be withdrawn, and attackers cannot game the rules because they stay private. Built on iExec's Trusted Execution Environment (TEE).

**→ [CeFi & Exchanges use case: problem, attacks, and how Blackbox solves it](CEFI_USE_CASE.md)**

## 🎯 The Problem

Smart contracts cannot keep secrets:
- Any security rule on-chain is public
- Can be simulated and analyzed by attackers
- Easy to find workarounds

Traditional backends solve this but:
- Centralize trust
- Not verifiable
- Break the Web3 model

## ✨ The Solution

Blackbox uses iExec Confidential Computing to execute private security rules inside a TEE:
- Rules never go on-chain
- Protocol doesn't see the logic
- Only verifiable results are published
- Contract enforces decisions

## 🏗️ Architecture

```
User → Frontend (request transfer) → Protocol backend runs risk check
                                          ↓
                    protect data → grant access → iExec → iApp (TEE)
                                          ↓
                    Gateway Contract ← updateDecision (protocol wallet)
                                          ↓
                    User sees result → signs ONE transfer tx if allowed
```

1. User requests a **transfer** (or withdrawal) in the frontend
2. **Protocol** (or backend) creates protected data for that user/context, grants iApp access, and processes via iExec (using the protocol's RLC and wallet)
3. iApp runs private logic in TEE; result is written to the Gateway by the protocol
4. User sees allowed/limit/block and signs **one** transfer transaction if allowed
5. Contract enforces the decision on the transfer

## 📁 Project Structure

```
├── contracts/              # Solidity contracts (Gateway + Mock Protocol)
├── iexec-app/             # iApp with private risk logic
├── scripts/               # Orchestration scripts
├── iexec-react-starter/   # Frontend application
└── README.md
```

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- Docker (for iApp testing)
- Wallet with Arbitrum Sepolia ETH (gas); protocol/operator wallet with RLC for running risk checks

### 1. Install Dependencies

```bash
# Frontend
cd iexec-react-starter
npm install
npm install ethers@^6.13.0

# Contracts
cd ../contracts
npm install

# iApp
cd ../iexec-app
npm install
npm install -g @iexec/iapp

# Scripts
cd ../scripts
npm install
```

### 2. Get Tokens

1. **Protocol/operator:** Get RLC from [iExec Faucet](https://explorer.iex.ec/arbitrum-sepolia-testnet/faucet) (used to run risk checks)
2. Get Arbitrum Sepolia ETH from [Arbitrum Faucet](https://faucet.triangleplatform.com/arbitrum/sepolia) for gas

### 3. Deploy Contracts

```bash
cd contracts
cp .env.example .env
# Edit .env with your PRIVATE_KEY

npx hardhat run scripts/deploy.ts --network arbitrumSepolia
```

Save the deployed addresses!

### 4. Deploy iApp

```bash
cd iexec-app

# Import wallet (paste key when prompted)
iapp wallet import

# Update iapp.config.json with your Docker username

# Test locally
iapp test --protectedData default

# Deploy
iapp deploy --chain arbitrum-sepolia-testnet
```

Save the iApp address!

### 5. Configure Frontend

```bash
cd iexec-react-starter
cp .env.example .env
```

Edit `.env`:
```
VITE_PRIVY_APP_ID=your_privy_app_id
VITE_GATEWAY_CONTRACT_ADDRESS=<deployed_gateway_address>
VITE_MOCK_PROTOCOL_ADDRESS=<deployed_protocol_address>
VITE_IAPP_ADDRESS=<deployed_iapp_address>
```

### 6. Run Frontend

```bash
npm run dev
```

Open http://localhost:5173

### 7. Configure Orchestration

```bash
cd scripts
cp .env.example .env
```

Edit with your addresses and private key.

## 📖 Usage Flow

### Intended product flow

**End user:** Connects wallet → Requests a **transfer** (or withdrawal) → Protocol runs the risk analysis in the background → User sees result (allowed / limit / block) → User signs **one** transfer transaction if allowed. The user does not approve multiple iExec steps or pay RLC; the protocol does that.

**Protocol / operator:** When a user needs a risk check (e.g. before a transfer), the protocol (or its backend/keeper) uses the scripts or SDK to: create protected data for that user/context, grant access to the iApp, process via iExec (using the protocol's wallet and RLC), and update the Gateway with the decision. The user never sees or approves these steps.

### Protocol/operator: run risk check for a user

**One-shot flow (recommended for CeFi/exchange operator):**

```bash
cd scripts
npm run run-risk-check -- --userAddress <user_address>
```

This script (run by the exchange/protocol, not the end user) creates protected data, grants iApp access, processes via iExec, and updates the Gateway. No separate step to create protected data.

**Alternative (two-step):** Create protected data separately, then:

```bash
node processRiskCheck.js <user_address> <protected_data_address>
```

Both flows: protocol/exchange runs them; user never touches iExec.

### User: view decision and transfer

The frontend shows the user's decision from the contract:
- ALLOW: Full transfer/withdrawal access
- LIMIT: Capped amount
- BLOCK: No transfer allowed

User deposits (if testing the mock protocol), then requests withdrawal/transfer and signs **one** transaction; the Gateway enforces the risk decision.

### Demo mode (current frontend)

The MVP frontend simulates an **exchange-style flow**: users see their risk decision and request a withdrawal (one signature). The "custody" contract (MockProtocol) holds deposited funds and only allows withdrawal if the Gateway permits. In production, the exchange runs the risk check (e.g. `run-risk-check`) and the user only signs the withdrawal tx.

## 🔒 Risk Logic (Private in TEE)

The iApp calculates a risk score (0-100) based on:
- User address characteristics
- Context (e.g. transfer, withdrawal)
- Data timestamp/age

Decision mapping:
- **0-40**: ALLOW (unlimited)
- **41-70**: LIMIT (max 100 ETH)
- **71-100**: BLOCK (no transfer)

This logic is executed by the protocol's infrastructure, not by the end user. It never goes on-chain or is exposed publicly.

## 🧪 Testing

### Test iApp Locally

```bash
cd iexec-app

# Basic test
iapp test

# With custom data
iapp test --args '{"userHash":"0xabc","context":"withdrawal","timestamp":1234567890}'
```

### Test Contracts

```bash
cd contracts
npx hardhat test
```

## 🎛️ Advanced: Bulk Processing

Process multiple users in one batch:

```bash
cd scripts
node bulkProcess.js
```

This uses DataProtector's bulk API to process multiple protected data items efficiently.

## 📊 Contract Addresses (Arbitrum Sepolia)

After deployment, you'll have:
- **BlackboxGateway**: Risk decision storage and enforcement
- **MockProtocol**: Example protocol using the gateway
- **iApp**: TEE application address

Useful addresses:
```json
{
  "chainId": 421614,
  "name": "arbitrum-sepolia-testnet",
  "prodWorkerpoolAddress": "0xB967057a21dc6A66A29721d96b8Aa7454B7c383F",
  "rpcUrl": "https://sepolia-rollup.arbitrum.io/rpc"
}
```

## 🔧 Troubleshooting

### iApp deployment fails
- Ensure Docker is running
- Check you have enough RLC tokens
- Verify your Docker Hub credentials in `iapp.config.json`

### Frontend shows "Configuration Required"
- Make sure `.env` has all contract addresses
- Restart the dev server after changing `.env`

### Transaction fails with "Decision expired"
- Request a new risk check
- Decisions expire after 24 hours by default

### Cannot process protected data
- Ensure you granted access to the correct iApp address
- Check you're on Arbitrum Sepolia testnet
- Verify you have enough RLC for task execution

### TASK_EXECUTION timeout (10 min, no error from iExec)
- The task is **pending** because no **worker** is available on testnet to run it. iExec does not return an error. See **[docs/TASK_EXECUTION_TIMEOUT.md](docs/TASK_EXECUTION_TIMEOUT.md)** for explanation and solutions (Explorer, run your own worker, mainnet, official docs).

## 📚 References

- [iExec Documentation](https://docs.iex.ec/)
- [DataProtector SDK](https://docs.iex.ec/references/dataProtector/getting-started)
- [iApp Generator](https://docs.iex.ec/references/iapp-generator)
- [iExec Explorer](https://explorer.iex.ec/arbitrum-sepolia-testnet)

## 🎯 Success Criteria

The MVP demonstrates:
- ✅ Contract stores risk decisions (updated by protocol/oracle)
- ✅ Confidential job runs on iExec with protected data (triggered by protocol)
- ✅ Result returns with verifiable decision
- ✅ Contract enforces transfer/withdrawal logic based on decision
- ✅ Live demo: protocol runs risk check; user requests transfer and signs one tx

## 🔐 Security Model

**Public:**
- Contract code
- Decision enum (ALLOW/LIMIT/BLOCK)
- Per-address decision and expiry

**Private (in TEE):**
- Risk rules and thresholds
- Calculation logic
- Raw protected data inputs

**Trust:**
- No central authority
- TEE-verified execution
- On-chain enforcement

## 🚫 Out of Scope (MVP)

- Token issuance
- DAO governance
- Production scalability
- Multi-chain support
- Advanced cryptography beyond iExec

## 📝 License

MIT

## 🤝 Contributing

This is a hackathon MVP. For production use, additional security audits and testing are required.

---

Built with ❤️ using iExec Confidential Computing
