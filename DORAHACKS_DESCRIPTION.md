# Blackbox – DoraHacks Project Description

## Problem

Protocols that hold user funds need to gate withdrawals and transfers by risk—limits, compliance, fraud prevention. But if those rules live on-chain, anyone can read and game them. If they live in a central server, users lose verifiability and the protocol becomes a single point of failure. Today you either expose your logic or centralize trust.

## Solution

Blackbox is a **confidential security oracle**: your risk rules run inside a secure enclave (iExec’s TEE), so they stay private. Only the outcome is published on-chain—allow, limit, or block—and the smart contract enforces it. No one can reverse-engineer your strategy; users get one signature when allowed; the protocol stays in control without being a black box.

**How it works in practice:** When a user needs to withdraw or transfer, the protocol runs a risk check in the background (protected data + iExec). The result is written to a gateway contract. The user sees their status and signs a single transaction if allowed. The contract blocks or caps the rest. The protocol pays for the computation; the user gets a simple, verifiable flow.

## Why it matters

- **Privacy:** Security and risk logic never leave the TEE; attackers can’t study or circumvent your rules.
- **Verifiability:** Decisions are on-chain; users and auditors can see what was enforced.
- **Better UX:** One signature for the user when allowed—no multi-step approvals or exposure to backend complexity.
- **Flexibility:** Any protocol that needs to gate actions by private rules can plug in the same pattern.

## What we built

A full MVP: smart contracts (gateway + mock protocol), an iApp that runs private risk logic in the TEE, orchestration that ties iExec to the chain, and a frontend where users connect their wallet, see their decision, and perform a gated withdrawal. Ready to demo on Arbitrum Sepolia.

## Summary

Blackbox lets protocols enforce withdrawal and transfer rules **without exposing their logic or centralizing trust**. Private computation in the TEE, verifiable decisions on-chain, one signature for the user. Built with iExec confidential computing.
