import { IExec } from 'iexec';
import { ethers } from 'ethers';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '.env') });

const APP_PRICE_NRLC = String(1 * 1e9);
const VOLUME = '100';
const TAG = 'tee,scone';

async function main() {
  const privateKey = process.env.PRIVATE_KEY;
  const appAddress = process.env.IAPP_ADDRESS;
  if (!privateKey || !appAddress) {
    console.error('Set PRIVATE_KEY and IAPP_ADDRESS in scripts/.env');
    process.exit(1);
  }

  const rpc = process.env.ARBITRUM_SEPOLIA_RPC || 'https://sepolia-rollup.arbitrum.io/rpc';
  const provider = new ethers.JsonRpcProvider(rpc);
  const wallet = new ethers.Wallet(privateKey, provider);

  const iexec = new IExec({ ethProvider: wallet }, { allowExperimentalNetworks: true });
  const chainId = (await provider.getNetwork()).chainId;
  if (Number(chainId) !== 421614) {
    console.error('Provider must be Arbitrum Sepolia (chainId 421614). Current:', chainId);
    process.exit(1);
  }

  console.log('Publishing app order for', appAddress);
  console.log('  price: 100 RLC, volume:', VOLUME, ', tag:', TAG);

  const orderToSign = await iexec.order.createApporder({
    app: appAddress,
    appprice: APP_PRICE_NRLC,
    volume: VOLUME,
    tag: TAG,
  });
  const signedOrder = await iexec.order.signApporder(orderToSign);
  const orderHash = await iexec.order.publishApporder(signedOrder);

  console.log('App order published. Order hash:', orderHash);
  console.log('Frontend can use "Request Risk Check" until this order is consumed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
