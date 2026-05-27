import type { Digest } from "./index.js";

export function jsonDigest(d: Digest): string {
  return JSON.stringify(d, null, 2);
}
