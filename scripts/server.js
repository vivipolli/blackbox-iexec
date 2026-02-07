import express from 'express';
import cors from 'cors';
import { ethers } from 'ethers';
import * as dotenv from 'dotenv';
import { runRiskCheckForUser } from './runRiskCheckForUser.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || process.env.API_PORT || 3001;

app.use(cors({ origin: true }));
app.use(express.json());

app.post('/api/risk-check', async (req, res) => {
  const address = req.body?.address;
  if (!address || typeof address !== 'string') {
    return res.status(400).json({ success: false, error: 'Missing or invalid address' });
  }
  const trimmed = address.trim();
  if (!ethers.isAddress(trimmed)) {
    return res.status(400).json({ success: false, error: 'Invalid Ethereum address' });
  }

  try {
    const result = await runRiskCheckForUser(trimmed);
    return res.json({ success: true, ...result });
  } catch (err) {
    console.error('Risk check failed:', err);
    const message = err?.message || String(err);
    const payload = { success: false, error: message };
    if (err?.taskId) payload.taskId = err.taskId;
    return res.status(500).json(payload);
  }
});

app.listen(PORT, () => {
  console.log(`Risk-check API running at http://localhost:${PORT}`);
});
