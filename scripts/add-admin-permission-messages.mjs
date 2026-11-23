import fs from "node:fs";

const faPath = "messages/fa.json";
const enPath = "messages/en.json";
const fa = JSON.parse(fs.readFileSync(faPath, "utf8"));
const en = JSON.parse(fs.readFileSync(enPath, "utf8"));

const FLAT_FA = {
  "products.read": { label: "مشاهده محصولات", hint: "لیست و جزئیات محصولات را می‌بیند" },
  "products.write": { label: "ویرایش محصولات", hint: "محصول اضافه و ویرایش می‌کند" },
  "products.delete": { label: "حذف محصولات", hint: "می‌تواند محصول را پاک کند" },
  "products.import": { label: "ورود محصولات", hint: "محصولات را از فایل وارد می‌کند" },
  "categories.write": { label: "ویرایش دسته‌ها", hint: "دسته اضافه و ویرایش می‌کند" },
  "brands.write": { label: "ویرایش برندها", hint: "برند اضافه و ویرایش می‌کند" },
  "attributes.write": { label: "ویرایش ویژگی‌ها", hint: "ویژگی محصول را تغییر می‌دهد" },
  "inventory.read": { label: "مشاهده انبار", hint: "موجودی کالاها را می‌بیند" },
  "inventory.adjust": { label: "اصلاح موجودی", hint: "تعداد موجودی انبار را تغییر می‌دهد" },
  "orders.read": { label: "مشاهده سفارش‌ها", hint: "لیست و جزئیات سفارش را می‌بیند" },
  "orders.write": { label: "ویرایش سفارش", hint: "وضعیت سفارش را تغییر می‌دهد" },
  "orders.refund": { label: "بازپرداخت سفارش", hint: "پول سفارش را به مشتری برمی‌گرداند" },
  "orders.create": { label: "ثبت سفارش", hint: "سفارش جدید برای مشتری ثبت می‌کند" },
  "returns.manage": { label: "مدیریت مرجوعی", hint: "درخواست مرجوعی را بررسی می‌کند" },
  "customers.read": { label: "مشاهده مشتریان", hint: "اطلاعات مشتریان را می‌بیند" },
  "customers.write": { label: "ویرایش مشتریان", hint: "اطلاعات مشتری را تغییر می‌دهد" },
  "customers.block": { label: "مسدود کردن مشتری", hint: "می‌تواند حساب مشتری را ببندد" },
  "discounts.manage": { label: "مدیریت تخفیف‌ها", hint: "کد تخفیف می‌سازد و تغییر می‌دهد" },
  "shipping.manage": { label: "مدیریت ارسال", hint: "روش و هزینه ارسال را تنظیم می‌کند" },
  "payments.read": { label: "مشاهده پرداخت‌ها", hint: "وضعیت پرداخت‌ها را می‌بیند" },
  "payments.manage": { label: "مدیریت پرداخت", hint: "تنظیمات پرداخت را تغییر می‌دهد" },
  "content.manage": { label: "مدیریت محتوا", hint: "بنر، منو و صفحه را ویرایش می‌کند" },
  "reviews.moderate": { label: "بررسی نظرات", hint: "نظر مشتریان را تأیید یا رد می‌کند" },
  "notifications.manage": { label: "مدیریت اعلان‌ها", hint: "پیام و اعلان را تنظیم می‌کند" },
  "integrations.manage": { label: "مدیریت اتصال‌ها", hint: "وب‌هوک و اتصال بیرونی را تنظیم می‌کند" },
  "settings.manage": { label: "مدیریت تنظیمات", hint: "تنظیمات فروشگاه را تغییر می‌دهد" },
  "staff.manage": { label: "مدیریت کارکنان", hint: "کاربر و دسترسی نقش را تغییر می‌دهد" },
  "reports.read": { label: "مشاهده گزارش‌ها", hint: "گزارش فروش را می‌بیند" },
  "activity.read": { label: "مشاهده فعالیت‌ها", hint: "کارهایی که کارکنان کرده‌اند را می‌بیند" },
};

const FLAT_EN = {
  "products.read": { label: "View products", hint: "Can list and open product details" },
  "products.write": { label: "Edit products", hint: "Can add and edit products" },
  "products.delete": { label: "Delete products", hint: "Can permanently remove products" },
  "products.import": { label: "Import products", hint: "Can import products from a file" },
  "categories.write": { label: "Edit categories", hint: "Can add and edit categories" },
  "brands.write": { label: "Edit brands", hint: "Can add and edit brands" },
  "attributes.write": { label: "Edit attributes", hint: "Can change product attributes" },
  "inventory.read": { label: "View inventory", hint: "Can view stock levels" },
  "inventory.adjust": { label: "Adjust inventory", hint: "Can change on-hand quantities" },
  "orders.read": { label: "View orders", hint: "Can list and open orders" },
  "orders.write": { label: "Edit orders", hint: "Can change order status" },
  "orders.refund": { label: "Refund orders", hint: "Can refund customer payments" },
  "orders.create": { label: "Create orders", hint: "Can place orders on behalf of customers" },
  "returns.manage": { label: "Manage returns", hint: "Can review return requests" },
  "customers.read": { label: "View customers", hint: "Can view customer profiles" },
  "customers.write": { label: "Edit customers", hint: "Can update customer details" },
  "customers.block": { label: "Block customers", hint: "Can block customer accounts" },
  "discounts.manage": { label: "Manage discounts", hint: "Can create and edit coupon codes" },
  "shipping.manage": { label: "Manage shipping", hint: "Can configure shipping methods and rates" },
  "payments.read": { label: "View payments", hint: "Can view payment status" },
  "payments.manage": { label: "Manage payments", hint: "Can change payment settings" },
  "content.manage": { label: "Manage content", hint: "Can edit banners, menus, and pages" },
  "reviews.moderate": { label: "Moderate reviews", hint: "Can approve or reject reviews" },
  "notifications.manage": { label: "Manage notifications", hint: "Can configure SMS and alerts" },
  "integrations.manage": { label: "Manage integrations", hint: "Can configure webhooks and external services" },
  "settings.manage": { label: "Manage settings", hint: "Can change store settings" },
  "staff.manage": { label: "Manage staff", hint: "Can manage users and role permissions" },
  "reports.read": { label: "View reports", hint: "Can view sales reports" },
  "activity.read": { label: "View activity", hint: "Can view staff activity logs" },
};

function nestPermissions(flat) {
  const out = {};
  for (const [key, copy] of Object.entries(flat)) {
    const [domain, action] = key.split(".");
    out[domain] = out[domain] ?? {};
    out[domain][action] = copy;
  }
  return out;
}

const GROUPS_FA = {
  products: "محصولات",
  catalog: "دسته‌ها و برندها",
  attributes: "ویژگی‌ها",
  inventory: "انبار",
  orders: "سفارش‌ها",
  returns: "مرجوعی‌ها",
  customers: "مشتریان",
  discounts: "تخفیف‌ها",
  payments: "پرداخت و ارسال",
  content: "محتوا",
  reviews: "نظرات",
  notifications: "اعلان‌ها",
  settings: "تنظیمات",
  staff: "کارکنان",
  reports: "گزارش‌ها",
  activity: "فعالیت‌ها",
  integrations: "یکپارچه‌سازی",
  other: "سایر",
};

const GROUPS_EN = {
  products: "Products",
  catalog: "Categories & brands",
  attributes: "Attributes",
  inventory: "Inventory",
  orders: "Orders",
  returns: "Returns",
  customers: "Customers",
  discounts: "Discounts",
  payments: "Payments & shipping",
  content: "Content",
  reviews: "Reviews",
  notifications: "Notifications",
  settings: "Settings",
  staff: "Staff",
  reports: "Reports",
  activity: "Activity",
  integrations: "Integrations",
  other: "Other",
};

for (const [target, flat, groups] of [
  [fa, FLAT_FA, GROUPS_FA],
  [en, FLAT_EN, GROUPS_EN],
]) {
  target.admin = target.admin ?? {};
  target.admin.permissions = {
    deniedFor: target === fa
      ? "برای این کار به دسترسی «{permission}» نیاز است."
      : 'You need the "{permission}" permission for this action.',
    groups,
    ...nestPermissions(flat),
  };
  target.admin.stockLog = {
    reason: target === fa
      ? { MANUAL: "دستی", RESTOCK: "ورود کالا", SALE: "فروش", RELEASE: "آزادسازی", REFUND: "استرداد", RETURN: "مرجوعی", CANCEL: "لغو", DAMAGE: "ضایعات", RESERVE: "رزرو" }
      : { MANUAL: "Manual", RESTOCK: "Restock", SALE: "Sale", RELEASE: "Release", REFUND: "Refund", RETURN: "Return", CANCEL: "Cancel", DAMAGE: "Damage", RESERVE: "Reserve" },
  };
  target.admin.homepageSections = target === fa
    ? { BANNER: "بنر", CATEGORIES: "دسته‌ها", FEATURED: "منتخب", BESTSELLERS: "پرفروش", DISCOUNTED: "تخفیف‌دار", NEW_ARRIVALS: "محصولات جدید", BRANDS: "برندها", TRUST: "اعتماد", SOCIAL: "شبکه‌های اجتماعی" }
    : { BANNER: "Banner", CATEGORIES: "Categories", FEATURED: "Featured", BESTSELLERS: "Bestsellers", DISCOUNTED: "On sale", NEW_ARRIVALS: "New arrivals", BRANDS: "Brands", TRUST: "Trust", SOCIAL: "Social" };
  target.admin.errors = {
    ...(target.admin.errors ?? {}),
    invalidTransition: target === fa ? "این تغییر وضعیت مجاز نیست." : "This status change is not allowed.",
    outOfStock: target === fa ? "موجودی کافی نیست." : "Insufficient stock.",
    variantNotFound: target === fa ? "تنوع محصول یافت نشد." : "Product variant not found.",
  };
}

fs.writeFileSync(faPath, JSON.stringify(fa, null, 2) + "\n");
fs.writeFileSync(enPath, JSON.stringify(en, null, 2) + "\n");
console.log("patched admin label messages");