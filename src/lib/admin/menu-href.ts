/** Validates menu item href: group marker, internal paths, or http(s) absolute URLs. */
export function isValidMenuHref(href: string): boolean {
  const h = href.trim();
  if (h === "#") return true;
  if (h.startsWith("/")) {
    if (h.includes(" ") || h.includes("\n")) return false;
    return h.length >= 2 && h.length <= 500;
  }
  if (/^https?:\/\//i.test(h)) return h.length <= 500;
  return false;
}

export function menuHrefErrorKey(): "admin.content.menus.errors.invalidHref" {
  return "admin.content.menus.errors.invalidHref";
}