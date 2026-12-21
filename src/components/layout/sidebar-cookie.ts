/** Read on the server, so that the sidebar appears in the right width at once. */
export const SIDEBAR_COOKIE = "sidebar-collapsed";

export function rememberSidebar(collapsed: boolean) {
  document.cookie = `${SIDEBAR_COOKIE}=${collapsed ? 1 : 0}; path=/; max-age=31536000; samesite=lax`;
}
