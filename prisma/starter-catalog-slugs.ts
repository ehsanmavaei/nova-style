export const STARTER_GENDER_CATEGORY_SLUGS = ["lebas-zanane", "lebas-mardane", "lebas-bachegane"] as const;

export const STARTER_TYPE_CATEGORY_SLUGS = [
  "tshirt",
  "shirt",
  "pants",
  "jacket",
  "skirt",
  "kafsh",
  "aksesuar",
] as const;

export const STARTER_CATEGORY_SLUGS = [
  ...STARTER_GENDER_CATEGORY_SLUGS,
  ...STARTER_TYPE_CATEGORY_SLUGS,
] as const;

export const STARTER_BRAND_SLUGS = ["banu-garment", "radin-wear", "arya-textile", "yekta-kids"] as const;

export const STARTER_PRODUCT_SLUGS = [
  "shomiz-linen-krem",
  "daman-plise-abi",
  "manto-koton-meshki",
  "tshirt-panbe-zanane",
  "shalvar-rahat-zanane",
  "pirahan-mardane-sefid",
  "shalvar-jean-tire",
  "kapson-sport-coal",
  "tshirt-chap-mardane",
  "kafsh-mardane-casual",
  "kafsh-zanane-raho",
  "hoodi-bache-sorati",
  "shalvar-bache-khaki",
  "kolah-aksesuar-baf",
] as const;

export const STARTER_PAGE_SLUGS = ["about", "contact", "shopping-guide", "terms", "privacy"] as const;

export const STARTER_DISCOUNT_CODE = "POOSHAK10";

export const STARTER_HEADER_MENU_NAME = "سربرگ فروشگاه";

export const STARTER_FOOTER_MENU_NAME = "پاورقی فروشگاه";

export const STARTER_BANNER_KEYS = ["banner-summer-women", "banner-men-collection"] as const;

export const STARTER_FAQ_QUESTIONS = [
  "زمان ارسال سفارش چقدر است؟",
  "شرایط بازگشت کالا چیست؟",
  "چگونه سایز مناسب را انتخاب کنم؟",
  "هزینه ارسال چگونه محاسبه می‌شود؟",
  "آیا پرداخت در محل دارید؟",
  "چطور وضعیت سفارش را پیگیری کنم؟",
] as const;