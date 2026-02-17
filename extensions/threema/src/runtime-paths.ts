import os from "node:os";
import path from "node:path";

/**
 * Resolve the Threema data directory.
 *
 * Priority:
 * 1) THREEMA_DATA_DIR environment variable
 * 2) ~/.openclaw/channels/threema/default
 */
export function resolveThreemaDataDir(): string {
  const override = process.env.THREEMA_DATA_DIR?.trim();
  if (override) {
    return path.resolve(override);
  }
  return path.join(os.homedir(), ".openclaw", "channels", "threema", "default");
}

export function resolveThreemaIdentityPath(dataDir: string = resolveThreemaDataDir()): string {
  return path.join(dataDir, "identity.json");
}
