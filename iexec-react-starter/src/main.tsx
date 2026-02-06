import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import ContextProvider from "./context/ContextProvider.tsx";
import {} from "./config/privyConfig.ts";
import { patchGlobalEthereumGas } from "./utils/wrapProviderForGas";

patchGlobalEthereumGas();
if (typeof window !== "undefined") {
  setTimeout(patchGlobalEthereumGas, 500);
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ContextProvider>
      <App />
    </ContextProvider>
  </StrictMode>
);
