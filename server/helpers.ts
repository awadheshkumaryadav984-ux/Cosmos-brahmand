import type express from 'express';

// Simple per-IP sliding window rate limiter keyed by bucket
const rateBuckets = new Map<string, number[]>();

export function createRateLimiter(bucket: string, windowMs: number, maxRequests: number) {
  return (req: express.Request): boolean => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${bucket}:${ip}`;
    const now = Date.now();
    if (rateBuckets.size > 2000) {
      for (const [k, ts] of rateBuckets.entries()) {
        if (ts.every((t) => now - t >= windowMs)) rateBuckets.delete(k);
      }
    }
    const timestamps = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
    if (timestamps.length >= maxRequests) {
      rateBuckets.set(key, timestamps);
      return false;
    }
    timestamps.push(now);
    rateBuckets.set(key, timestamps);
    return true;
  };
}

export function securityHeadersMiddleware(
  _req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), payment=()');
  next();
}

export function clamp(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.min(max, Math.max(min, n));
}

export function sanitizeHex(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

export function sanitizeText(val: unknown, maxLen: number, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const cleaned = val.trim().slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function isValidEmail(email: unknown): email is string {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) && email.length <= 160;
}

export function formatGeminiError(err: unknown): { status: number; message: string } {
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

export async function fetchWithTimeout(url: string, timeoutMs = 10000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'COSMOVERSE-Astronomy-Platform/2.0',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

export interface CosmoAction {
  type: 'navigate';
  destination:
    | 'bridge'
    | 'journey'
    | 'solar-system'
    | 'galaxies'
    | 'deep-space'
    | 'studio'
    | 'academy'
    | 'missions'
    | 'cosmo'
    | 'discovery'
    | 'my-universe'
    | 'profile'
    | 'surface'
    | 'mission-designer';
  targetId?: string;
  label: string;
}

/**
 * Derives relevant in-app action chips from the user's question + COSMO's reply
 * so users can warp directly to the 3D simulator, agency hub, or lab they just asked about.
 */
export function inferCosmoActions(userMessage: string, reply: string): CosmoAction[] {
  const text = `${userMessage} ${reply}`.toLowerCase();
  const actions: CosmoAction[] = [];
  const pushUnique = (action: CosmoAction) => {
    if (
      actions.length < 3 &&
      !actions.some((a) => a.destination === action.destination && a.targetId === action.targetId)
    ) {
      actions.push(action);
    }
  };

  // Planets
  const planetMatches: { keys: string[]; id: string; label: string }[] = [
    { keys: ['mercury'], id: 'mercury', label: 'Explore Mercury in 3D' },
    { keys: ['venus', 'venera'], id: 'venus', label: 'Explore Venus in 3D' },
    { keys: ['earth'], id: 'earth', label: 'Inspect Earth in 3D' },
    { keys: ['mars', 'perseverance', 'mangalyaan', 'tianwen', 'jezero'], id: 'mars', label: 'Warp to Mars 3D' },
    { keys: ['jupiter', 'europa', 'juice'], id: 'jupiter', label: 'Explore Jupiter 3D' },
    { keys: ['saturn', 'cassini', 'titan', 'huygens'], id: 'saturn', label: 'Explore Saturn 3D' },
    { keys: ['uranus'], id: 'uranus', label: 'Explore Uranus 3D' },
    { keys: ['neptune'], id: 'neptune', label: 'Explore Neptune 3D' },
    { keys: ['aditya', 'parker solar', 'the sun', 'solar flare', 'corona'], id: 'sun', label: 'Inspect the Sun 3D' },
  ];
  for (const pm of planetMatches) {
    if (pm.keys.some((k) => text.includes(k))) {
      pushUnique({ type: 'navigate', destination: 'solar-system', targetId: pm.id, label: pm.label });
    }
  }

  // Surface Explorer
  if (/chandrayaan|luna\s*\d|apollo|artemis|moon|lunar|slim/i.test(text)) {
    pushUnique({ type: 'navigate', destination: 'surface', targetId: 'moon', label: 'Walk on the Moon Surface' });
  } else if (/rover|jezero|mars surface/i.test(text)) {
    pushUnique({ type: 'navigate', destination: 'surface', targetId: 'mars', label: 'Walk on Mars Surface' });
  } else if (/titan surface|methane lake/i.test(text)) {
    pushUnique({ type: 'navigate', destination: 'surface', targetId: 'titan', label: 'Explore Titan Surface' });
  }

  // Deep Space
  if (/black hole|event horizon|singularity|hawking|sagittarius a/i.test(text)) {
    pushUnique({ type: 'navigate', destination: 'deep-space', targetId: 'black-hole', label: 'Open Black Hole Lab' });
  } else if (/neutron star|pulsar|magnetar/i.test(text)) {
    pushUnique({ type: 'navigate', destination: 'deep-space', targetId: 'neutron-star', label: 'Inspect Neutron Star' });
  } else if (/supernova/i.test(text)) {
    pushUnique({ type: 'navigate', destination: 'deep-space', targetId: 'supernova', label: 'Inspect Supernova' });
  } else if (/nebula|pillars of creation|orion/i.test(text)) {
    pushUnique({ type: 'navigate', destination: 'deep-space', targetId: 'nebula', label: 'Open Nebula Lab' });
  } else if (/exoplanet|jwst|transit method|habitable zone/i.test(text)) {
    pushUnique({ type: 'navigate', destination: 'discovery', label: 'Live Exoplanet Archive' });
  }

  // Galaxies
  if (/andromeda|milky way|galaxy|galaxies|whirlpool|sombrero|local group/i.test(text)) {
    pushUnique({ type: 'navigate', destination: 'galaxies', label: 'Open Galaxy Explorer' });
  }

  // Global agencies
  if (/isro|roscosmos|esa|cnsa|jaxa|csa|mbrsc|kasa|rocket|launch|space agency|gaganyaan|tiangong|rosetta|hayabusa/i.test(text)) {
    pushUnique({ type: 'navigate', destination: 'discovery', label: 'World Space Agencies Hub' });
  }

  // Studio / Mission Designer
  if (/create|design|custom planet|fictional|build a/i.test(text)) {
    pushUnique({ type: 'navigate', destination: 'studio', label: 'Open Creation Studio' });
  }
  if (/hohmann|delta-v|propulsion|ion drive|trajectory|spacecraft/i.test(text)) {
    pushUnique({ type: 'navigate', destination: 'mission-designer', label: 'Launch Mission Designer' });
  }

  return actions;
}
