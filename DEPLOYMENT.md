# 🚀 Deployment Guide

Step-by-step deployment instructions for Blackbox MVP.

## Prerequisites Checklist

- [ ] Node.js 20+ installed
- [ ] Docker installed and running
- [ ] Wallet with private key
- [ ] Arbitrum Sepolia ETH (for gas)
- [ ] RLC tokens on Arbitrum Sepolia
- [ ] Docker Hub account
- [ ] Privy app ID (for frontend)

## Step 1: Get Tokens

### Get RLC Tokens

1. Go to [iExec Faucet](https://explorer.iex.ec/arbitrum-sepolia-testnet/faucet)
2. Connect your wallet
3. Request free RLC tokens
4. Wait for confirmation

### Get Arbitrum Sepolia ETH

1. Use [Arbitrum Faucet](https://faucet.triangleplatform.com/arbitrum/sepolia)
2. Or bridge from Ethereum Sepolia using [Arbitrum Bridge](https://portal.arbitrum.io/bridge)

## Step 2: Deploy Smart Contracts

```bash
cd contracts
```

### Configure

```bash
cp .env.example .env
```

Edit `.env`:
```env
PRIVATE_KEY=your_private_key_without_0x_prefix
ARBITRUM_SEPOLIA_RPC=https://sepolia-rollup.arbitrum.io/rpc
ARBISCAN_API_KEY=optional_for_verification
```

### Install Dependencies

```bash
npm install
```

### Compile

```bash
npx hardhat compile
```

### Deploy

```bash
npx hardhat run scripts/deploy.ts --network arbitrumSepolia
```

**Save the output:**
```
BlackboxGateway: 0x...
MockProtocol: 0x...
Oracle (deployer): 0x...
```

### Verify (Optional)

```bash
npx hardhat verify --network arbitrumSepolia <GATEWAY_ADDRESS> <ORACLE_ADDRESS>
npx hardhat verify --network arbitrumSepolia <PROTOCOL_ADDRESS> <GATEWAY_ADDRESS>
```

## Step 3: Build and Deploy iApp

```bash
cd iexec-app
```

### Install Dependencies

```bash
npm install
```

### Install iApp CLI

```bash
npm install -g @iexec/iapp
```

### Import Wallet

Run without the key; you will be prompted to enter it:

```bash
iapp wallet import
```
Then paste your private key when prompted.

This creates `wallet.json` (gitignored).

### Configure Docker

Edit `iapp.config.json`:
```json
{
  "docker": {
    "username": "your-docker-username",
    "accessToken": "your-docker-access-token"
  }
}
```

Also update the `multiaddr` field:
```json
{
  "app": {
    "multiaddr": "docker.io/your-docker-username/blackbox-risk-app:1.0.0"
  }
}
```

### Test Locally

```bash
iapp test
```

Test with protected data mock:
```bash
iapp test --protectedData default
```

### Build and Deploy

```bash
iapp deploy --chain arbitrum-sepolia-testnet
```

This will:
1. Build Docker image
2. Push to Docker Hub
3. Deploy on iExec
4. Create `iexec-app.json` with your app address

**Save the iApp address from `iexec-app.json`!**

## Step 4: Configure Orchestration Scripts

```bash
cd scripts
```

### Install Dependencies

```bash
npm install
```

### Configure

```bash
cp .env.example .env
```

Edit `.env`:
```env
PRIVATE_KEY=your_private_key
GATEWAY_CONTRACT_ADDRESS=<deployed_gateway_address>
IAPP_ADDRESS=<deployed_iapp_address>
ARBITRUM_SEPOLIA_RPC=https://sepolia-rollup.arbitrum.io/rpc
```

### Test

```bash
# You'll need a protected data address to test
# This will be generated from the frontend
```

## Step 5: Configure Frontend

```bash
cd iexec-react-starter
```

### Install Dependencies

```bash
npm install
npm install ethers@^6.13.0
```

### Get Privy App ID

1. Go to [Privy Dashboard](https://dashboard.privy.io/)
2. Create a new app or use existing
3. Copy the App ID

### Configure

```bash
cp .env.example .env
```

Edit `.env`:
```env
VITE_PRIVY_APP_ID=your_privy_app_id
VITE_GATEWAY_CONTRACT_ADDRESS=<deployed_gateway_address>
VITE_MOCK_PROTOCOL_ADDRESS=<deployed_protocol_address>
VITE_IAPP_ADDRESS=<deployed_iapp_address>
VITE_ARBITRUM_SEPOLIA_RPC=https://sepolia-rollup.arbitrum.io/rpc
```

### Run Development Server

```bash
npm run dev
```

Open http://localhost:5173

### Build for Production

```bash
npm run build
npm run preview
```

## Step 6: Test End-to-End Flow

### Protocol side: run risk check for a user

1. Ensure the **protocol** wallet has RLC (from iExec faucet, deposited in iExec account).
2. Create protected data for the test user/context (via backend, SDK, or demo flow in frontend).
3. Run orchestration using the **protocol** wallet:
   ```bash
   cd scripts
   node processRiskCheck.js <user_address> <protected_data_address>
   ```
4. Wait for: iApp execution, result fetch, contract update.

### User side: request transfer and sign once

1. Open http://localhost:5173
2. Connect wallet (Arbitrum Sepolia)
3. View "Your Risk Decision" (score, ALLOW/LIMIT/BLOCK, expiry)
4. Request **transfer** (or withdrawal): deposit test ETH if needed, then try to withdraw
5. Sign **one** transfer/withdrawal transaction if allowed; observe enforcement

**Alternative (demo mode):** The current frontend has "Request Risk Check" so you can run the full DataProtector flow as a user and then run the script manually. In the intended product flow, only the protocol runs the risk check; the user only requests transfer and signs once.

## Deployment Checklist

After deployment, verify:

- [ ] Gateway contract deployed and verified
- [ ] Mock Protocol deployed
- [ ] iApp deployed and visible on [iExec Explorer](https://explorer.iex.ec/arbitrum-sepolia-testnet)
- [ ] Protocol wallet has RLC (deposited in iExec) for running risk checks
- [ ] Orchestration script runs successfully (protocol runs it for a test user)
- [ ] Frontend loads without errors
- [ ] User can connect wallet on Arbitrum Sepolia
- [ ] User sees decision and can request transfer/withdrawal; signs one tx
- [ ] Contract receives and stores decisions (updated by protocol)
- [ ] Transfer/withdrawal enforcement works

## Common Issues

### "insufficient funds for gas"
- Get more Arbitrum Sepolia ETH from faucet

### "insufficient balance" (RLC)
- Protocol/operator needs RLC; get from iExec faucet and deposit to iExec account
- Each task execution costs RLC (protocol pays, not the end user)

### "Docker daemon is not accessible"
- Start Docker Desktop
- Ensure Docker is running

### "Failed to push to Docker Hub"
- Check Docker username and token in `iapp.config.json`
- Ensure token has Read & Write permissions
- Login: `docker login`

### Frontend shows "Configuration Required"
- Check all addresses in `.env`
- Restart dev server: `npm run dev`

### "Only oracle can update decisions"
- Use the same wallet that deployed the Gateway contract
- Or update the oracle address in the contract

### Transaction reverts
- Check you have valid risk decision
- Ensure decision hasn't expired
- Try requesting new risk check

## Next Steps

After successful deployment:

1. **Document your addresses** in a secure place
2. **Test the full flow** multiple times
3. **Prepare demo** for presentation
4. **Take screenshots** of each step
5. **Record video** of working demo

## Production Considerations

For production deployment (beyond hackathon):

- [ ] Comprehensive security audit
- [ ] Gas optimization
- [ ] Upgradeability pattern
- [ ] Multi-signature oracle
- [ ] Better error handling
- [ ] Event monitoring
- [ ] Batch processing optimization
- [ ] Frontend hosting (Vercel, Netlify, etc.)
- [ ] Database for caching decisions
- [ ] API for orchestration
- [ ] Monitoring and alerting

---

Need help? Check the [main README](README.md) or [iExec Documentation](https://docs.iex.ec/).
