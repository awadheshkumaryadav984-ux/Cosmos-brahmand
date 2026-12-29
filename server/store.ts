import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type express from 'express';

export interface StoredUser {
  id: string;
  email: string;
  callsign: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
  lastSyncedAt: string | null;
  profile: Record<string, unknown> | null;
}

export interface CommunityCreation {
  id: string;
  authorId: string | null;
  authorCallsign: string;
  type: 'star' | 'planet' | 'galaxy' | 'solarSystem' | 'universe';
  name: string;
  description: string;
  config: Record<string, unknown>;
  likes: number;
  likedBy: string[];
  createdAt: string;
}

interface DatabaseSchema {
  version: number;
  users: StoredUser[];
  communityCreations: CommunityCreation[];
}

const DATA_DIR = path.resolve(process.env.COSMOVERSE_DATA_DIR || path.join(process.cwd(), 'data'));
const DB_FILE = path.join(DATA_DIR, 'cosmoverse-db.json');

// Session signing secret: persisted fallback generated once in data dir if env var isn't set
function resolveSessionSecret(): string {
  const fromEnv = process.env.SESSION_SECRET?.trim();
  if (fromEnv && fromEnv.length >= 16) return fromEnv;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const secretFile = path.join(DATA_DIR, '.session-secret');
    if (fs.existsSync(secretFile)) {
      const existing = fs.readFileSync(secretFile, 'utf-8').trim();
      if (existing.length >= 32) return existing;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretFile, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const SESSION_SECRET = resolveSessionSecret();
export const SESSION_COOKIE_NAME = 'cosmoverse_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

const SEED_COMMUNITY_CREATIONS: CommunityCreation[] = [
  {
    id: 'comm-kessler-ring',
    authorId: null,
    authorCallsign: 'Commander-Arya',
    type: 'planet',
    name: 'Kaveri Prime',
    description: 'Bioluminescent ocean super-Earth wrapped in twin sapphire silicate rings and violet haze.',
    config: {
      name: 'Kaveri Prime',
      size: 1.7,
      baseColor: '#0f4c81',
      secondaryColor: '#06b6d4',
      surfaceStyle: 'ocean',
      atmosphereColor: '#38bdf8',
      atmosphereDensity: 0.72,
      cloudColor: '#c4b5fd',
      cloudCoverage: 0.44,
      hasRings: true,
      ringSize: 2.35,
      ringColor: '#a5f3fc',
      moonCount: 3,
      rotationSpeed: 0.58,
      waterCoverage: 0.78,
      mountainHeight: 0.42,
      craterDensity: 0.08,
      terrainRoughness: 0.36,
      scientificNotes:
        'Community showcase world modeled as a high-gravity pelagic exoplanet with tidal heating from three icy moons.',
    },
    likes: 18,
    likedBy: [],
    createdAt: '2026-11-12T08:30:00.000Z',
  },
  {
    id: 'comm-narmada-spiral',
    authorId: null,
    authorCallsign: 'Astrophile-Kenji',
    type: 'galaxy',
    name: 'Saffron Veil Galaxy',
    description: 'Six-arm grand design spiral galaxy blending a warm golden core with electric teal star nurseries.',
    config: {
      name: 'Saffron Veil Galaxy',
      classification: 'Barred Spiral',
      starCount: 11000,
      spiralArms: 6,
      radius: 10.5,
      coreColor: '#fcd34d',
      outerColor: '#06b6d4',
      nebulaTint: '#f43f5e',
      nebulaDistribution: 0.62,
      centralBrightness: 1.35,
      starDensity: 0.74,
      scientificNotes:
        'Fictional barred spiral rich in H-II star-forming regions along tightly wound outer density waves.',
    },
    likes: 24,
    likedBy: [],
    createdAt: '2026-11-28T15:10:00.000Z',
  },
  {
    id: 'comm-trident-system',
    authorId: null,
    authorCallsign: 'Navigator-Elena',
    type: 'solarSystem',
    name: 'Vespera Triad',
    description: 'Compact blue-white star hosting a molten inner world, lush ocean planet, and ringed amethyst giant.',
    config: {
      name: 'Vespera Triad',
      starName: 'Vespera A',
      starColor: '#7dd3fc',
      starSize: 1.9,
      scientificNotes:
        'Fictional A-type stellar system demonstrating wide habitable-zone separation and outer resonant ring giants.',
      planets: [
        { id: 'vt-1', name: 'Cinder I', color: '#f97316', size: 0.42, orbitRadius: 5.2, orbitSpeed: 1.2, hasRings: false, ringColor: '#cbd5e1', moonCount: 0 },
        { id: 'vt-2', name: 'Nereid II', color: '#0ea5e9', size: 0.68, orbitRadius: 9.0, orbitSpeed: 0.74, hasRings: false, ringColor: '#cbd5e1', moonCount: 2 },
        { id: 'vt-3', name: 'Amethyst III', color: '#a855f7', size: 1.04, orbitRadius: 13.8, orbitSpeed: 0.44, hasRings: true, ringColor: '#e2e8f0', moonCount: 3 },
      ],
    },
    likes: 15,
    likedBy: [],
    createdAt: '2026-12-08T19:45:00.000Z',
  },
];

let dbCache: DatabaseSchema | null = null;

function ensureDb(): DatabaseSchema {
  if (dbCache) return dbCache;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.communityCreations)) {
        dbCache = {
          version: 1,
          users: parsed.users,
          communityCreations: parsed.communityCreations,
        };
        return dbCache;
      }
    }
  } catch {
    // Fall through to initialize clean DB
  }
  dbCache = {
    version: 1,
    users: [],
    communityCreations: SEED_COMMUNITY_CREATIONS,
  };
  persistDb(dbCache);
  return dbCache;
}

function persistDb(db: DatabaseSchema): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), { encoding: 'utf-8', mode: 0o600 });
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error('[store] Failed to persist database:', err instanceof Error ? err.message : err);
  }
}

// ---------------------------------------------------------------------------
// Password Hashing (scrypt with random 16-byte salt)
// ---------------------------------------------------------------------------
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Signed Stateless Session Cookies (HMAC-SHA256)
// ---------------------------------------------------------------------------
interface SessionPayload {
  uid: string;
  exp: number;
}

export function createSessionToken(userId: string): string {
  const payload: SessionPayload = { uid: userId, exp: Date.now() + SESSION_TTL_MS };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  try {
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as SessionPayload;
    if (!parsed || typeof parsed.uid !== 'string' || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookieHeader(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

export function getAuthenticatedUser(req: express.Request): StoredUser | null {
  const cookies = parseCookieHeader(req.headers.cookie);
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  const token = cookies[SESSION_COOKIE_NAME] || bearerToken;
  const payload = verifySessionToken(token);
  if (!payload) return null;
  const db = ensureDb();
  return db.users.find((u) => u.id === payload.uid) || null;
}

export function setSessionCookie(res: express.Response, token: string): void {
  const isProd = process.env.NODE_ENV === 'production';
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const cookieParts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isProd && process.env.ALLOW_INSECURE_COOKIE !== 'true') {
    cookieParts.push('Secure');
  }
  res.setHeader('Set-Cookie', cookieParts.join('; '));
}

export function clearSessionCookie(res: express.Response): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
  );
}

// ---------------------------------------------------------------------------
// User & Profile CRUD
// ---------------------------------------------------------------------------
export function toPublicUser(user: StoredUser) {
  return {
    id: user.id,
    email: user.email,
    callsign: user.callsign,
    createdAt: user.createdAt,
    lastSyncedAt: user.lastSyncedAt,
  };
}

export function findUserByEmail(email: string): StoredUser | null {
  const norm = email.trim().toLowerCase();
  const db = ensureDb();
  return db.users.find((u) => u.email === norm) || null;
}

export function createUser(input: {
  email: string;
  password: string;
  callsign: string;
  initialProfile?: Record<string, unknown> | null;
}): { user: StoredUser } | { error: string } {
  const db = ensureDb();
  const normEmail = input.email.trim().toLowerCase();
  if (db.users.some((u) => u.email === normEmail)) {
    return { error: 'An account with this email already exists.' };
  }
  const now = new Date().toISOString();
  const user: StoredUser = {
    id: `usr-${crypto.randomUUID()}`,
    email: normEmail,
    callsign: input.callsign.trim().slice(0, 28) || 'Explorer-01',
    passwordHash: hashPassword(input.password),
    createdAt: now,
    updatedAt: now,
    lastSyncedAt: input.initialProfile ? now : null,
    profile: input.initialProfile || null,
  };
  db.users.push(user);
  persistDb(db);
  return { user };
}

export function saveUserProfile(userId: string, profile: Record<string, unknown>): StoredUser | null {
  const db = ensureDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;
  const now = new Date().toISOString();
  user.profile = profile;
  if (typeof profile.callsign === 'string' && profile.callsign.trim()) {
    user.callsign = profile.callsign.trim().slice(0, 28);
  }
  user.updatedAt = now;
  user.lastSyncedAt = now;
  persistDb(db);
  return user;
}

// ---------------------------------------------------------------------------
// Community Creation Gallery CRUD
// ---------------------------------------------------------------------------
export function listCommunityCreations(typeFilter?: string): CommunityCreation[] {
  const db = ensureDb();
  const list =
    typeFilter && typeFilter !== 'all'
      ? db.communityCreations.filter((c) => c.type === typeFilter)
      : db.communityCreations;
  return [...list].sort((a, b) => b.likes - a.likes || b.createdAt.localeCompare(a.createdAt));
}

export function publishCommunityCreation(input: {
  authorId: string | null;
  authorCallsign: string;
  type: CommunityCreation['type'];
  name: string;
  description: string;
  config: Record<string, unknown>;
}): CommunityCreation {
  const db = ensureDb();
  const item: CommunityCreation = {
    id: `comm-${crypto.randomUUID().slice(0, 8)}`,
    authorId: input.authorId,
    authorCallsign: input.authorCallsign.trim().slice(0, 28) || 'Explorer',
    type: input.type,
    name: input.name.trim().slice(0, 44),
    description: input.description.trim().slice(0, 260),
    config: input.config,
    likes: 1,
    likedBy: input.authorId ? [input.authorId] : [],
    createdAt: new Date().toISOString(),
  };
  db.communityCreations.unshift(item);
  // Keep gallery bounded
  if (db.communityCreations.length > 200) {
    db.communityCreations = db.communityCreations.slice(0, 200);
  }
  persistDb(db);
  return item;
}

export function toggleCommunityLike(creationId: string, actorKey: string): CommunityCreation | null {
  const db = ensureDb();
  const item = db.communityCreations.find((c) => c.id === creationId);
  if (!item) return null;
  const idx = item.likedBy.indexOf(actorKey);
  if (idx >= 0) {
    item.likedBy.splice(idx, 1);
    item.likes = Math.max(0, item.likes - 1);
  } else {
    item.likedBy.push(actorKey);
    item.likes += 1;
  }
  persistDb(db);
  return item;
}

export function getStoreStats() {
  const db = ensureDb();
  return {
    storageMode: 'json-file',
    users: db.users.length,
    communityCreations: db.communityCreations.length,
  };
}
