import { BlackboxSDK, DecisionLabels } from './blackbox-sdk.js';
import * as dotenv from 'dotenv';

dotenv.config({ path: '../.env' });

const sdk = new BlackboxSDK({
  privateKey: process.env.PRIVATE_KEY,
  gatewayAddress: process.env.GATEWAY_CONTRACT_ADDRESS,
  iAppAddress: process.env.IAPP_ADDRESS,
  rpcUrl: process.env.ARBITRUM_SEPOLIA_RPC,
});

async function exampleSingleRiskCheck() {
  console.log('=== Example: Single Risk Check ===\n');

  const userAddress = '0x742d35Cc6634C0532925a3b844Bc454e4438f44e';

  try {
    const result = await sdk.processFullRiskCheck(userAddress, {
      context: 'withdrawal',
      onStatusUpdate: ({ step, message }) => {
        console.log(`[${step.toUpperCase()}] ${message}`);
      },
    });

    console.log('\n✅ Success!');
    console.log('Protected Data:', result.protectedDataAddress);
    console.log('Task ID:', result.taskId);
    console.log('Score:', result.score);
    console.log('Decision:', result.decision);
    console.log('Transaction:', result.txHash);

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

async function exampleGetDecision() {
  console.log('\n=== Example: Get Decision ===\n');

  const userAddress = '0x742d35Cc6634C0532925a3b844Bc454e4438f44e';

  try {
    const decision = await sdk.getDecision(userAddress);

    console.log('Score:', decision.score);
    console.log('Decision:', DecisionLabels[decision.decision]);
    console.log('Max Allowed:', decision.maxAllowed, 'ETH');
    console.log('Valid:', decision.isValid);
    console.log('Expiry:', new Date(decision.expiry * 1000).toLocaleString());

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

async function exampleCanWithdraw() {
  console.log('\n=== Example: Check Withdrawal ===\n');

  const userAddress = '0x742d35Cc6634C0532925a3b844Bc454e4438f44e';
  const amount = 50;

  try {
    const result = await sdk.canWithdraw(userAddress, amount);

    if (result.allowed) {
      console.log(`✅ User can withdraw ${amount} ETH`);
    } else {
      console.log(`❌ Withdrawal blocked: ${result.reason}`);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

async function exampleCreateAndGrant() {
  console.log('\n=== Example: Create and Grant Access ===\n');

  const userAddress = '0x742d35Cc6634C0532925a3b844Bc454e4438f44e';

  try {
    console.log('Creating protected data...');
    const { protectedDataAddress } = await sdk.createProtectedRiskData(
      userAddress,
      'withdrawal'
    );
    console.log('✅ Protected data created:', protectedDataAddress);

    console.log('\nGranting access to iApp...');
    await sdk.grantAccessToApp(protectedDataAddress, userAddress, {
      allowBulk: false,
      onStatusUpdate: ({ title, isDone }) => {
        if (isDone) console.log(`  ✅ ${title}`);
      },
    });
    console.log('✅ Access granted');

    return protectedDataAddress;

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

const command = process.argv[2] || 'full';

switch (command) {
  case 'full':
    exampleSingleRiskCheck();
    break;
  case 'get':
    exampleGetDecision();
    break;
  case 'check':
    exampleCanWithdraw();
    break;
  case 'grant':
    exampleCreateAndGrant();
    break;
  default:
    console.log('Usage: node example.js [full|get|check|grant]');
    console.log('  full  - Complete risk check flow');
    console.log('  get   - Get existing decision');
    console.log('  check - Check if withdrawal is allowed');
    console.log('  grant - Create and grant access');
}
