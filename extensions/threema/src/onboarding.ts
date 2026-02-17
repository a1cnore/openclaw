import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { ChannelOnboardingAdapter, OpenClawConfig, WizardPrompter } from "openclaw/plugin-sdk";
import { DEFAULT_ACCOUNT_ID, normalizeAccountId, promptAccountId } from "openclaw/plugin-sdk";
import { linkThreemaDevice } from "./link.js";

const channel = "threema" as const;

type ThreemaAccountConfig = {
  enabled?: boolean;
  name?: string;
  identityFile?: string;
  dataDir?: string;
  allowFrom?: string[];
  dmPolicy?: "pairing" | "allowlist" | "open" | "disabled";
};

function getAccountMap(cfg: OpenClawConfig): Record<string, ThreemaAccountConfig> {
  const channels = (cfg.channels ?? {}) as Record<string, unknown>;
  const threema = (channels.threema ?? {}) as Record<string, unknown>;
  const accounts = (threema.accounts ?? {}) as Record<string, unknown>;
  const mapped: Record<string, ThreemaAccountConfig> = {};
  for (const [key, value] of Object.entries(accounts)) {
    if (!value || typeof value !== "object") {
      continue;
    }
    mapped[key] = value as ThreemaAccountConfig;
  }
  return mapped;
}

function listAccountIds(cfg: OpenClawConfig): string[] {
  const ids = Object.keys(getAccountMap(cfg));
  return ids.length > 0 ? ids : [DEFAULT_ACCOUNT_ID];
}

function defaultDataDir(accountId: string): string {
  return path.join(os.homedir(), ".openclaw", "channels", "threema", accountId);
}

function resolveAccountConfig(cfg: OpenClawConfig, accountId: string): ThreemaAccountConfig {
  const account = getAccountMap(cfg)[accountId] ?? {};
  const dataDir = account.dataDir ?? defaultDataDir(accountId);
  const identityFile = account.identityFile ?? path.join(dataDir, "identity.json");
  return {
    ...account,
    dataDir,
    identityFile,
    dmPolicy: account.dmPolicy ?? "pairing",
    enabled: account.enabled ?? true,
  };
}

function upsertAccountConfig(
  cfg: OpenClawConfig,
  accountId: string,
  updates: Partial<ThreemaAccountConfig>,
): OpenClawConfig {
  const channels = (cfg.channels ?? {}) as Record<string, unknown>;
  const threema = (channels.threema ?? {}) as Record<string, unknown>;
  const accounts = getAccountMap(cfg);
  const previous = resolveAccountConfig(cfg, accountId);
  return {
    ...cfg,
    channels: {
      ...cfg.channels,
      threema: {
        ...threema,
        enabled: true,
        accounts: {
          ...accounts,
          [accountId]: {
            ...previous,
            ...updates,
            enabled: updates.enabled ?? true,
            dmPolicy: updates.dmPolicy ?? previous.dmPolicy ?? "pairing",
          },
        },
      },
    },
  };
}

async function maybeLinkNow(params: {
  cfg: OpenClawConfig;
  accountId: string;
  prompter: WizardPrompter;
}): Promise<void> {
  const account = resolveAccountConfig(params.cfg, params.accountId);
  if (fs.existsSync(account.identityFile ?? "")) {
    return;
  }

  const shouldLink = await params.prompter.confirm({
    message: `Link Threema now for account "${params.accountId}"?`,
    initialValue: true,
  });
  if (!shouldLink) {
    await params.prompter.note(
      `Run openclaw channels login --channel threema --account ${params.accountId} when ready.`,
      "Threema link",
    );
    return;
  }

  await params.prompter.note(
    "A QR code will be shown in your terminal. Scan it in Threema > Settings > Linked Devices.",
    "Threema link",
  );
  await linkThreemaDevice({
    dataDir: account.dataDir ?? defaultDataDir(params.accountId),
    log: (line) => console.log(line),
  });
}

export const threemaOnboardingAdapter: ChannelOnboardingAdapter = {
  channel,
  getStatus: async ({ cfg, accountOverrides }) => {
    const overrideId = accountOverrides[channel];
    const accountId = normalizeAccountId(overrideId) ?? DEFAULT_ACCOUNT_ID;
    const account = resolveAccountConfig(cfg, accountId);
    const configured = Boolean(account.identityFile && fs.existsSync(account.identityFile));
    return {
      channel,
      configured,
      statusLines: [`Threema: ${configured ? "linked" : "needs QR linking"} (${accountId})`],
      selectionHint: configured ? "configured" : "needs QR login",
      quickstartScore: configured ? 1 : 5,
    };
  },
  configure: async ({ cfg, prompter, accountOverrides, shouldPromptAccountIds }) => {
    let accountId = normalizeAccountId(accountOverrides[channel]) ?? DEFAULT_ACCOUNT_ID;
    if (shouldPromptAccountIds && !accountOverrides[channel]) {
      accountId = await promptAccountId({
        cfg,
        prompter,
        label: "Threema",
        currentId: accountId,
        listAccountIds,
        defaultAccountId: DEFAULT_ACCOUNT_ID,
      });
    }

    const account = resolveAccountConfig(cfg, accountId);
    const dataDirInput = await prompter.text({
      message: `Threema data directory (${accountId})`,
      initialValue: account.dataDir,
      validate: (value) => (String(value ?? "").trim() ? undefined : "Required"),
    });
    const dataDir = path.resolve(String(dataDirInput).trim());
    const identityFile = path.join(dataDir, "identity.json");
    let next = upsertAccountConfig(cfg, accountId, {
      dataDir,
      identityFile,
      dmPolicy: "pairing",
      enabled: true,
    });
    await maybeLinkNow({ cfg: next, accountId, prompter });
    next = upsertAccountConfig(next, accountId, {
      dataDir,
      identityFile,
      dmPolicy: "pairing",
      enabled: true,
    });
    return { cfg: next, accountId };
  },
};
