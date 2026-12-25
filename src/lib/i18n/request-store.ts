import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";
import { cache } from "react";
import type { I18nRequestContext } from "@/lib/i18n/client-store";
import { registerServerI18nReader } from "@/lib/i18n/context";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { resolveAdminLocale, resolveAdminLocaleFromRequest } from "@/lib/i18n/resolve-admin-locale";
import { resolveLocale, resolveLocaleFromRequest } from "@/lib/i18n/resolve-locale";

const storage = new AsyncLocalStorage<I18nRequestContext>();

/**
 * React cache is request-scoped in the App Router. `enterWith` alone is lost
 * across later RSC renders, which made `t()` fall back to Farsi on `/en`.
 */
const getRequestI18nHolder = cache((): { current?: I18nRequestContext } => ({}));

function readCachedI18n(): I18nRequestContext | undefined {
  try {
    return getRequestI18nHolder().current;
  } catch {
    return undefined;
  }
}

function writeCachedI18n(ctx: I18nRequestContext): void {
  try {
    getRequestI18nHolder().current = ctx;
  } catch {
    // Outside a React request cache (scripts, some route handlers).
  }
}

registerServerI18nReader(() => readCachedI18n() ?? storage.getStore());

export function getServerI18nContext(): I18nRequestContext | undefined {
  return readCachedI18n() ?? storage.getStore();
}

export function enterRequestI18n(ctx: I18nRequestContext): void {
  storage.enterWith(ctx);
  writeCachedI18n(ctx);
}

export async function bootstrapRequestI18n(): Promise<I18nRequestContext> {
  const existing = getServerI18nContext();
  if (existing) {
    return existing;
  }
  const locale = await resolveLocale();
  const ctx: I18nRequestContext = { locale, messages: getMessagesForLocale(locale) };
  enterRequestI18n(ctx);
  return ctx;
}

export async function bootstrapRequestI18nFromRequest(request: Request): Promise<I18nRequestContext> {
  const locale = await resolveLocaleFromRequest(request);
  const ctx: I18nRequestContext = { locale, messages: getMessagesForLocale(locale) };
  enterRequestI18n(ctx);
  return ctx;
}

export async function bootstrapAdminRequestI18n(): Promise<I18nRequestContext> {
  const locale = await resolveAdminLocale();
  const ctx: I18nRequestContext = { locale, messages: getMessagesForLocale(locale) };
  enterRequestI18n(ctx);
  return ctx;
}

export async function bootstrapAdminRequestI18nFromRequest(request: Request): Promise<I18nRequestContext> {
  const locale = await resolveAdminLocaleFromRequest(request);
  const ctx: I18nRequestContext = { locale, messages: getMessagesForLocale(locale) };
  enterRequestI18n(ctx);
  return ctx;
}