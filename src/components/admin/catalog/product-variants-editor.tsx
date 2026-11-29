"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { Copy, Trash2 } from "lucide-react";

import { defaultVariantSku } from "@/lib/catalog/variant-sku";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatPersianInteger, parsePersianInteger } from "@/lib/money/persian-number-input";

export type VariantRow = {
  id?: string;
  sku: string;
  price: number;
  salePrice: number | null;
  onHand: number;
};

type Props = {
  variants: VariantRow[];
  productSlug: string;
  onChange: (variants: VariantRow[]) => void;
  onSkuManualEdit: (index: number) => void;
  blurredFields: ReadonlySet<string>;
  onFieldBlur: (fieldKey: string) => void;
  saveAttempted: boolean;
};

function stockBadge(onHand: number, tr: (key: string) => string) {
  if (onHand <= 0) {
    return <Badge variant="danger">{tr("catalog.products.stockOut")}</Badge>;
  }
  if (onHand <= 3) {
    return <Badge variant="warning">{tr("catalog.products.stockLow")}</Badge>;
  }
  return null;
}

function showFieldError(fieldKey: string, invalid: boolean, blurredFields: ReadonlySet<string>, saveAttempted: boolean) {
  return invalid && (blurredFields.has(fieldKey) || saveAttempted);
}

function TomanField({
  id,
  label,
  value,
  onChange,
  onBlur,
  required,
  invalid,
  showError,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (n: number) => void;
  onBlur?: () => void;
  required?: boolean;
  invalid?: boolean;
  showError?: boolean;
}) {
  const { t } = useShopI18n();
  return (
    <label className="block space-y-1 text-sm" htmlFor={id}>
      <span className="font-medium text-gray-700">{label}</span>
      <Input
        id={id}
        inputMode="numeric"
        dir="ltr"
        className="text-end"
        value={formatPersianInteger(value)}
        onChange={(e) => onChange(parsePersianInteger(e.target.value))}
        onBlur={onBlur}
        required={required}
        aria-invalid={showError && invalid}
      />
      {showError && invalid ? (
        <p className="text-xs text-red-600">{t("catalog.products.variantPriceRequired")}</p>
      ) : null}
    </label>
  );
}

export function ProductVariantsEditor({
  variants,
  productSlug,
  onChange,
  onSkuManualEdit,
  blurredFields,
  onFieldBlur,
  saveAttempted,
}: Props) {
  const { t } = useShopI18n();

  const canRemove = variants.length > 1;

  function setVariant(idx: number, patch: Partial<VariantRow>) {
    const next = [...variants];
    next[idx] = { ...next[idx]!, ...patch };
    onChange(next);
  }

  function addVariant() {
    onChange([
      ...variants,
      {
        sku: defaultVariantSku(productSlug, variants.length),
        price: 0,
        salePrice: null,
        onHand: 0,
      },
    ]);
  }

  function removeVariant(idx: number) {
    if (variants.length <= 1) return;
    if (!window.confirm(t("catalog.products.removeVariantConfirm"))) return;
    onChange(variants.filter((_, i) => i !== idx));
  }

  function duplicateVariant(idx: number) {
    const src = variants[idx]!;
    onChange([
      ...variants,
      {
        sku: src.sku ? `${src.sku}-copy` : defaultVariantSku(productSlug, variants.length),
        price: src.price,
        salePrice: src.salePrice,
        onHand: src.onHand,
      },
    ]);
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">{t("catalog.products.variantsTabHint")}</p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-gray-900">{t("catalog.products.variants")}</h2>
        <Button type="button" variant="secondary" onClick={addVariant}>
          {t("catalog.products.addVariant")}
        </Button>
      </div>

      <>
        <div className="hidden overflow-x-auto rounded-xl border border-gray-100 md:block">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-3 py-2 text-start font-medium">{t("catalog.products.skuLabel")}</th>
                <th className="px-3 py-2 text-start font-medium">{t("catalog.products.priceLabel")}</th>
                <th className="px-3 py-2 text-start font-medium">{t("catalog.products.salePriceLabel")}</th>
                <th className="px-3 py-2 text-start font-medium">{t("catalog.products.onHandLabel")}</th>
                <th className="px-3 py-2 text-start font-medium">{t("catalog.products.stock")}</th>
                <th className="w-24 px-3 py-2"> </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {variants.map((v, idx) => {
                const skuKey = `variant-${idx}-sku`;
                const priceKey = `variant-${idx}-price`;
                const skuInvalid = !v.sku.trim();
                const priceInvalid = v.price <= 0;
                return (
                  <tr key={v.id ?? `row-${idx}`} className="hover:bg-gray-50/80">
                    <td className="px-3 py-2 align-top">
                      <Input
                        id={skuKey}
                        aria-label={t("catalog.products.skuLabel")}
                        value={v.sku}
                        onChange={(e) => {
                          onSkuManualEdit(idx);
                          setVariant(idx, { sku: e.target.value });
                        }}
                        onBlur={() => onFieldBlur(skuKey)}
                        dir="ltr"
                        required
                        aria-invalid={showFieldError(skuKey, skuInvalid, blurredFields, saveAttempted)}
                      />
                      {showFieldError(skuKey, skuInvalid, blurredFields, saveAttempted) ? (
                        <p className="mt-1 text-xs text-red-600">{t("catalog.products.variantSkuRequired")}</p>
                      ) : null}
                    </td>
                    <td className="px-3 py-2 align-top">
                      <Input
                        id={priceKey}
                        aria-label={t("catalog.products.priceLabel")}
                        inputMode="numeric"
                        dir="ltr"
                        className="text-end"
                        value={formatPersianInteger(v.price)}
                        onChange={(e) => setVariant(idx, { price: parsePersianInteger(e.target.value) })}
                        onBlur={() => onFieldBlur(priceKey)}
                        required
                        aria-invalid={showFieldError(priceKey, priceInvalid, blurredFields, saveAttempted)}
                      />
                      {showFieldError(priceKey, priceInvalid, blurredFields, saveAttempted) ? (
                        <p className="mt-1 text-xs text-red-600">{t("catalog.products.variantPriceRequired")}</p>
                      ) : null}
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        aria-label={t("catalog.products.salePriceLabel")}
                        inputMode="numeric"
                        dir="ltr"
                        className="text-end"
                        value={v.salePrice != null ? formatPersianInteger(v.salePrice) : ""}
                        onChange={(e) =>
                          setVariant(idx, {
                            salePrice: e.target.value.trim() === "" ? null : parsePersianInteger(e.target.value),
                          })
                        }
                      />
                    </td>
                    <td className="px-3 py-2 align-top">
                      <Input
                        aria-label={t("catalog.products.onHandLabel")}
                        inputMode="numeric"
                        dir="ltr"
                        className="text-end"
                        value={formatPersianInteger(v.onHand)}
                        onChange={(e) => setVariant(idx, { onHand: parsePersianInteger(e.target.value) })}
                        min={0}
                      />
                      <p className="mt-1 text-xs text-gray-500">{t("catalog.products.stockDefaultHint")}</p>
                    </td>
                    <td className="px-3 py-2">{stockBadge(v.onHand, t)}</td>
                    <td className="px-3 py-2">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          className="btn-icon"
                          aria-label={t("catalog.products.duplicateVariantRow")}
                          onClick={() => duplicateVariant(idx)}
                        >
                          <Copy className="h-4 w-4" aria-hidden />
                        </button>
                        <button
                          type="button"
                          className="btn-icon-danger disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label={t("catalog.products.removeVariant")}
                          disabled={!canRemove}
                          onClick={() => removeVariant(idx)}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="space-y-3 md:hidden">
          {variants.map((v, idx) => (
            <VariantMobileCard
              key={v.id ?? `card-${idx}`}
              variant={v}
              idx={idx}
              blurredFields={blurredFields}
              saveAttempted={saveAttempted}
              canRemove={canRemove}
              setVariant={setVariant}
              onSkuManualEdit={onSkuManualEdit}
              onFieldBlur={onFieldBlur}
              onDuplicate={() => duplicateVariant(idx)}
              onRemove={() => removeVariant(idx)}
            />
          ))}
        </div>
      </>
    </div>
  );
}

function VariantMobileCard({
  variant: v,
  idx,
  blurredFields,
  saveAttempted,
  canRemove,
  setVariant,
  onSkuManualEdit,
  onFieldBlur,
  onDuplicate,
  onRemove,
}: {
  variant: VariantRow;
  idx: number;
  blurredFields: ReadonlySet<string>;
  saveAttempted: boolean;
  canRemove: boolean;
  setVariant: (i: number, p: Partial<VariantRow>) => void;
  onSkuManualEdit: (index: number) => void;
  onFieldBlur: (fieldKey: string) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const { t } = useShopI18n();
  const skuKey = `variant-${idx}-sku`;
  const priceKey = `variant-${idx}-price`;
  const skuInvalid = !v.sku.trim();
  const priceInvalid = v.price <= 0;

  return (
    <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-gray-700">
          {t("catalog.products.variantRow")} {formatPersianInteger(idx + 1)}
        </span>
        {stockBadge(v.onHand, t)}
      </div>
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-gray-700">{t("catalog.products.skuLabel")}</span>
        <Input
          id={skuKey}
          value={v.sku}
          onChange={(e) => {
            onSkuManualEdit(idx);
            setVariant(idx, { sku: e.target.value });
          }}
          onBlur={() => onFieldBlur(skuKey)}
          dir="ltr"
          required
        />
        {showFieldError(skuKey, skuInvalid, blurredFields, saveAttempted) ? (
          <p className="text-xs text-red-600">{t("catalog.products.variantSkuRequired")}</p>
        ) : null}
      </label>
      <TomanField
        id={priceKey}
        label={t("catalog.products.priceLabel")}
        value={v.price}
        onChange={(n) => setVariant(idx, { price: n })}
        onBlur={() => onFieldBlur(priceKey)}
        required
        invalid={priceInvalid}
        showError={showFieldError(priceKey, priceInvalid, blurredFields, saveAttempted)}
      />
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-gray-700">{t("catalog.products.salePriceLabel")}</span>
        <Input
          inputMode="numeric"
          dir="ltr"
          className="text-end"
          value={v.salePrice != null ? formatPersianInteger(v.salePrice) : ""}
          onChange={(e) =>
            setVariant(idx, {
              salePrice: e.target.value.trim() === "" ? null : parsePersianInteger(e.target.value),
            })
          }
        />
      </label>
      <TomanField
        id={`stock-${idx}`}
        label={t("catalog.products.onHandLabel")}
        value={v.onHand}
        onChange={(n) => setVariant(idx, { onHand: n })}
      />
      <p className="text-xs text-gray-500">{t("catalog.products.stockDefaultHint")}</p>
      <div className="flex gap-2">
        <Button type="button" variant="secondary" className="min-h-9 flex-1" onClick={onDuplicate}>
          {t("catalog.products.duplicateVariantRow")}
        </Button>
        <Button type="button" variant="danger" className="min-h-9" disabled={!canRemove} onClick={onRemove}>
          {t("catalog.products.removeVariant")}
        </Button>
      </div>
    </div>
  );
}