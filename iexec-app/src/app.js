const fs = require('fs');
const path = require('path');

const IEXEC_OUT = process.env.IEXEC_OUT || '/iexec_out';
const IEXEC_IN = process.env.IEXEC_IN || '/iexec_in';

function calculateRiskScore(userHash, context, timestamp) {
  const now = Date.now();
  const dataAge = (now - timestamp) / 1000;
  
  let score = 0;
  
  const hashSum = userHash.split('').reduce((acc, char) => {
    const code = char.charCodeAt(0);
    return acc + (code >= 48 && code <= 57 ? parseInt(char, 16) : code);
  }, 0);
  
  score += (hashSum % 50);
  
  if (context === 'withdrawal') {
    score += 10;
  }
  
  if (dataAge > 3600) {
    score += 15;
  }
  
  score = Math.min(100, Math.max(0, score));
  
  return score;
}

function determineDecision(score) {
  if (score <= 40) {
    return {
      decision: 'ALLOW',
      decisionCode: 0,
      maxAllowed: ethers.parseEther ? '1000000' : '1000000000000000000000000'
    };
  } else if (score <= 70) {
    return {
      decision: 'LIMIT',
      decisionCode: 1,
      maxAllowed: ethers.parseEther ? '100' : '100000000000000000000'
    };
  } else {
    return {
      decision: 'BLOCK',
      decisionCode: 2,
      maxAllowed: '0'
    };
  }
}

async function processRiskAssessment() {
  try {
    console.log('Starting Blackbox Risk Assessment...');
    
    let inputData;
    
    const protectedDataPath = path.join(IEXEC_IN, 'protectedData.json');
    if (fs.existsSync(protectedDataPath)) {
      const protectedDataContent = fs.readFileSync(protectedDataPath, 'utf8');
      inputData = JSON.parse(protectedDataContent);
      console.log('Loaded protected data');
    } else {
      const args = process.argv.slice(2);
      if (args.length > 0) {
        inputData = JSON.parse(args[0]);
      } else {
        inputData = {
          userHash: '0x1234567890abcdef',
          context: 'withdrawal',
          timestamp: Date.now()
        };
      }
      console.log('Using command line arguments or defaults');
    }
    
    console.log('Input data received (private - not logged in production)');
    
    const { userHash, context, timestamp } = inputData;
    
    const score = calculateRiskScore(userHash, context, timestamp);
    console.log(`Calculated risk score: ${score}`);
    
    const decisionData = determineDecision(score);
    console.log(`Decision: ${decisionData.decision}`);
    
    const result = {
      userHash,
      score,
      decision: decisionData.decision,
      decisionCode: decisionData.decisionCode,
      maxAllowed: decisionData.maxAllowed,
      timestamp: Date.now(),
      version: '1.0.0'
    };
    
    const resultPath = path.join(IEXEC_OUT, 'result.json');
    fs.writeFileSync(resultPath, JSON.stringify(result, null, 2));
    console.log('Result written to:', resultPath);
    
    const computedPath = path.join(IEXEC_OUT, 'computed.json');
    fs.writeFileSync(computedPath, JSON.stringify({
      'deterministic-output-path': resultPath
    }));
    
    console.log('Risk assessment completed successfully');
    return result;
    
  } catch (error) {
    console.error('Error in risk assessment:', error);
    
    const errorResult = {
      error: error.message,
      timestamp: Date.now()
    };
    
    const errorPath = path.join(IEXEC_OUT, 'error.json');
    fs.writeFileSync(errorPath, JSON.stringify(errorResult, null, 2));
    
    process.exit(1);
  }
}

if (!fs.existsSync(IEXEC_OUT)) {
  fs.mkdirSync(IEXEC_OUT, { recursive: true });
}

processRiskAssessment()
  .then(() => {
    console.log('Process completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
