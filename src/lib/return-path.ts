/**
 * Where to go after signing in. `next` comes from the URL, so only the pages
 * that ask for it are accepted; anything else could lead to another site.
 */
export function getReturnPath(next: string | string[] | undefined) {
  return typeof next === "string" && /^\/(account|admin|bag|checkout\/return)(?=[/?]|$)/.test(next)
    ? next
    : "/account";
}

export function withReturnPath(page: "/sign-in" | "/sign-up", next: string) {
  return `${page}?next=${encodeURIComponent(next)}` as const;
}
