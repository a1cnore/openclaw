import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import { emptyPluginConfigSchema } from "openclaw/plugin-sdk";
import { threemaPlugin } from "./src/channel-plugin.js";
import { setThreemaRuntime } from "./src/runtime.js";

const plugin = {
  id: "threema",
  name: "Threema",
  description: "Threema channel plugin",
  configSchema: emptyPluginConfigSchema(),
  register(api: OpenClawPluginApi) {
    setThreemaRuntime(api.runtime);
    api.registerChannel({ plugin: threemaPlugin });
  },
};

export default plugin;
