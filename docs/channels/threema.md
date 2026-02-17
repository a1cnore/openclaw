---
summary: "Threema support status, setup, and configuration"
read_when:
  - Setting up Threema in OpenClaw
  - Working on Threema channel features
title: "Threema"
---

# Threema

Threema support uses linked-device desktop emulation over the multi-device protocol.

Status: bundled native channel. Supports direct/group messaging, media, reactions,
typing indicators, and Threema-specific QR linking.

## Quick setup

1. Configure the channel account (optional if you use defaults):

```bash
openclaw channels add --channel threema --account default --auth-dir ~/.openclaw/channels/threema/default
```

2. Link your Threema device:

```bash
openclaw channels login --channel threema --account default
```

3. In Threema on your phone, scan the QR code:
   - `Settings > Linked Devices > Link New Device`
4. Restart the gateway (or finish onboarding).

## Security defaults

- DM policy defaults to `pairing`.
- Unknown senders receive pairing flow behavior until approved.
- Replay/reflection guards are enabled by default for safer startup behavior.

## Configuration

Main keys live under `channels.threema`.

Per-account config:

- `channels.threema.accounts.<accountId>.enabled`
- `channels.threema.accounts.<accountId>.identityFile`
- `channels.threema.accounts.<accountId>.dataDir`
- `channels.threema.accounts.<accountId>.allowFrom`
- `channels.threema.accounts.<accountId>.dmPolicy`
- `channels.threema.accounts.<accountId>.features.*`

Feature toggles:

- `groupEvolvingReplies`
- `processReflectedOutgoing`
- `startupReplayGuard`

Example:

```json5
{
  channels: {
    threema: {
      accounts: {
        default: {
          enabled: true,
          dataDir: "~/.openclaw/channels/threema/default",
          identityFile: "~/.openclaw/channels/threema/default/identity.json",
          dmPolicy: "pairing",
        },
      },
    },
  },
}
```

## Troubleshooting

- If linking fails, rerun:
  - `openclaw channels login --channel threema --account default`
- If the channel is configured but not active, run:
  - `openclaw channels status`
  - `openclaw plugins doctor`
