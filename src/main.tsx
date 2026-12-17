import React from "react";
import { createRoot } from "react-dom/client";
import { StartupBoundary, StartupRecovery } from "./startup";
import "./style.css";

// Keep browser API initialization out of this bootstrap and catch module-loading failures.
async function loadApp() {
  const retry = history.state?.mqsioRetry === true;
  if (retry) {
    try {
      const { mqsioRetry, ...rest } = history.state;
      history.replaceState(rest, "");
    } catch {
      // Recovery still works when history changes are blocked.
    }
  }
  try {
    return await import("./App");
  } catch (error) {
    // WebKit can retain a rejected module URL across a reload. Only an
    // explicit retry may load the alternate build URL for the same source.
    if (!retry) throw error;
    return import("./App.tsx?retry");
  }
}
void loadApp()
  .then(({ default: App }) => {
    createRoot(document.getElementById("root")!).render(
      <React.StrictMode>
        <StartupBoundary>
          <App />
        </StartupBoundary>
      </React.StrictMode>,
    );
  })
  .catch((error) => {
    console.error("MQSIO module loading failed", error);
    if (window.GeoCameraStartup) window.GeoCameraStartup.fail(error);
    else
      createRoot(document.getElementById("root")!).render(<StartupRecovery />);
  });
