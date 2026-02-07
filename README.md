# Blackbox – Confidential Security Oracle

<img src="iexec-react-starter/public/blackbox.png" width="280" alt="Blackbox" />

**Private security rules, verifiable on-chain decisions.**

Blackbox lets protocols enforce withdrawal and transfer rules without exposing their security logic. Risk assessment runs inside iExec’s TEE; only the decision (allow / limit / block) is written on-chain. The **protocol** runs the risk check; the **user** signs one transfer if allowed.

## How it works

1. User requests a transfer in the frontend.
2. Protocol creates protected data, grants the iApp access, and runs the job on iExec (protocol wallet + RLC).
3. The iApp runs private logic in the TEE; the protocol updates the Gateway contract with the result.
4. User sees the decision and signs **one** transfer transaction when allowed; the contract enforces it.

For architecture, data flow, and component details see **[ARCHITECTURE.md](ARCHITECTURE.md)**.

## Quick start

**Prerequisites:** Node.js 20+, Docker, wallet with Arbitrum Sepolia ETH; protocol wallet with RLC (for running risk checks).

Full step-by-step: **[QUICKSTART.md](QUICKSTART.md)** · Detailed deployment: **[DEPLOYMENT.md](DEPLOYMENT.md)**

```bash
# Install (each folder)
cd iexec-react-starter && npm install && npm install ethers@^6.13.0
cd ../contracts && npm install
cd ../iexec-app && npm install && npm install -g @iexec/iapp
cd ../scripts && npm install
```

Then: deploy contracts and iApp, configure `.env` in each folder (see QUICKSTART), run `npm run dev` in `iexec-react-starter`. To run a risk check for a user (protocol/operator): `cd scripts && npm run run-risk-check -- <user_address>`.

## Project structure

| Folder | Description |
|--------|-------------|
| `contracts/` | BlackboxGateway + MockProtocol, Hardhat deploy |
| `iexec-app/` | iApp with private risk logic (TEE) |
| `scripts/` | Orchestration: runRiskCheckForUser, server (API), bulk, SDK |
| `iexec-react-starter/` | React frontend (Privy, decision + withdrawal panels) |

## Documentation

- **[ARCHITECTURE.md](ARCHITECTURE.md)** – System design, components, data flow, security
- **[QUICKSTART.md](QUICKSTART.md)** – Get running in ~30 min
- **[DEPLOYMENT.md](DEPLOYMENT.md)** – Deployment guide

## References

- [iExec Documentation](https://docs.iex.ec/)
- [DataProtector SDK](https://docs.iex.ec/references/dataProtector/getting-started)
- [iExec Explorer (Arbitrum Sepolia)](https://explorer.iex.ec/arbitrum-sepolia-testnet)

## License

MIT. Hackathon MVP; production use would require further security audits and testing.
