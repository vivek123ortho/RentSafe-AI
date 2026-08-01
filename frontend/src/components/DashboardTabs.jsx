import { motion } from "framer-motion";

const DashboardTabs = ({ tabs, active, onChange }) => (
  <div className="flex gap-1.5 mb-6 overflow-x-auto pb-1">
    {tabs.map((tab) => (
      <button
        key={tab.key}
        onClick={() => onChange(tab.key)}
        className="relative px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap"
      >
        {active === tab.key && (
          <motion.span
            layoutId="dashboard-tab-active-pill"
            className="absolute inset-0 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-lg shadow-sm"
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
          />
        )}
        <span
          className={`relative z-10 flex items-center gap-1.5 transition-colors ${
            active === tab.key
              ? "text-white"
              : "text-gray-600 dark:text-gray-300 hover:text-primary-500"
          }`}
        >
          {tab.icon && <tab.icon size={14} />}
          {tab.label}
        </span>
      </button>
    ))}
  </div>
);

export default DashboardTabs;
