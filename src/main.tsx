import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { drafts, loadDrafts } from "./lib/drafts";

function start(saved?: { drafts?: unknown }) {
  loadDrafts(saved?.drafts);
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

// On the hosted preview a new version reloads the page; this hands unsent form values across.
const hot = (window as unknown as { claude?: { hot?: any } }).claude?.hot;
hot?.snapshot?.(() => ({ drafts }));
if (hot?.ready) hot.ready(start);
else start(hot?.data ?? {});
