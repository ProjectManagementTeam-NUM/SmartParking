import { createApiClient, createRealtime, type ApiClient } from "@smart-parking/api-client";
import type { RealtimeSocket } from "@smart-parking/api-client";
import { ApiProvider } from "@smart-parking/api-client/react";
import { initI18n } from "@smart-parking/i18n";
import { QueryClient } from "@tanstack/react-query";
import { StrictMode, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import { App } from "./App";
import "./index.css";

/** `?demo` (or VITE_DEMO=1): fake data and test controls, no backend or firmware needed. */
const demo =
  import.meta.env.VITE_DEMO === "1" || new URLSearchParams(window.location.search).has("demo");

function render(client: ApiClient, socket: RealtimeSocket, Extra?: ComponentType) {
  const i18n = initI18n();
  const queryClient = new QueryClient();
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <I18nextProvider i18n={i18n}>
        <ApiProvider client={client} queryClient={queryClient} socket={socket}>
          <App />
          {Extra && <Extra />}
        </ApiProvider>
      </I18nextProvider>
    </StrictMode>,
  );
}

if (demo) {
  // Loaded only in demo mode, so the real app never ships the fake data.
  void import("./demo").then(({ demoClient, demoSocket, DemoPanel }) =>
    render(demoClient, demoSocket, DemoPanel),
  );
} else {
  render(createApiClient(), createRealtime());
}
