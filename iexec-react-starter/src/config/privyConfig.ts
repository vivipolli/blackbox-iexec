import type { PrivyClientConfig } from '@privy-io/react-auth';
import { arbitrum, arbitrumSepolia } from 'viem/chains';

export const bellecour = {
  id: 134,
  name: 'iExec Sidechain',
  nativeCurrency: {
    decimals: 18,
    name: 'xRLC',
    symbol: 'xRLC',
  },
  rpcUrls: {
    public: { http: ['https://bellecour.iex.ec'] },
    default: { http: ['https://bellecour.iex.ec'] },
  },
  blockExplorers: {
    default: { name: 'Blockscout', url: 'https://blockscout-bellecour.iex.ec' },
  },
} as const;

export const supportedChains = [
  bellecour,
  arbitrumSepolia,
  arbitrum,
];

// Get App ID from Privy dashboard
export const projectId = import.meta.env.VITE_PRIVY_APP_ID;

if (!projectId) {
  console.warn('You need to provide VITE_PRIVY_APP_ID env variable in .env file');
}

export const privyConfig = {
  appId: projectId || 'your-privy-app-id',
  config: {
    supportedChains,
    defaultChain: bellecour,
    loginMethods: ['wallet'],
    embeddedWallets: {
      ethereum: {
        createOnLogin: 'users-without-wallets',
      },
    },
    appearance: {
      theme: 'dark',
      accentColor: '#eab308',
    },
  } as PrivyClientConfig,
};

export const BLACKBOX_CHAIN_ID = 421614;

export const explorerSlugs: Record<number, string> = {
  134: 'bellecour',
  42161: 'arbitrum-mainnet',
  421614: 'arbitrum-sepolia-testnet',
};