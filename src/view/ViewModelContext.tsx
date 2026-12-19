import { createContext, useContext, type ReactNode } from "react";
import type { DashboardViewModel } from "./viewModelInterface";

// Used interface for independent development
const ViewModelContext = createContext<DashboardViewModel | null>(null);

export function ViewModelProvider({ vm, children }: { vm: DashboardViewModel; children: ReactNode }) {
  return <ViewModelContext.Provider value={vm}>{children}</ViewModelContext.Provider>;
}

// Predefined useContext
export function useViewModel(): DashboardViewModel {
  const vm = useContext(ViewModelContext);
  if (!vm) throw new Error("useViewModel() must be used inside <ViewModelProvider>");
  return vm;
}
