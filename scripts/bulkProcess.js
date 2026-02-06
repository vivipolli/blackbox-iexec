import { IExecDataProtectorCore, getWeb3Provider } from '@iexec/dataprotector';
import { ethers } from 'ethers';
import * as dotenv from 'dotenv';

dotenv.config();

const GATEWAY_ABI = [
  "function updateDecision(address user, uint8 score, uint8 decision, uint256 maxAllowed) external",
  "event RiskDecisionUpdated(address indexed user, uint8 score, uint8 decision, uint256 expiry, uint256 maxAllowed)"
];

async function bulkProcessRiskChecks(protectedDataAddresses, userAddresses) {
  try {
    console.log('🔄 Starting bulk risk check process...');
    console.log('Number of users:', userAddresses.length);

    const web3Provider = getWeb3Provider(process.env.PRIVATE_KEY);
    const dataProtectorCore = new IExecDataProtectorCore(web3Provider, {
      allowExperimentalNetworks: true,
    });

    console.log('\n📊 Fetching granted accesses with bulk capability...');
    const { grantedAccess } = await dataProtectorCore.getGrantedAccess({
      protectedData: protectedDataAddresses,
      authorizedApp: process.env.IAPP_ADDRESS,
      bulkOnly: true,
    });

    if (grantedAccess.length === 0) {
      console.log('⚠️  No bulk-enabled accesses found.');
      console.log('Tip: Use allowBulk: true when granting access for bulk processing.');
      return;
    }

    console.log(`✅ Found ${grantedAccess.length} bulk-enabled accesses`);

    console.log('\n🔧 Preparing bulk request...');
    const { bulkRequest, pemPrivateKey } = await dataProtectorCore.prepareBulkRequest({
      bulkAccesses: grantedAccess,
      app: process.env.IAPP_ADDRESS,
      maxProtectedDataPerTask: 100,
      encryptResult: true,
      onStatusUpdate: ({ title, isDone }) => {
        console.log(`  - ${title}: ${isDone ? '✅' : '⏳'}`);
      },
    });

    console.log('✅ Bulk request prepared');

    console.log('\n🚀 Processing bulk request...');
    const { tasks } = await dataProtectorCore.processBulkRequest({
      bulkRequest,
      pemPrivateKey,
      waitForResult: true,
      onStatusUpdate: ({ title, isDone }) => {
        console.log(`  - ${title}: ${isDone ? '✅' : '⏳'}`);
      },
    });

    console.log(`\n✅ Bulk processing completed! ${tasks.length} tasks executed`);

    console.log('\n📥 Fetching and processing results...');
    const provider = new ethers.JsonRpcProvider(
      process.env.ARBITRUM_SEPOLIA_RPC || 'https://sepolia-rollup.arbitrum.io/rpc'
    );
    const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
    const gateway = new ethers.Contract(
      process.env.GATEWAY_CONTRACT_ADDRESS,
      GATEWAY_ABI,
      wallet
    );

    const results = [];
    for (let i = 0; i < tasks.length; i++) {
      const task = tasks[i];
      console.log(`\n📋 Task ${i + 1}/${tasks.length}:`);
      console.log('  Task ID:', task.taskId);

      try {
        const taskResult = await dataProtectorCore.fetchProtectedDataTaskResult(task.taskId);
        
        let riskData;
        if (typeof taskResult === 'string') {
          riskData = JSON.parse(taskResult);
        } else {
          riskData = taskResult;
        }

        console.log('  Score:', riskData.score);
        console.log('  Decision:', riskData.decision);

        const userAddr = userAddresses[i] || riskData.userHash;
        
        console.log('  Updating contract for user:', userAddr);
        const tx = await gateway.updateDecision(
          userAddr,
          riskData.score,
          riskData.decisionCode,
          riskData.maxAllowed
        );

        const receipt = await tx.wait();
        console.log('  ✅ Updated in block:', receipt.blockNumber);

        results.push({
          user: userAddr,
          taskId: task.taskId,
          score: riskData.score,
          decision: riskData.decision,
          txHash: tx.hash,
        });
      } catch (error) {
        console.error('  ❌ Error processing task:', error.message);
        results.push({
          user: userAddresses[i],
          taskId: task.taskId,
          error: error.message,
        });
      }
    }

    console.log('\n🎉 Bulk processing completed!');
    console.log('\nSummary:');
    console.log(JSON.stringify(results, null, 2));

    return results;

  } catch (error) {
    console.error('❌ Error in bulk processing:', error);
    throw error;
  }
}

const args = process.argv.slice(2);
if (args.length < 2) {
  console.log('Usage: node bulkProcess.js <protectedData1,protectedData2,...> <user1,user2,...>');
  console.log('\nExample:');
  console.log('node bulkProcess.js "0xabc...,0xdef..." "0x123...,0x456..."');
  process.exit(1);
}

const protectedDataAddresses = args[0].split(',');
const userAddresses = args[1].split(',');

if (protectedDataAddresses.length !== userAddresses.length) {
  console.error('❌ Error: Number of protected data addresses must match number of user addresses');
  process.exit(1);
}

bulkProcessRiskChecks(protectedDataAddresses, userAddresses)
  .then((results) => {
    console.log('\n✅ All done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
