import { useState, useEffect, useRef } from "react";
import { ethers } from "ethers";
import { GATEWAY_ABI, Decision, DecisionLabels } from "../contracts/abi";
import { BarChartIcon, RefreshIcon, LoaderIcon, ExternalLinkIcon } from "./Icons";

const RISK_CHECK_API_URL = import.meta.env.VITE_RISK_CHECK_API_URL || "";

interface DecisionPanelProps {
  userAddress: string | undefined;
  gatewayAddress: string;
  provider: any;
  chainId: number;
  blackboxChainId: number;
  onDecisionLoad?: (decision: DecisionData | null) => void;
}

interface DecisionData {
  score: number;
  decision: Decision;
  expiry: number;
  maxAllowed: string;
  isValid: boolean;
}

export default function DecisionPanel({
  userAddress,
  gatewayAddress,
  provider,
  chainId,
  blackboxChainId,
  onDecisionLoad,
}: DecisionPanelProps) {
  const [decision, setDecision] = useState<DecisionData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requestingRiskCheck, setRequestingRiskCheck] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [lastTaskId, setLastTaskId] = useState<string | null>(null);
  const riskCheckRequestedFor = useRef<string | null>(null);

  const EXPLORER_TASK_BASE = "https://explorer.iex.ec/arbitrum-sepolia-testnet/task";

  const isRightChain = chainId === blackboxChainId;

  const fetchDecision = async () => {
    if (!userAddress || !provider || !isRightChain) return;

    setIsLoading(true);
    setError(null);

    try {
      const ethersProvider = new ethers.BrowserProvider(provider);
      const gateway = new ethers.Contract(
        gatewayAddress,
        GATEWAY_ABI,
        ethersProvider
      );

      const result = await gateway.getDecision(userAddress);

      setDecision({
        score: Number(result.score),
        decision: Number(result.decision) as Decision,
        expiry: Number(result.expiry),
        maxAllowed: ethers.formatEther(result.maxAllowed),
        isValid: result.isValid,
      });
    } catch (err: any) {
      console.error("Error fetching decision:", err);
      const msg = err?.message || String(err);
      if (
        msg.includes("could not decode result data") ||
        msg.includes("value=\"0x\"") ||
        msg.includes("BAD_DATA")
      ) {
        setError("Gateway not available on this network. Switch to Arbitrum Sepolia.");
      } else {
        setError(msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    onDecisionLoad?.(decision ?? null);
  }, [decision, onDecisionLoad]);

  useEffect(() => {
    if (isRightChain) {
      fetchDecision();
    } else {
      setDecision(null);
      setError(null);
      riskCheckRequestedFor.current = null;
    }
  }, [userAddress, gatewayAddress, provider, chainId, isRightChain]);

  useEffect(() => {
    if (
      !RISK_CHECK_API_URL ||
      !userAddress ||
      !isRightChain ||
      isLoading ||
      requestingRiskCheck
    )
      return;
    const needsRiskCheck =
      decision !== null &&
      !decision.isValid &&
      riskCheckRequestedFor.current !== userAddress;
    if (!needsRiskCheck) return;

    riskCheckRequestedFor.current = userAddress;
    setRequestingRiskCheck(true);
    setApiError(null);

    fetch(`${RISK_CHECK_API_URL.replace(/\/$/, "")}/api/risk-check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address: userAddress }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          if (data.taskId) setLastTaskId(data.taskId);
          return fetchDecision();
        }
        if (data.taskId) setLastTaskId(data.taskId);
        setApiError(data.error || "Risk check failed");
      })
      .catch((err) => {
        setApiError(err?.message || String(err));
      })
      .finally(() => {
        setRequestingRiskCheck(false);
      });
  }, [isRightChain, userAddress, isLoading, decision, requestingRiskCheck]);

  const getDecisionColor = (dec: Decision) => {
    switch (dec) {
      case Decision.ALLOW:
        return "text-emerald-400";
      case Decision.LIMIT:
        return "text-primary";
      case Decision.BLOCK:
        return "text-red-400";
      default:
        return "text-slate-400";
    }
  };

  const getDecisionBg = (dec: Decision) => {
    switch (dec) {
      case Decision.ALLOW:
        return "bg-emerald-500/10 border-emerald-500/30";
      case Decision.LIMIT:
        return "bg-primary/10 border-primary/40";
      case Decision.BLOCK:
        return "bg-red-500/10 border-red-500/30";
      default:
        return "bg-slate-800 border-slate-700";
    }
  };

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-2">
          <BarChartIcon className="text-primary shrink-0" />
          <h2 className="text-lg font-semibold text-slate-100">
            Withdrawal risk decision
          </h2>
        </div>
        {isRightChain && (
          <button
            onClick={fetchDecision}
            disabled={isLoading}
            className="secondary"
          >
            {isLoading ? <LoaderIcon className="animate-spin shrink-0" /> : <RefreshIcon className="shrink-0" />}
            <span>{isLoading ? "Refreshing" : "Refresh"}</span>
          </button>
        )}
      </div>

      {!isRightChain && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/40 rounded-lg text-sm mb-4 text-slate-300">
          Switch to Arbitrum Sepolia to view your risk decision.
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg mb-4">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      {requestingRiskCheck && (
        <div className="p-4 bg-primary/10 border border-primary/40 rounded-lg mb-4 space-y-2">
          <div className="flex items-center gap-2">
            <LoaderIcon className="animate-spin text-primary shrink-0" />
            <p className="text-primary font-medium">Running your risk check</p>
          </div>
          <p className="text-slate-400 text-sm">
            This usually takes 1–5 minutes. Stay on this page; your result will appear here when ready.
          </p>
        </div>
      )}

      {apiError && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/40 rounded-lg mb-4 space-y-1">
          <p className="text-amber-400 font-medium">
            {apiError.includes("did not complete within")
              ? "Risk check is taking longer than usual"
              : "Risk check could not be completed"}
          </p>
          <p className="text-slate-400 text-sm">
            {apiError.includes("did not complete within")
              ? "On testnet, workers may be unavailable. Please try again in a few minutes."
              : apiError}
          </p>
        </div>
      )}

      {!isRightChain ? null : decision ? (
        decision.isValid ? (
          <div className={`p-6 rounded-xl border ${getDecisionBg(decision.decision)}`}>
            <div className="space-y-4">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Decision</p>
                <p className={`text-2xl font-semibold ${getDecisionColor(decision.decision)}`}>
                  {DecisionLabels[decision.decision]}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-700">
                <div>
                  <p className="text-xs text-slate-500 mb-0.5">Risk Score</p>
                  <p className="text-lg font-medium text-slate-200">{decision.score}/100</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-0.5">Max Allowed</p>
                  <p className="text-lg font-medium text-slate-200">{decision.maxAllowed} ETH</p>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-700">
                <p className="text-xs text-slate-500 mb-0.5">Valid until</p>
                <p className="text-sm text-slate-400">{new Date(decision.expiry * 1000).toLocaleString()}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 bg-slate-800 border border-slate-700 rounded-xl space-y-2 text-center">
            <p className="text-slate-300 text-sm">
              No valid decision yet (expired or missing). A risk check is requested automatically when you connect.
            </p>
            <p className="text-slate-500 text-xs">
              If a check is in progress, it usually takes 1–5 minutes. Stay on this page; the result will appear above when ready.
            </p>
          </div>
        )
      ) : (
        <div className="p-6 bg-slate-800 border border-slate-700 rounded-xl flex items-center justify-center gap-2">
          <LoaderIcon className="animate-spin text-slate-500" />
          <p className="text-slate-400 text-sm">Loading decision data</p>
        </div>
      )}

      {lastTaskId && isRightChain && (
        <div className="mt-4 p-4 bg-slate-800 border border-slate-700 rounded-lg space-y-2">
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Task details (demo)</p>
          <a
            href={`${EXPLORER_TASK_BASE}/${lastTaskId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-primary hover:underline break-all font-mono"
          >
            <ExternalLinkIcon className="shrink-0" />
            <span className="break-all">{EXPLORER_TASK_BASE}/task/{lastTaskId}</span>
          </a>
        </div>
      )}
    </div>
  );
}
