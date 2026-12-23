/**
 * The address of a list with its filters and its page: what is empty or missing is left out,
 * so the plain list keeps its plain address.
 */
export function addressOf(pathname: string, query: Record<string, string | null | undefined>, anchor?: string): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) if (value) params.set(name, value);
  const search = params.toString();
  return `${pathname}${search ? `?${search}` : ''}${anchor ? `#${anchor}` : ''}`;
}
