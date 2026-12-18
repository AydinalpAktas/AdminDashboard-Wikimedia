// Composition root: the only file allowed to import every layer.
// Once the layers exist it should:
//   1. create the DataSources (LiveSource, DemoSource) from model/
//   2. inject them into the ViewModel from viewmodel/ (constructor injection)
//   3. render the View from view/ with that ViewModel
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <p>Live Edits Dashboard: layers not connected yet.</p>
  </StrictMode>,
);
