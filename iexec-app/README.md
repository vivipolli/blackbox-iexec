# Blackbox Risk Assessment iApp

Private risk assessment logic running in iExec TEE. The iApp is invoked by the **protocol's** orchestration/backend when assessing a user (e.g. before a transfer); the end user does not interact with the iApp or iExec directly.

## Setup

1. Install iapp CLI globally:
```bash
npm install -g @iexec/iapp
```

2. Import your wallet (run without the key; you will be prompted to enter it):
```bash
iapp wallet import
```
Then paste your private key when prompted.

3. Update `iapp.config.json` with your Docker Hub username and access token.
   Create a token at https://hub.docker.com/settings/security with **Read & Write** permissions (required for pushing the image).

4. Get RLC tokens from faucet and bridge to Arbitrum Sepolia

## Test Locally

```bash
iapp test
```

Test with protected data mock:
```bash
iapp test --protectedData default
```

Test with custom args:
```bash
iapp test --args '{"userHash":"0xabc","context":"withdrawal","timestamp":1234567890}'
```

## Deploy

```bash
iapp deploy --chain arbitrum-sepolia-testnet
```

Save the deployed iApp address for frontend integration.

## Publish app order (required for protocol to run risk checks)

After deploy, the app is registered but has no **app order** on the orderbook. The **protocol** (or deployer) must publish app orders so the protocol's backend/orchestration can run tasks when assessing users.

**Recommended:** Publish an app order with volume so it stays on the orderbook (each risk check consumes one order). From the repo root:

```bash
cd scripts
# Ensure .env has PRIVATE_KEY, IAPP_ADDRESS (and optionally ARBITRUM_SEPOLIA_RPC)
node publishAppOrder.js
```

Or: `yarn publish-app-order` / `npm run publish-app-order` from the `scripts` folder.

This publishes one app order (configurable price, volume 100, tag tee+scone). The protocol's orchestration uses it for risk checks. When it runs out, run the script again.

**Alternative:** `iapp run <your-iApp-address> --chain arbitrum-sepolia-testnet` creates an app order but **consumes it immediately** for that run. Use the publish script above so the protocol can run multiple checks.

## Risk Logic

The iApp evaluates risk based on:
- User hash characteristics
- Context (withdrawal, etc.)
- Data age

Scoring (0-100):
- 0-40: ALLOW (unlimited)
- 41-70: LIMIT (max 100 ETH)
- 71-100: BLOCK (no withdrawal)

All logic stays private in the TEE.

## Troubleshooting

**"access token has insufficient scopes"**  
Create a new Docker Hub token at https://hub.docker.com/settings/security and set **Access permissions** to **Read & Write**. Update `dockerhubAccessToken` in `iapp.config.json` and run deploy again.

**"No App order found for the desired price"**  
No app order on the orderbook (or it was consumed). **Protocol** runs: `cd scripts && node publishAppOrder.js` (set `IAPP_ADDRESS` and `PRIVATE_KEY` in `scripts/.env`), then retry.
