"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useEffect, useMemo, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { formatCount } from "@/lib/money/format-count";
import { normalizePersianText } from "@/lib/persian/normalize-text";
import {
  groupPermissionKeys,
  isSensitivePermission,
  permissionCopy,
} from "@/lib/permissions/permission-labels";

type Props = {
  permissionKeys: string[];
  selected: ReadonlySet<string>;
  onToggle: (key: string) => void;
  onToggleGroup: (keys: string[]) => void;
};

export function RolePermissionsEditor({ permissionKeys, selected, onToggle, onToggleGroup }: Props) {
  const { t } = useShopI18n();

  const [query, setQuery] = useState("");
  const normalizedQuery = normalizePersianText(query).toLowerCase();

  const visibleKeys = useMemo(() => {
    if (!normalizedQuery) return permissionKeys;
    return permissionKeys.filter((key) => {
      const copy = permissionCopy(key);
      const haystack = normalizePersianText(`${copy.label} ${copy.hint} ${key}`).toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [normalizedQuery, permissionKeys]);

  const groups = useMemo(() => groupPermissionKeys(visibleKeys), [visibleKeys]);

  return (
    <div className="space-y-3">
      <Input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("admin.staff.searchPermissions")}
        aria-label={t("admin.staff.searchPermissions")}
      />
      {permissionKeys.length > 0 && groups.length === 0 ? (
        <p className="text-sm text-gray-500">{t("admin.staff.noPermissionMatch")}</p>
      ) : (
        <div className="space-y-2">
          {groups.map((group) => (
            <PermissionGroup
              key={group.id}
              title={group.title}
              keys={group.keys}
              forceOpen={normalizedQuery.length > 0}
              selected={selected}
              onToggle={onToggle}
              onToggleGroup={onToggleGroup}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function PermissionGroup({
  title,
  keys,
  forceOpen,
  selected,
  onToggle,
  onToggleGroup,
}: {
  title: string;
  keys: string[];
  forceOpen: boolean;
  selected: ReadonlySet<string>;
  onToggle: (key: string) => void;
  onToggleGroup: (keys: string[]) => void;
}) {
  const { t } = useShopI18n();
  const [open, setOpen] = useState(true);
  const selectedCount = keys.filter((key) => selected.has(key)).length;

  return (
    <details open={forceOpen || open} className="rounded-lg border border-gray-200 bg-gray-50/60">
      <summary
        className="flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm font-semibold text-gray-900"
        onClick={(event) => {
          event.preventDefault();
          if (forceOpen) return;
          setOpen((value) => !value);
        }}
      >
        <span>{title}</span>
        <span className="text-xs font-normal text-gray-500">
          {t("admin.staff.groupCount", {
            selected: formatCount(selectedCount),
            total: formatCount(keys.length),
          })}
        </span>
      </summary>
      <div className="space-y-2 border-t border-gray-200 bg-white px-3 py-3">
        <GroupSelectAll keys={keys} selected={selected} onToggleGroup={onToggleGroup} />
        <ul className="grid gap-2 md:grid-cols-2">
          {keys.map((key) => (
            <PermissionRow key={key} permissionKey={key} checked={selected.has(key)} onToggle={onToggle} />
          ))}
        </ul>
      </div>
    </details>
  );
}

function GroupSelectAll({
  keys,
  selected,
  onToggleGroup,
}: {
  keys: string[];
  selected: ReadonlySet<string>;
  onToggleGroup: (keys: string[]) => void;
}) {
  const { t } = useShopI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const selectedCount = keys.filter((key) => selected.has(key)).length;
  const all = keys.length > 0 && selectedCount === keys.length;
  const some = selectedCount > 0 && !all;

  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = some;
  }, [some]);

  return (
    <label className="flex w-fit items-center gap-2 text-xs text-gray-600">
      <input
        ref={inputRef}
        type="checkbox"
        className="h-4 w-4 rounded border-gray-300"
        checked={all}
        onChange={() => onToggleGroup(keys)}
      />
      {t("admin.staff.selectAll")}
    </label>
  );
}

function PermissionRow({
  permissionKey,
  checked,
  onToggle,
}: {
  permissionKey: string;
  checked: boolean;
  onToggle: (key: string) => void;
}) {
  const { t } = useShopI18n();
  const copy = permissionCopy(permissionKey);
  const inputId = `perm-${permissionKey.replaceAll(".", "-")}`;
  const hintId = copy.hint ? `${inputId}-hint` : undefined;

  return (
    <li>
      <label htmlFor={inputId} className="flex cursor-pointer items-start gap-2 rounded-md px-1 py-1 hover:bg-gray-50">
        <input
          id={inputId}
          type="checkbox"
          className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300"
          checked={checked}
          aria-describedby={hintId}
          onChange={() => onToggle(permissionKey)}
        />
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-gray-900" title={permissionKey}>
              {copy.label}
            </span>
            {isSensitivePermission(permissionKey) ? (
              <span className="rounded bg-amber-100 px-1.5 py-px text-[10px] font-medium leading-4 text-amber-900">
                {t("admin.staff.sensitive")}
              </span>
            ) : null}
            <span dir="ltr" className="font-mono text-[10px] leading-4 text-gray-400" title={permissionKey}>
              {permissionKey}
            </span>
          </span>
          {copy.hint ? (
            <span id={hintId} className="mt-0.5 block text-xs text-gray-500">
              {copy.hint}
            </span>
          ) : null}
        </span>
      </label>
    </li>
  );
}
