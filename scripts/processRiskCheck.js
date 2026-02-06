import { IExecDataProtectorCore, getWeb3Provider } from '@iexec/dataprotector';
import { ethers } from 'ethers';
import * as dotenv from 'dotenv';

dotenv.config();

const GATEWAY_ABI = [
  "function updateDecision(address user, uint8 score, uint8 decision, uint256 maxAllowed) external",
  "function getDecision(address user) external view returns (uint8 score, uint8 decision, uint256 expiry, uint256 maxAllowed, bool isValid)",
  "event RiskDecisionUpdated(address indexed user, uint8 score, uint8 decision, uint256 expiry, uint256 maxAllowed)"
];

async function processRiskCheck(userAddress, protectedDataAddress) {
  try {
    console.log('🔄 Starting risk check process...');
    console.log('User:', userAddress);
    console.log('Protected Data:', protectedDataAddress);

    const web3Provider = getWeb3Provider(process.env.PRIVATE_KEY);
    const dataProtectorCore = new IExecDataProtectorCore(web3Provider, {
      allowExperimentalNetworks: true,
    });

    console.log('\n📊 Processing protected data with iApp...');
    const result = await dataProtectorCore.processProtectedData({
      protectedData: protectedDataAddress,
      app: process.env.IAPP_ADDRESS,
      maxPrice: 0,
      onStatusUpdate: ({ title, isDone }) => {
        console.log(`  - ${title}: ${isDone ? '✅' : '⏳'}`);
      },
    });

    console.log('\n✅ iApp execution completed');
    console.log('Task ID:', result.taskId);

    console.log('\n📥 Fetching result...');
    const taskResult = await dataProtectorCore.fetchProtectedDataTaskResult(result.taskId);
    
    let riskData;
    if (typeof taskResult === 'string') {
      riskData = JSON.parse(taskResult);
    } else {
      riskData = taskResult;
    }

    console.log('\n🎯 Risk Assessment Result:');
    console.log('  Score:', riskData.score);
    console.log('  Decision:', riskData.decision);
    console.log('  Max Allowed:', riskData.maxAllowed);

    console.log('\n📝 Updating contract...');
    const provider = new ethers.JsonRpcProvider(
      process.env.ARBITRUM_SEPOLIA_RPC || 'https://sepolia-rollup.arbitrum.io/rpc'
    );
    const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
    const gateway = new ethers.Contract(
      process.env.GATEWAY_CONTRACT_ADDRESS,
      GATEWAY_ABI,
      wallet
    );

    const tx = await gateway.updateDecision(
      userAddress,
      riskData.score,
      riskData.decisionCode,
      riskData.maxAllowed
    );

    console.log('Transaction hash:', tx.hash);
    console.log('Waiting for confirmation...');
    
    const receipt = await tx.wait();
    console.log('✅ Contract updated! Block:', receipt.blockNumber);

    return {
      success: true,
      taskId: result.taskId,
      score: riskData.score,
      decision: riskData.decision,
      txHash: tx.hash,
    };

  } catch (error) {
    console.error('❌ Error processing risk check:', error);
    throw error;
  }
}

const args = process.argv.slice(2);
if (args.length < 2) {
  console.log('Usage: node processRiskCheck.js <userAddress> <protectedDataAddress>');
  process.exit(1);
}

const [userAddress, protectedDataAddress] = args;
processRiskCheck(userAddress, protectedDataAddress)
  .then((result) => {
    console.log('\n🎉 Process completed successfully');
    console.log(JSON.stringify(result, null, 2));
    process.exit(0);
  })
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
