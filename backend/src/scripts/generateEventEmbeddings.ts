import mongoose from "mongoose";

import { connectDatabase } from "../config/database";
import { env } from "../config/env";
import Event from "../models/Event";
import { isAiConfigured } from "../services/ai.service";
import { syncEventEmbedding } from "../services/discovery.service";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const generateEventEmbeddings = async (): Promise<void> => {
  try {
    if (!isAiConfigured()) {
      throw new Error(
        "GEMINI_API_KEY is required in your environment file to generate event embeddings."
      );
    }

    const forceRegenerate = process.argv.includes("--force");

    console.log("Connecting to MongoDB...");
    await connectDatabase();
    console.log("Database:", mongoose.connection.name);
    console.log("Embedding model:", env.GEMINI_EMBEDDING_MODEL);
    console.log("Embedding dimensions:", env.GEMINI_EMBEDDING_DIMENSIONS);

    const filter = forceRegenerate
      ? {}
      : {
          $or: [
            { embedding: { $exists: false } },
            { embedding: null },
            { embedding: { $size: 0 } },
          ],
        };

    const events = await Event.find(filter).sort({ createdAt: 1 });
    console.log(
      `Found ${events.length} event(s) to embed${forceRegenerate ? " (forced full re-index)" : ""}.`
    );

    let succeeded = 0;
    let failed = 0;

    for (const event of events) {
      const ok = await syncEventEmbedding(event);
      if (ok) {
        succeeded += 1;
        console.log(`  [OK] ${event.eventCode} — ${event.name}`);
      } else {
        failed += 1;
        console.warn(`  [FAIL] ${event.eventCode} — ${event.name}`);
      }

      // Gentle pause to respect free-tier Gemini rate limits
      await sleep(250);
    }

    console.log(`\nEmbedding sync complete: ${succeeded} succeeded, ${failed} failed.`);
  } catch (error) {
    console.error("Embedding generation failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("Database disconnected");
  }
};

void generateEventEmbeddings();
