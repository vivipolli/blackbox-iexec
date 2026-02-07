
## 1. Opening (≈20 s)

**"We built Blackbox: a confidential security oracle for DeFi and exchanges."**

- **Problem:** Protocols need to gate withdrawals by risk—compliance, limits, AML—but don’t want to expose their rules or process user data in the clear.
- **Solution:** Risk logic runs inside iExec’s TEE. The protocol gets a simple on-chain decision: allow, limit, or block. When allowed, the user signs once.

---

## 2. Use case: DeFi onboarding (≈45 s)

**"Think of a DeFi protocol that uses Blackbox."**

1. User connects their wallet and signs up.
2. The protocol triggers a **risk check**: the user’s wallet is scored by confidential logic running on iExec (protected data + TEE).
3. The user **waits** for that process. No extra steps—no long KYC form, no manual review.
4. When the iExec task finishes, the result is written on-chain (score, decision, max allowed).
5. **Only then** does the protocol unlock withdrawals or transfers for that user.
6. If allowed: one signature to withdraw. If blocked or limited: the contract enforces it.

**"So the flow is: register → automatic risk check in the TEE → decision on-chain → transaction option unlocked. That’s exactly what we’re demonstrating."**

---

## 3. Addressing the timeout on testnet (≈40 s)

**"On Arbitrum Sepolia testnet, iExec often has very few workers, so tasks can take a long time or hit our timeout. That’s a testnet limitation, not a product limitation."**

- We still **create the task** and get a **task ID**. You can see it in the app and in the API logs.
- We show the **iExec Explorer** link so anyone can verify that the task was submitted and, when the network catches up, that it completed.


**"So the same flow runs in production; here we’re limited by testnet capacity, so we focus on showing the flow and the architecture."**

---

## 4. Closing (≈15 s)

- **Recap:** Confidential risk checks in iExec TEE; on-chain decision; withdrawals gated until the check passes; one signature when allowed.


