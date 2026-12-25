import dotenv from "dotenv";
dotenv.config();

import express from "express";
import type { Request, Response } from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

interface WordRequestItem {
  word: string;
  thai: string;
}

interface WordDefinitionResult {
  word: string;
  partOfSpeech: string;
  english: string;
  thai: string;
}

const definitionCache = new Map<string, WordDefinitionResult>();
const illustrationCache = new Map<string, string>();

function sanitizeErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED") || raw.includes("403")) {
    return {
      status: 403,
      message: "Gemini API key is missing or invalid. Please check your key in Settings > Secrets.",
    };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return {
      status: 429,
      message: "Gemini API rate limit reached. Please wait a moment and try again.",
    };
  }
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      message: "GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.",
    };
  }
  return {
    status: 502,
    message: raw.length > 220 ? `${raw.slice(0, 220)}...` : raw,
  };
}

function extractSvg(rawText: string): string | null {
  const cleaned = rawText
    .replace(/```svg/gi, "")
    .replace(/```xml/gi, "")
    .replace(/```/g, "")
    .trim();

  const start = cleaned.search(/<svg[\s>]/i);
  const end = cleaned.toLowerCase().lastIndexOf("</svg>");
  if (start === -1 || end === -1 || end <= start) {
    return null;
  }

  let svg = cleaned.slice(start, end + 6);

  // Strip potentially unsafe elements and event handlers / external references
  svg = svg.replace(/<script[\s\S]*?<\/script>/gi, "");
  svg = svg.replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "");
  svg = svg.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  svg = svg.replace(/\s(?:href|xlink:href)\s*=\s*(?:"(?!#)[^"]*"|'(?!#)[^']*')/gi, "");
  svg = svg.replace(/javascript:/gi, "");
  svg = svg.replace(/url\(\s*['"]?https?:[^)]*\)/gi, "none");

  // Ensure standard xmlns attribute so data:image/svg+xml renders in every browser
  if (!/xmlns\s*=/.test(svg)) {
    svg = svg.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  // Ensure viewBox is present
  if (!/viewBox\s*=/i.test(svg)) {
    svg = svg.replace(/<svg/i, '<svg viewBox="0 0 480 320"');
  }

  return svg;
}

const app = express();
app.use(express.json({ limit: "1mb" }));

/**
 * Generates clear English & explanatory Thai definitions (NOT literal translations)
 * for 1 to 10 vocabulary words using gemini-helium via the Interactions API.
 */
app.post("/api/definitions", async (req: Request, res: Response) => {
  try {
    const body = req.body as { words?: unknown };
    if (!Array.isArray(body?.words) || body.words.length === 0) {
      res.status(400).json({ error: "Request must include a non-empty 'words' array." });
      return;
    }

    const validItems: WordRequestItem[] = [];
    for (const item of body.words.slice(0, 12)) {
      if (
        item &&
        typeof item === "object" &&
        typeof (item as WordRequestItem).word === "string" &&
        typeof (item as WordRequestItem).thai === "string"
      ) {
        const word = (item as WordRequestItem).word.trim();
        const thai = (item as WordRequestItem).thai.trim();
        if (word.length > 0 && word.length <= 40) {
          validItems.push({ word, thai });
        }
      }
    }

    if (validItems.length === 0) {
      res.status(400).json({ error: "No valid vocabulary items provided." });
      return;
    }

    const results: Record<string, WordDefinitionResult> = {};
    const missing: WordRequestItem[] = [];

    for (const item of validItems) {
      const cached = definitionCache.get(item.word.toLowerCase());
      if (cached) {
        results[item.word.toLowerCase()] = cached;
      } else {
        missing.push(item);
      }
    }

    if (missing.length > 0) {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: "GEMINI_API_KEY is not configured. Please check Settings > Secrets.",
        });
        return;
      }

      const listText = missing
        .map((m, idx) => `${idx + 1}. "${m.word}" (official Thai translation to avoid repeating verbatim: "${m.thai}")`)
        .join("\n");

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        system_instruction: [
          "You are a precise bilingual lexicographer for 'The Gemini Word Challenge (GWC)', an English fill-in-the-blank vocabulary game for Thai learners.",
          "For each target word, return:",
          "1. partOfSpeech: concise lowercase part of speech (e.g., noun, verb, adjective, adverb, preposition, conjunction, pronoun).",
          "2. english: a clear, concise 1-sentence English definition (10-22 words). NEVER include the target word itself or obvious inflections of it in the English definition.",
          "3. thai: a clear, natural 1-sentence Thai EXPLANATORY definition (คำอธิบายความหมาย ไม่ใช่คำแปลตรงตัว). Do NOT simply copy the official Thai translation verbatim and do NOT write the English target word inside the Thai definition.",
          "Always return every requested word in the JSON array using the exact spelling of 'word'.",
        ].join(" "),
        input: `Write definitions for these vocabulary words:\n${listText}`,
        generation_config: { thinking_level: "minimal" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "array",
            items: {
              type: "object",
              properties: {
                word: { type: "string" },
                partOfSpeech: { type: "string" },
                english: { type: "string" },
                thai: { type: "string" },
              },
              required: ["word", "partOfSpeech", "english", "thai"],
            },
          },
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        throw new Error("Empty definition response from Gemini.");
      }

      const parsed = JSON.parse(rawJson) as WordDefinitionResult[];
      if (!Array.isArray(parsed)) {
        throw new Error("Unexpected JSON structure from Gemini.");
      }

      for (const entry of parsed) {
        if (entry?.word && entry?.english && entry?.thai) {
          const normalized: WordDefinitionResult = {
            word: entry.word.trim(),
            partOfSpeech: (entry.partOfSpeech || "word").trim().toLowerCase(),
            english: entry.english.trim(),
            thai: entry.thai.trim(),
          };
          definitionCache.set(normalized.word.toLowerCase(), normalized);
          results[normalized.word.toLowerCase()] = normalized;
        }
      }
    }

    res.json({ definitions: results });
  } catch (err) {
    const { status, message } = sanitizeErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

/**
 * Generates a custom editorial vector illustration (SVG) for a solved word.
 * Uses free-tier gemini-helium and returns a safe base64 data:image/svg+xml URL
 * rendered inside an <img> tag on the client.
 */
app.post("/api/illustration", async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      word?: unknown;
      thai?: unknown;
      englishDefinition?: unknown;
    };
    const word = typeof body?.word === "string" ? body.word.trim() : "";
    const thai = typeof body?.thai === "string" ? body.thai.trim() : "";
    const englishDefinition =
      typeof body?.englishDefinition === "string" ? body.englishDefinition.trim() : "";

    if (!word || word.length > 40) {
      res.status(400).json({ error: "A valid 'word' is required." });
      return;
    }

    const cacheKey = word.toLowerCase();
    const cachedUrl = illustrationCache.get(cacheKey);
    if (cachedUrl) {
      res.json({ svgDataUrl: cachedUrl });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: "GEMINI_API_KEY is not configured. Please check Settings > Secrets.",
      });
      return;
    }

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      system_instruction: [
        "You are an editorial mid-century geometric illustrator creating a clean, tasteful vector illustration for a vocabulary dictionary card.",
        "Output ONLY raw valid SVG markup starting with <svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 480 320\"> and ending with </svg>. No markdown fences, no commentary.",
        "Visual style:",
        "- Full-bleed calm pale slate backdrop (#F2F4F8) with subtle geometric framing, layered flat vector shapes, crisp organic curves, and refined depth using linearGradient/radialGradient inside <defs>.",
        "- Cohesive scholarly palette: Oxford cobalt (#1E40AF, #3B82F6), deep slate (#0F172A, #334155, #64748B), botanical green (#15803D, #4ADE80), warm amber/ochre (#D97706, #F59E0B), soft crimson (#B91C1C), and warm paper cream (#FAF8F5).",
        "- Build a recognizable, charming visual metaphor or scene representing the meaning of the English word with 18 to 45 carefully composed SVG primitives (paths, circles, rects, ellipses, polygons).",
        "- Strictly NO <text> elements, NO letters, NO words, NO numbers, NO watermarks inside the illustration.",
        "- Strictly NO <script>, <foreignObject>, external links, or event handlers.",
      ].join("\n"),
      input: `Illustrate the vocabulary word "${word}" (meaning: "${englishDefinition || thai}"). Compose a centered, well-balanced editorial scene filling viewBox 0 0 480 320.`,
      generation_config: { thinking_level: "low" },
      store: false,
    });

    const svg = extractSvg(interaction.output_text || "");
    if (!svg) {
      throw new Error("Could not produce a valid SVG illustration for this word.");
    }

    const svgDataUrl = `data:image/svg+xml;base64,${Buffer.from(svg, "utf-8").toString("base64")}`;
    illustrationCache.set(cacheKey, svgDataUrl);
    res.json({ svgDataUrl });
  } catch (err) {
    const { status, message } = sanitizeErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    } else {
      app.get("*", (_req, res) => {
        res.status(503).send("Build artifacts not found. Run npm run build first.");
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`The Gemini Word Challenge server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
