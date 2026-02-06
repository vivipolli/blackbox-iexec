import { IExecDataProtectorCore, getWeb3Provider } from '@iexec/dataprotector';
import { ethers } from 'ethers';

export class BlackboxSDK {
  constructor(config) {
    this.config = {
      privateKey: config.privateKey,
      gatewayAddress: config.gatewayAddress,
      iAppAddress: config.iAppAddress,
      rpcUrl: config.rpcUrl || 'https://sepolia-rollup.arbitrum.io/rpc',
      allowExperimentalNetworks: config.allowExperimentalNetworks ?? true,
    };

    this.gatewayAbi = [
      "function updateDecision(address user, uint8 score, uint8 decision, uint256 maxAllowed) external",
      "function getDecision(address user) external view returns (uint8 score, uint8 decision, uint256 expiry, uint256 maxAllowed, bool isValid)",
      "function canWithdraw(address user, uint256 amount) public view returns (bool, string memory)",
      "event RiskDecisionUpdated(address indexed user, uint8 score, uint8 decision, uint256 expiry, uint256 maxAllowed)"
    ];

    this._initializeProviders();
  }

  _initializeProviders() {
    this.web3Provider = getWeb3Provider(this.config.privateKey);
    this.dataProtectorCore = new IExecDataProtectorCore(this.web3Provider, {
      allowExperimentalNetworks: this.config.allowExperimentalNetworks,
    });

    this.ethersProvider = new ethers.JsonRpcProvider(this.config.rpcUrl);
    this.wallet = new ethers.Wallet(this.config.privateKey, this.ethersProvider);
    this.gateway = new ethers.Contract(
      this.config.gatewayAddress,
      this.gatewayAbi,
      this.wallet
    );
  }

  async createProtectedRiskData(userAddress, context = 'withdrawal') {
    const riskData = {
      userHash: userAddress,
      context,
      timestamp: Date.now(),
    };

    const { address: protectedDataAddress } = await this.dataProtectorCore.protectData({
      name: `risk-check-${userAddress.slice(0, 8)}-${Date.now()}`,
      data: riskData,
    });

    return {
      protectedDataAddress,
      data: riskData,
    };
  }

  async grantAccessToApp(protectedDataAddress, userAddress, options = {}) {
    const grantResult = await this.dataProtectorCore.grantAccess({
      protectedData: protectedDataAddress,
      authorizedApp: this.config.iAppAddress,
      authorizedUser: userAddress,
      numberOfAccess: options.numberOfAccess || 1,
      allowBulk: options.allowBulk || false,
      onStatusUpdate: options.onStatusUpdate,
    });

    return grantResult;
  }

  async processRiskAssessment(protectedDataAddress, options = {}) {
    const processResult = await this.dataProtectorCore.processProtectedData({
      protectedData: protectedDataAddress,
      app: this.config.iAppAddress,
      maxPrice: options.maxPrice || 0,
      onStatusUpdate: options.onStatusUpdate,
    });

    return processResult;
  }

  async fetchTaskResult(taskId) {
    const taskResult = await this.dataProtectorCore.fetchProtectedDataTaskResult(taskId);
    
    let riskData;
    if (typeof taskResult === 'string') {
      riskData = JSON.parse(taskResult);
    } else {
      riskData = taskResult;
    }

    return riskData;
  }

  async updateContractDecision(userAddress, riskData) {
    const tx = await this.gateway.updateDecision(
      userAddress,
      riskData.score,
      riskData.decisionCode,
      riskData.maxAllowed
    );

    const receipt = await tx.wait();
    
    return {
      txHash: tx.hash,
      blockNumber: receipt.blockNumber,
    };
  }

  async getDecision(userAddress) {
    const result = await this.gateway.getDecision(userAddress);
    
    return {
      score: Number(result.score),
      decision: Number(result.decision),
      expiry: Number(result.expiry),
      maxAllowed: ethers.formatEther(result.maxAllowed),
      isValid: result.isValid,
    };
  }

  async canWithdraw(userAddress, amount) {
    const [canWithdraw, reason] = await this.gateway.canWithdraw(
      userAddress,
      ethers.parseEther(amount.toString())
    );

    return {
      allowed: canWithdraw,
      reason,
    };
  }

  async processFullRiskCheck(userAddress, options = {}) {
    const context = options.context || 'withdrawal';
    const onStatusUpdate = options.onStatusUpdate || (() => {});

    onStatusUpdate({ step: 'create', message: 'Creating protected data...' });
    const { protectedDataAddress } = await this.createProtectedRiskData(userAddress, context);

    onStatusUpdate({ step: 'grant', message: 'Granting access to iApp...' });
    await this.grantAccessToApp(protectedDataAddress, userAddress, {
      onStatusUpdate: ({ title, isDone }) => {
        if (isDone) onStatusUpdate({ step: 'grant', message: `${title} complete` });
      },
    });

    onStatusUpdate({ step: 'process', message: 'Processing risk assessment...' });
    const { taskId } = await this.processRiskAssessment(protectedDataAddress, {
      onStatusUpdate: ({ title, isDone }) => {
        if (isDone) onStatusUpdate({ step: 'process', message: `${title} complete` });
      },
    });

    onStatusUpdate({ step: 'fetch', message: 'Fetching result...' });
    const riskData = await this.fetchTaskResult(taskId);

    onStatusUpdate({ step: 'update', message: 'Updating contract...' });
    const { txHash, blockNumber } = await this.updateContractDecision(userAddress, riskData);

    onStatusUpdate({ step: 'complete', message: 'Risk check complete!' });

    return {
      protectedDataAddress,
      taskId,
      score: riskData.score,
      decision: riskData.decision,
      txHash,
      blockNumber,
    };
  }

  async processBulkRiskChecks(protectedDataAddresses, userAddresses, options = {}) {
    const onStatusUpdate = options.onStatusUpdate || (() => {});

    onStatusUpdate({ step: 'fetch', message: 'Fetching granted accesses...' });
    const { grantedAccess } = await this.dataProtectorCore.getGrantedAccess({
      protectedData: protectedDataAddresses,
      authorizedApp: this.config.iAppAddress,
      bulkOnly: true,
    });

    if (grantedAccess.length === 0) {
      throw new Error('No bulk-enabled accesses found. Use allowBulk: true when granting access.');
    }

    onStatusUpdate({ step: 'prepare', message: 'Preparing bulk request...' });
    const { bulkRequest, pemPrivateKey } = await this.dataProtectorCore.prepareBulkRequest({
      bulkAccesses: grantedAccess,
      app: this.config.iAppAddress,
      maxProtectedDataPerTask: options.maxProtectedDataPerTask || 100,
      encryptResult: true,
    });

    onStatusUpdate({ step: 'process', message: 'Processing bulk request...' });
    const { tasks } = await this.dataProtectorCore.processBulkRequest({
      bulkRequest,
      pemPrivateKey,
      waitForResult: true,
    });

    onStatusUpdate({ step: 'update', message: 'Updating contracts...' });
    const results = [];
    for (let i = 0; i < tasks.length; i++) {
      const task = tasks[i];
      const userAddr = userAddresses[i];

      try {
        const riskData = await this.fetchTaskResult(task.taskId);
        const { txHash, blockNumber } = await this.updateContractDecision(userAddr, riskData);

        results.push({
          user: userAddr,
          taskId: task.taskId,
          score: riskData.score,
          decision: riskData.decision,
          txHash,
          blockNumber,
        });
      } catch (error) {
        results.push({
          user: userAddr,
          taskId: task.taskId,
          error: error.message,
        });
      }
    }

    onStatusUpdate({ step: 'complete', message: 'Bulk processing complete!' });

    return results;
  }
}

export const DecisionType = {
  ALLOW: 0,
  LIMIT: 1,
  BLOCK: 2,
};

export const DecisionLabels = {
  0: 'ALLOW',
  1: 'LIMIT',
  2: 'BLOCK',
};
