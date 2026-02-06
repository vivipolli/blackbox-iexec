# Orchestration Scripts

Scripts for managing Blackbox risk check workflows. Run by the **exchange/protocol** (operator or backend), not by the end user. Primary use case: **CeFi/exchanges** — the operator runs a risk check for a user before allowing a withdrawal; the user only sees the decision and signs one withdrawal tx. See [CEFI_USE_CASE.md](../CEFI_USE_CASE.md) for context.

## Setup

```bash
npm install
cp .env.example .env
```

Edit `.env` with your configuration.

## Scripts

### runRiskCheckForUser.js (recommended for CeFi/exchange operator)

One-shot flow: create protected data for the user, grant iApp access, process via iExec, update Gateway. No separate protected-data step.

**Usage:**
```bash
npm run run-risk-check -- --userAddress <user_address>
```

**Example:**
```bash
npm run run-risk-check -- --userAddress 0x742d35Cc6634C0532925a3b844Bc454e4438f44e
```

**What it does:**
1. Creates protected data (user/context) with the protocol wallet
2. Grants iApp access, processes in TEE, fetches result
3. Updates the Gateway contract with score, decision, maxAllowed

Requires `PRIVATE_KEY`, `IAPP_ADDRESS`, `GATEWAY_CONTRACT_ADDRESS` in `.env`. Protocol wallet pays RLC for the task.

**Duration:** The step `TASK_EXECUTION` (iApp running in TEE) often takes **1–5 minutes** on Arbitrum Sepolia testnet because there are fewer workers. This is normal. When it finishes, the script prints the **Task ID** and a link to monitor: `https://explorer.iex.ec/arbitrum-sepolia-testnet/task/<taskId>`.

**If it takes more than ~5–10 minutes:** On testnet, **workers may be unavailable** and the task stays pending (iExec does not return an error; the task is simply never executed). The script stops after **10 minutes** by default (`TASK_TIMEOUT_MS` in `.env`). See **[TASK_EXECUTION timeout — cause and solutions](../docs/TASK_EXECUTION_TIMEOUT.md)** for why this happens and how to fix it (Explorer check, running your own worker, mainnet, iExec docs).

### API server (automatic risk check on connect)

The frontend can request a risk check automatically when the user connects and has no valid decision (e.g. expired). Start the API so the frontend can call it:

```bash
npm run api
```

Server runs at `http://localhost:3001` (or set `API_PORT` in `.env`). Endpoint: `POST /api/risk-check` with body `{ "address": "0x..." }`. The frontend uses `VITE_RISK_CHECK_API_URL` (e.g. `http://localhost:3001`); if the API is not running, the user will see a message and can ask the operator to run a risk check manually.

### processRiskCheck.js

Process a single user when you already have protected data (two-step flow).

**Usage:**
```bash
node processRiskCheck.js <user_address> <protected_data_address>
```

**Example:**
```bash
node processRiskCheck.js 0x742d35Cc6634C0532925a3b844Bc454e4438f44e 0xabc123...
```

**What it does:**
1. Processes the protected data with the iApp
2. Fetches the risk assessment result
3. Updates the Gateway contract with the decision

### bulkProcess.js

Process multiple users in one batch (optional bulk feature).

**Usage:**
```bash
node bulkProcess.js "<data1>,<data2>,..." "<user1>,<user2>,..."
```

**Example:**
```bash
node bulkProcess.js \
  "0xabc...,0xdef...,0xghi..." \
  "0x123...,0x456...,0x789..."
```

**Requirements:**
- Protected data must be granted with `allowBulk: true`
- Number of addresses in both lists must match

**What it does:**
1. Fetches bulk-enabled granted accesses
2. Prepares bulk request
3. Processes all in one batch
4. Updates contract for each user

## Configuration

`.env` file:
```env
PRIVATE_KEY=your_private_key
GATEWAY_CONTRACT_ADDRESS=deployed_gateway_address
IAPP_ADDRESS=deployed_iapp_address
ARBITRUM_SEPOLIA_RPC=https://sepolia-rollup.arbitrum.io/rpc
```

## Workflow

### Single User Flow

1. **Protocol** creates protected data for the user/context and grants access (or uses SDK/backend to do so).
2. **Protocol** runs: `node processRiskCheck.js <user> <data>`
3. Contract is updated with the decision.
4. User sees decision when requesting transfer in the frontend and signs transfer if allowed.

### Bulk Flow

1. **Protocol** creates multiple protected data items with `allowBulk: true` and collects addresses.
2. **Protocol** runs: `node bulkProcess.js "<datas>" "<users>"`
3. All contracts updated in batch.
4. Users see decisions when requesting transfer and sign transfer if allowed.

## Error Handling

Common errors:

**"insufficient balance"**
- **Protocol** wallet needs RLC (and must deposit to iExec account for task execution)
- Get from [iExec Faucet](https://explorer.iex.ec/arbitrum-sepolia-testnet/faucet)

**"Only oracle can update decisions"**
- Use the wallet that deployed the Gateway
- Or update the oracle address

**"No bulk-enabled accesses found"**
- Use `allowBulk: true` in `grantAccess`

## Output

Successful execution outputs:
- Task ID
- Risk score
- Decision (ALLOW/LIMIT/BLOCK)
- Transaction hash
- Block number

All information is logged to console for debugging.
