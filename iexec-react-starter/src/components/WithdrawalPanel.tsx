import { useState, useEffect } from "react";
import { ethers } from "ethers";
import { MOCK_PROTOCOL_ABI, GATEWAY_ABI } from "../contracts/abi";
import { ArrowRightLeftIcon, LockIcon } from "./Icons";

interface WithdrawalPanelProps {
  userAddress: string | undefined;
  protocolAddress: string;
  gatewayAddress: string;
  provider: any;
  hasValidDecision?: boolean | null;
}

export default function WithdrawalPanel({
  userAddress,
  protocolAddress,
  gatewayAddress,
  provider,
  hasValidDecision = null,
}: WithdrawalPanelProps) {
  const [amount, setAmount] = useState("");
  const [walletBalance, setWalletBalance] = useState<string>("0");
  const [protocolBalance, setProtocolBalance] = useState<string>("0");
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const fetchBalances = async () => {
    if (!userAddress || !provider) return;

    const ethersProvider = new ethers.BrowserProvider(provider);
    try {
      const walletBal = await ethersProvider.getBalance(userAddress);
      setWalletBalance(ethers.formatEther(walletBal));
    } catch (e) {
      console.error("Error fetching wallet balance:", e);
    }
    try {
      const protocol = new ethers.Contract(
        protocolAddress,
        MOCK_PROTOCOL_ABI,
        ethersProvider
      );
      const bal = await protocol.balances(userAddress);
      setProtocolBalance(ethers.formatEther(bal));
    } catch (e) {
      console.error("Error fetching protocol balance:", e);
    }
  };

  const handleDeposit = async () => {
    if (!provider || !amount) return;

    setIsProcessing(true);
    setMessage(null);

    try {
      const ethersProvider = new ethers.BrowserProvider(provider);
      const signer = await ethersProvider.getSigner();
      const protocol = new ethers.Contract(
        protocolAddress,
        MOCK_PROTOCOL_ABI,
        signer
      );

      const tx = await protocol.deposit({
        value: ethers.parseEther(amount),
      });

      await tx.wait();

      setMessage({
        type: "success",
        text: `Deposited ${amount} ETH successfully!`,
      });
      setAmount("");
      await fetchBalances();
    } catch (error: any) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleWithdraw = async () => {
    if (!provider || !amount || !userAddress) return;

    setIsProcessing(true);
    setMessage(null);

    try {
      const ethersProvider = new ethers.BrowserProvider(provider);
      const gateway = new ethers.Contract(
        gatewayAddress,
        GATEWAY_ABI,
        ethersProvider
      );

      const [canWithdraw, reason] = await gateway.canWithdraw(
        userAddress,
        ethers.parseEther(amount)
      );

      if (!canWithdraw) {
        setMessage({ type: "error", text: `Cannot withdraw: ${reason}` });
        setIsProcessing(false);
        return;
      }

      const signer = await ethersProvider.getSigner();
      const protocol = new ethers.Contract(
        protocolAddress,
        MOCK_PROTOCOL_ABI,
        signer
      );

      const tx = await protocol.withdraw(ethers.parseEther(amount));
      await tx.wait();

      setMessage({
        type: "success",
        text: `Transferred ${amount} ETH successfully!`,
      });
      setAmount("");
      await fetchBalances();
    } catch (error: any) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    fetchBalances();
  }, [userAddress, provider, protocolAddress]);

  const blocked = hasValidDecision !== true;

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 relative">
      {blocked && (
        <div className="absolute inset-0 bg-slate-900/80 rounded-xl flex items-center justify-center z-10">
          <div className="p-6 max-w-sm text-center">
            <LockIcon className="text-slate-500 mx-auto mb-3" />
            <p className="text-slate-300 font-medium mb-1">Withdrawal locked</p>
            <p className="text-sm text-slate-400">
              Complete the risk check above and wait for approval to enable withdrawals.
            </p>
          </div>
        </div>
      )}
      <div className="flex items-center gap-2 mb-2">
        <ArrowRightLeftIcon className="text-primary shrink-0" />
        <h2 className="text-lg font-semibold text-slate-100">
          Withdrawal
        </h2>
      </div>
      <p className="mb-6 text-sm text-slate-400">
        Exchange-style demo: deposit funds, then withdraw. Withdrawals are gated by Blackbox. One signature if allowed.
      </p>

      <div className="mb-6 p-4 bg-slate-800 border border-slate-700 rounded-lg space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-slate-500">Wallet</span>
          <span className="font-mono text-slate-200">{walletBalance} ETH</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-slate-500">In custody (demo)</span>
          <span className="font-mono text-slate-200">{protocolBalance} ETH</span>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-400 mb-2">
            Amount (ETH)
          </label>
          <div className="flex gap-2 mb-4">
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="flex-1"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={handleDeposit}
              disabled={isProcessing || !amount}
              className="primary"
            >
              Deposit
            </button>
            <button
              onClick={handleWithdraw}
              disabled={blocked || isProcessing || !amount}
              className="primary"
            >
              Transfer
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            One signature for transfer. Protocol runs risk checks; you only sign if allowed.
          </p>
        </div>
      </div>

      {message && (
        <div
          className={`mt-6 p-4 rounded-lg border ${
            message.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30"
              : "bg-red-500/10 border-red-500/30"
          }`}
        >
          <p className={`text-sm ${message.type === "success" ? "text-emerald-400" : "text-red-400"}`}>
            {message.text}
          </p>
        </div>
      )}
    </div>
  );
}
