"use client";

import { useState, type ReactNode } from "react";

export type TabDef = { id: string; label: string; content: ReactNode; hasError?: boolean };

type Props = {
  tabs: TabDef[];
  initialId?: string;
  activeId?: string;
  onActiveChange?: (id: string) => void;
  sticky?: boolean;
};

export function Tabs({ tabs, initialId, activeId, onActiveChange, sticky }: Props) {
  const [internal, setInternal] = useState(initialId ?? tabs[0]?.id ?? "");
  const active = activeId ?? internal;
  const current = tabs.find((tab) => tab.id === active) ?? tabs[0];

  function select(id: string) {
    if (activeId === undefined) setInternal(id);
    onActiveChange?.(id);
  }

  return (
    <div>
      <div
        role="tablist"
        className={`flex flex-wrap gap-1 border-b border-gray-200 pb-2 ${
          sticky ? "sticky top-0 z-10 bg-white/95 py-2 backdrop-blur" : ""
        }`}
        aria-label="tabs"
      >
        {tabs.map((tab) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={selected}
              className={`tab-trigger ${
                selected
                  ? "tab-trigger-active border-b-2 border-[var(--color-primary)]"
                  : "tab-trigger-inactive"
              }`}
              onClick={() => select(tab.id)}
            >
              <span className="inline-flex items-center gap-1.5">
                {tab.label}
                {tab.hasError ? (
                  <span className="inline-block h-2 w-2 rounded-full bg-red-600" aria-hidden />
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
      <div role="tabpanel" className="pt-4">
        {current?.content}
      </div>
    </div>
  );
}