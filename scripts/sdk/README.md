# Blackbox SDK

Lightweight JavaScript SDK for easy integration with Blackbox.

## Installation

```bash
npm install @iexec/dataprotector ethers dotenv
```

## Quick Start

```javascript
import { BlackboxSDK } from './sdk/blackbox-sdk.js';

const sdk = new BlackboxSDK({
  privateKey: 'your_private_key',
  gatewayAddress: '0x...',
  iAppAddress: '0x...',
  rpcUrl: 'https://sepolia-rollup.arbitrum.io/rpc',
});
```

## API Reference

### Constructor

```javascript
new BlackboxSDK(config)
```

**Config:**
- `privateKey` (string, required): Wallet private key
- `gatewayAddress` (string, required): Deployed Gateway contract address
- `iAppAddress` (string, required): Deployed iApp address
- `rpcUrl` (string, optional): RPC endpoint URL
- `allowExperimentalNetworks` (boolean, optional): Default true

### Methods

#### processFullRiskCheck(userAddress, options)

Complete risk check flow: create → grant → process → update.

```javascript
const result = await sdk.processFullRiskCheck(userAddress, {
  context: 'withdrawal',
  onStatusUpdate: ({ step, message }) => {
    console.log(`[${step}] ${message}`);
  },
});

console.log(result.score);
console.log(result.decision);
console.log(result.txHash);
```

**Returns:**
```javascript
{
  protectedDataAddress: string,
  taskId: string,
  score: number,
  decision: string,
  txHash: string,
  blockNumber: number
}
```

#### createProtectedRiskData(userAddress, context)

Create protected data for risk assessment.

```javascript
const { protectedDataAddress } = await sdk.createProtectedRiskData(
  userAddress,
  'withdrawal'
);
```

#### grantAccessToApp(protectedDataAddress, userAddress, options)

Grant iApp access to protected data.

```javascript
await sdk.grantAccessToApp(protectedDataAddress, userAddress, {
  numberOfAccess: 1,
  allowBulk: false,
  onStatusUpdate: ({ title, isDone }) => {
    console.log(title, isDone);
  },
});
```

#### processRiskAssessment(protectedDataAddress, options)

Process protected data with iApp.

```javascript
const { taskId } = await sdk.processRiskAssessment(protectedDataAddress, {
  maxPrice: 0,
  onStatusUpdate: ({ title, isDone }) => {
    console.log(title, isDone);
  },
});
```

#### fetchTaskResult(taskId)

Fetch result from completed task.

```javascript
const riskData = await sdk.fetchTaskResult(taskId);
console.log(riskData.score);
console.log(riskData.decision);
```

#### updateContractDecision(userAddress, riskData)

Update Gateway contract with risk decision.

```javascript
const { txHash, blockNumber } = await sdk.updateContractDecision(
  userAddress,
  riskData
);
```

#### getDecision(userAddress)

Get current decision from contract.

```javascript
const decision = await sdk.getDecision(userAddress);

console.log(decision.score);           // 0-100
console.log(decision.decision);        // 0=ALLOW, 1=LIMIT, 2=BLOCK
console.log(decision.maxAllowed);      // in ETH
console.log(decision.isValid);         // boolean
console.log(decision.expiry);          // timestamp
```

#### canWithdraw(userAddress, amount)

Check if withdrawal is allowed.

```javascript
const { allowed, reason } = await sdk.canWithdraw(userAddress, 50);

if (allowed) {
  console.log('Withdrawal allowed');
} else {
  console.log('Blocked:', reason);
}
```

#### processBulkRiskChecks(protectedDataAddresses, userAddresses, options)

Process multiple risk checks in bulk.

```javascript
const results = await sdk.processBulkRiskChecks(
  ['0xabc...', '0xdef...'],
  ['0x123...', '0x456...'],
  {
    maxProtectedDataPerTask: 100,
    onStatusUpdate: ({ step, message }) => {
      console.log(`[${step}] ${message}`);
    },
  }
);

results.forEach(r => {
  console.log(r.user, r.score, r.decision);
});
```

## Constants

### DecisionType

```javascript
import { DecisionType } from './sdk/blackbox-sdk.js';

DecisionType.ALLOW  // 0
DecisionType.LIMIT  // 1
DecisionType.BLOCK  // 2
```

### DecisionLabels

```javascript
import { DecisionLabels } from './sdk/blackbox-sdk.js';

DecisionLabels[0]  // 'ALLOW'
DecisionLabels[1]  // 'LIMIT'
DecisionLabels[2]  // 'BLOCK'
```

## Examples

See `example.js` for complete examples:

```bash
# Full risk check flow
node sdk/example.js full

# Get existing decision
node sdk/example.js get

# Check withdrawal permission
node sdk/example.js check

# Create and grant access only
node sdk/example.js grant
```

## Error Handling

```javascript
try {
  const result = await sdk.processFullRiskCheck(userAddress);
} catch (error) {
  if (error.message.includes('insufficient balance')) {
    console.error('Need more RLC tokens');
  } else if (error.message.includes('Only oracle')) {
    console.error('Wrong wallet - use oracle wallet');
  } else {
    console.error('Error:', error.message);
  }
}
```

## Integration Examples

### Express API

```javascript
import express from 'express';
import { BlackboxSDK } from './sdk/blackbox-sdk.js';

const app = express();
const sdk = new BlackboxSDK(config);

app.post('/api/risk-check', async (req, res) => {
  try {
    const result = await sdk.processFullRiskCheck(req.body.userAddress);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

### Frontend Integration

```javascript
// In your React/Vue component
import { BlackboxSDK } from './sdk/blackbox-sdk.js';

async function requestRiskCheck() {
  const sdk = new BlackboxSDK({
    privateKey: backendKey, // Use backend, not user's key!
    ...config
  });

  const result = await sdk.processFullRiskCheck(
    userAddress,
    {
      onStatusUpdate: ({ step, message }) => {
        setStatus(`${step}: ${message}`);
      }
    }
  );

  return result;
}
```

## Best Practices

1. **Never expose private keys in frontend**
   - Use backend/API for SDK operations
   - Only return public data to frontend

2. **Handle status updates**
   - Provide user feedback during long operations
   - Log for debugging

3. **Error handling**
   - Wrap all SDK calls in try-catch
   - Provide meaningful error messages

4. **Bulk operations**
   - Use for multiple users
   - Requires `allowBulk: true` when granting access

5. **Decision expiry**
   - Check `isValid` before using decisions
   - Request new check if expired

## TypeScript Support

Create `blackbox-sdk.d.ts`:

```typescript
export interface BlackboxConfig {
  privateKey: string;
  gatewayAddress: string;
  iAppAddress: string;
  rpcUrl?: string;
  allowExperimentalNetworks?: boolean;
}

export interface RiskCheckResult {
  protectedDataAddress: string;
  taskId: string;
  score: number;
  decision: string;
  txHash: string;
  blockNumber: number;
}

export class BlackboxSDK {
  constructor(config: BlackboxConfig);
  processFullRiskCheck(
    userAddress: string,
    options?: any
  ): Promise<RiskCheckResult>;
  // ... other methods
}
```

---

For more details, see the [main README](../../README.md).
