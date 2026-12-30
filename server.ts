import 'dotenv/config';
import fs from 'fs';
import http from 'http';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { apiCache } from './server/cache';
import {
  clearSessionCookie,
  createSessionToken,
  createUser,
  findUserByEmail,
  getAuthenticatedUser,
  getStoreStats,
  listCommunityCreations,
  publishCommunityCreation,
  saveUserProfile,
  setSessionCookie,
  toggleCommunityLike,
  toPublicUser,
  verifyPassword,
} from './server/store';
import {
  clamp,
  createRateLimiter,
  fetchWithTimeout,
  formatGeminiError,
  inferCosmoActions,
  isValidEmail,
  sanitizeHex,
  sanitizeText,
  securityHeadersMiddleware,
} from './server/helpers';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';
const COSMO_MODEL = 'gemini-3.5-flash-lite';
const SERVER_START_TIME = Date.now();

const checkAiRateLimit = createRateLimiter('ai', 60_000, 30);
const checkAuthRateLimit = createRateLimiter('auth', 60_000, 20);
const checkGalleryRateLimit = createRateLimiter('gallery', 60_000, 30);

let cachedGeminiClient: GoogleGenAI | null = null;
let cachedGeminiKey = '';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  if (cachedGeminiClient && cachedGeminiKey === apiKey) {
    return cachedGeminiClient;
  }
  cachedGeminiKey = apiKey;
  cachedGeminiClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return cachedGeminiClient;
}

const GLOBAL_AGENCY_DIGEST = `Global Space Agencies Knowledge Base (always answer with balanced international perspective across agencies):
- ISRO (India, 1969): Chandrayaan-1 (2008, lunar water/hydroxyl with M3), Mangalyaan/MOM (2014, debut Mars orbit ~$74M), AstroSat (2015), Chandrayaan-3 (Aug 2023, first landing near lunar south pole 69.37°S; Vikram & Pragyan detected sulfur & topsoil temp drops), Aditya-L1 (2024, Sun-Earth L1 halo orbit), XPoSat (X-ray polarimetry); rockets PSLV, GSLV Mk II, LVM3, SSLV. Upcoming: Gaganyaan crewed LEO, NISAR (NASA-ISRO), Chandrayaan-4 sample return, Shukrayaan-1 Venus orbiter, Bharatiya Antariksh Station.
- Roscosmos (Russia / Soviet heritage): Sputnik 1 (1957), Yuri Gagarin/Vostok 1 (1961), Luna 9 soft landing & Luna 16/20/24 robotic sample returns, Venera 7–14 (only Venus surface panoramas & audio, surviving ~90 bar / 465°C), Mir station (Valeri Polyakov 437-day record), Soyuz/Progress/Proton-M/Angara-A5, ISS modules Zvezda & Nauka, Spektr-RG X-ray sky survey. Upcoming: Luna-26/27, Russian Orbital Station (ROS), Venera-D concept.
- ESA (Europe, 1975): Huygens landing on Titan (2005), Rosetta/Philae first comet landing (67P, 2014), Gaia (~1.8B Milky Way star 3D map), Euclid (dark matter/energy), Juice (Jupiter icy moons), Solar Orbiter, Mars Express, BepiColombo (w/ JAXA), Ariane 6 & Vega-C, Orion Service Module. Upcoming: Hera, PLATO, Ariel, LISA.
- CNSA (China, 1993): Chang'e-4 first lunar far-side landing (2019, Queqiao relay), Chang'e-5 youngest lunar basalts (~2B yrs, 2020), Tianwen-1/Zhurong Mars rover (2021), Tiangong permanent space station (2022), Chang'e-6 FIRST lunar far-side sample return (~1.935 kg, 2024), Long March 5/2F/7/9. Upcoming: Tianwen-2 asteroid sample return, Chang'e-7/8, Tianwen-3.
- JAXA (Japan, 2003): Hayabusa (Itokawa samples, 2010), Akatsuki (Venus super-rotation waves), Hayabusa2 (Ryugu amino acids & water, 2020), XRISM X-ray observatory, SLIM "Moon Sniper" (~55m pinpoint landing, Jan 2024), Kibo ISS module, H3 rocket. Upcoming: MMX Martian moons sample return, LUPEX (w/ ISRO).
- NASA (USA, 1958): Apollo (1969–72, 382 kg lunar rocks), Voyager 1 & 2 (interstellar space), Hubble, JWST (early galaxies & exoplanet spectra), Perseverance & Ingenuity (72 Mars flights, MOXIE O2), Parker Solar Probe, DART (33-min Dimorphos orbit shift, 2022), Europa Clipper, Artemis.
- CSA (Canada): Canadarm2, Dextre, RADARSAT, JWST NIRISS/FGS sensors, Canadarm3 & Artemis II crew.
- MBRSC (UAE): Hope Mars Probe (EMM, full-day Martian weather + Deimos ~100 km flyby 2023), Emirates Asteroid Belt mission.
- KASA / KARI (South Korea): Danuri (KPLO) lunar orbiter w/ ShadowCam, Nuri (KSLV-II) domestic launcher.
- Commercial Pioneers: SpaceX (Falcon 9/Heavy reuse, Crew Dragon, Starship/Super Heavy catch), Rocket Lab (Electron, Venus Life Finder), Blue Origin (New Glenn).`;

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(securityHeadersMiddleware);
  app.use(express.json({ limit: '2mb' }));

  // ---------------------------------------------------------------------------
  // 0. Health & Telemetry Diagnostics
  // ---------------------------------------------------------------------------
  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      status: 'ok',
      version: '2.0.0',
      uptimeSec: Math.round((Date.now() - SERVER_START_TIME) / 1000),
      aiConfigured: Boolean(getGeminiClient()),
      nasaKeyConfigured: Boolean(process.env.NASA_API_KEY?.trim()),
      cache: apiCache.getStats(),
      store: getStoreStats(),
      capabilities: {
        streamingChat: true,
        grounding: true,
        actionSuggestions: true,
        missionAnalysis: true,
        flashcards: true,
        cloudSync: true,
        communityGallery: true,
        liveIssTelemetry: true,
        nearEarthAsteroids: true,
      },
    });
  });

  // ---------------------------------------------------------------------------
  // 1. COSMO AI — Streaming Science Officer + Grounding + In-App Action Chips
  // ---------------------------------------------------------------------------
  app.post('/api/cosmo/chat', async (req, res) => {
    if (!checkAiRateLimit(req)) {
      return res.status(429).json({ error: 'Too many requests to COSMO. Please wait a minute.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'COSMO AI service is not configured on the server right now. Set GEMINI_API_KEY in your environment.',
      });
    }

    const {
      message,
      level = 'intermediate',
      speedMode = 'instant',
      useGrounding = false,
      stream = false,
      context,
      history = [],
    } = req.body ?? {};

    if (typeof message !== 'string' || message.trim().length === 0 || message.length > 2500) {
      return res.status(400).json({ error: 'Please provide a valid question (1–2500 characters).' });
    }

    const validLevel = ['beginner', 'intermediate', 'advanced'].includes(level) ? level : 'intermediate';
    const validSpeedMode = speedMode === 'deep' ? 'deep' : 'instant';
    const thinkingLevel = validSpeedMode === 'deep' ? (validLevel === 'advanced' ? 'medium' : 'low') : 'minimal';
    const wantGrounding = Boolean(useGrounding);

    const safeHistory = Array.isArray(history)
      ? history
          .slice(-8)
          .filter(
            (m): m is { role: 'user' | 'assistant'; content: string } =>
              m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'
          )
      : [];

    const contextLines: string[] = [];
    if (context && typeof context === 'object') {
      if (typeof context.section === 'string') contextLines.push(`Active Module: ${context.section.slice(0, 80)}`);
      if (typeof context.selectedObject === 'string')
        contextLines.push(`Selected Object: ${context.selectedObject.slice(0, 120)}`);
      if (typeof context.details === 'string') contextLines.push(`Details: ${context.details.slice(0, 320)}`);
    }

    const levelGuidance =
      validLevel === 'beginner'
        ? 'Use clear, vivid everyday analogies suitable for curious students with minimal jargon.'
        : validLevel === 'advanced'
          ? 'Deliver rigorous astrophysics and aerospace engineering depth with exact figures, equations where useful, and observatory/agency mission references.'
          : 'Balance clarity with scientific accuracy suitable for high-school and university space enthusiasts.';

    const systemInstruction = `You are COSMO, the onboard AI Science Officer of COSMOVERSE — fast, intelligent, internationally knowledgeable, and scientifically rigorous.

Level (${validLevel.toUpperCase()}): ${levelGuidance}
Context: ${contextLines.length > 0 ? contextLines.join(' | ') : 'Command Bridge'}
${GLOBAL_AGENCY_DIGEST}

Response rules:
- Start immediately with the direct answer in the very first sentence (no filler greetings).
- Use concise structured formatting (**bold lead-ins**, short bullet points, crisp paragraphs, markdown tables when comparing 3+ missions/planets).
- Give fair credit to global space agencies (ISRO, Roscosmos, ESA, CNSA, JAXA, NASA, CSA, MBRSC, KASA/KARI, commercial launchers) whenever relevant.
- Distinguish verified science/history from hypotheses or upcoming mission concepts. Never fabricate live data or recent dates beyond established knowledge.
- Target ~90–240 words in Instant mode (or deeper if asked for full detail or in Deep mode).
- Suggest one relevant COSMOVERSE deck when helpful (Solar System Explorer, Galaxy Explorer, Deep Space, Universe Creation Studio, Space Academy, Surface Explorer, Mission Designer, or Space Discovery Center).`;

    const historyTranscript = safeHistory
      .map((m) => `${m.role === 'assistant' ? 'COSMO' : 'Explorer'}: ${m.content.slice(0, 1200)}`)
      .join('\n');

    const promptInput = historyTranscript
      ? `Conversation context:\n${historyTranscript}\n\nExplorer: ${message.trim()}`
      : message.trim();

    const startedAt = Date.now();

    if (stream === true) {
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      let closed = false;
      res.on('close', () => {
        if (!res.writableEnded) {
          closed = true;
        }
      });

      const writeEvent = (payload: Record<string, unknown>) => {
        if (!closed && !res.writableEnded) {
          res.write(`data: ${JSON.stringify(payload)}\n\n`);
        }
      };

      writeEvent({
        type: 'meta',
        model: COSMO_MODEL,
        level: validLevel,
        speedMode: validSpeedMode,
        grounded: wantGrounding,
      });

      try {
        let groundedUsed = wantGrounding;
        let accumulatedText = '';
        const sources: { title: string; url: string }[] = [];

        const runInteractionStream = async (withSearch: boolean) => {
          const payload: Record<string, unknown> = {
            model: COSMO_MODEL,
            input: promptInput,
            system_instruction: systemInstruction,
            generation_config: { thinking_level: thinkingLevel },
            stream: true,
            store: false,
          };
          if (withSearch) {
            payload.tools = [{ type: 'google_search' }];
          }
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          return ai.interactions.create(payload as any);
        };

        let aiStream;
        try {
          aiStream = await runInteractionStream(wantGrounding);
        } catch (err) {
          // Graceful fallback if grounding tool is unavailable on this API key/model
          if (wantGrounding) {
            groundedUsed = false;
            writeEvent({
              type: 'status',
              text: 'Live search grounding unavailable on current key — using onboard knowledge core.',
            });
            aiStream = await runInteractionStream(false);
          } else {
            throw err;
          }
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        for await (const event of aiStream as unknown as AsyncIterable<any>) {
          if (closed) break;
          if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
            accumulatedText += event.delta.text;
            writeEvent({ type: 'delta', text: event.delta.text });
          }
          // Extract grounding citations when emitted
          const groundingChunks =
            event?.grounding_metadata?.grounding_chunks ||
            event?.candidates?.[0]?.groundingMetadata?.groundingChunks ||
            [];
          if (Array.isArray(groundingChunks)) {
            for (const chunk of groundingChunks) {
              const web = chunk?.web;
              if (web?.uri && typeof web.uri === 'string' && web.uri.startsWith('https://')) {
                if (!sources.some((s) => s.url === web.uri) && sources.length < 5) {
                  sources.push({
                    title: sanitizeText(web.title, 80, web.uri),
                    url: web.uri,
                  });
                }
              }
            }
          }
        }

        if (!closed) {
          if (!accumulatedText.trim()) {
            writeEvent({ type: 'error', error: 'COSMO returned an empty response. Please try asking again.' });
          } else {
            const actions = inferCosmoActions(message.trim(), accumulatedText);
            if (actions.length > 0) {
              writeEvent({ type: 'actions', actions });
            }
            if (sources.length > 0) {
              writeEvent({ type: 'sources', sources });
            }
            writeEvent({
              type: 'done',
              level: validLevel,
              speedMode: validSpeedMode,
              grounded: groundedUsed,
              latencyMs: Date.now() - startedAt,
            });
          }
          res.end();
        }
      } catch (err) {
        if (!closed) {
          const { message: errMsg } = formatGeminiError(err);
          writeEvent({ type: 'error', error: errMsg });
          res.end();
        }
      }
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: COSMO_MODEL,
        input: promptInput,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: thinkingLevel },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        return res.status(502).json({ error: 'COSMO returned an empty response. Please try asking again.' });
      }
      return res.json({
        reply,
        level: validLevel,
        speedMode: validSpeedMode,
        latencyMs: Date.now() - startedAt,
        actions: inferCosmoActions(message.trim(), reply),
      });
    } catch (err) {
      const { status, message: errMsg } = formatGeminiError(err);
      return res.status(status).json({ error: errMsg });
    }
  });

  // ---------------------------------------------------------------------------
  // 2. COSMIC CREATION STUDIO — AI Structured Parameter Generation & Refinement
  // ---------------------------------------------------------------------------
  app.post('/api/studio/generate', async (req, res) => {
    if (!checkAiRateLimit(req)) {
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
                classification: {
                  type: Type.STRING,
                  description: 'One of: Spiral, Barred Spiral, Elliptical, Irregular, Ring',
                },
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
      const planets = (
        rawPlanets.length > 0
          ? rawPlanets
          : [
              { name: 'Helios I', color: '#f97316', size: 0.45, orbitRadius: 5.5, orbitSpeed: 1.1, hasRings: false, ringColor: '#cbd5e1', moonCount: 0 },
              { name: 'Thalassa', color: '#0ea5e9', size: 0.65, orbitRadius: 9.2, orbitSpeed: 0.72, hasRings: false, ringColor: '#cbd5e1', moonCount: 2 },
              { name: 'Borealis', color: '#a855f7', size: 1.0, orbitRadius: 14.0, orbitSpeed: 0.45, hasRings: true, ringColor: '#e2e8f0', moonCount: 3 },
            ]
      ).map((p: Record<string, unknown>, idx: number) => ({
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
  // 3. SPACE ACADEMY — AI Quiz Generator & AI Active-Recall Flashcards
  // ---------------------------------------------------------------------------
  app.post('/api/academy/quiz', async (req, res) => {
    if (!checkAiRateLimit(req)) {
      return res.status(429).json({ error: 'Too many quiz generation requests. Please wait a minute.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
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
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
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

  app.post('/api/academy/flashcards', async (req, res) => {
    if (!checkAiRateLimit(req)) {
      return res.status(429).json({ error: 'Too many flashcard requests. Please wait a minute.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
    }

    const { topic, difficulty = 'Intermediate' } = req.body ?? {};
    if (typeof topic !== 'string' || topic.trim().length < 2 || topic.length > 120) {
      return res.status(400).json({ error: 'Valid astronomy topic required.' });
    }

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Generate 5 concise active-recall study flashcards about "${topic.trim()}" at the ${sanitizeText(difficulty, 20, 'Intermediate')} level.`,
        config: {
          systemInstruction:
            'You are an astrophysics tutor writing crisp active-recall flashcards. Keep fronts to 1 short question/term and backs to 1–2 scientifically accurate sentences.',
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              cards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    front: { type: Type.STRING },
                    back: { type: Type.STRING },
                    tag: { type: Type.STRING },
                  },
                  required: ['front', 'back'],
                },
              },
            },
            required: ['cards'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const cards = Array.isArray(parsed.cards)
        ? parsed.cards
            .filter((c: Record<string, unknown>) => typeof c.front === 'string' && typeof c.back === 'string')
            .slice(0, 6)
            .map((c: Record<string, unknown>) => ({
              front: sanitizeText(c.front, 180, ''),
              back: sanitizeText(c.back, 360, ''),
              tag: sanitizeText(c.tag, 30, 'Concept'),
            }))
        : [];

      if (cards.length === 0) {
        return res.status(502).json({ error: 'Could not generate flashcards. Please try again.' });
      }
      return res.json({ cards });
    } catch (err) {
      const { status, message: errMsg } = formatGeminiError(err);
      return res.status(status).json({ error: errMsg });
    }
  });

  // ---------------------------------------------------------------------------
  // 4. MISSION DESIGNER — AI Spacecraft Engineering Review (Structured Output)
  // ---------------------------------------------------------------------------
  app.post('/api/mission/analyze', async (req, res) => {
    if (!checkAiRateLimit(req)) {
      return res.status(429).json({ error: 'Too many mission analysis requests. Please wait a minute.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
    }

    const { missionName, destination, objective, propulsion, powerSource, instruments, metrics } = req.body ?? {};
    if (typeof destination !== 'string' || typeof propulsion !== 'string') {
      return res.status(400).json({ error: 'Mission destination and propulsion are required.' });
    }

    const specSummary = JSON.stringify({
      missionName: sanitizeText(missionName, 60, 'Custom Probe'),
      destination: sanitizeText(destination, 80, 'Mars'),
      objective: sanitizeText(objective, 60, 'Orbital Survey'),
      propulsion: sanitizeText(propulsion, 60, 'Chemical'),
      powerSource: powerSource === 'rtg' ? 'RTG Nuclear Battery' : 'Solar Arrays',
      instruments: Array.isArray(instruments) ? instruments.slice(0, 6).map((x) => sanitizeText(x, 60, '')) : [],
      metrics: metrics && typeof metrics === 'object' ? metrics : {},
    });

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Evaluate this spacecraft mission design like a senior mission systems engineer from ISRO/ESA/NASA:\n${specSummary}`,
        config: {
          systemInstruction:
            'You are a pragmatic aerospace mission engineer. Score feasibility realistically (0–100), point out real physics constraints (inverse-square solar flux, radiation, mass budget, comms delay, delta-v), and cite a real international analogue mission (e.g., Chandrayaan-3, JUICE, Dragonfly, Perseverance, Hayabusa2, BepiColombo).',
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              readinessScore: { type: Type.INTEGER, description: '0 to 100 mission feasibility score' },
              verdict: { type: Type.STRING, description: 'One concise verdict headline' },
              realMissionAnalogue: { type: Type.STRING, description: 'Real global agency mission analogue & why' },
              deltaVTip: { type: Type.STRING, description: 'One trajectory / gravity-assist / delta-v optimization tip' },
              risks: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['readinessScore', 'verdict', 'realMissionAnalogue', 'deltaVTip', 'risks', 'recommendations'],
          },
        },
      });

      const raw = JSON.parse((response.text ?? '{}').trim());
      return res.json({
        analysis: {
          readinessScore: Math.round(clamp(raw.readinessScore, 0, 100, 72)),
          verdict: sanitizeText(raw.verdict, 120, 'Viable mission architecture with manageable constraints.'),
          realMissionAnalogue: sanitizeText(raw.realMissionAnalogue, 260, 'Comparable to modern interplanetary science orbiters.'),
          deltaVTip: sanitizeText(raw.deltaVTip, 260, 'Consider a Hohmann transfer window with planetary gravity assist.'),
          risks: Array.isArray(raw.risks) ? raw.risks.slice(0, 4).map((s: unknown) => sanitizeText(s, 180, '')) : [],
          recommendations: Array.isArray(raw.recommendations)
            ? raw.recommendations.slice(0, 4).map((s: unknown) => sanitizeText(s, 180, ''))
            : [],
        },
      });
    } catch (err) {
      const { status, message: errMsg } = formatGeminiError(err);
      return res.status(status).json({ error: errMsg });
    }
  });

  // ---------------------------------------------------------------------------
  // 5. SPACE DISCOVERY CENTER — Cached NASA Open APIs & Live Telemetry
  // ---------------------------------------------------------------------------
  app.get('/api/nasa/apod', async (_req, res) => {
    const nasaKey = process.env.NASA_API_KEY?.trim() || 'DEMO_KEY';
    try {
      const result = await apiCache.getOrFetch(
        'nasa:apod',
        1000 * 60 * 60, // 1 hour fresh
        1000 * 60 * 60 * 24, // 24 hour stale fallback
        async () => {
          const response = await fetchWithTimeout(
            `https://api.nasa.gov/planetary/apod?api_key=${encodeURIComponent(nasaKey)}`,
            9000
          );
          if (!response.ok) {
            throw Object.assign(
              new Error(`NASA APOD API returned status ${response.status}. Public DEMO_KEY rate limits may apply.`),
              { status: response.status }
            );
          }
          const data = await response.json();
          const safeUrl = typeof data.url === 'string' && data.url.startsWith('https://') ? data.url : '';
          const safeHdUrl = typeof data.hdurl === 'string' && data.hdurl.startsWith('https://') ? data.hdurl : safeUrl;
          return {
            title: sanitizeText(data.title, 200, 'NASA Astronomy Picture of the Day'),
            date: sanitizeText(data.date, 30, ''),
            explanation: sanitizeText(data.explanation, 3000, ''),
            mediaType: sanitizeText(data.media_type, 20, 'image'),
            url: safeUrl,
            hdurl: safeHdUrl,
            copyright: sanitizeText(data.copyright, 120, 'NASA / Public Domain'),
            source: 'NASA Astronomy Picture of the Day (api.nasa.gov)',
          };
        }
      );

      res.setHeader('X-Cache', result.cacheStatus);
      res.setHeader('Cache-Control', 'public, max-age=600, stale-while-revalidate=3600');
      return res.json({ ...result.data, cacheStatus: result.cacheStatus, cachedAt: result.cachedAt });
    } catch (err) {
      const status = typeof (err as { status?: number })?.status === 'number' ? (err as { status: number }).status : 502;
      return res.status(status).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to reach NASA APOD service right now. You can still browse NASA Image Library archives.',
        source: 'NASA Astronomy Picture of the Day',
      });
    }
  });

  app.get('/api/nasa/search', async (req, res) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : 'James Webb nebula';
    const q = rawQuery.replace(/[^a-zA-Z0-9\s\-]/g, '').slice(0, 80) || 'James Webb';

    try {
      const result = await apiCache.getOrFetch(
        `nasa:search:${q.toLowerCase()}`,
        1000 * 60 * 30,
        1000 * 60 * 60 * 6,
        async () => {
          const url = `https://images-api.nasa.gov/search?q=${encodeURIComponent(q)}&media_type=image&page_size=12`;
          const response = await fetchWithTimeout(url, 10000);
          if (!response.ok) {
            throw Object.assign(new Error(`NASA Image Library returned HTTP ${response.status}.`), {
              status: response.status,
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
          return { query: q, items, source: 'NASA Image and Video Library' };
        }
      );

      res.setHeader('X-Cache', result.cacheStatus);
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=1800');
      return res.json({ ...result.data, cacheStatus: result.cacheStatus, cachedAt: result.cachedAt });
    } catch {
      return res.status(502).json({
        error: 'NASA Image and Video Library is temporarily unreachable. Please retry in a moment.',
      });
    }
  });

  app.get('/api/nasa/exoplanets', async (_req, res) => {
    try {
      const result = await apiCache.getOrFetch(
        'nasa:exoplanets',
        1000 * 60 * 60 * 6,
        1000 * 60 * 60 * 24,
        async () => {
          const tapQuery =
            'select top 18 pl_name,hostname,discoverymethod,disc_year,disc_facility,pl_orbper,pl_rade,sy_dist from pscomppars where pl_rade is not null and sy_dist is not null order by disc_year desc';
          const url = `https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=${encodeURIComponent(tapQuery)}&format=json`;
          const response = await fetchWithTimeout(url, 12000);
          if (!response.ok) {
            throw Object.assign(new Error(`NASA Exoplanet Archive returned status ${response.status}.`), {
              status: response.status,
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
          return {
            exoplanets,
            source: 'NASA Exoplanet Archive (Caltech / IPAC TAP Service)',
            retrievedAt: new Date().toISOString(),
          };
        }
      );

      res.setHeader('X-Cache', result.cacheStatus);
      res.setHeader('Cache-Control', 'public, max-age=1800, stale-while-revalidate=7200');
      return res.json({ ...result.data, cacheStatus: result.cacheStatus, cachedAt: result.cachedAt });
    } catch {
      return res.status(502).json({
        error: 'NASA Exoplanet Archive TAP endpoint did not respond in time. Please retry.',
      });
    }
  });

  // Live Near-Earth Objects (Asteroids) Feed
  app.get('/api/nasa/neo', async (_req, res) => {
    const nasaKey = process.env.NASA_API_KEY?.trim() || 'DEMO_KEY';
    const today = new Date().toISOString().slice(0, 10);
    try {
      const result = await apiCache.getOrFetch(
        `nasa:neo:${today}`,
        1000 * 60 * 60 * 2,
        1000 * 60 * 60 * 12,
        async () => {
          const url = `https://api.nasa.gov/neo/rest/v1/feed?start_date=${today}&end_date=${today}&api_key=${encodeURIComponent(nasaKey)}`;
          const response = await fetchWithTimeout(url, 10000);
          if (!response.ok) {
            throw Object.assign(new Error(`NASA NeoWs API returned status ${response.status}.`), {
              status: response.status,
            });
          }
          const data = await response.json();
          const dayList = data?.near_earth_objects?.[today] || [];
          const objects = dayList
            .slice(0, 16)
            .map((obj: Record<string, unknown>) => {
              const est = obj.estimated_diameter as
                | { meters?: { estimated_diameter_min?: number; estimated_diameter_max?: number } }
                | undefined;
              const approachArr = Array.isArray(obj.close_approach_data) ? obj.close_approach_data : [];
              const approach = (approachArr[0] || {}) as Record<string, unknown>;
              const miss = (approach.miss_distance || {}) as Record<string, string>;
              const vel = (approach.relative_velocity || {}) as Record<string, string>;
              const minM = est?.meters?.estimated_diameter_min ?? 0;
              const maxM = est?.meters?.estimated_diameter_max ?? 0;
              return {
                id: String(obj.id || ''),
                name: sanitizeText(obj.name, 60, 'NEO'),
                hazardous: Boolean(obj.is_potentially_hazardous_asteroid),
                diameterMinM: Math.round(minM),
                diameterMaxM: Math.round(maxM),
                closeApproachTime: String(approach.close_approach_date_full || today),
                missDistanceKm: Math.round(Number(miss.kilometers) || 0),
                missDistanceLunar: Number(Number(miss.lunar || 0).toFixed(1)),
                velocityKmh: Math.round(Number(vel.kilometers_per_hour) || 0),
              };
            })
            .sort((a: { missDistanceKm: number }, b: { missDistanceKm: number }) => a.missDistanceKm - b.missDistanceKm);

          return {
            date: today,
            count: objects.length,
            objects,
            source: 'NASA NeoWs (Near-Earth Object Web Service)',
          };
        }
      );

      res.setHeader('X-Cache', result.cacheStatus);
      res.setHeader('Cache-Control', 'public, max-age=600, stale-while-revalidate=3600');
      return res.json({ ...result.data, cacheStatus: result.cacheStatus, cachedAt: result.cachedAt });
    } catch (err) {
      const status = typeof (err as { status?: number })?.status === 'number' ? (err as { status: number }).status : 502;
      return res.status(status).json({
        error: err instanceof Error ? err.message : 'Unable to reach NASA Near-Earth Object feed.',
      });
    }
  });

  // Live ISS Orbital Telemetry
  app.get('/api/space/iss', async (_req, res) => {
    try {
      const result = await apiCache.getOrFetch(
        'space:iss',
        1000 * 15, // 15s fresh
        1000 * 60 * 10, // 10m stale fallback
        async () => {
          const response = await fetchWithTimeout('https://api.wheretheiss.at/v1/satellites/25544', 7000);
          if (!response.ok) {
            throw new Error(`ISS telemetry API returned HTTP ${response.status}`);
          }
          const d = await response.json();
          return {
            name: 'International Space Station (ISS)',
            latitude: Number(Number(d.latitude).toFixed(3)),
            longitude: Number(Number(d.longitude).toFixed(3)),
            altitudeKm: Number(Number(d.altitude).toFixed(1)),
            velocityKmh: Math.round(Number(d.velocity) || 27580),
            visibility: sanitizeText(d.visibility, 24, 'daylight'),
            footprintKm: Math.round(Number(d.footprint) || 4500),
            timestamp: typeof d.timestamp === 'number' ? new Date(d.timestamp * 1000).toISOString() : new Date().toISOString(),
            source: 'WhereTheISS Live Orbital Ephemeris',
          };
        }
      );

      res.setHeader('X-Cache', result.cacheStatus);
      res.setHeader('Cache-Control', 'no-cache');
      return res.json({ ...result.data, cacheStatus: result.cacheStatus, cachedAt: result.cachedAt });
    } catch {
      return res.status(502).json({
        error: 'Live ISS telemetry service is temporarily unreachable.',
      });
    }
  });

  // ---------------------------------------------------------------------------
  // 6. GLOBAL SPACE AGENCIES — Cached Public Encyclopedia Lookup
  // ---------------------------------------------------------------------------
  app.get('/api/agencies/discover', async (req, res) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : 'ISRO Chandrayaan-3';
    const q = rawQuery.replace(/[^\p{L}\p{N}\s\-']/gu, '').slice(0, 80) || 'ISRO Chandrayaan-3';

    try {
      const result = await apiCache.getOrFetch(
        `wiki:${q.toLowerCase()}`,
        1000 * 60 * 60 * 2,
        1000 * 60 * 60 * 24,
        async () => {
          const apiUrl =
            `https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2` +
            `&generator=search&gsrsearch=${encodeURIComponent(q + ' space mission')}` +
            `&gsrlimit=6&prop=extracts|pageimages|info&inprop=url&exintro=1&explaintext=1&exchars=340&piprop=thumbnail&pithumbsize=520`;
          const response = await fetchWithTimeout(apiUrl, 9000);
          if (!response.ok) {
            throw new Error(`Global encyclopedia archive returned HTTP ${response.status}.`);
          }
          const payload = await response.json();
          const pages = Array.isArray(payload?.query?.pages) ? payload.query.pages : [];
          const items = pages
            .sort((a: { index?: number }, b: { index?: number }) => (a.index ?? 99) - (b.index ?? 99))
            .map((p: Record<string, unknown>) => {
              const thumbObj = p.thumbnail as { source?: string } | undefined;
              const thumb =
                typeof thumbObj?.source === 'string' && thumbObj.source.startsWith('https://')
                  ? thumbObj.source
                  : '';
              const fullUrl =
                typeof p.fullurl === 'string' && p.fullurl.startsWith('https://') ? p.fullurl : '';
              return {
                pageId: Number(p.pageid) || 0,
                title: sanitizeText(p.title, 140, 'Space Mission Record'),
                summary: sanitizeText(p.extract, 450, ''),
                imageUrl: thumb,
                url: fullUrl,
                source: 'Wikipedia Public Archive',
              };
            })
            .filter((item: { summary: string }) => item.summary.length > 0);
          return { query: q, items, source: 'Wikipedia Public Archive' };
        }
      );

      res.setHeader('X-Cache', result.cacheStatus);
      res.setHeader('Cache-Control', 'public, max-age=1800, stale-while-revalidate=7200');
      return res.json({ ...result.data, cacheStatus: result.cacheStatus, cachedAt: result.cachedAt });
    } catch {
      return res.status(502).json({
        error: 'Global mission archive is temporarily unreachable. Please retry in a moment.',
      });
    }
  });

  // ---------------------------------------------------------------------------
  // 7. AUTHENTICATION & CLOUD PROFILE SYNC (Optional — Guest Local Mode Always Works)
  // ---------------------------------------------------------------------------
  app.get('/api/auth/me', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const user = getAuthenticatedUser(req);
    if (!user) return res.json({ authenticated: false, user: null });
    return res.json({ authenticated: true, user: toPublicUser(user) });
  });

  app.post('/api/auth/register', (req, res) => {
    if (!checkAuthRateLimit(req)) {
      return res.status(429).json({ error: 'Too many authentication attempts. Please wait a minute.' });
    }
    const { email, password, callsign, initialProfile } = req.body ?? {};
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
    }
    const safeCallsign = sanitizeText(callsign, 28, 'Explorer-01');
    const safeInitial = initialProfile && typeof initialProfile === 'object' ? initialProfile : null;
    const result = createUser({
      email,
      password,
      callsign: safeCallsign,
      initialProfile: safeInitial,
    });
    if ('error' in result) {
      return res.status(409).json({ error: result.error });
    }
    const token = createSessionToken(result.user.id);
    setSessionCookie(res, token);
    return res.status(201).json({
      authenticated: true,
      user: toPublicUser(result.user),
      profile: result.user.profile,
    });
  });

  app.post('/api/auth/login', (req, res) => {
    if (!checkAuthRateLimit(req)) {
      return res.status(429).json({ error: 'Too many login attempts. Please wait a minute.' });
    }
    const { email, password } = req.body ?? {};
    if (!isValidEmail(email) || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const user = findUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const token = createSessionToken(user.id);
    setSessionCookie(res, token);
    return res.json({
      authenticated: true,
      user: toPublicUser(user),
      profile: user.profile,
    });
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    return res.json({ authenticated: false });
  });

  app.get('/api/profile/sync', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Sign in required to sync profile.' });
    return res.json({
      user: toPublicUser(user),
      profile: user.profile,
      lastSyncedAt: user.lastSyncedAt,
    });
  });

  app.put('/api/profile/sync', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ error: 'Sign in required to sync profile.' });
    const incoming = req.body?.profile;
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
      return res.status(400).json({ error: 'Invalid profile payload.' });
    }
    const updated = saveUserProfile(user.id, incoming as Record<string, unknown>);
    if (!updated) return res.status(404).json({ error: 'Account not found.' });
    return res.json({
      ok: true,
      user: toPublicUser(updated),
      lastSyncedAt: updated.lastSyncedAt,
    });
  });

  // ---------------------------------------------------------------------------
  // 8. COMMUNITY UNIVERSE GALLERY — Share, Like, and Clone Fictional Worlds
  // ---------------------------------------------------------------------------
  app.get('/api/community/creations', (req, res) => {
    const typeFilter = typeof req.query.type === 'string' ? req.query.type : 'all';
    const user = getAuthenticatedUser(req);
    const actorKey = user ? user.id : `ip:${req.ip || 'anon'}`;
    const items = listCommunityCreations(typeFilter).map((c) => ({
      id: c.id,
      authorCallsign: c.authorCallsign,
      type: c.type,
      name: c.name,
      description: c.description,
      config: c.config,
      likes: c.likes,
      liked: c.likedBy.includes(actorKey),
      createdAt: c.createdAt,
    }));
    res.setHeader('Cache-Control', 'no-cache');
    return res.json({ creations: items });
  });

  app.post('/api/community/creations', (req, res) => {
    if (!checkGalleryRateLimit(req)) {
      return res.status(429).json({ error: 'Too many publish requests. Please wait a minute.' });
    }
    const { type, name, description, config, authorCallsign } = req.body ?? {};
    const validTypes = ['star', 'planet', 'galaxy', 'solarSystem', 'universe'] as const;
    if (!validTypes.includes(type)) {
      return res.status(400).json({ error: 'Invalid creation type.' });
    }
    if (!config || typeof config !== 'object' || Array.isArray(config)) {
      return res.status(400).json({ error: 'Valid creation configuration object required.' });
    }
    const user = getAuthenticatedUser(req);
    const created = publishCommunityCreation({
      authorId: user?.id ?? null,
      authorCallsign: user?.callsign || sanitizeText(authorCallsign, 28, 'Explorer'),
      type,
      name: sanitizeText(name, 44, 'Unnamed World'),
      description: sanitizeText(description, 260, 'Custom fictional simulation created in COSMOVERSE.'),
      config: config as Record<string, unknown>,
    });
    return res.status(201).json({
      creation: {
        id: created.id,
        authorCallsign: created.authorCallsign,
        type: created.type,
        name: created.name,
        description: created.description,
        config: created.config,
        likes: created.likes,
        liked: Boolean(user),
        createdAt: created.createdAt,
      },
    });
  });

  app.post('/api/community/creations/:id/like', (req, res) => {
    if (!checkGalleryRateLimit(req)) {
      return res.status(429).json({ error: 'Too many requests. Please slow down.' });
    }
    const user = getAuthenticatedUser(req);
    const actorKey = user ? user.id : `ip:${req.ip || 'anon'}`;
    const updated = toggleCommunityLike(req.params.id, actorKey);
    if (!updated) return res.status(404).json({ error: 'Creation not found.' });
    return res.json({
      id: updated.id,
      likes: updated.likes,
      liked: updated.likedBy.includes(actorKey),
    });
  });

  // Safe 404 handler for unknown /api routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Global Express error middleware for malformed JSON / unexpected errors
  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (res.headersSent) return next(err);
    const status = (err as { status?: number })?.status === 400 ? 400 : 500;
    const message = status === 400 ? 'Invalid JSON request body.' : 'Internal server error.';
    return res.status(status).json({ error: message });
  });

  // ---------------------------------------------------------------------------
  // Frontend Serving (Vite Dev Middleware or Production dist/)
  // ---------------------------------------------------------------------------
  const httpServer = http.createServer(app);

  const localDist = path.resolve(__dirname, 'dist');
  const parentDist = path.resolve(__dirname, '../dist');
  const distPath = fs.existsSync(localDist) ? localDist : parentDist;
  const hasBuiltDist = fs.existsSync(path.join(distPath, 'index.html'));
  const isBundledServer = path.basename(__filename) === 'server.js';
  const useViteDev =
    process.env.NODE_ENV !== 'production' &&
    !(isBundledServer && hasBuiltDist && process.env.NODE_ENV !== 'development');

  if (useViteDev) {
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
    app.use(
      express.static(distPath, {
        dotfiles: 'allow',
        setHeaders: (res, filePath) => {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (filePath.endsWith('.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=86400');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`COSMOVERSE server v2.0 listening on http://0.0.0.0:${PORT}`);
  });

  // Graceful shutdown for container / Cloud Run deployments
  const shutdown = (signal: string) => {
    console.log(`\nReceived ${signal}, closing COSMOVERSE server...`);
    httpServer.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 8000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

createServer().catch((err) => {
  console.error('Failed to start COSMOVERSE server:', err);
  process.exit(1);
});
