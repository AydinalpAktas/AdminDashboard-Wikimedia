// Composition root, wires all layers
import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ViewModelProvider } from "./view/ViewModelContext";
import "./view/styles.css";
import { DashboardPage } from "./view/DashboardPage";
import { DemoSource } from "./model/DemoSource";
import { LiveSource } from "./model/LiveSource";
import { DashboardStore } from "./viewmodel/DashboardStore";

async function createApp(): Promise<ReactNode> {
  // Fake ViewModel (dev only)
  if (import.meta.env.MODE === "fake") {
    const { FakeDashboardViewModel } = await import("./view/dev/FakeDashboardViewModel");
    return (
      <ViewModelProvider vm={new FakeDashboardViewModel()}>
        <DashboardPage />
      </ViewModelProvider>
    );
  }
   // Real app: Model sources -> ViewModel -> View
  const demo = new DemoSource();
  const store = new DashboardStore(new LiveSource(), demo);
  store.start();
  enableDropShortcut(demo);
  return (
    <ViewModelProvider vm={store}>
      <DashboardPage />
    </ViewModelProvider>
  );
}

// Shift+D drops the demo connection for error handling in the live demo.
// Only has an effect while demo data is shown. Ignored while typing in a field.
function enableDropShortcut(demo: DemoSource): void {
  window.addEventListener("keydown", (e) => {
    const t = e.target;
    const typing = t instanceof HTMLTextAreaElement || (t instanceof HTMLInputElement && t.type !== "checkbox");
    if (e.shiftKey && e.code === "KeyD" && !typing) demo.simulateDrop();
  });
}

void createApp().then((app) => {
  createRoot(document.getElementById("root")!).render(<StrictMode>{app}</StrictMode>);
});
