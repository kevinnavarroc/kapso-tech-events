import express from "express";
import { config } from "./config.js";
import { loadSeedCatalog } from "./lib/catalog.js";
import { sendTextReply } from "./lib/kapso.js";
import { formatSearchReply, parseSearchQuery, searchEvents } from "./lib/search.js";
import { extractInboundMessages, verifyKapsoSignature } from "./lib/webhooks.js";

const app = express();
const catalog = loadSeedCatalog();
const processedMessageIds = new Set<string>();

app.get("/health", (_req, res) => {
  res.json({ ok: true, events: catalog.length });
});

app.post("/webhooks/kapso", express.raw({ type: "application/json" }), async (req, res) => {
  try {
    const rawBody = req.body as Buffer;
    const signature = req.header("x-webhook-signature");

    if (config.KAPSO_WEBHOOK_SECRET) {
      const isValid = verifyKapsoSignature(rawBody, signature ?? undefined, config.KAPSO_WEBHOOK_SECRET);
      if (!isValid) {
        return res.status(401).json({ error: "Invalid webhook signature" });
      }
    }

    const payload = JSON.parse(rawBody.toString("utf8")) as unknown;
    const messages = extractInboundMessages(payload);

    for (const message of messages) {
      if (processedMessageIds.has(message.id)) {
        continue;
      }

      processedMessageIds.add(message.id);
      const normalizedBody = message.body.trim().toLowerCase();

      if (!normalizedBody || normalizedBody === "help" || normalizedBody === "menu") {
        await sendTextReply(
          message.from,
          [
            "Puedo buscar eventos tech por ciudad, tema o formato.",
            "Ejemplos:",
            "- eventos ai lima",
            "- python esta semana",
            "- remoto devops",
            "- frontend lima"
          ].join("\n")
        );
        continue;
      }

      const query = parseSearchQuery(message.body);
      const results = searchEvents(catalog, query);
      const reply = formatSearchReply(results, query);

      await sendTextReply(message.from, reply);
    }

    cleanupProcessedMessages();
    return res.status(200).json({ ok: true, processed: messages.length });
  } catch (error) {
    console.error("Webhook processing failed", error);
    return res.status(500).json({ error: "Webhook processing failed" });
  }
});

app.listen(config.PORT, () => {
  console.log(`kapso-tech-events listening on http://localhost:${config.PORT}`);
});

function cleanupProcessedMessages(): void {
  if (processedMessageIds.size <= 5000) {
    return;
  }

  processedMessageIds.clear();
}
