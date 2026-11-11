"use client";

import { useState, type ReactNode } from "react";

export type TabDef = { id: string; label: string; content: ReactNode };

export function Tabs({ tabs, initialId }: { tabs: TabDef[]; initialId?: string }) {
  const [active, setActive] = useState(initialId ?? tabs[0]?.id ?? "");
  const current = tabs.find((t) => t.id === active) ?? tabs[0];

  return (
    <div>
      <div
        role="tablist"
        className="flex flex-wrap gap-2 border-b border-gray-200 pb-2"
        aria-label="tabs"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={tab.id === active}
            className={`min-h-[44px] rounded-t-[var(--radius)] px-4 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
              tab.id === active
                ? "border-b-2 border-[var(--color-primary)] text-[var(--color-primary)]"
                : "text-gray-600 hover:text-gray-900"
            }`}
            onClick={() => setActive(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="pt-4">
        {current?.content}
      </div>
    </div>
  );
}
