import { WhatsAppClient } from "@kapso/whatsapp-cloud-api";
import { config } from "../config.js";

export const kapsoClient = new WhatsAppClient({
  baseUrl: "https://api.kapso.ai/meta/whatsapp",
  kapsoApiKey: config.KAPSO_API_KEY
});

export async function sendTextReply(to: string, body: string): Promise<void> {
  await kapsoClient.messages.sendText({
    phoneNumberId: config.KAPSO_PHONE_NUMBER_ID,
    to,
    body
  });
}
