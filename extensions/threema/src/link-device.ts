#!/usr/bin/env node

import { linkThreemaDevice } from "./link.js";
import { resolveThreemaDataDir } from "./runtime-paths.js";

async function main(): Promise<void> {
  const dataDir = resolveThreemaDataDir();
  const result = await linkThreemaDevice({
    dataDir,
    log: (line) => console.log(line),
  });
  console.log("");
  console.log("Device linked successfully.");
  console.log(`Threema ID: ${result.identity}`);
  console.log(`Server Group: ${result.serverGroup}`);
}

main().catch((err) => {
  console.error(`Threema link failed: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
