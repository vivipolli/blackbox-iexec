# Blackbox for CeFi & Exchanges

Primary use case: **confidential withdrawal control for centralized exchanges and custodians** to reduce theft when hot wallets or operator keys are compromised.

---

## 1. Current landscape and attack history

### 1.1 CeFi as the main target

- In 2024, **centralized exchanges became the most targeted victim type** (surpassing DeFi in several quarters).
- **$2.2+ billion** stolen from crypto platforms in 2024; **private key compromise** is the dominant vector.
- Hot wallets (used for daily withdrawals) are a single point of failure: one key can drain the entire balance.

### 1.2 Notable incidents (2024–2025)

| Incident | Amount | Cause |
|----------|--------|--------|
| **WazirX** (Jul 2024) | ~$230M | Multisig/custody infrastructure compromise (Liminal). Withdrawals halted after the breach. |
| **BingX** (Sep 2024) | ~$52M | Hot wallets used for daily withdrawals compromised. |
| **DMM Bitcoin** (May 2024) | ~$305M | Exchange hack. |
| **Ronin Bridge** (Aug 2024) | $12M | Contract bug; **single-transaction withdrawal cap** limited the loss—without it, damage would have been far higher. |

### 1.3 Why exchanges are fragile

1. **Hot wallet necessity**: Exchanges need liquidity in hot wallets to process user withdrawals. That creates a high-value target.
2. **Single key / few keys**: Compromise of one operator or one hot-wallet key can authorize large outflows.
3. **Public or predictable rules**: If withdrawal limits or risk rules are on-chain or in a known backend, attackers can tailor behavior (amounts, timing) to stay under the radar.
4. **No confidential enforcement**: Traditional setups either expose logic on-chain (gameable) or rely on a central backend (single point of trust, not verifiable).

---

## 2. The problem in short

- **Smart contracts cannot keep secrets.** Any rule stored on-chain (e.g. “max 10 ETH per withdrawal”) is public; an attacker can plan multiple withdrawals just under the limit.
- **Centralized backends** that gate withdrawals are not verifiable and concentrate trust. If the backend is compromised, the attacker can change or bypass rules.
- **CeFi needs**: (1) **verifiable** enforcement (so users/auditors see that rules were applied), (2) **private** rules (so attackers cannot optimize against them), (3) **limits** that cap how much can be taken in one or few transactions when a key is compromised.

---

## 3. How Blackbox solves this for CeFi/exchanges

### 3.1 Concept

Blackbox is a **confidential security oracle**:

- **Risk rules run inside a TEE** (iExec). Limits, thresholds, and scoring logic are never exposed on-chain or to the exchange’s public backend.
- Only **decisions** (ALLOW / LIMIT / BLOCK and a `maxAllowed` amount) are written to a **Gateway** contract.
- The **withdrawal contract** (custody/treasury) checks the Gateway before sending funds. No withdrawal executes above what the oracle allows.

So: **rules stay private and ungameable; enforcement is on-chain and auditable.**

### 3.2 Flow (exchange integration)

1. **User (or internal process)** requests a withdrawal.
2. **Exchange backend** (operator) runs the risk check for that user/context:
   - Protects input data (user, amount, destination, context) via iExec DataProtector.
   - Runs the iApp in the TEE; the iApp returns score, decision, and max allowed amount.
   - Backend calls `Gateway.updateDecision(user, score, decision, maxAllowed)` with the **oracle wallet** (separate from the hot wallet that holds funds).
3. **Withdrawal contract** (holding user/custody funds) checks `Gateway.canWithdraw(user, amount)` before sending. If the check fails, the tx reverts.
4. **User** signs **one** withdrawal transaction. No exposure to iExec or TEE; they only see allowed/limit/block and sign the transfer.

### 3.3 What this achieves for CeFi

| Threat | How Blackbox helps |
|--------|--------------------|
| **Hot wallet key compromise** | Withdrawals are gated by the Gateway. Even with the hot wallet key, the attacker can only withdraw up to what the **current** risk decision allows per user/context. The policy is set by the oracle (TEE + separate key), not by the hot wallet. |
| **Insider or stolen operator key** | Same as above: the key that moves funds is not the key that sets policy. Limits and blocks are enforced by the contract from TEE-derived decisions. |
| **Attackers gaming public limits** | Rules (amounts, velocity, destination checks) are **private**. Attackers cannot see or simulate them to optimize theft. |
| **Single huge withdrawal** | The TEE can enforce per-user and per-context caps (e.g. max per tx, per day). Combined with short-lived decisions (e.g. 24h), the blast radius of one compromised key is reduced. |

### 3.4 What Blackbox does *not* do

- Does **not** protect the user’s own EOA from phishing/drainers (that transfer is user → attacker; no contract in the middle).
- Does **not** fix smart contract bugs (e.g. reentrancy). It adds a **gate** on the withdrawal path.
- Does **not** replace key hygiene, multisig, or cold storage; it adds **confidential, verifiable limits** on top.

---

## 4. Mapping to this repo (MVP)

- **BlackboxGateway** = on-chain registry of risk decisions. The exchange’s withdrawal contract calls `canWithdraw(user, amount)`.
- **MockProtocol** = simulates exchange custody: users “deposit” (funds in contract) and “withdraw” (only if Gateway allows). In production, this would be the exchange’s custody/withdrawal contract.
- **iApp (TEE)** = private risk logic (score, ALLOW/LIMIT/BLOCK, maxAllowed). Inputs can include user, amount, destination, time window.
- **scripts/runRiskCheckForUser.js** = how the exchange “operator” runs a risk check for a user and updates the Gateway. Uses the **protocol/oracle** wallet and RLC; the end user never touches iExec.

The frontend (DecisionPanel + WithdrawalPanel) demonstrates the **user side**: see your risk decision, request a withdrawal, sign one tx. The **exchange side** is the deployment of Gateway + withdrawal contract + orchestration (runRiskCheckForUser or equivalent) and optional backend UI for operators.

---

## 5. Summary

- **CeFi/exchanges** face the highest theft volumes and often single-key or hot-wallet compromise.
- **Blackbox** provides **confidential withdrawal control**: private rules in a TEE, verifiable on-chain enforcement, and a clear separation between “who sets policy” (oracle) and “who moves funds” (withdrawal contract).
- **Result**: Even if a hot wallet or operator key is compromised, the amount that can be withdrawn in one or few steps is **capped and non-gameable**, reducing the impact of real-world exchange hacks.

For technical setup and architecture, see [ARCHITECTURE.md](ARCHITECTURE.md) and [README.md](README.md).
