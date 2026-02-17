import fs from "node:fs";
import path from "node:path";
import qrcode from "qrcode-terminal";
import { runDeviceJoin } from "./device-join.js";
import { setupRendezvous } from "./rendezvous.js";
import { rphToEmojiSequence } from "./rph-emoji.js";
import { resolveThreemaIdentityPath } from "./runtime-paths.js";

type LogFn = (line: string) => void;

export type ThreemaLinkResult = {
  dataDir: string;
  identityFile: string;
  identity: string;
  serverGroup: string;
  contactCount: number;
  groupCount: number;
};

function rphToEmoji(rph: Uint8Array): string {
  const emojis = rphToEmojiSequence(rph, 3).join("   ");
  const hex = Buffer.from(rph).toString("hex");
  return `Trust symbols: ${emojis}\nRPH: ${hex.slice(0, 8)}...${hex.slice(-8)}`;
}

async function printQr(joinUri: string, log: LogFn): Promise<void> {
  await new Promise<void>((resolve) => {
    qrcode.generate(joinUri, { small: true }, (code: string) => {
      log(code);
      resolve();
    });
  });
}

export async function linkThreemaDevice(params: {
  dataDir: string;
  log?: LogFn;
}): Promise<ThreemaLinkResult> {
  const log = params.log ?? ((line: string) => console.log(line));
  const dataDir = path.resolve(params.dataDir);

  log("=== Threema Device Linking ===");
  log("");
  log("Setting up rendezvous connection...");
  const setup = await setupRendezvous();

  log("");
  log("Scan this QR code with your Threema app:");
  log("(Threema > Settings > Linked Devices > Link New Device)");
  log("");
  await printQr(setup.joinUri, log);
  log("");
  log(`URI: ${setup.joinUri.slice(0, 80)}...`);
  log("");
  log("Waiting for phone to scan...");
  log("");

  const conn = await setup.connect();
  log(rphToEmoji(conn.rph));
  log("Verify this matches what your phone shows.");
  log("");

  const result = await runDeviceJoin(conn);

  fs.mkdirSync(dataDir, { recursive: true });
  const identityFile = resolveThreemaIdentityPath(dataDir);
  const identityData = {
    identity: result.identity,
    clientKey: Buffer.from(result.clientKey).toString("hex"),
    serverGroup: result.serverGroup,
    deviceGroupKey: Buffer.from(result.deviceGroupKey).toString("hex"),
    deviceCookie: Buffer.from(result.deviceCookie).toString("hex"),
    contactCount: result.contacts.length,
    groupCount: result.groups.length,
    linkedAt: new Date().toISOString(),
  };
  fs.writeFileSync(identityFile, JSON.stringify(identityData, null, 2) + "\n");
  log(`Identity saved to ${identityFile}`);

  const contactsFile = path.join(dataDir, "contacts.json");
  const contactData = result.contacts.map((contact) => ({
    identity: contact.identity,
    publicKey: Buffer.from(contact.publicKey).toString("hex"),
    firstName: contact.firstName,
    lastName: contact.lastName,
    nickname: contact.nickname,
  }));
  fs.writeFileSync(contactsFile, JSON.stringify(contactData, null, 2) + "\n");
  log(`${contactData.length} contacts saved to ${contactsFile}`);

  if (result.groups.length > 0) {
    const groupsFile = path.join(dataDir, "groups.json");
    fs.writeFileSync(groupsFile, JSON.stringify(result.groups, null, 2) + "\n");
    log(`${result.groups.length} groups saved to ${groupsFile}`);
  }

  conn.close();

  return {
    dataDir,
    identityFile,
    identity: result.identity,
    serverGroup: result.serverGroup,
    contactCount: result.contacts.length,
    groupCount: result.groups.length,
  };
}
