/**
 * Run full risk check for a user using the protocol wallet. No user approvals.
 * Protocol creates protected data, grants access, processes via iExec, updates contract.
 * Usage: node runRiskCheckForUser.js <userAddress>
 */
import { IExecDataProtectorCore, getWeb3Provider } from '@iexec/dataprotector';
import { ethers } from 'ethers';
import * as dotenv from 'dotenv';

dotenv.config();

const GATEWAY_ABI = [
  "function updateDecision(address user, uint8 score, uint8 decision, uint256 maxAllowed) external",
  "function getDecision(address user) external view returns (uint8 score, uint8 decision, uint256 expiry, uint256 maxAllowed, bool isValid)",
];

const RPC = process.env.ARBITRUM_SEPOLIA_RPC || 'https://sepolia-rollup.arbitrum.io/rpc';
const MAX_RLC_NRLC = 5 * 1e9;
const TASK_TIMEOUT_MS = Number(process.env.TASK_TIMEOUT_MS) || 10 * 60 * 1000; // 10 min default
const EXPLORER_BASE = 'https://explorer.iex.ec/arbitrum-sepolia-testnet';

class TaskTimeoutError extends Error {
  constructor(message, taskId) {
    super(message);
    this.name = 'TaskTimeoutError';
    this.taskId = taskId;
  }
}

function timeout(ms, taskPromise, taskId) {
  return Promise.race([
    taskPromise,
    new Promise((_, reject) =>
      setTimeout(
        () =>
          reject(
            new TaskTimeoutError(
              `Task did not complete within ${ms / 60_000} minutes. On testnet, workers may be unavailable. Check ${EXPLORER_BASE}/task/${taskId || '...'} for status, try again later, or ask in iExec community.`,
              taskId
            )
          ),
        ms
      )
    ),
  ]);
}

export async function runRiskCheckForUser(userAddress) {
  const privateKey = process.env.PRIVATE_KEY;
  const appAddress = process.env.IAPP_ADDRESS;
  const gatewayAddress = process.env.GATEWAY_CONTRACT_ADDRESS;

  if (!privateKey || !appAddress || !gatewayAddress) {
    throw new Error('Set PRIVATE_KEY, IAPP_ADDRESS, GATEWAY_CONTRACT_ADDRESS in .env');
  }

  const web3Provider = getWeb3Provider(privateKey, {
    allowExperimentalNetworks: true,
    host: 'arbitrum-sepolia-testnet',
  });

  const dataProtectorCore = new IExecDataProtectorCore(web3Provider, {
    allowExperimentalNetworks: true,
  });

  console.log('User:', userAddress);
  console.log('Creating protected data (protocol wallet)...');

  const riskData = {
    userHash: userAddress,
    context: 'withdrawal',
    timestamp: Date.now(),
  };

  const { address: protectedData } = await dataProtectorCore.protectData({
    name: `risk-check-${userAddress.slice(0, 8)}-${Date.now()}`,
    data: riskData,
  });

  console.log('Protected data:', protectedData);
  console.log('Granting access to iApp...');

  await dataProtectorCore.grantAccess({
    protectedData,
    authorizedApp: appAddress,
    authorizedUser: userAddress,
    numberOfAccess: 1,
    onStatusUpdate: ({ title, isDone }) => {
      console.log(`  - ${title}: ${isDone ? '✅' : '⏳'}`);
    },
  });

  console.log('Processing with iApp (protocol pays RLC)...');
  console.log('  TASK_EXECUTION may take 1–5 min on testnet. Max wait:', TASK_TIMEOUT_MS / 60_000, 'min (set TASK_TIMEOUT_MS to change).');

  const { taskId, dealId } = await dataProtectorCore.processProtectedData({
    protectedData,
    app: appAddress,
    dataMaxPrice: 0,
    appMaxPrice: MAX_RLC_NRLC,
    workerpoolMaxPrice: MAX_RLC_NRLC,
    waitForResult: false,
    onStatusUpdate: ({ title, isDone }) => {
      console.log(`  - ${title}: ${isDone ? '✅' : '⏳'}`);
    },
  });

  console.log('Task ID:', taskId);
  console.log('  Monitor:', `${EXPLORER_BASE}/task/${taskId}`);

  const waitAndGetResult = async () => {
    await dataProtectorCore.waitForTaskCompletion({ dealId, taskId });
    const { result } = await dataProtectorCore.getResultFromCompletedTask({ taskId });
    return result;
  };

  const taskResult = await timeout(TASK_TIMEOUT_MS, waitAndGetResult(), taskId);
  const riskDataResult = typeof taskResult === 'string' ? JSON.parse(taskResult) : taskResult;

  console.log('Score:', riskDataResult.score, 'Decision:', riskDataResult.decision, 'MaxAllowed:', riskDataResult.maxAllowed);

  const provider = new ethers.JsonRpcProvider(RPC);
  const wallet = new ethers.Wallet(privateKey, provider);
  const gateway = new ethers.Contract(gatewayAddress, GATEWAY_ABI, wallet);

  const tx = await gateway.updateDecision(
    userAddress,
    riskDataResult.score,
    riskDataResult.decisionCode,
    riskDataResult.maxAllowed
  );

  await tx.wait();
  console.log('Contract updated. Tx:', tx.hash);

  return {
    success: true,
    taskId,
    score: riskDataResult.score,
    decision: riskDataResult.decision,
    txHash: tx.hash,
  };
}

const isCli = process.argv[1]?.endsWith('runRiskCheckForUser.js');
if (isCli) {
  const args = process.argv.slice(2);
  if (args.length < 1) {
    console.log('Usage: node runRiskCheckForUser.js <userAddress>');
    process.exit(1);
  }
  const [userAddress] = args;
  runRiskCheckForUser(userAddress)
    .then((result) => {
      console.log('Done:', JSON.stringify(result, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
