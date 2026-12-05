/**
 * Tiny class-name joiner. Keeps the component-compatible `cn(...)` signature
 * without adding a dependency.
 */
export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}
