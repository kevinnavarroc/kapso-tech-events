import crypto from "node:crypto";
import { normalizeWebhook } from "@kapso/whatsapp-cloud-api/server";
import type { InboundMessage } from "../types.js";

type KapsoMessageEvent = {
  message?: {
    id?: string;
    from?: string;
    text?: {
      body?: string;
    };
    type?: string;
    interactive?: {
      type?: string;
      buttonReply?: {
        title?: string;
      };
      nfmReply?: {
        body?: string;
      };
    };
    kapso?: {
      direction?: string;
      phoneNumberId?: string;
      phoneNumber?: string;
    };
  };
  phone_number_id?: string;
};

type KapsoBatchPayload = {
  type?: string;
  batch?: boolean;
  data?: KapsoMessageEvent[];
};

export function verifyKapsoSignature(rawBody: Buffer, headerValue: string | undefined, secret: string): boolean {
  if (!headerValue) {
    return false;
  }

  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(headerValue), Buffer.from(expected));
}

export function extractInboundMessages(payload: unknown): InboundMessage[] {
  if (looksLikeKapsoBatch(payload)) {
    return (payload.data ?? []).flatMap((entry) => mapKapsoMessage(entry));
  }

  if (looksLikeKapsoSingle(payload)) {
    return mapKapsoMessage(payload);
  }

  const normalized = normalizeWebhook(payload);
  return normalized.messages
    .filter((message) => message.kapso?.direction === "inbound")
    .map((message) => ({
      id: message.id,
      from: message.from ?? "",
      body: readMessageBody(message),
      phoneNumberId: asString(message.kapso?.phoneNumberId)
    }))
    .filter((message) => Boolean(message.from) && Boolean(message.body));
}

function looksLikeKapsoBatch(payload: unknown): payload is KapsoBatchPayload {
  return typeof payload === "object" && payload !== null && Array.isArray((payload as KapsoBatchPayload).data);
}

function looksLikeKapsoSingle(payload: unknown): payload is KapsoMessageEvent {
  return typeof payload === "object" && payload !== null && "message" in payload;
}

function mapKapsoMessage(event: KapsoMessageEvent): InboundMessage[] {
  if (event.message?.kapso?.direction !== "inbound") {
    return [];
  }

  const body = readMessageBody(event.message);
  const from = event.message?.from ?? "";
  const id = event.message?.id ?? "";
  const phoneNumberId = asString(event.phone_number_id ?? event.message?.kapso?.phoneNumberId);

  if (!body || !from || !id || !phoneNumberId) {
    return [];
  }

  return [{ id, from, body, phoneNumberId }];
}

function readMessageBody(message: {
  text?: { body?: string };
  interactive?: {
    type?: string;
    buttonReply?: { title?: string };
    nfmReply?: { body?: string };
  };
}): string {
  if (message.text?.body) {
    return message.text.body;
  }

  if (message.interactive?.buttonReply?.title) {
    return message.interactive.buttonReply.title;
  }

  if (message.interactive?.nfmReply?.body) {
    return message.interactive.nfmReply.body;
  }

  return "";
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}
