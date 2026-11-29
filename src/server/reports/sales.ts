import { OrderStatus, Prisma } from "@prisma/client";
import { formatFaDateKey, formatFaMonthKey } from "@/lib/date/format-fa";
import { availableToSell, isLowStock } from "@/lib/inventory/availability";
import { prisma } from "@/server/db/prisma";
import { PAID_ORDER_STATUSES } from "@/server/orders/paid-statuses";

export type ReportType =
  | "by_day"
  | "by_month"
  | "by_product"
  | "by_category"
  | "by_coupon"
  | "by_customer"
  | "stock_valuation";

export function parseReportRange(from: string | null, to: string | null): { from: Date; to: Date } {
  const now = new Date();
  const fromDate = from ? new Date(from) : new Date(now.getTime() - 30 * 86_400_000);
  const toDate = to ? new Date(to) : now;
  if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
    throw new Error("invalid_range");
  }
  return { from: fromDate, to: toDate };
}

function paidOrderWhere(from: Date, to: Date): Prisma.OrderWhereInput {
  return {
    status: { in: PAID_ORDER_STATUSES },
    OR: [
      { paidAt: { gte: from, lte: to } },
      { paidAt: null, createdAt: { gte: from, lte: to } },
    ],
  };
}

export async function salesSumInRange(from: Date, to: Date): Promise<number> {
  const row = await prisma.order.aggregate({
    where: paidOrderWhere(from, to),
    _sum: { grandTotal: true },
  });
  return row._sum.grandTotal ?? 0;
}

export async function reportSalesByDay(from: Date, to: Date) {
  const orders = await prisma.order.findMany({
    where: paidOrderWhere(from, to),
    select: { grandTotal: true, paidAt: true, createdAt: true },
  });
  const map = new Map<string, { day: string; total: number; count: number }>();
  for (const o of orders) {
    const d = o.paidAt ?? o.createdAt;
    const day = d.toISOString().slice(0, 10);
    const cur = map.get(day) ?? { day, total: 0, count: 0 };
    cur.total += o.grandTotal;
    cur.count += 1;
    map.set(day, cur);
  }
  return [...map.values()].sort((a, b) => a.day.localeCompare(b.day));
}

export async function reportSalesByMonth(from: Date, to: Date) {
  const days = await reportSalesByDay(from, to);
  const map = new Map<string, { month: string; total: number; count: number }>();
  for (const row of days) {
    const month = row.day.slice(0, 7);
    const cur = map.get(month) ?? { month, total: 0, count: 0 };
    cur.total += row.total;
    cur.count += row.count;
    map.set(month, cur);
  }
  return [...map.values()].sort((a, b) => a.month.localeCompare(b.month));
}

export async function reportSalesByProduct(from: Date, to: Date) {
  const items = await prisma.orderItem.findMany({
    where: { order: paidOrderWhere(from, to) },
    select: {
      productId: true,
      productName: true,
      quantity: true,
      lineTotal: true,
    },
  });
  const map = new Map<
    string,
    { productId: string | null; productName: string; quantity: number; revenue: number }
  >();
  for (const it of items) {
    const key = it.productId ?? it.productName;
    const cur = map.get(key) ?? {
      productId: it.productId,
      productName: it.productName,
      quantity: 0,
      revenue: 0,
    };
    cur.quantity += it.quantity;
    cur.revenue += it.lineTotal;
    map.set(key, cur);
  }
  return [...map.values()].sort((a, b) => b.revenue - a.revenue);
}

export async function reportSalesByCategory(from: Date, to: Date) {
  const items = await prisma.orderItem.findMany({
    where: {
      order: paidOrderWhere(from, to),
      productId: { not: null },
    },
    select: {
      quantity: true,
      lineTotal: true,
      product: {
        select: {
          primaryCategory: { select: { id: true, name: true } },
        },
      },
    },
  });
  const map = new Map<string, { categoryId: string; categoryName: string; quantity: number; revenue: number }>();
  for (const it of items) {
    const cat = it.product?.primaryCategory;
    if (!cat) continue;
    const cur = map.get(cat.id) ?? {
      categoryId: cat.id,
      categoryName: cat.name,
      quantity: 0,
      revenue: 0,
    };
    cur.quantity += it.quantity;
    cur.revenue += it.lineTotal;
    map.set(cat.id, cur);
  }
  return [...map.values()].sort((a, b) => b.revenue - a.revenue);
}

export async function reportSalesByCoupon(from: Date, to: Date) {
  const orders = await prisma.order.findMany({
    where: {
      ...paidOrderWhere(from, to),
      couponCode: { not: null },
    },
    select: { couponCode: true, grandTotal: true, discountTotal: true },
  });
  const map = new Map<
    string,
    { couponCode: string; orders: number; revenue: number; discountTotal: number }
  >();
  for (const o of orders) {
    const code = o.couponCode!;
    const cur = map.get(code) ?? { couponCode: code, orders: 0, revenue: 0, discountTotal: 0 };
    cur.orders += 1;
    cur.revenue += o.grandTotal;
    cur.discountTotal += o.discountTotal;
    map.set(code, cur);
  }
  return [...map.values()].sort((a, b) => b.orders - a.orders);
}

export async function reportSalesByCustomer(from: Date, to: Date) {
  const orders = await prisma.order.findMany({
    where: paidOrderWhere(from, to),
    select: { customerId: true, phone: true, grandTotal: true },
  });
  const map = new Map<
    string,
    { customerId: string; phone: string; orders: number; revenue: number }
  >();
  for (const o of orders) {
    const cur = map.get(o.customerId) ?? {
      customerId: o.customerId,
      phone: o.phone,
      orders: 0,
      revenue: 0,
    };
    cur.orders += 1;
    cur.revenue += o.grandTotal;
    map.set(o.customerId, cur);
  }
  return [...map.values()].sort((a, b) => b.revenue - a.revenue);
}

export async function reportStockValuation() {
  const variants = await prisma.productVariant.findMany({
    where: { deletedAt: null, product: { deletedAt: null } },
    select: {
      id: true,
      sku: true,
      price: true,
      salePrice: true,
      onHand: true,
      reserved: true,
      product: { select: { name: true, lowStockThreshold: true } },
    },
  });
  return variants.map((v) => {
    const unit = v.salePrice != null ? v.salePrice : v.price;
    const available = availableToSell(v.onHand, v.reserved);
    const threshold = v.product.lowStockThreshold;
    return {
      variantId: v.id,
      sku: v.sku,
      productName: v.product.name,
      onHand: v.onHand,
      available,
      unitPrice: unit,
      valuation: available * unit,
      isLow: isLowStock(available, threshold),
    };
  });
}

export async function runSalesReport(type: ReportType, from: Date, to: Date): Promise<unknown[]> {
  switch (type) {
    case "by_day":
      return reportSalesByDay(from, to);
    case "by_month":
      return reportSalesByMonth(from, to);
    case "by_product":
      return reportSalesByProduct(from, to);
    case "by_category":
      return reportSalesByCategory(from, to);
    case "by_coupon":
      return reportSalesByCoupon(from, to);
    case "by_customer":
      return reportSalesByCustomer(from, to);
    case "stock_valuation":
      return reportStockValuation();
    default: {
      const exhaustive: never = type;
      return exhaustive;
    }
  }
}

function withPersianDateColumns(type: ReportType, rows: unknown[]): Record<string, unknown>[] {
  return rows.map((row) => {
    const r = { ...(row as Record<string, unknown>) };
    if (type === "by_day" && typeof r.day === "string") {
      r.dayFa = formatFaDateKey(r.day);
    }
    if (type === "by_month" && typeof r.month === "string") {
      r.monthFa = formatFaMonthKey(r.month);
    }
    return r;
  });
}

export function reportRowsToCsv(
  type: ReportType,
  rows: unknown[],
  locale: import("@/i18n/config").ShopLocale = "fa",
): string {
  if (!rows.length) {
    return "";
  }
  const enriched = locale === "fa" ? withPersianDateColumns(type, rows) : rows;
  const first = enriched[0]!;
  const headers = Object.keys(first);
  const lines = [headers.join(",")];
  for (const row of enriched) {
    const record = row as Record<string, unknown>;
    lines.push(headers.map((h) => csvEscape(String(record[h] ?? ""))).join(","));
  }
  return lines.join("\n");
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function getDashboardSnapshot() {
  const now = Date.now();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const weekAgo = new Date(now - 7 * 86_400_000);
  const monthAgo = new Date(now - 30 * 86_400_000);

  const [salesToday, salesWeek, salesMonth, statusGroups, lowStock, topProducts, recentOrders] =
    await Promise.all([
      salesSumInRange(startOfToday, new Date()),
      salesSumInRange(weekAgo, new Date()),
      salesSumInRange(monthAgo, new Date()),
      prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
      fetchLowStockVariants(15),
      topProductsByQuantity(monthAgo, new Date(), 10),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          number: true,
          phone: true,
          status: true,
          grandTotal: true,
          createdAt: true,
        },
      }),
    ]);

  return {
    sales: { today: salesToday, week: salesWeek, month: salesMonth },
    ordersByStatus: statusGroups.map((g) => ({ status: g.status, count: g._count._all })),
    lowStock,
    topProducts,
    recentOrders,
  };
}

async function fetchLowStockVariants(limit: number) {
  const variants = await prisma.productVariant.findMany({
    where: { deletedAt: null, isActive: true, product: { deletedAt: null } },
    take: 200,
    select: {
      id: true,
      sku: true,
      onHand: true,
      reserved: true,
      product: { select: { name: true, lowStockThreshold: true } },
    },
  });
  const low = variants
    .map((v) => {
      const available = availableToSell(v.onHand, v.reserved);
      const threshold = v.product.lowStockThreshold;
      return {
        variantId: v.id,
        sku: v.sku,
        productName: v.product.name,
        available,
        threshold,
        isLow: isLowStock(available, threshold),
      };
    })
    .filter((r) => r.isLow)
    .sort((a, b) => a.available - b.available)
    .slice(0, limit);
  return low;
}

async function topProductsByQuantity(from: Date, to: Date, limit: number) {
  const items = await reportSalesByProduct(from, to);
  return items.slice(0, limit).map((r) => ({
    productId: r.productId,
    productName: r.productName,
    quantity: r.quantity,
    revenue: r.revenue,
  }));
}

export async function orderStatusCounts(): Promise<Record<OrderStatus, number>> {
  const groups = await prisma.order.groupBy({ by: ["status"], _count: { _all: true } });
  const out = {} as Record<OrderStatus, number>;
  for (const g of groups) {
    out[g.status] = g._count._all;
  }
  return out;
}
