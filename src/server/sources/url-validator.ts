import "server-only";

import { lookup } from "node:dns/promises";

import ipaddr from "ipaddr.js";

export interface ValidatedUrl {
  url: URL;
  addresses: Array<{
    address: string;
    family: 4 | 6;
  }>;
}

export type UrlValidationErrorCode =
  | "INVALID_URL"
  | "BLOCKED_URL"
  | "DNS_LOOKUP_FAILED";

export class UrlValidationError extends Error {
  constructor(
    message: string,
    public readonly code: UrlValidationErrorCode,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "UrlValidationError";
  }
}

const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

const ALLOWED_PORTS = new Set(["", "80", "443"]);

const BLOCKED_HOSTNAMES = [
  "localhost",
  ".localhost",
  ".local",
  ".internal",
  ".test",
  ".invalid",
];

/**
 * Check whether an IP address is globally routable.
 *
 * ipaddr.js classifies private, loopback, link-local,
 * multicast, reserved and other special-use ranges
 * separately from unicast.
 */
function isPublicIp(address: string): boolean {
  try {
    const parsed = ipaddr.process(address);

    return parsed.range() === "unicast";
  } catch {
    return false;
  }
}

/**
 * Validate hostname syntax and block local hostnames.
 */
function validateHostname(hostname: string): void {
  const normalized = hostname
    .toLowerCase()
    .replace(/\.$/, "")
    .replace(/^\[|\]$/g, "");

  if (!normalized) {
    throw new UrlValidationError("Hostname is required.", "INVALID_URL");
  }

  if (
    BLOCKED_HOSTNAMES.some(
      (blocked) =>
        normalized === blocked ||
        (blocked.startsWith(".") && normalized.endsWith(blocked)),
    )
  ) {
    throw new UrlValidationError(
      "Local and internal hostnames are not allowed.",
      "BLOCKED_URL",
    );
  }

  // Reject single-label hostnames.
  // Public DNS hostnames must have a domain suffix.
  if (!normalized.includes(".") && !ipaddr.isValid(normalized)) {
    throw new UrlValidationError(
      "Single-label hostnames are not allowed.",
      "BLOCKED_URL",
    );
  }

  // Reject unusual hostname characters.
  if (
    !ipaddr.isValid(normalized) &&
    (normalized.length > 253 ||
      !/^[a-z0-9.-]+$/.test(normalized) ||
      normalized
        .split(".")
        .some(
          (label) =>
            !label ||
            label.length > 63 ||
            !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label),
        ))
  ) {
    throw new UrlValidationError("Hostname format is invalid.", "INVALID_URL");
  }
}

/**
 * Resolve hostname and validate every returned IP.
 *
 * Reject mixed DNS responses containing both public
 * and private addresses.
 */
async function resolvePublicAddresses(
  hostname: string,
): Promise<ValidatedUrl["addresses"]> {
  // IP literals do not require DNS resolution.
  if (ipaddr.isValid(hostname)) {
    if (!isPublicIp(hostname)) {
      throw new UrlValidationError(
        "Private or reserved IP addresses are not allowed.",
        "BLOCKED_URL",
      );
    }

    const parsed = ipaddr.parse(hostname);

    return [
      {
        address: hostname,
        family: parsed.kind() === "ipv4" ? 4 : 6,
      },
    ];
  }

  let addresses: Array<{
    address: string;
    family: number;
  }>;

  try {
    addresses = await lookup(hostname, {
      all: true,
      verbatim: true,
    });
  } catch (error) {
    throw new UrlValidationError(
      "Unable to resolve the hostname.",
      "DNS_LOOKUP_FAILED",
      { cause: error },
    );
  }

  if (addresses.length === 0) {
    throw new UrlValidationError(
      "Hostname resolved to no IP addresses.",
      "DNS_LOOKUP_FAILED",
    );
  }

  // Reject the complete response if even one address
  // is private, reserved or otherwise non-public.
  for (const entry of addresses) {
    if (
      (entry.family !== 4 && entry.family !== 6) ||
      !isPublicIp(entry.address)
    ) {
      throw new UrlValidationError(
        "Hostname resolves to a private or reserved IP address.",
        "BLOCKED_URL",
      );
    }
  }

  return addresses.map((entry) => ({
    address: entry.address,
    family: entry.family as 4 | 6,
  }));
}

/**
 * Validate a URL before making an external HTTP request.
 *
 * Returns the original URL and validated DNS addresses.
 * The caller must pin these addresses to the actual
 * network connection to prevent DNS rebinding.
 */
export async function validateUrl(value: string): Promise<ValidatedUrl> {
  if (typeof value !== "string" || !value.trim()) {
    throw new UrlValidationError("A valid URL is required.", "INVALID_URL");
  }

  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new UrlValidationError("The supplied URL is invalid.", "INVALID_URL");
  }

  // Allow HTTP and HTTPS only.
  if (!ALLOWED_PROTOCOLS.has(url.protocol)) {
    throw new UrlValidationError(
      "Only HTTP and HTTPS URLs are allowed.",
      "BLOCKED_URL",
    );
  }

  // Prevent credential-based URL tricks.
  if (url.username || url.password) {
    throw new UrlValidationError(
      "URLs containing credentials are not allowed.",
      "BLOCKED_URL",
    );
  }

  // Restrict access to standard web ports.
  if (!ALLOWED_PORTS.has(url.port)) {
    throw new UrlValidationError(
      "Only standard HTTP and HTTPS ports are allowed.",
      "BLOCKED_URL",
    );
  }

  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");

  validateHostname(hostname);

  const addresses = await resolvePublicAddresses(hostname);

  return {
    url,
    addresses,
  };
}
