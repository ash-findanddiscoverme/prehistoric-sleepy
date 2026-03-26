/** Simple class-name joiner (avoids clsx dependency for now) */
export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(" ");
}
