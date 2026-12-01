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
  auth_rate_limit: "auth.customer.rateLimit",
  staff_bad_credentials: "auth.staff.badCredentials",
  catalog_not_found: "catalog.errors.notFound",
  catalog_duplicate_slug: "catalog.errors.duplicateSlug",
  catalog_invalid_parent: "catalog.errors.invalidParent",
  catalog_upload_too_large: "catalog.upload.tooLarge",
  catalog_image_invalid_type: "catalog.products.imageInvalidType",
  catalog_image_limit: "catalog.products.imageLimit",
  catalog_import_missing_csv: "catalog.import.missingCsv",
  catalog_import_failed: "catalog.import.failed",
  catalog_import_zip_failed: "catalog.import.zipFailed",
  inventory_reason_not_allowed: "inventory.reasonNotAllowed",
  inventory_reserve_insufficient: "inventory.reserve.insufficient",
  menu_href_invalid: "admin.content.menus.errors.invalidHref",
  admin_homepage_config_invalid: "validation.homepageConfigInvalid",
  admin_sms_unknown_placeholder: "admin.sms.unknownPlaceholder",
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
  if (code === "catalog_image_limit" && values?.max) {
    return t("catalog.products.imageLimit", { max: String(values.max) });
  }
  if (key) {
    return t(key, values as never);
  }
  return t("errors.generic");
}