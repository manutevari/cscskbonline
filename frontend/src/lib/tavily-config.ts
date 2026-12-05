/**
 * Server-only Tavily configuration shared by Recruitment API routes and workers.
 *
 * Prefer the conventional Vercel variable TAVILY_API_KEY. The lowercase
 * tavily_key name remains supported for existing deployments during migration.
 * Never expose this value through NEXT_PUBLIC_* variables or return it in API responses.
 */
export function getTavilyApiKey(): string | null {
  const value = process.env.TAVILY_API_KEY || process.env.tavily_key;
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

export function hasTavilyApiKey(): boolean {
  return getTavilyApiKey() !== null;
}
