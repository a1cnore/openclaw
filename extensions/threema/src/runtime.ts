import type { PluginRuntime } from "openclaw/plugin-sdk";

let runtimeRef: PluginRuntime | null = null;

export function setThreemaRuntime(runtime: PluginRuntime): void {
  runtimeRef = runtime;
}

export function getThreemaRuntime(): PluginRuntime {
  if (!runtimeRef) {
    throw new Error("Threema runtime not initialized");
  }
  return runtimeRef;
}
