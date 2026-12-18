import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/app/App";
import { getConfig } from "@/core/config";
import "@/styles/index.css";

// Validate runtime/environment configuration once before mounting.
const config = getConfig();
document.title = config.appName;

const rootElement = document.getElementById("root");
if (rootElement === null) {
  throw new Error("Root element #root was not found in index.html.");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
