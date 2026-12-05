/**
 * Centrally governed source registry primitives.
 *
 * Registry entries must be reviewed before being marked official. Do not
 * derive official status from search results or a hostname string supplied
 * by an untrusted notice.
 */
export type SourceTier = "A" | "B" | "C" | "D" | "E";
export type RedirectPolicy = "same-host" | "registered-hosts-only" | "deny-cross-origin";

export type SourceRegistryEntry = {
  id: string;
  authority: string;
  domain: string;
  tier: SourceTier;
  isOfficial: boolean;
  crawlFrequencyMinutes: number;
  isActive: boolean;
  /** Restrict crawling to these URL path prefixes. Empty means no path is allowed. */
  allowedPaths: string[];
  redirectPolicy: RedirectPolicy;
  /** Optional explicitly approved destination hosts for registered-hosts-only. */
  allowedRedirectHosts?: string[];
};

export type SourceRegistryValidation = {
  valid: boolean;
  errors: string[];
};

function normalizeHost(host: string): string {
  return host.trim().toLowerCase().replace(/^\.+|\.+$/g, "");
}

function pathIsAllowed(pathname: string, allowedPaths: string[]): boolean {
  return allowedPaths.some((prefix) => {
    const normalized = prefix.trim();
    if (!normalized.startsWith("/") || normalized.includes("..")) return false;
    const clean = normalized.replace(/\/$/, "") || "/";
    return clean === "/" || pathname === clean || pathname.startsWith(clean + "/");
  });
}

export function validateSourceRegistryEntry(
  entry: SourceRegistryEntry,
): SourceRegistryValidation {
  const errors: string[] = [];
  if (!entry.id.trim()) errors.push("Source id is required.");
  if (!entry.authority.trim()) errors.push("Authority is required.");
  const domain = normalizeHost(entry.domain);
  if (!domain || domain.includes("/") || domain.includes(":") || domain.includes("*")) {
    errors.push("Domain must be a hostname without scheme, path, port, or wildcard.");
  }
  if (!Number.isInteger(entry.crawlFrequencyMinutes) || entry.crawlFrequencyMinutes < 5) {
    errors.push("Crawl frequency must be an integer of at least 5 minutes.");
  }
  if (!Array.isArray(entry.allowedPaths) || entry.allowedPaths.length === 0) {
    errors.push("At least one allowed path is required; unrestricted crawling is not supported.");
  } else if (entry.allowedPaths.some((path) => !path.startsWith("/") || path.includes(".."))) {
    errors.push("Allowed paths must be safe absolute URL path prefixes.");
  }
  if (entry.tier === "E" && entry.isOfficial) {
    errors.push("Tier E third-party sources cannot be marked official.");
  }
  if (entry.isOfficial && !["A", "B", "C", "D"].includes(entry.tier)) {
    errors.push("Official sources must use tiers A through D.");
  }
  if (entry.redirectPolicy === "registered-hosts-only" &&
      (!entry.allowedRedirectHosts || entry.allowedRedirectHosts.length === 0)) {
    errors.push("registered-hosts-only requires explicitly registered redirect hosts.");
  }
  return { valid: errors.length === 0, errors };
}

/** Match a URL against a centrally loaded registry entry; never trust caller-supplied domains. */
export function isUrlAllowedBySource(
  url: string,
  entry: SourceRegistryEntry,
): boolean {
  if (!entry.isActive || !validateSourceRegistryEntry(entry).valid) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    const host = normalizeHost(parsed.hostname);
    if (host !== normalizeHost(entry.domain)) return false;
    return pathIsAllowed(parsed.pathname, entry.allowedPaths);
  } catch {
    return false;
  }
}

/** Apply redirect policy after each HTTP redirect; callers must pass the final URL. */
export function isRedirectAllowed(
  originalUrl: string,
  finalUrl: string,
  entry: SourceRegistryEntry,
): boolean {
  try {
    const original = new URL(originalUrl);
    const final = new URL(finalUrl);
    if (final.protocol !== "https:") return false;
    if (entry.redirectPolicy === "deny-cross-origin") {
      return original.origin === final.origin;
    }
    if (entry.redirectPolicy === "same-host") {
      return normalizeHost(original.hostname) === normalizeHost(final.hostname);
    }
    const allowed = new Set(
      [entry.domain, ...(entry.allowedRedirectHosts ?? [])].map(normalizeHost),
    );
    return allowed.has(normalizeHost(final.hostname));
  } catch {
    return false;
  }
}
