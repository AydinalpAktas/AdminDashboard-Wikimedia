// Composition root, wires all layers
import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ViewModelProvider } from "./view/ViewModelContext";
import "./view/styles.css";
import { DashboardPage } from "./view/DashboardPage";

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
  // TODO: connect real ViewModel
  return <p>Live Edits Dashboard: ViewModel not connected yet. Run `npm run dev:fake` to see the View.</p>;
}

void createApp().then((app) => {
  createRoot(document.getElementById("root")!).render(<StrictMode>{app}</StrictMode>);
});
