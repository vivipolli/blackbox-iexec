export type Eip1193Provider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  [key: string]: unknown;
};

export function wrapProviderForGas(provider: Eip1193Provider): Eip1193Provider {
  const originalRequest = provider.request.bind(provider);
  return {
    ...provider,
    request: async (args: { method: string; params?: unknown[] }) => {
      if (args.method === "eth_sendTransaction" && args.params?.[0] && typeof args.params[0] === "object") {
        const tx = args.params[0] as Record<string, unknown>;
        let minMaxFee = 30e9;
        try {
          const block = await originalRequest({
            method: "eth_getBlockByNumber",
            params: ["latest", false],
          }) as { baseFeePerGas?: string } | null;
          const baseFeeHex = block?.baseFeePerGas;
          if (baseFeeHex) {
            const baseFee = parseInt(baseFeeHex, 16);
            minMaxFee = baseFee + Math.max(Math.ceil(baseFee * 0.25), 3e9);
          }
        } catch {
          // use 30 gwei fallback
        }
        const rawMax = tx.maxFeePerGas;
        const currentMax = rawMax
          ? typeof rawMax === "string" && rawMax.startsWith("0x")
            ? parseInt(rawMax, 16)
            : Number(rawMax) || 0
          : 0;
        if (!currentMax || currentMax < minMaxFee) {
          (tx as Record<string, string>).maxFeePerGas =
            "0x" + minMaxFee.toString(16);
          (tx as Record<string, string>).maxPriorityFeePerGas =
            "0x" + (2e9).toString(16);
        }
      }
      return originalRequest(args);
    },
  };
}

export function patchGlobalEthereumGas(): void {
  const eth = typeof window !== "undefined" ? (window as unknown as { ethereum?: Eip1193Provider & { _blackboxGasPatched?: boolean } }).ethereum : undefined;
  if (!eth?.request) return;
  if (eth._blackboxGasPatched) return;
  const originalRequest = eth.request.bind(eth);
  eth.request = async (args: { method: string; params?: unknown[] }) => {
    if (args.method === "eth_sendTransaction" && args.params?.[0] && typeof args.params[0] === "object") {
      const tx = args.params[0] as Record<string, unknown>;
      let minMaxFee = 30e9;
      try {
        const block = await originalRequest({
          method: "eth_getBlockByNumber",
          params: ["latest", false],
        }) as { baseFeePerGas?: string } | null;
        const baseFeeHex = block?.baseFeePerGas;
        if (baseFeeHex) {
          const baseFee = parseInt(baseFeeHex, 16);
          minMaxFee = baseFee + Math.max(Math.ceil(baseFee * 0.25), 3e9);
        }
      } catch {
        // use 30 gwei fallback
      }
      const rawMax = tx.maxFeePerGas;
      const currentMax = rawMax
        ? typeof rawMax === "string" && rawMax.startsWith("0x")
          ? parseInt(rawMax, 16)
          : Number(rawMax) || 0
        : 0;
      if (!currentMax || currentMax < minMaxFee) {
        (tx as Record<string, string>).maxFeePerGas =
          "0x" + minMaxFee.toString(16);
        (tx as Record<string, string>).maxPriorityFeePerGas =
          "0x" + (2e9).toString(16);
      }
    }
    return originalRequest(args);
  };
  eth._blackboxGasPatched = true;
}
