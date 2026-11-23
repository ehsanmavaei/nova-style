import { t } from "@/lib/i18n";
const ADMIN_ERROR_KEYS: Record<string, Parameters<typeof t>[0]> = {
  unauthorized: "errors.unauthorized",
  forbidden: "errors.forbidden",
  permission_denied: "errors.permissionDenied",
  validation_invalid_body: "validation.invalidBody",
  validation_invalid_input: "validation.invalidInput",
  not_found: "errors.notFound",
  generic: "errors.generic",
  invalid_transition: "admin.errors.invalidTransition",
  out_of_stock: "admin.errors.outOfStock",
  variant_not_found: "admin.errors.variantNotFound",
};

/** Map stable admin API error codes to localized messages (active admin request locale). */
export function adminErrorMessage(code: string, values?: Record<string, string | number>): string {
  if (code === "permission_denied" && values?.permission) {
    const key = String(values.permission);
    const dot = key.indexOf(".");
    const label =
      dot > 0
        ? t(`admin.permissions.${key.slice(0, dot)}.${key.slice(dot + 1)}.label` as never)
        : key;
    return t("admin.permissions.deniedFor", { permission: label });
  }
  const key = ADMIN_ERROR_KEYS[code];
  if (key) {
    return t(key, values as never);
  }
  return t("errors.generic");
}