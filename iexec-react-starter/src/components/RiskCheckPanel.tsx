import { useState } from "react";
import { IExecDataProtectorCore } from "@iexec/dataprotector";

interface RiskCheckPanelProps {
  dataProtectorCore: IExecDataProtectorCore | null;
  userAddress: string | undefined;
  iAppAddress: string;
  chainId: number;
  blackboxChainId: number;
}

export default function RiskCheckPanel({
  dataProtectorCore,
  userAddress,
  iAppAddress,
  chainId,
  blackboxChainId,
}: RiskCheckPanelProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [protectedDataAddress, setProtectedDataAddress] = useState("");
  const [result, setResult] = useState<any>(null);
  const [taskIdWaiting, setTaskIdWaiting] = useState<string | null>(null);
  const [walletStep, setWalletStep] = useState<{
    step: number;
    total: number;
    label: string;
  } | null>(null);

  const isRightChain = chainId === blackboxChainId;

  const handleRequestRiskCheck = async () => {
    if (!dataProtectorCore || !userAddress || !isRightChain) return;

    setIsProcessing(true);
    setResult(null);
    setTaskIdWaiting(null);
    setWalletStep(null);

    try {
      console.log("📊 Creating protected data for risk check...");
      setWalletStep({ step: 1, total: 3, label: "Creating protected data" });

      const riskData = {
        userHash: userAddress,
        context: "withdrawal",
        timestamp: Date.now(),
      };

      const { address: protectedData } = await dataProtectorCore.protectData({
        name: `risk-check-${userAddress.slice(0, 8)}-${Date.now()}`,
        data: riskData,
      });

      console.log("✅ Protected data created:", protectedData);
      setProtectedDataAddress(protectedData);

      console.log("🔐 Granting access to iApp...");
      await dataProtectorCore.grantAccess({
        protectedData,
        authorizedApp: iAppAddress,
        authorizedUser: userAddress,
        numberOfAccess: 1,
        onStatusUpdate: ({ title, isDone }) => {
          console.log(`  - ${title}: ${isDone ? "✅" : "⏳"}`);
        },
      });

      console.log("✅ Access granted");
      setWalletStep({ step: 3, total: 3, label: "Creating deal and paying for execution" });

      console.log("🚀 Processing with iApp...");
      const nRlcPerUnit = 1e9;
      const maxRlc = 5;
      const processResult = await dataProtectorCore.processProtectedData({
        protectedData,
        app: iAppAddress,
        dataMaxPrice: 0,
        appMaxPrice: maxRlc * nRlcPerUnit,
        workerpoolMaxPrice: maxRlc * nRlcPerUnit,
        onStatusUpdate: ({ title, isDone, payload }) => {
          console.log(`  - ${title}: ${isDone ? "✅" : "⏳"}`);
          if (payload?.taskId) setTaskIdWaiting(payload.taskId);
        },
      });

      console.log("✅ Processing complete:", processResult.taskId);

      setResult({
        success: true,
        protectedData,
        taskId: processResult.taskId,
        message: "Risk check completed! Use orchestration script to update contract.",
      });
    } catch (error: any) {
      console.error("❌ Error:", error);
      let message = error.message || String(error);
      const causeMsg = error?.cause?.message || "";
      const fullMsg = message + " " + causeMsg;
      if (
        message.includes("max fee per gas less than block base fee") ||
        message.includes("maxFeePerGas")
      ) {
        message =
          "Gas price is high. Wait a few minutes and try again, or in MetaMask set a higher max fee (Settings → Advanced → Edit transaction).";
      } else if (
        message.includes("Missing required configuration for chainId") ||
        message.includes("subgraphUrl")
      ) {
        message = "Risk check is only available on Arbitrum Sepolia. Please switch network.";
      } else if (fullMsg.includes("No App order found")) {
        message =
          "The iApp has no app order available (each request consumes one). Publish one: run 'cd scripts && node publishAppOrder.js' (IAPP_ADDRESS and PRIVATE_KEY in scripts/.env), then retry.";
      } else if (
        fullMsg.includes("account stake") ||
        fullMsg.includes("deposit to top up") ||
        (fullMsg.includes("Cost per task") && fullMsg.includes("requester"))
      ) {
        message =
          "Deposit RLC into your iExec account first: go to explorer.iex.ec/arbitrum-sepolia-testnet, connect your wallet, and use Deposit/Faucet to add RLC to your requester stake. Wallet balance alone is not enough.";
      } else if (fullMsg.includes("No Workerpool order found")) {
        message =
          "No workerpool order at current price. Ensure you have RLC on Arbitrum Sepolia (faucet: explorer.iex.ec/arbitrum-sepolia-testnet/faucet) and try again.";
      } else if (
        fullMsg.includes("Failed to create protected data") ||
        fullMsg.includes("max fee per gas less than block base fee")
      ) {
        if (fullMsg.includes("max fee per gas") || fullMsg.includes("base fee")) {
          message =
            "Gas price is high. Try again (the app will auto-adjust gas), or in MetaMask set a higher max fee (Settings → Advanced).";
        }
      } else if (fullMsg.includes("Failed to process protected data")) {
        if (fullMsg.includes("No App order found")) {
          message =
            "No app order available (consumed or expired). Run: cd scripts && node publishAppOrder.js, then retry.";
} else if (fullMsg.includes("No Workerpool order found")) {
          message =
            "No workerpool order found. You need RLC on Arbitrum Sepolia. Get some from the iExec faucet and try again.";
        }
      } else if (
        fullMsg.includes("Failed to push protected data encryption key") ||
        fullMsg.includes("not allowed to set secret")
      ) {
        message =
          "Wallet not authorized with iExec SMS. Disconnect and reconnect the same wallet (do not switch account), then try again. Use one wallet for the whole session.";
      } else if (fullMsg.includes("401") || fullMsg.includes("Unauthorized")) {
        message =
          "Session expired or wallet mismatch. Disconnect, reconnect your wallet on Arbitrum Sepolia, then try again.";
      }
      setResult({
        success: false,
        error: message,
      });
    } finally {
      setIsProcessing(false);
      setWalletStep(null);
    }
  };

  return (
    <div className="bg-[#F4F7FC] rounded-xl p-8">
      <h2 className="mb-6 text-2xl font-semibold text-gray-800">
        🔍 Request Risk Analysis
      </h2>

      <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h3 className="font-semibold text-blue-900 mb-2">How it works:</h3>
        <ol className="list-decimal list-inside space-y-1 text-sm text-blue-800">
          <li>Create protected data with your wallet address and context</li>
          <li>Grant access to the iApp to process it</li>
          <li>iApp runs in TEE and calculates risk score privately</li>
          <li>Use orchestration script to update contract with result</li>
        </ol>
        <p className="text-xs text-blue-700 mt-2">
          You need RLC on Arbitrum Sepolia (iExec faucet). If you see &quot;No App order found&quot;, publish an app order: <code className="bg-blue-100 px-1 rounded">cd scripts &amp;&amp; node publishAppOrder.js</code> (IAPP_ADDRESS and PRIVATE_KEY in scripts/.env), then retry.
        </p>
        <p className="text-xs text-blue-700 mt-1">
          You will be asked to approve 3 steps in your wallet (create data, grant access, pay for execution). Each one is required for security; the app cannot sign transactions for you.
        </p>
      </div>

      {!isRightChain ? (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
          Switch to Arbitrum Sepolia in the selector above to request a risk check.
        </div>
      ) : (
        <button
          onClick={handleRequestRiskCheck}
          disabled={isProcessing || !dataProtectorCore}
          className="primary w-full"
        >
          {isProcessing ? "Processing..." : "Request Risk Check"}
        </button>
      )}

      {walletStep && (
        <div className="mt-3 p-3 bg-sky-50 border border-sky-200 rounded-lg text-sky-800 text-sm">
          <p className="font-medium">
            Approve in your wallet: Step {walletStep.step}/{walletStep.total}
          </p>
          <p className="text-xs mt-0.5">{walletStep.label}</p>
          <p className="text-xs mt-1 opacity-90">
            Each step is a separate security check; the app cannot sign for you.
          </p>
        </div>
      )}

      {isProcessing && taskIdWaiting && (
        <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-sm">
          <p className="font-medium mb-1">⏳ Task running on TEE worker</p>
          <p className="mb-2">
            On testnet this can take <strong>5–15 minutes</strong>. You can leave this page open or check status below.
          </p>
          <a
            href={`https://explorer.iex.ec/arbitrum-sepolia-testnet/task/${taskIdWaiting}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 underline break-all"
          >
            Open task on iExec Explorer →
          </a>
        </div>
      )}

      {result && (
        <div
          className={`mt-6 p-6 rounded-xl border ${
            result.success
              ? "bg-green-100 border-green-300"
              : "bg-red-100 border-red-300"
          }`}
        >
          <h3
            className={`font-semibold mb-4 ${
              result.success ? "text-green-800" : "text-red-800"
            }`}
          >
            {result.success ? "✅ Success" : "❌ Error"}
          </h3>
          <div
            className={`space-y-2 text-sm ${
              result.success ? "text-green-800" : "text-red-800"
            }`}
          >
            {result.success ? (
              <>
                <p>
                  <strong>Protected Data:</strong> {result.protectedData}
                </p>
                <p>
                  <strong>Task ID:</strong> {result.taskId}
                </p>
                <p className="pt-2 border-t border-green-300">
                  {result.message}
                </p>
                <div className="mt-4 p-3 bg-yellow-50 border border-yellow-300 rounded">
                  <p className="text-yellow-900 font-mono text-xs">
                    node scripts/processRiskCheck.js {userAddress}{" "}
                    {result.protectedData}
                  </p>
                </div>
              </>
            ) : (
              <p>{result.error}</p>
            )}
          </div>
        </div>
      )}

      {protectedDataAddress && (
        <div className="mt-4 p-4 bg-gray-100 rounded-lg">
          <p className="text-sm text-gray-700">
            <strong>Latest Protected Data:</strong>
          </p>
          <p className="text-xs text-gray-600 font-mono break-all">
            {protectedDataAddress}
          </p>
        </div>
      )}
    </div>
  );
}
