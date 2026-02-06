Perfeito — vou te entregar um **prompt de planejamento de projeto** no formato ideal para um **agente de código (Cursor / Copilot / Devin-like)**.
Ele já vem **estruturado, acionável, com critérios de sucesso e limites claros**, para evitar overengineering.

Você pode **colar isso direto** no teu agente.

---

## 🧠 PROMPT — Project Planning for Proofveil MVP

**Role:**
You are a senior Web3 + Confidential Computing engineer responsible for planning the full MVP implementation of a project called **Proofveil**.

Proofveil is a **confidential compute primitive** built on **iExec**, enabling Web3 protocols to execute sensitive logic inside a **Trusted Execution Environment (TEE)** while enforcing **verifiable outcomes on-chain**.

Your task is to **design the technical plan**, architecture, and development roadmap for the MVP.

---

## 🎯 MVP GOAL

Build a **minimal but functional MVP** that demonstrates:

* A protocol can request confidential computation
* Sensitive logic runs inside an iExec TEE
* Only verified results are enforced on-chain
* No private logic or data is exposed publicly

The MVP must be **hackathon-ready**, not production-grade.

---

## 🧩 CORE COMPONENTS TO PLAN

### 1. Smart Contracts (Solidity)

Plan and define:

* A **Proofveil Gateway Contract**
* Public methods:

  * request confidential compute
  * receive result
  * verify TEE attestation
* Example integration contract (mock protocol)

Constraints:

* No tokenomics
* No upgradeability
* Focus on clarity and auditability

---

### 2. iExec Confidential Compute (Off-chain)

Plan:

* iExec app structure
* TEE execution flow
* Input/output formats
* How logic stays private
* How attestation is generated

Logic scope (keep simple):

* eligibility check
* scoring or boolean output

---

### 3. Off-chain Orchestration

Plan:

* Minimal backend or script
* Job submission to iExec
* Status tracking
* Result retrieval

Preferred stack:

* Node.js / TypeScript
* iExec SDK / CLI

---

### 4. Developer SDK (Optional but Valuable)

Plan:

* Lightweight JS SDK
* Abstraction over:

  * job submission
  * result fetching
* Focus on DX, not completeness

---

### 5. Frontend Demo (Optional)

Plan:

* Simple UI
* User triggers compute
* Shows verified result
* No wallet complexity

---

## 🧠 SECURITY & TRUST MODEL (Must be Explicit)

Explain:

* What is public
* What is private
* How verification works
* Why trust assumptions are minimal

---

## 📁 PROJECT STRUCTURE

Define a clean repo structure, for example:

```
/contracts
/iexec-app
/scripts
/sdk
/frontend (optional)
/docs
```

---

## 🚦 OUT OF SCOPE (Do NOT plan)

* Token issuance
* DAO governance
* Production scalability
* Advanced cryptography beyond iExec
* Multi-chain support

---

## 📆 DEVELOPMENT ROADMAP

Provide:

* Step-by-step implementation plan
* Logical ordering
* Clear milestones
* Estimated effort per step

---

## 🧪 SUCCESS CRITERIA

The MVP is successful if:

* A contract calls Proofveil
* A confidential job executes in iExec
* A result returns with attestation
* The contract enforces logic based on it
* A demo can be shown live

---

## 📌 OUTPUT FORMAT REQUIRED

Return the plan as:

1. High-level architecture summary
2. Component breakdown
3. Step-by-step roadmap
4. Risks & mitigations
5. Minimal demo flow (end-to-end)

Use **concise technical language**.
Avoid marketing language.
Assume the reader is a developer.

---

## 🔚 END OF PROMPT


