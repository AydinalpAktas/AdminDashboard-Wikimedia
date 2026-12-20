import { ControlsBar } from "./components/ControlsBar";
import { FilterPanel } from "./components/FilterPanel";
import { StatusBanner } from "./components/StatusBanner";
import { ThresholdForm } from "./components/ThresholdForm";
import { BotVsHumanChart } from "./components/charts/BotVsHumanChart";
import { EditTypesChart } from "./components/charts/EditTypesChart";
import { EditsPerMinuteChart } from "./components/charts/EditsPerMinuteChart";
import { TopWikisChart } from "./components/charts/TopWikisChart";

export function DashboardPage() {
  return (
    <main className="dashboard">
      <header className="dashboard__header">
        <h1>Wikimedia Live Edits</h1>
        <StatusBanner />
      </header>
      <div className="dashboard__toolbar">
        <ControlsBar />
        <FilterPanel />
        <ThresholdForm />
      </div>
      <div className="dashboard__grid">
        <EditsPerMinuteChart />
        <BotVsHumanChart />
        <TopWikisChart />
        <EditTypesChart />
      </div>
    </main>
  );
}
