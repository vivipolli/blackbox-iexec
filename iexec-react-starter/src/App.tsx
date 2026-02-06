import { useEffect, useState } from "react";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import { supportedChains, BLACKBOX_CHAIN_ID } from "./config/privyConfig";
import { normalizeChainId } from "./utils/normalizeChainId";
import DecisionPanel from "./components/DecisionPanel";
import WithdrawalPanel from "./components/WithdrawalPanel";
import { LockIcon, CheckIcon, GlobeIcon, ClipboardIcon, SettingsIcon, AlertTriangleIcon } from "./components/Icons";

const GATEWAY_ADDRESS = import.meta.env.VITE_GATEWAY_CONTRACT_ADDRESS || "";
const PROTOCOL_ADDRESS = import.meta.env.VITE_MOCK_PROTOCOL_ADDRESS || "";

export default function App() {
  const { login: privyLogin, logout: privyLogout, authenticated } = usePrivy();
  const { wallets } = useWallets();

  const wallet =
    wallets.find((w) => w.walletClientType === "privy") || wallets[0];
  const address = wallet?.address;
  const isConnected = authenticated && !!wallet;

  const [chainId, setChainId] = useState<number>(
    normalizeChainId(wallet?.chainId)
  );

  useEffect(() => {
    setChainId(normalizeChainId(wallet?.chainId));
  }, [wallet?.chainId]);

  const [provider, setProvider] = useState<any>(null);
  const [hasValidDecision, setHasValidDecision] = useState<boolean | null>(null);

  const networks = supportedChains;

  const handleLogin = () => {
    privyLogin();
  };

  const handleLogout = async () => {
    try {
      await privyLogout();
    } catch (err) {
      console.error("Failed to logout:", err);
    }
  };

  const handleChainChange = async (
    event: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const selectedChainId = parseInt(event.target.value);

    if (selectedChainId && selectedChainId !== chainId && wallet) {
      try {
        await wallet.switchChain(selectedChainId);
      } catch (error) {
        console.error("Failed to switch chain:", error);
        event.target.value = chainId.toString();
      }
    }
  };

  useEffect(() => {
    const setWalletProvider = async () => {
      if (isConnected && wallet) {
        try {
          const ethProvider = await wallet.getEthereumProvider();
          setProvider(ethProvider);
        } catch (error) {
          console.error("Failed to get wallet provider:", error);
          setProvider(null);
        }
      } else {
        setProvider(null);
      }
    };

    setWalletProvider();
  }, [isConnected, wallet, chainId]);

  return (
    <div className="min-h-screen max-w-6xl mx-auto p-5">
      <nav className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 mb-8 flex justify-between items-center">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 font-mono text-xl font-semibold text-slate-100">
            <img src="/logo.png" alt="Blackbox" className="h-8 w-auto shrink-0" />
            Blackbox
          </div>
          <div className="text-sm text-slate-400 hidden sm:block">
            Confidential Security Oracle
          </div>
        </div>
        <div className="flex items-center gap-4">
          {isConnected && (
            <div className="flex items-center gap-2">
              <label htmlFor="chain-selector" className="text-sm font-medium text-slate-400">
                Chain
              </label>
              <select
                id="chain-selector"
                value={chainId}
                onChange={handleChainChange}
                className="chain-selector"
              >
                {networks?.map((network) => (
                  <option key={network.id} value={network.id}>
                    {network.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          {!isConnected ? (
            <button onClick={handleLogin} className="primary">
              Connect Wallet
            </button>
          ) : (
            <button onClick={handleLogout} className="secondary">
              Disconnect
            </button>
          )}
        </div>
      </nav>

      {!isConnected ? (
        <section className="p-12 bg-slate-800/50 border border-slate-700 rounded-xl text-center">
          <h1 className="text-2xl font-semibold text-slate-100 mb-4">
            Welcome to Blackbox
          </h1>
          <p className="text-slate-400 mb-8 max-w-xl mx-auto text-sm leading-relaxed">
            Confidential security oracle powered by iExec. CeFi and exchanges: gate
            withdrawals with private risk rules in a TEE. One signature for the user.
          </p>
          <div className="grid md:grid-cols-3 gap-4 mb-8 max-w-2xl mx-auto">
            <div className="p-5 bg-slate-800 border border-slate-700 rounded-lg text-left">
              <LockIcon className="text-primary mb-3" />
              <h3 className="font-medium text-slate-100 mb-1">Private Logic</h3>
              <p className="text-xs text-slate-400">Security rules stay in TEE</p>
            </div>
            <div className="p-5 bg-slate-800 border border-slate-700 rounded-lg text-left">
              <CheckIcon className="text-primary mb-3" />
              <h3 className="font-medium text-slate-100 mb-1">Verifiable</h3>
              <p className="text-xs text-slate-400">On-chain enforcement</p>
            </div>
            <div className="p-5 bg-slate-800 border border-slate-700 rounded-lg text-left">
              <GlobeIcon className="text-primary mb-3" />
              <h3 className="font-medium text-slate-100 mb-1">Decentralized</h3>
              <p className="text-xs text-slate-400">No central authority</p>
            </div>
          </div>
          <button onClick={handleLogin} className="primary">
            Connect Wallet to Start
          </button>
        </section>
      ) : (
        <>
          {chainId !== BLACKBOX_CHAIN_ID && (
            <div className="p-4 bg-amber-500/10 border border-amber-500/40 rounded-xl mb-8 flex gap-3">
              <AlertTriangleIcon className="text-amber-500 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-medium text-amber-400 mb-1">Switch to Arbitrum Sepolia</h3>
                <p className="text-sm text-slate-400">
                  Risk check and decisions work only on Arbitrum Sepolia. Select it in the chain selector above.
                </p>
              </div>
            </div>
          )}

          {!GATEWAY_ADDRESS ? (
            <div className="p-4 bg-amber-500/10 border border-amber-500/40 rounded-xl mb-8">
              <h3 className="font-medium text-amber-400 mb-1">Configuration Required</h3>
              <p className="text-sm text-slate-400">
                Set in .env: VITE_GATEWAY_CONTRACT_ADDRESS, VITE_MOCK_PROTOCOL_ADDRESS
              </p>
            </div>
          ) : null}

          <div className="mb-6 p-4 bg-slate-800/50 border border-slate-700 rounded-xl flex items-center gap-3">
            <ClipboardIcon className="text-primary shrink-0" />
            <div>
              <h3 className="text-sm font-medium text-slate-300">Connected wallet</h3>
              <p className="text-xs font-mono text-slate-400 break-all">{address}</p>
            </div>
          </div>

          <div className="space-y-6">
            <DecisionPanel
              userAddress={address}
              gatewayAddress={GATEWAY_ADDRESS}
              provider={provider}
              chainId={chainId}
              blackboxChainId={BLACKBOX_CHAIN_ID}
              onDecisionLoad={(d) => setHasValidDecision(d?.isValid ?? null)}
            />

            {PROTOCOL_ADDRESS && chainId === BLACKBOX_CHAIN_ID && (
              <WithdrawalPanel
                userAddress={address}
                protocolAddress={PROTOCOL_ADDRESS}
                gatewayAddress={GATEWAY_ADDRESS}
                provider={provider}
                hasValidDecision={hasValidDecision}
              />
            )}
          </div>

          <div className="mt-8 p-5 bg-slate-800/50 border border-slate-700 rounded-xl">
            <div className="flex items-center gap-2 mb-3">
              <SettingsIcon className="text-slate-500 shrink-0" />
              <h3 className="font-medium text-slate-300">Contract Addresses</h3>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap gap-x-2">
                <span className="text-slate-500">Gateway</span>
                <span className="font-mono text-xs text-slate-400 break-all">{GATEWAY_ADDRESS || "Not set"}</span>
              </div>
              <div className="flex flex-wrap gap-x-2">
                <span className="text-slate-500">Mock Protocol</span>
                <span className="font-mono text-xs text-slate-400 break-all">{PROTOCOL_ADDRESS || "Not set"}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 p-5 bg-slate-800/50 border border-slate-700 rounded-xl">
            <h3 className="font-medium text-slate-300 mb-2">Verify tasks on iExec Explorer</h3>
            <p className="text-sm text-slate-400 mb-3">
              You can check risk-check tasks and deals in real time on Arbitrum Sepolia.
            </p>
            <div className="space-y-2 text-sm">
              <div>
                <a
                  href="https://explorer.iex.ec/arbitrum-sepolia-testnet/tasks?tasksPage=1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  View all tasks
                </a>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                To open a specific task: <span className="font-mono text-slate-400">https://explorer.iex.ec/arbitrum-sepolia-testnet/task/</span>
                <span className="text-slate-500">{"<taskId>"}</span>. The task ID is shown after a risk check (in this panel or in the operator logs).
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
