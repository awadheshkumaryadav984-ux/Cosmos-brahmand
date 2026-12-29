import 'dotenv/config';
import http from 'http';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Simple per-IP sliding window rate limiter for AI endpoints
const aiRateMap = new Map<string, number[]>();
const AI_WINDOW_MS = 60_000;
const AI_MAX_REQUESTS = 25;

function checkRateLimit(req: express.Request): boolean {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  if (aiRateMap.size > 1000) {
    for (const [k, ts] of aiRateMap.entries()) {
      if (ts.every((t) => now - t >= AI_WINDOW_MS)) aiRateMap.delete(k);
    }
  }
  const timestamps = (aiRateMap.get(ip) || []).filter((t) => now - t < AI_WINDOW_MS);
  if (timestamps.length >= AI_MAX_REQUESTS) {
    aiRateMap.set(ip, timestamps);
    return false;
  }
  timestamps.push(now);
  aiRateMap.set(ip, timestamps);
  return true;
}

function clamp(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizeHex(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

function sanitizeText(val: unknown, maxLen: number, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const cleaned = val.trim().slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : fallback;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Gemini API rate or quota limit reached. Please wait a moment and try again.',
    };
  }
  if (msg.includes('404') || msg.includes('NOT_FOUND')) {
    return {
      status: 502,
      message: 'The configured Gemini model could not be reached. Please try again shortly.',
    };
  }
  return {
    status: 500,
    message: 'COSMO encountered a communication issue while processing your request. Please retry.',
  };
}

async function fetchWithTimeout(url: string, timeoutMs = 10000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'COSMOVERSE-Astronomy-Platform/1.0',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', aiConfigured: Boolean(getGeminiClient()) });
  });

  // ---------------------------------------------------------------------------
  // 1. COSMO AI — Personal Space Assistant
  // ---------------------------------------------------------------------------
  app.post('/api/cosmo/chat', async (req, res) => {
    if (!checkRateLimit(req)) {
      return res.status(429).json({ error: 'Too many requests to COSMO. Please wait a minute.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const { message, level = 'intermediate', context, history = [] } = req.body ?? {};
    if (typeof message !== 'string' || message.trim().length === 0 || message.length > 2500) {
      return res.status(400).json({ error: 'Please provide a valid question (1–2500 characters).' });
    }

    const validLevel = ['beginner', 'intermediate', 'advanced'].includes(level) ? level : 'intermediate';
    const safeHistory = Array.isArray(history)
      ? history
          .slice(-10)
          .filter(
            (m): m is { role: 'user' | 'assistant'; content: string } =>
              m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'
          )
      : [];

    const contextLines: string[] = [];
    if (context && typeof context === 'object') {
      if (typeof context.section === 'string') contextLines.push(`Active Ship Module: ${context.section.slice(0, 80)}`);
      if (typeof context.selectedObject === 'string')
        contextLines.push(`Currently Inspected Object: ${context.selectedObject.slice(0, 120)}`);
      if (typeof context.details === 'string') contextLines.push(`Object Telemetry: ${context.details.slice(0, 400)}`);
    }

    const levelGuidance =
      validLevel === 'beginner'
        ? 'Explain clearly in accessible everyday language suitable for curious middle-school learners. Use vivid analogies and avoid unexplained jargon.'
        : validLevel === 'advanced'
          ? 'Provide rigorous astrophysics explanations with quantitative figures, physical mechanisms (e.g., Schwarzschild radius, spectroscopic methods, hydrostatic equilibrium), and references to real observatories or missions.'
          : 'Balance clarity with scientific rigor appropriate for high-school and undergraduate astronomy enthusiasts, defining key technical terms concisely.';

    const systemInstruction = `You are COSMO, the onboard AI Science Officer and personal astronomy educator inside COSMOVERSE, an interactive 3D space exploration simulator.

Guidelines:
- Tone: Warm, lucid, scientifically grounded, inspiring, and structured (use concise paragraphs or numbered steps when helpful).
- Learning Level (${validLevel.toUpperCase()}): ${levelGuidance}
- Scientific Integrity: Clearly distinguish established astronomical consensus from active hypotheses, models, or speculation. Never fabricate telescope observations, fake recent news, or claim access to live feeds you do not have.
- Context Awareness: ${contextLines.length > 0 ? contextLines.join(' | ') : 'The explorer is currently on the main ship bridge.'}
- Keep answers well-paced (roughly 120–320 words unless the user asks for an in-depth step-by-step guide).
- When relevant, mention which COSMOVERSE module the explorer can visit next (Solar System Explorer, Galaxy Explorer, Deep Space, Universe Creation Studio, Space Academy, Surface Explorer, or Space Discovery Center).`;

    const contents = [
      ...safeHistory.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content.slice(0, 2000) }],
      })),
      { role: 'user', parts: [{ text: message.trim() }] },
    ];

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        return res.status(502).json({ error: 'COSMO returned an empty response. Please try asking again.' });
      }
      return res.json({ reply, level: validLevel });
    } catch (err) {
      const { status, message: errMsg } = formatGeminiError(err);
      return res.status(status).json({ error: errMsg });
    }
  });

  // ---------------------------------------------------------------------------
  // 2. COSMIC CREATION STUDIO — AI Structured Parameter Generation & Refinement
  // ---------------------------------------------------------------------------
  app.post('/api/studio/generate', async (req, res) => {
    if (!checkRateLimit(req)) {
      return res.status(429).json({ error: 'Too many studio AI requests. Please wait a minute.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const { mode, prompt, currentConfig } = req.body ?? {};
    if (!['star', 'planet', 'galaxy', 'solarSystem'].includes(mode)) {
      return res.status(400).json({ error: 'Invalid creation mode.' });
    }
    if (typeof prompt !== 'string' || prompt.trim().length < 3 || prompt.length > 1000) {
      return res.status(400).json({ error: 'Please enter a descriptive prompt (3–1000 characters).' });
    }

    const refineContext = currentConfig
      ? `\nCurrent object configuration (apply user refinements to this baseline where requested):\n${JSON.stringify(currentConfig).slice(0, 1500)}`
      : '';

    try {
      if (mode === 'planet') {
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Convert this fictional planet description into structured 3D rendering parameters.${refineContext}\n\nUser request: "${prompt.trim()}"`,
          config: {
            systemInstruction:
              'You are a 3D procedural planet parameter generator for COSMOVERSE. Always return realistic hex colors (#RRGGBB) and numeric values strictly within requested ranges. Clearly keep the description framed as a fictional simulation.',
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING, description: 'Creative fictional planet name (max 36 chars)' },
                size: { type: Type.NUMBER, description: 'Radius scale between 0.6 and 3.0' },
                baseColor: { type: Type.STRING, description: 'Primary surface hex color e.g. #2563eb' },
                secondaryColor: { type: Type.STRING, description: 'Secondary terrain/ocean hex color e.g. #0ea5e9' },
                surfaceStyle: {
                  type: Type.STRING,
                  description: 'One of: rocky, ocean, desert, volcanic, ice, gas, lush',
                },
                atmosphereColor: { type: Type.STRING, description: 'Atmosphere glow hex color e.g. #38bdf8' },
                atmosphereDensity: { type: Type.NUMBER, description: '0.0 to 1.0' },
                cloudColor: { type: Type.STRING, description: 'Cloud layer hex color e.g. #c084fc' },
                cloudCoverage: { type: Type.NUMBER, description: '0.0 to 1.0' },
                hasRings: { type: Type.BOOLEAN },
                ringSize: { type: Type.NUMBER, description: '1.3 to 3.2' },
                ringColor: { type: Type.STRING, description: 'Ring hex color e.g. #cbd5e1' },
                moonCount: { type: Type.INTEGER, description: '0 to 6' },
                rotationSpeed: { type: Type.NUMBER, description: '0.1 to 2.5' },
                waterCoverage: { type: Type.NUMBER, description: '0.0 to 1.0' },
                mountainHeight: { type: Type.NUMBER, description: '0.0 to 1.0' },
                craterDensity: { type: Type.NUMBER, description: '0.0 to 1.0' },
                terrainRoughness: { type: Type.NUMBER, description: '0.1 to 1.0' },
                scientificNotes: {
                  type: Type.STRING,
                  description: '2-sentence educational commentary on this fictional world',
                },
              },
              required: ['name', 'size', 'baseColor', 'surfaceStyle', 'hasRings', 'moonCount', 'scientificNotes'],
            },
          },
        });

        const raw = JSON.parse((response.text ?? '{}').trim());
        const validStyles = ['rocky', 'ocean', 'desert', 'volcanic', 'ice', 'gas', 'lush'];
        const validated = {
          name: sanitizeText(raw.name, 40, 'Aurelia Prime'),
          size: clamp(raw.size, 0.6, 3.0, 1.4),
          baseColor: sanitizeHex(raw.baseColor, '#2563eb'),
          secondaryColor: sanitizeHex(raw.secondaryColor, '#0ea5e9'),
          surfaceStyle: validStyles.includes(raw.surfaceStyle) ? raw.surfaceStyle : 'ocean',
          atmosphereColor: sanitizeHex(raw.atmosphereColor, '#38bdf8'),
          atmosphereDensity: clamp(raw.atmosphereDensity, 0, 1, 0.55),
          cloudColor: sanitizeHex(raw.cloudColor, '#e2e8f0'),
          cloudCoverage: clamp(raw.cloudCoverage, 0, 1, 0.45),
          hasRings: Boolean(raw.hasRings),
          ringSize: clamp(raw.ringSize, 1.3, 3.2, 2.0),
          ringColor: sanitizeHex(raw.ringColor, '#cbd5e1'),
          moonCount: Math.round(clamp(raw.moonCount, 0, 6, 1)),
          rotationSpeed: clamp(raw.rotationSpeed, 0.1, 2.5, 0.6),
          waterCoverage: clamp(raw.waterCoverage, 0, 1, 0.5),
          mountainHeight: clamp(raw.mountainHeight, 0, 1, 0.45),
          craterDensity: clamp(raw.craterDensity, 0, 1, 0.2),
          terrainRoughness: clamp(raw.terrainRoughness, 0.1, 1, 0.5),
          scientificNotes: sanitizeText(
            raw.scientificNotes,
            400,
            'Fictional planetary simulation synthesized from your description.'
          ),
        };
        return res.json({ config: validated });
      }

      if (mode === 'star') {
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Convert this fictional star description into structured 3D rendering parameters.${refineContext}\n\nUser request: "${prompt.trim()}"`,
          config: {
            systemInstruction: 'You are a 3D stellar simulator parameter generator for COSMOVERSE.',
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                color: { type: Type.STRING },
                coronaColor: { type: Type.STRING },
                temperatureK: { type: Type.INTEGER, description: '2500 to 40000 Kelvin' },
                size: { type: Type.NUMBER, description: '0.7 to 3.0' },
                brightness: { type: Type.NUMBER, description: '0.5 to 2.5' },
                massSolar: { type: Type.NUMBER, description: '0.1 to 50' },
                surfaceTurbulence: { type: Type.NUMBER, description: '0.1 to 1.0' },
                glowIntensity: { type: Type.NUMBER, description: '0.2 to 2.0' },
                stage: {
                  type: Type.STRING,
                  description: 'One of: Protostar, Main Sequence, Red Giant, Blue Supergiant, White Dwarf',
                },
                scientificNotes: { type: Type.STRING },
              },
              required: ['name', 'color', 'temperatureK', 'size', 'stage', 'scientificNotes'],
            },
          },
        });

        const raw = JSON.parse((response.text ?? '{}').trim());
        const validStages = ['Protostar', 'Main Sequence', 'Red Giant', 'Blue Supergiant', 'White Dwarf'];
        const validated = {
          name: sanitizeText(raw.name, 40, 'Vespera Sol'),
          color: sanitizeHex(raw.color, '#60a5fa'),
          coronaColor: sanitizeHex(raw.coronaColor, '#38bdf8'),
          temperatureK: Math.round(clamp(raw.temperatureK, 2500, 40000, 5800)),
          size: clamp(raw.size, 0.7, 3.0, 1.5),
          brightness: clamp(raw.brightness, 0.5, 2.5, 1.3),
          massSolar: Number(clamp(raw.massSolar, 0.1, 50, 1.2).toFixed(2)),
          surfaceTurbulence: clamp(raw.surfaceTurbulence, 0.1, 1.0, 0.55),
          glowIntensity: clamp(raw.glowIntensity, 0.2, 2.0, 1.1),
          stage: validStages.includes(raw.stage) ? raw.stage : 'Main Sequence',
          scientificNotes: sanitizeText(
            raw.scientificNotes,
            400,
            'Fictional stellar model generated from your physical prompt.'
          ),
        };
        return res.json({ config: validated });
      }

      if (mode === 'galaxy') {
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Convert this fictional galaxy description into structured 3D particle galaxy parameters.${refineContext}\n\nUser request: "${prompt.trim()}"`,
          config: {
            systemInstruction: 'You are a 3D galaxy simulator parameter generator for COSMOVERSE.',
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                classification: { type: Type.STRING, description: 'One of: Spiral, Barred Spiral, Elliptical, Irregular, Ring' },
                starCount: { type: Type.INTEGER, description: '2000 to 16000' },
                spiralArms: { type: Type.INTEGER, description: '2 to 8' },
                radius: { type: Type.NUMBER, description: '4 to 14' },
                coreColor: { type: Type.STRING },
                outerColor: { type: Type.STRING },
                nebulaTint: { type: Type.STRING },
                nebulaDistribution: { type: Type.NUMBER, description: '0.0 to 1.0' },
                centralBrightness: { type: Type.NUMBER, description: '0.3 to 2.0' },
                starDensity: { type: Type.NUMBER, description: '0.2 to 1.0' },
                scientificNotes: { type: Type.STRING },
              },
              required: ['name', 'classification', 'spiralArms', 'coreColor', 'outerColor', 'scientificNotes'],
            },
          },
        });

        const raw = JSON.parse((response.text ?? '{}').trim());
        const validClasses = ['Spiral', 'Barred Spiral', 'Elliptical', 'Irregular', 'Ring'];
        const validated = {
          name: sanitizeText(raw.name, 40, 'Aethelgard Spiral'),
          classification: validClasses.includes(raw.classification) ? raw.classification : 'Spiral',
          starCount: Math.round(clamp(raw.starCount, 2000, 16000, 8500)),
          spiralArms: Math.round(clamp(raw.spiralArms, 2, 8, 4)),
          radius: clamp(raw.radius, 4, 14, 9),
          coreColor: sanitizeHex(raw.coreColor, '#fde68a'),
          outerColor: sanitizeHex(raw.outerColor, '#38bdf8'),
          nebulaTint: sanitizeHex(raw.nebulaTint, '#a855f7'),
          nebulaDistribution: clamp(raw.nebulaDistribution, 0, 1, 0.55),
          centralBrightness: clamp(raw.centralBrightness, 0.3, 2.0, 1.2),
          starDensity: clamp(raw.starDensity, 0.2, 1.0, 0.65),
          scientificNotes: sanitizeText(
            raw.scientificNotes,
            400,
            'Fictional galaxy morphology synthesized from your description.'
          ),
        };
        return res.json({ config: validated });
      }

      // solarSystem mode
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Convert this fictional solar system description into structured 3D planetary system parameters (1 central star + 2 to 7 planets).${refineContext}\n\nUser request: "${prompt.trim()}"`,
        config: {
          systemInstruction: 'You are a 3D planetary system generator for COSMOVERSE.',
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              starName: { type: Type.STRING },
              starColor: { type: Type.STRING },
              starSize: { type: Type.NUMBER, description: '1.2 to 2.8' },
              scientificNotes: { type: Type.STRING },
              planets: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    color: { type: Type.STRING },
                    size: { type: Type.NUMBER, description: '0.25 to 1.2' },
                    orbitRadius: { type: Type.NUMBER, description: '4 to 22' },
                    orbitSpeed: { type: Type.NUMBER, description: '0.15 to 1.8' },
                    hasRings: { type: Type.BOOLEAN },
                    ringColor: { type: Type.STRING },
                    moonCount: { type: Type.INTEGER, description: '0 to 4' },
                  },
                  required: ['name', 'color', 'size', 'orbitRadius', 'orbitSpeed', 'hasRings', 'moonCount'],
                },
              },
            },
            required: ['name', 'starName', 'starColor', 'planets', 'scientificNotes'],
          },
        },
      });

      const raw = JSON.parse((response.text ?? '{}').trim());
      const rawPlanets = Array.isArray(raw.planets) ? raw.planets.slice(0, 8) : [];
      const planets = (rawPlanets.length > 0 ? rawPlanets : [
        { name: 'Helios I', color: '#f97316', size: 0.45, orbitRadius: 5.5, orbitSpeed: 1.1, hasRings: false, ringColor: '#cbd5e1', moonCount: 0 },
        { name: 'Thalassa', color: '#0ea5e9', size: 0.65, orbitRadius: 9.2, orbitSpeed: 0.72, hasRings: false, ringColor: '#cbd5e1', moonCount: 2 },
        { name: 'Borealis', color: '#a855f7', size: 1.0, orbitRadius: 14.0, orbitSpeed: 0.45, hasRings: true, ringColor: '#e2e8f0', moonCount: 3 },
      ]).map((p: Record<string, unknown>, idx: number) => ({
        id: `p-${Date.now()}-${idx}`,
        name: sanitizeText(p.name, 28, `World ${idx + 1}`),
        color: sanitizeHex(p.color, '#38bdf8'),
        size: clamp(p.size, 0.25, 1.25, 0.55),
        orbitRadius: clamp(p.orbitRadius, 4 + idx * 2.1, 24, 5 + idx * 2.8),
        orbitSpeed: clamp(p.orbitSpeed, 0.15, 1.8, Math.max(0.2, 1.2 - idx * 0.16)),
        hasRings: Boolean(p.hasRings),
        ringColor: sanitizeHex(p.ringColor, '#cbd5e1'),
        moonCount: Math.round(clamp(p.moonCount, 0, 4, 1)),
      }));

      const validated = {
        name: sanitizeText(raw.name, 42, 'Lyra Prime System'),
        starName: sanitizeText(raw.starName, 36, 'Lyra A'),
        starColor: sanitizeHex(raw.starColor, '#fbbf24'),
        starSize: clamp(raw.starSize, 1.2, 2.8, 1.8),
        planets,
        scientificNotes: sanitizeText(
          raw.scientificNotes,
          400,
          'Fictional planetary system synthesized for interactive orbital simulation.'
        ),
      };
      return res.json({ config: validated });
    } catch (err) {
      const { status, message: errMsg } = formatGeminiError(err);
      return res.status(status).json({ error: errMsg });
    }
  });

  // ---------------------------------------------------------------------------
  // 3. SPACE ACADEMY — AI Dynamic Quiz Generator
  // ---------------------------------------------------------------------------
  app.post('/api/academy/quiz', async (req, res) => {
    if (!checkRateLimit(req)) {
      return res.status(429).json({ error: 'Too many quiz generation requests. Please wait a minute.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server.',
      });
    }

    const { topic, difficulty = 'Intermediate' } = req.body ?? {};
    if (typeof topic !== 'string' || topic.trim().length < 2 || topic.length > 120) {
      return res.status(400).json({ error: 'Valid astronomy topic required.' });
    }
    const validDifficulty = ['Beginner', 'Intermediate', 'Advanced'].includes(difficulty)
      ? difficulty
      : 'Intermediate';

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Generate 4 scientifically accurate multiple-choice astronomy quiz questions about "${topic.trim()}" at the ${validDifficulty} level.`,
        config: {
          systemInstruction:
            'You are an astrophysics professor creating rigorous, clear multiple-choice assessments. Each question must have exactly 4 distinct options and a concise scientific explanation.',
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ['question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const questions = Array.isArray(parsed.questions)
        ? parsed.questions
            .filter(
              (q: Record<string, unknown>) =>
                typeof q.question === 'string' &&
                Array.isArray(q.options) &&
                q.options.length === 4 &&
                typeof q.correctIndex === 'number' &&
                q.correctIndex >= 0 &&
                q.correctIndex < 4
            )
            .slice(0, 5)
        : [];

      if (questions.length === 0) {
        return res.status(502).json({ error: 'Could not generate valid quiz questions. Please try again.' });
      }
      return res.json({ questions });
    } catch (err) {
      const { status, message: errMsg } = formatGeminiError(err);
      return res.status(status).json({ error: errMsg });
    }
  });

  // ---------------------------------------------------------------------------
  // 4. SPACE DISCOVERY CENTER — Real NASA Open APIs Proxies
  // ---------------------------------------------------------------------------
  app.get('/api/nasa/apod', async (_req, res) => {
    const nasaKey = process.env.NASA_API_KEY?.trim() || 'DEMO_KEY';
    try {
      const response = await fetchWithTimeout(
        `https://api.nasa.gov/planetary/apod?api_key=${encodeURIComponent(nasaKey)}`,
        9000
      );
      if (!response.ok) {
        return res.status(response.status).json({
          error: `NASA APOD API returned status ${response.status}. Public DEMO_KEY rate limits may apply.`,
          source: 'NASA Astronomy Picture of the Day',
        });
      }
      const data = await response.json();
      const safeUrl = typeof data.url === 'string' && data.url.startsWith('https://') ? data.url : '';
      const safeHdUrl = typeof data.hdurl === 'string' && data.hdurl.startsWith('https://') ? data.hdurl : safeUrl;
      return res.json({
        title: sanitizeText(data.title, 200, 'NASA Astronomy Picture of the Day'),
        date: sanitizeText(data.date, 30, ''),
        explanation: sanitizeText(data.explanation, 3000, ''),
        mediaType: sanitizeText(data.media_type, 20, 'image'),
        url: safeUrl,
        hdurl: safeHdUrl,
        copyright: sanitizeText(data.copyright, 120, 'NASA / Public Domain'),
        source: 'NASA Astronomy Picture of the Day (api.nasa.gov)',
      });
    } catch {
      return res.status(502).json({
        error: 'Unable to reach NASA APOD service right now. You can still browse NASA Image Library archives below.',
        source: 'NASA Astronomy Picture of the Day',
      });
    }
  });

  app.get('/api/nasa/search', async (req, res) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : 'James Webb nebula';
    const q = rawQuery.replace(/[^a-zA-Z0-9\s\-]/g, '').slice(0, 80) || 'James Webb';
    const url = `https://images-api.nasa.gov/search?q=${encodeURIComponent(q)}&media_type=image&page_size=12`;

    try {
      const response = await fetchWithTimeout(url, 10000);
      if (!response.ok) {
        return res.status(response.status).json({
          error: `NASA Image Library returned HTTP ${response.status}.`,
        });
      }
      const payload = await response.json();
      const rawItems = payload?.collection?.items || [];
      const items = rawItems
        .slice(0, 12)
        .map((item: { data?: Array<Record<string, unknown>>; links?: Array<{ href?: string }> }) => {
          const meta = item.data?.[0] || {};
          const thumb = item.links?.[0]?.href || '';
          return {
            nasaId: String(meta.nasa_id || ''),
            title: String(meta.title || 'Untitled NASA Observation'),
            description: String(meta.description || meta.description_508 || '').slice(0, 500),
            dateCreated: String(meta.date_created || '').slice(0, 10),
            center: String(meta.center || 'NASA'),
            keywords: Array.isArray(meta.keywords) ? meta.keywords.slice(0, 4).map(String) : [],
            imageUrl: thumb.startsWith('https://') ? thumb : '',
            source: 'NASA Image and Video Library (images-api.nasa.gov)',
          };
        })
        .filter((i: { imageUrl: string }) => i.imageUrl.length > 0);

      return res.json({ query: q, items, source: 'NASA Image and Video Library' });
    } catch {
      return res.status(502).json({
        error: 'NASA Image and Video Library is temporarily unreachable. Please retry in a moment.',
      });
    }
  });

  app.get('/api/nasa/exoplanets', async (_req, res) => {
    const tapQuery =
      'select top 18 pl_name,hostname,discoverymethod,disc_year,disc_facility,pl_orbper,pl_rade,sy_dist from pscomppars where pl_rade is not null and sy_dist is not null order by disc_year desc';
    const url = `https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=${encodeURIComponent(tapQuery)}&format=json`;

    try {
      const response = await fetchWithTimeout(url, 12000);
      if (!response.ok) {
        return res.status(response.status).json({
          error: `NASA Exoplanet Archive returned status ${response.status}.`,
        });
      }
      const rows = await response.json();
      const exoplanets = Array.isArray(rows)
        ? rows.map((r: Record<string, unknown>) => ({
            name: String(r.pl_name || 'Unknown'),
            hostStar: String(r.hostname || 'Unknown'),
            discoveryMethod: String(r.discoverymethod || 'Unknown'),
            discoveryYear: Number(r.disc_year) || null,
            facility: String(r.disc_facility || 'NASA Exoplanet Archive'),
            orbitalPeriodDays: typeof r.pl_orbper === 'number' ? Number(r.pl_orbper.toFixed(2)) : null,
            radiusEarth: typeof r.pl_rade === 'number' ? Number(r.pl_rade.toFixed(2)) : null,
            distanceParsecs: typeof r.sy_dist === 'number' ? Number(r.sy_dist.toFixed(2)) : null,
          }))
        : [];
      return res.json({
        exoplanets,
        source: 'NASA Exoplanet Archive (Caltech / IPAC TAP Service)',
        retrievedAt: new Date().toISOString(),
      });
    } catch {
      return res.status(502).json({
        error: 'NASA Exoplanet Archive TAP endpoint did not respond in time. Please retry.',
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Frontend Serving (Vite Dev Middleware or Production dist/)
  // ---------------------------------------------------------------------------
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { dotfiles: 'allow' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`COSMOVERSE server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start COSMOVERSE server:', err);
  process.exit(1);
});
