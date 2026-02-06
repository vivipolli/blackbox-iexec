# ⚡ Blackbox Quick Start

Get Blackbox running in 30 minutes.

## Prerequisites

- [ ] Node.js 20+ installed
- [ ] Docker installed and running
- [ ] Git installed

## Step 1: Clone & Install (5 min)

```bash
cd /home/vivi/projetos/hackathons/iexec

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

## Step 2: Get Tokens (5 min)

### Get RLC (for protocol/operator – running risk checks)
1. Go to https://explorer.iex.ec/arbitrum-sepolia-testnet/faucet
2. Connect the protocol/operator wallet
3. Click "Request RLC" and deposit to iExec account for task execution

### Get Arbitrum Sepolia ETH
1. Go to https://faucet.triangleplatform.com/arbitrum/sepolia
2. Enter your address
3. Request tokens

## Step 3: Deploy Contracts (5 min)

```bash
cd contracts

# Configure
cp .env.example .env
nano .env  # Add your PRIVATE_KEY

# Deploy
npx hardhat run scripts/deploy.ts --network arbitrumSepolia

# SAVE THE ADDRESSES! You'll need them.
```

## Step 4: Deploy iApp (10 min)

```bash
cd iexec-app

# Import wallet (paste key when prompted)
iapp wallet import

# Configure Docker
nano iapp.config.json
# Update: docker.username and docker.accessToken
# Update: app.multiaddr with your Docker username

# Test
iapp test --protectedData default

# Deploy
iapp deploy --chain arbitrum-sepolia-testnet

# SAVE THE iAPP ADDRESS from iexec-app.json!
```

## Step 5: Configure (2 min)

### Scripts
```bash
cd scripts
cp .env.example .env
nano .env
```

Add:
```env
PRIVATE_KEY=your_key
GATEWAY_CONTRACT_ADDRESS=<from_step_3>
IAPP_ADDRESS=<from_step_4>
ARBITRUM_SEPOLIA_RPC=https://sepolia-rollup.arbitrum.io/rpc
```

### Frontend
```bash
cd iexec-react-starter
cp .env.example .env
nano .env
```

Add:
```env
VITE_PRIVY_APP_ID=<get_from_privy.io>
VITE_GATEWAY_CONTRACT_ADDRESS=<from_step_3>
VITE_MOCK_PROTOCOL_ADDRESS=<from_step_3>
VITE_IAPP_ADDRESS=<from_step_4>
```

## Step 6: Run (3 min)

```bash
cd iexec-react-starter
npm run dev
```

Open http://localhost:5173

## Who does what

| Role | Responsibilities |
|------|------------------|
| **User** | Connects wallet, requests **transfer** (or withdrawal), sees decision (allowed/limit/block), signs **one** transfer tx if allowed. Does not run iExec steps or pay RLC. |
| **Protocol / backend** | Runs risk analysis: creates protected data for the user/context, grants iApp access, processes via iExec (using protocol wallet and RLC), updates Gateway. Runs `processRiskCheck.js` or SDK when a user needs a risk check (e.g. before a transfer). |

## Quick Demo

**Operator / protocol side**

1. Deploy contracts, iApp, and configure scripts (steps 1–5 above).
2. Ensure the **protocol** wallet has RLC (from faucet, deposited in iExec account).
3. When a user needs a risk check (e.g. before a transfer), run:
   ```bash
   cd scripts
   node processRiskCheck.js <user_address> <protected_data_address>
   ```
   (The protocol creates the protected data for that user/context beforehand, or uses a backend/SDK.)

**End user side**

1. Connect wallet in the frontend; select Arbitrum Sepolia.
2. Request a **transfer** (or withdrawal). The frontend shows the decision from the contract (allowed / limit / block).
3. Sign **one** transfer (or withdrawal) transaction if allowed.
4. Optionally: deposit 0.01 ETH in the mock protocol, then try to withdraw; the Gateway enforces the risk decision.

**Alternative: demo mode in current frontend**

The MVP UI also has "Request Risk Check": the user can trigger the full flow (create data, grant access, process) and you run the script manually. In the intended product flow, only the protocol runs that; the user only requests transfer and signs once.

## Troubleshooting

**"Docker daemon not accessible"**
```bash
# Start Docker Desktop
```

**"Insufficient balance"**
```bash
# Get more RLC from faucet
```

**"Configuration Required" in frontend**
```bash
# Check all addresses in .env
# Restart: npm run dev
```

**Transaction fails**
```bash
# Get more Arbitrum Sepolia ETH
# Check you're on the right network
```

**Risk check stuck at "TASK_EXECUTION"**
- On testnet this step often takes **1–5 minutes** (fewer workers). Wait.
- If it runs **more than ~10 minutes** and then times out: iExec returns **no error** — the task is pending because **no worker** picked it up on testnet. See **[docs/TASK_EXECUTION_TIMEOUT.md](docs/TASK_EXECUTION_TIMEOUT.md)** for cause and solutions (Explorer, run your own worker, mainnet, official iExec docs).

## Next Steps

- Read [README.md](README.md) for full overview
- See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed guide
- Check [ARCHITECTURE.md](ARCHITECTURE.md) for technical details
- Use SDK: `scripts/sdk/README.md`

## Support

- iExec Docs: https://docs.iex.ec/
- Explorer: https://explorer.iex.ec/arbitrum-sepolia-testnet
- Faucet: https://explorer.iex.ec/arbitrum-sepolia-testnet/faucet

---

**Total Time:** ~30 minutes
**Result:** Fully working Blackbox MVP
