import React from "react";
import { Store, DollarSign, CreditCard, BarChart3, Gift } from "lucide-react";

const tabs = [
  { id: "overall", label: "Overall", short: "Overall", icon: Store, active: "border-primary text-primary" },
  { id: "paid", label: "Paid Orders", short: "Paid", icon: DollarSign, active: "border-green-600 text-green-600" },
  { id: "credit", label: "Credit Orders", short: "Credit", icon: CreditCard, active: "border-orange-600 text-orange-600" },
  { id: "statistics", label: "Sale Statistics", short: "Stats", icon: BarChart3, active: "border-purple-600 text-purple-600" },
  { id: "foc", label: "FOC Products", short: "FOC", icon: Gift, active: "border-red-600 text-red-600" },
] as const;

export type TabType = (typeof tabs)[number]["id"] | "revenue";

interface ReportTabsProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  statisticsOnly: boolean;
}

export const ReportTabs: React.FC<ReportTabsProps> = ({
  activeTab,
  onTabChange,
  statisticsOnly,
}) => (
  <div className="flex gap-1 sm:gap-2 border-b overflow-x-auto print:hidden">
    {tabs
      .filter((tab) => !statisticsOnly || tab.id === "statistics")
      .map(({ id, label, short, icon: Icon, active }) => (
        <button
          key={id}
          type="button"
          aria-pressed={activeTab === id}
          onClick={() => onTabChange(id)}
          className={`px-3 sm:px-6 py-2 sm:py-3 font-semibold flex items-center gap-1 sm:gap-2 transition-colors whitespace-nowrap ${
            activeTab === id
              ? `border-b-2 ${active}`
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <Icon className="w-3 h-3 sm:w-4 sm:h-4" />
          <span className="hidden sm:inline">{label}</span>
          <span className="sm:hidden">{short}</span>
        </button>
      ))}
  </div>
);
