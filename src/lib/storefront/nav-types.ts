export type StoreNavCategory = { name: string; slug: string; href: string };

export type StoreHeaderLink = {
  label: string;
  href: string;
  children: { label: string; href: string }[];
};

export type StoreFooterGroup = {
  title: string;
  links: { label: string; href: string }[];
};
