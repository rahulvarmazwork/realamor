/**
 * Realamor full-stack Express + WebSocket server.
 * Provides real server-side authentication (scrypt hashed passwords + opaque Bearer sessions),
 * guest accounts & seamless guest-to-account upgrade, friends/codes/requests/blocks/reports,
 * persistent profiles/XP/badges/quests/achievements, real-time presence,
 * and 5-player WebSocket multiplayer rooms with tile delta sync and chat.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { WebSocketServer, type WebSocket } from 'ws';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_PATH = path.resolve(DATA_DIR, 'veyloria_db.json');
const MAX_ROOM_PLAYERS = 5;
const MAX_TILE_DELTAS = 8000;
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCKOUT_MS = 30_000;
const loginLockouts = new Map<string, { attempts: number; lockedUntil: number; lastSeen: number }>();

function pruneLoginLockouts(now: number): void {
  if (loginLockouts.size < 500) return;
  for (const [k, v] of loginLockouts.entries()) {
    if (v.lockedUntil <= now && now - v.lastSeen > 10 * 60_000) {
      loginLockouts.delete(k);
    }
  }
}
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;

type PresenceStatus = 'online' | 'playing' | 'away' | 'dnd' | 'offline';
type PrivacyLevel = 'public' | 'friends' | 'private';

interface UserStats {
  tilesMined: number;
  enemiesKilled: number;
  bossesDefeated: number;
  itemsCrafted: number;
  fishCaught: number;
  cropsHarvested: number;
  worldsExplored: number;
  coopRoomsJoined: number;
  playtimeSec: number;
}

interface NotificationRecord {
  id: string;
  type: 'friend_request' | 'friend_accepted' | 'room_invite' | 'system';
  fromUserId: string;
  fromUsername: string;
  message: string;
  roomId?: string;
  roomCode?: string;
  createdAt: number;
  read: boolean;
}

interface UserRecord {
  id: string;
  username: string;
  usernameLower: string;
  email: string;
  emailLower: string;
  passwordSalt: string;
  passwordHash: string;
  isGuest: boolean;
  friendCode: string;
  avatarId: string;
  profileBg: string;
  title: string;
  featuredBadge: string;
  favouriteClass: string;
  statusPref: Exclude<PresenceStatus, 'playing' | 'offline'>;
  privacy: PrivacyLevel;
  dob: string;
  level: number;
  xp: number;
  coins: number;
  stats: UserStats;
  achievements: string[];
  claimedQuests: string[];
  badges: string[];
  friends: string[];
  incomingRequests: string[];
  outgoingRequests: string[];
  blocked: string[];
  notifications: NotificationRecord[];
  createdAt: number;
  lastSeenAt: number;
}

interface SessionRecord {
  token: string;
  userId: string;
  expiresAt: number;
}

interface RoomRecord {
  id: string;
  code: string;
  name: string;
  hostId: string;
  hostUsername: string;
  isPrivate: boolean;
  seed: number;
  worldSize: 'small' | 'medium' | 'large';
  evilId: 'corruption' | 'crimson';
  maxPlayers: number;
  invitedUserIds: string[];
  tileDeltas: Array<[number, number, number]>;
  chat: Array<{ id: string; userId: string; username: string; text: string; at: number }>;
  createdAt: number;
}

interface ReportRecord {
  id: string;
  reporterId: string;
  targetId: string;
  reason: string;
  createdAt: number;
}

interface DatabaseState {
  users: Record<string, UserRecord>;
  sessions: Record<string, SessionRecord>;
  rooms: Record<string, RoomRecord>;
  reports: ReportRecord[];
}

const QUEST_TARGETS: Array<{
  id: string;
  metric: keyof UserStats | 'friendsCount';
  target: number;
  rewardXp: number;
  rewardCoins: number;
}> = [
  { id: 'q_first_dig', metric: 'tilesMined', target: 25, rewardXp: 80, rewardCoins: 25 },
  { id: 'q_monster_hunter', metric: 'enemiesKilled', target: 5, rewardXp: 120, rewardCoins: 40 },
  { id: 'q_master_artisan', metric: 'itemsCrafted', target: 3, rewardXp: 90, rewardCoins: 30 },
  { id: 'q_deep_angler', metric: 'fishCaught', target: 2, rewardXp: 100, rewardCoins: 35 },
  { id: 'q_harvest_bloom', metric: 'cropsHarvested', target: 1, rewardXp: 110, rewardCoins: 40 },
  { id: 'q_boss_trial', metric: 'bossesDefeated', target: 1, rewardXp: 300, rewardCoins: 150 },
  { id: 'q_coop_ally', metric: 'friendsCount', target: 1, rewardXp: 100, rewardCoins: 50 },
  { id: 'q_coop_excavate', metric: 'tilesMined', target: 150, rewardXp: 240, rewardCoins: 110 },
  { id: 'q_coop_vanquish', metric: 'enemiesKilled', target: 25, rewardXp: 280, rewardCoins: 130 },
  { id: 'q_coop_explorer', metric: 'worldsExplored', target: 3, rewardXp: 200, rewardCoins: 90 },
];

const BADGE_RULES: Array<{
  id: string;
  metric: 'tilesMined' | 'enemiesKilled' | 'bossesDefeated' | 'worldsExplored' | 'achievements' | 'level' | 'coopRooms';
  target: number;
}> = [
  { id: 'explorer', metric: 'worldsExplored', target: 2 },
  { id: 'warrior', metric: 'enemiesKilled', target: 10 },
  { id: 'master_builder', metric: 'tilesMined', target: 100 },
  { id: 'boss_slayer', metric: 'bossesDefeated', target: 1 },
  { id: 'treasure_hunter', metric: 'achievements', target: 4 },
  { id: 'legendary', metric: 'level', target: 5 },
  { id: 'team_champion', metric: 'coopRooms', target: 2 },
];

function emptyDb(): DatabaseState {
  return { users: {}, sessions: {}, rooms: {}, reports: [] };
}

function loadDb(): DatabaseState {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!DB_PATH.startsWith(DATA_DIR + path.sep)) return emptyDb();
    if (!fs.existsSync(DB_PATH)) return emptyDb();
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseState>;
    return {
      users: parsed.users ?? {},
      sessions: parsed.sessions ?? {},
      rooms: parsed.rooms ?? {},
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
    };
  } catch {
    return emptyDb();
  }
}

let db: DatabaseState = loadDb();
let saveTimer: NodeJS.Timeout | null = null;

function scheduleSave(): void {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmp = path.resolve(DATA_DIR, 'veyloria_db.json.tmp');
      if (!tmp.startsWith(DATA_DIR + path.sep) || !DB_PATH.startsWith(DATA_DIR + path.sep)) return;
      fs.writeFileSync(tmp, JSON.stringify(db), 'utf8');
      fs.renameSync(tmp, DB_PATH);
    } catch (err) {
      console.error('Failed to persist DB:', err);
    }
  }, 400);
}

// --- Password & Token helpers ---
function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const realSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, realSalt, 32).toString('hex');
  return { salt: realSalt, hash: derived };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  if (!salt || !expectedHash) return false;
  const derived = crypto.scryptSync(password, salt, 32);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function createSession(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = {
    token,
    userId,
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  scheduleSave();
  return token;
}

function makeFriendCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'RM-';
  for (let i = 0; i < 6; i++) {
    out += chars[crypto.randomInt(0, chars.length)];
  }
  return out;
}

function makeRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[crypto.randomInt(0, chars.length)];
  }
  return out;
}

function sanitizeText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function computeLevelFromXp(xp: number): number {
  let lvl = 1;
  let need = 100;
  let rem = Math.max(0, xp);
  while (rem >= need && lvl < 99) {
    rem -= need;
    lvl += 1;
    need = Math.round(need * 1.25);
  }
  return lvl;
}

function evaluateBadges(user: UserRecord): void {
  user.level = computeLevelFromXp(user.xp);
  for (const rule of BADGE_RULES) {
    if (user.badges.includes(rule.id)) continue;
    let val = 0;
    if (rule.metric === 'achievements') val = user.achievements.length;
    else if (rule.metric === 'level') val = user.level;
    else if (rule.metric === 'coopRooms') val = user.stats.coopRoomsJoined;
    else val = user.stats[rule.metric];
    if (val >= rule.target) {
      user.badges.push(rule.id);
    }
  }
}

// --- Simple per-key sliding-window rate limiter ---
const rateBuckets = new Map<string, number[]>();
function allowRate(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const arr = (rateBuckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= maxRequests) {
    rateBuckets.set(key, arr);
    return false;
  }
  arr.push(now);
  rateBuckets.set(key, arr);
  return true;
}

// --- Live WebSocket presence & rooms ---
interface LiveClient {
  ws: WebSocket;
  userId: string;
  username: string;
  roomId: string | null;
  playerState: { x: number; y: number; facing: 1 | -1; appearance: unknown; hp?: number; maxHp?: number } | null;
  lastActivity: number;
}

const liveClients = new Map<WebSocket, LiveClient>();
const userSockets = new Map<string, Set<WebSocket>>();
const roomSockets = new Map<string, Set<WebSocket>>();

function getEffectivePresence(user: UserRecord): { status: PresenceStatus; roomId: string | null; roomName: string | null } {
  const sockets = userSockets.get(user.id);
  if (!sockets || sockets.size === 0) {
    return { status: 'offline', roomId: null, roomName: null };
  }
  for (const ws of sockets) {
    const client = liveClients.get(ws);
    if (client?.roomId) {
      const room = db.rooms[client.roomId];
      if (room) {
        return {
          status: user.statusPref === 'dnd' ? 'dnd' : 'playing',
          roomId: room.isPrivate ? null : room.id,
          roomName: room.isPrivate ? 'Private Realm' : room.name,
        };
      }
    }
  }
  return { status: user.statusPref, roomId: null, roomName: null };
}

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

function pushToUser(userId: string, payload: unknown): void {
  const sockets = userSockets.get(userId);
  if (!sockets) return;
  for (const ws of sockets) {
    sendJson(ws, payload);
  }
}

function broadcastToRoom(roomId: string, payload: unknown, exceptWs?: WebSocket): void {
  const sockets = roomSockets.get(roomId);
  if (!sockets) return;
  for (const ws of sockets) {
    if (ws !== exceptWs) sendJson(ws, payload);
  }
}

function notifyFriendsPresence(userId: string): void {
  const user = db.users[userId];
  if (!user) return;
  const presence = getEffectivePresence(user);
  for (const friendId of user.friends) {
    pushToUser(friendId, {
      type: 'presence:update',
      userId,
      status: presence.status,
      roomId: presence.roomId,
      roomName: presence.roomName,
    });
  }
}

function addNotification(user: UserRecord, notif: Omit<NotificationRecord, 'id' | 'createdAt' | 'read'>): void {
  const rec: NotificationRecord = {
    id: `ntf_${crypto.randomBytes(6).toString('hex')}`,
    ...notif,
    createdAt: Date.now(),
    read: false,
  };
  user.notifications.unshift(rec);
  if (user.notifications.length > 40) user.notifications.length = 40;
  scheduleSave();
  pushToUser(user.id, { type: 'notification', notification: rec });
}

function getActiveRoomId(userId: string): string | null {
  const sockets = userSockets.get(userId);
  if (!sockets || sockets.size === 0) return null;
  for (const ws of sockets) {
    const client = liveClients.get(ws);
    if (client?.roomId) return client.roomId;
  }
  return null;
}

function areInSameRoom(userAId: string, userBId: string): boolean {
  const roomA = getActiveRoomId(userAId);
  if (!roomA) return false;
  const roomB = getActiveRoomId(userBId);
  return Boolean(roomB && roomA === roomB);
}

function canSeePlayerName(viewer: UserRecord, target: UserRecord): boolean {
  if (viewer.id === target.id) return true;
  if (viewer.friends.includes(target.id)) return true;
  return areInSameRoom(viewer.id, target.id);
}

function maskedPlayerName(user: UserRecord): string {
  const suffix = user.friendCode.replace(/^RM-/, '').slice(-4) || 'XXXX';
  return `Player ${suffix}`;
}

function toPublicSummary(user: UserRecord, viewer?: UserRecord) {
  const presence = getEffectivePresence(user);
  const canSee = viewer ? canSeePlayerName(viewer, user) : false;
  return {
    id: user.id,
    username: canSee ? user.username : maskedPlayerName(user),
    nameHidden: !canSee,
    isGuest: user.isGuest,
    friendCode: user.friendCode,
    avatarId: user.avatarId,
    profileBg: user.profileBg,
    title: user.title,
    featuredBadge: user.featuredBadge,
    favouriteClass: user.favouriteClass,
    level: user.level,
    status: presence.status,
    roomId: presence.roomId,
    roomName: presence.roomName,
    lastSeenAt: user.lastSeenAt,
  };
}

function toPrivateMe(user: UserRecord) {
  const friends = user.friends
    .map((id) => db.users[id])
    .filter((u): u is UserRecord => Boolean(u))
    .map((u) => toPublicSummary(u, user));
  const incomingRequests = user.incomingRequests
    .map((id) => db.users[id])
    .filter((u): u is UserRecord => Boolean(u))
    .map((u) => toPublicSummary(u, user));
  const outgoingRequests = user.outgoingRequests
    .map((id) => db.users[id])
    .filter((u): u is UserRecord => Boolean(u))
    .map((u) => toPublicSummary(u, user));

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    isGuest: user.isGuest,
    friendCode: user.friendCode,
    avatarId: user.avatarId,
    profileBg: user.profileBg,
    title: user.title,
    featuredBadge: user.featuredBadge,
    favouriteClass: user.favouriteClass,
    statusPref: user.statusPref,
    privacy: user.privacy,
    level: user.level,
    xp: user.xp,
    coins: user.coins,
    stats: user.stats,
    achievements: user.achievements,
    claimedQuests: user.claimedQuests,
    badges: user.badges,
    friends,
    incomingRequests,
    outgoingRequests,
    blockedCount: user.blocked.length,
    notifications: user.notifications.slice(0, 20),
    createdAt: user.createdAt,
  };
}

function toRoomSummary(room: RoomRecord, viewer?: UserRecord) {
  const liveCount = roomSockets.get(room.id)?.size ?? 0;
  const hostUser = db.users[room.hostId];
  const canSeeHost = Boolean(
    viewer &&
      (viewer.id === room.hostId ||
        (hostUser && canSeePlayerName(viewer, hostUser)) ||
        getActiveRoomId(viewer.id) === room.id)
  );
  const safeHostUsername = canSeeHost
    ? room.hostUsername
    : hostUser
      ? maskedPlayerName(hostUser)
      : 'Host';
  const safeRoomName =
    !canSeeHost && hostUser && room.name.toLowerCase().includes(hostUser.usernameLower)
      ? `${safeHostUsername}'s Realm`
      : room.name;
  return {
    id: room.id,
    code: room.code,
    name: safeRoomName,
    hostId: room.hostId,
    hostUsername: safeHostUsername,
    isPrivate: room.isPrivate,
    seed: room.seed,
    worldSize: room.worldSize,
    evilId: room.evilId,
    maxPlayers: room.maxPlayers,
    playerCount: liveCount,
    createdAt: room.createdAt,
  };
}

function createEmptyStats(): UserStats {
  return {
    tilesMined: 0,
    enemiesKilled: 0,
    bossesDefeated: 0,
    itemsCrafted: 0,
    fishCaught: 0,
    cropsHarvested: 0,
    worldsExplored: 1,
    coopRoomsJoined: 0,
    playtimeSec: 0,
  };
}

function createUserRecord(params: {
  username: string;
  email: string;
  passwordSalt: string;
  passwordHash: string;
  isGuest: boolean;
  avatarId?: string;
  dob?: string;
}): UserRecord {
  const id = params.isGuest
    ? `gst_${crypto.randomBytes(6).toString('hex')}`
    : `usr_${crypto.randomBytes(6).toString('hex')}`;
  let friendCode = makeFriendCode();
  const existingCodes = new Set(Object.values(db.users).map((u) => u.friendCode));
  while (existingCodes.has(friendCode)) {
    friendCode = makeFriendCode();
  }
  const user: UserRecord = {
    id,
    username: params.username,
    usernameLower: params.username.toLowerCase(),
    email: params.email,
    emailLower: params.email.toLowerCase(),
    passwordSalt: params.passwordSalt,
    passwordHash: params.passwordHash,
    isGuest: params.isGuest,
    friendCode,
    avatarId: params.avatarId || 'knight',
    profileBg: 'midnight',
    title: 'Wanderer',
    featuredBadge: '',
    favouriteClass: 'Melee',
    statusPref: 'online',
    privacy: 'public',
    dob: params.dob || '',
    level: 1,
    xp: 0,
    coins: 50,
    stats: createEmptyStats(),
    achievements: [],
    claimedQuests: [],
    badges: [],
    friends: [],
    incomingRequests: [],
    outgoingRequests: [],
    blocked: [],
    notifications: [],
    createdAt: Date.now(),
    lastSeenAt: Date.now(),
  };
  db.users[id] = user;
  scheduleSave();
  return user;
}

// --- Express setup ---
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '64kb' }));

interface AuthedRequest extends Request {
  user?: UserRecord;
  sessionToken?: string;
}

function getUserFromToken(token: string | undefined): UserRecord | null {
  if (!token) return null;
  const session = db.sessions[token];
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    delete db.sessions[token];
    scheduleSave();
    return null;
  }
  const user = db.users[session.userId];
  if (!user) return null;
  user.lastSeenAt = Date.now();
  return user;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const user = getUserFromToken(token);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  req.user = user;
  req.sessionToken = token;
  next();
}

const USERNAME_RE = /^[A-Za-z0-9_ -]{2,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

app.post('/api/auth/register', (req: Request, res: Response) => {
  const ip = req.ip || 'local';
  if (!allowRate(`reg:${ip}`, 15, 60_000)) {
    res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
    return;
  }
  const username = sanitizeText(req.body?.username, 20);
  const email = sanitizeText(req.body?.email, 120);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const avatarId = sanitizeText(req.body?.avatarId, 24) || 'knight';
  const dob = sanitizeText(req.body?.dob, 16);

  if (!USERNAME_RE.test(username)) {
    res.status(400).json({ error: 'Username must be 2–20 letters, numbers, spaces, _ or -.' });
    return;
  }
  if (!EMAIL_RE.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }
  const lowerUser = username.toLowerCase();
  const lowerEmail = email.toLowerCase();
  for (const u of Object.values(db.users)) {
    if (!u.isGuest && u.emailLower === lowerEmail) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    if (!u.isGuest && u.usernameLower === lowerUser) {
      res.status(409).json({ error: 'That username is already taken.' });
      return;
    }
  }
  const { salt, hash } = hashPassword(password);
  const user = createUserRecord({ username, email, passwordSalt: salt, passwordHash: hash, isGuest: false, avatarId, dob });
  const token = createSession(user.id);
  res.status(201).json({ token, user: toPrivateMe(user) });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const ip = req.ip || 'local';
  const now = Date.now();
  pruneLoginLockouts(now);
  if (!allowRate(`login:${ip}`, 40, 60_000)) {
    res.status(429).json({ error: 'Too many login requests. Please wait a minute.', retryAfterSec: 60 });
    return;
  }
  const identifier = sanitizeText(req.body?.identifier ?? req.body?.email ?? '', 120).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!identifier || !password) {
    res.status(400).json({ error: 'Enter your username/email and password.' });
    return;
  }

  const lockKey = `${ip}:${identifier}`;
  const current = loginLockouts.get(lockKey);
  if (current && current.lockedUntil > now) {
    const retryAfterSec = Math.max(1, Math.ceil((current.lockedUntil - now) / 1000));
    res.status(429).json({
      error: `Too many wrong passwords. Please wait ${retryAfterSec}s before trying again.`,
      retryAfterSec,
      lockedUntil: current.lockedUntil,
      attemptsRemaining: 0,
      maxAttempts: MAX_LOGIN_ATTEMPTS,
    });
    return;
  }
  if (current && current.lockedUntil > 0 && current.lockedUntil <= now) {
    loginLockouts.delete(lockKey);
  }

  const user = Object.values(db.users).find(
    (u) => !u.isGuest && (u.emailLower === identifier || u.usernameLower === identifier)
  );
  if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
    const prevAttempts = loginLockouts.get(lockKey)?.attempts ?? 0;
    const attempts = prevAttempts + 1;
    if (attempts >= MAX_LOGIN_ATTEMPTS) {
      const lockedUntil = now + LOGIN_LOCKOUT_MS;
      loginLockouts.set(lockKey, { attempts, lockedUntil, lastSeen: now });
      res.status(429).json({
        error: '5 wrong password attempts. Login is locked for 30 seconds.',
        retryAfterSec: Math.ceil(LOGIN_LOCKOUT_MS / 1000),
        lockedUntil,
        attemptsRemaining: 0,
        maxAttempts: MAX_LOGIN_ATTEMPTS,
      });
      return;
    }
    loginLockouts.set(lockKey, { attempts, lockedUntil: 0, lastSeen: now });
    const attemptsRemaining = MAX_LOGIN_ATTEMPTS - attempts;
    res.status(401).json({
      error: `Invalid username, email, or password. ${attemptsRemaining} attempt${attemptsRemaining === 1 ? '' : 's'} left before a 30s lock.`,
      attemptsRemaining,
      maxAttempts: MAX_LOGIN_ATTEMPTS,
    });
    return;
  }

  loginLockouts.delete(lockKey);
  const token = createSession(user.id);
  res.json({ token, user: toPrivateMe(user) });
});

app.post('/api/auth/guest', (req: Request, res: Response) => {
  const ip = req.ip || 'local';
  if (!allowRate(`guest:${ip}`, 25, 60_000)) {
    res.status(429).json({ error: 'Too many requests.' });
    return;
  }
  const existingGuestId = sanitizeText(req.body?.guestId, 40);
  const username = sanitizeText(req.body?.username, 20);
  const avatarId = sanitizeText(req.body?.avatarId, 24) || 'knight';

  if (!USERNAME_RE.test(username)) {
    res.status(400).json({ error: 'Please choose a player name (2–20 characters) before entering.' });
    return;
  }

  if (existingGuestId && db.users[existingGuestId] && db.users[existingGuestId].isGuest) {
    const existing = db.users[existingGuestId];
    existing.username = username;
    existing.usernameLower = username.toLowerCase();
    existing.avatarId = avatarId;
    existing.lastSeenAt = Date.now();
    scheduleSave();
    const token = createSession(existing.id);
    res.json({ token, user: toPrivateMe(existing) });
    return;
  }

  const user = createUserRecord({
    username,
    email: '',
    passwordSalt: '',
    passwordHash: '',
    isGuest: true,
    avatarId,
  });
  const token = createSession(user.id);
  res.status(201).json({ token, user: toPrivateMe(user) });
});

app.post('/api/auth/upgrade-guest', requireAuth, (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  if (!user.isGuest) {
    res.status(400).json({ error: 'Account is already permanent.' });
    return;
  }
  const username = sanitizeText(req.body?.username, 20) || user.username;
  const email = sanitizeText(req.body?.email, 120);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!USERNAME_RE.test(username)) {
    res.status(400).json({ error: 'Username must be 2–20 letters, numbers, spaces, _ or -.' });
    return;
  }
  if (!EMAIL_RE.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  const lowerEmail = email.toLowerCase();
  const lowerUser = username.toLowerCase();
  for (const other of Object.values(db.users)) {
    if (other.id === user.id || other.isGuest) continue;
    if (other.emailLower === lowerEmail) {
      res.status(409).json({ error: 'That email is already registered to another account.' });
      return;
    }
    if (other.usernameLower === lowerUser) {
      res.status(409).json({ error: 'That username is already taken.' });
      return;
    }
  }

  const { salt, hash } = hashPassword(password);
  user.username = username;
  user.usernameLower = lowerUser;
  user.email = email;
  user.emailLower = lowerEmail;
  user.passwordSalt = salt;
  user.passwordHash = hash;
  user.isGuest = false;
  scheduleSave();
  res.json({ user: toPrivateMe(user) });
});

app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res: Response) => {
  if (req.sessionToken) {
    delete db.sessions[req.sessionToken];
    scheduleSave();
  }
  res.json({ ok: true });
});

app.get('/api/me', requireAuth, (req: AuthedRequest, res: Response) => {
  res.json({ user: toPrivateMe(req.user!) });
});

app.patch('/api/me/profile', requireAuth, (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  if (typeof req.body?.avatarId === 'string') user.avatarId = sanitizeText(req.body.avatarId, 24) || user.avatarId;
  if (typeof req.body?.profileBg === 'string') user.profileBg = sanitizeText(req.body.profileBg, 24) || user.profileBg;
  if (typeof req.body?.title === 'string') user.title = sanitizeText(req.body.title, 32) || user.title;
  if (typeof req.body?.featuredBadge === 'string') user.featuredBadge = sanitizeText(req.body.featuredBadge, 32);
  if (typeof req.body?.favouriteClass === 'string') user.favouriteClass = sanitizeText(req.body.favouriteClass, 24);
  if (req.body?.statusPref === 'online' || req.body?.statusPref === 'away' || req.body?.statusPref === 'dnd') {
    user.statusPref = req.body.statusPref;
    notifyFriendsPresence(user.id);
  }
  if (req.body?.privacy === 'public' || req.body?.privacy === 'friends' || req.body?.privacy === 'private') {
    user.privacy = req.body.privacy;
  }
  scheduleSave();
  res.json({ user: toPrivateMe(user) });
});

app.post('/api/me/notifications/read', requireAuth, (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  for (const n of user.notifications) n.read = true;
  scheduleSave();
  res.json({ user: toPrivateMe(user) });
});

app.post('/api/me/progress', requireAuth, (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  const body = req.body || {};
  const clampDelta = (val: unknown, max: number) => {
    const n = Number(val);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.min(max, Math.floor(n));
  };

  const tilesMined = clampDelta(body.tilesMined, 250);
  const enemiesKilled = clampDelta(body.enemiesKilled, 50);
  const bossesDefeated = clampDelta(body.bossesDefeated, 5);
  const itemsCrafted = clampDelta(body.itemsCrafted, 50);
  const fishCaught = clampDelta(body.fishCaught, 20);
  const cropsHarvested = clampDelta(body.cropsHarvested, 20);
  const worldsExplored = clampDelta(body.worldsExplored, 5);
  const playtimeSec = clampDelta(body.playtimeSec, 600);

  user.stats.tilesMined += tilesMined;
  user.stats.enemiesKilled += enemiesKilled;
  user.stats.bossesDefeated += bossesDefeated;
  user.stats.itemsCrafted += itemsCrafted;
  user.stats.fishCaught += fishCaught;
  user.stats.cropsHarvested += cropsHarvested;
  user.stats.worldsExplored += worldsExplored;
  user.stats.playtimeSec += playtimeSec;

  const xpGain =
    tilesMined * 1 +
    enemiesKilled * 15 +
    bossesDefeated * 120 +
    itemsCrafted * 8 +
    fishCaught * 12 +
    cropsHarvested * 16;
  user.xp += xpGain;

  if (Array.isArray(body.achievements)) {
    for (const ach of body.achievements.slice(0, 20)) {
      const id = sanitizeText(ach, 40);
      if (id && !user.achievements.includes(id)) {
        user.achievements.push(id);
        user.xp += 35;
      }
    }
  }

  evaluateBadges(user);
  scheduleSave();
  res.json({ user: toPrivateMe(user) });
});

app.post('/api/quests/:questId/claim', requireAuth, (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  const questId = sanitizeText(req.params.questId, 40);
  const quest = QUEST_TARGETS.find((q) => q.id === questId);
  if (!quest) {
    res.status(404).json({ error: 'Quest not found.' });
    return;
  }
  if (user.claimedQuests.includes(quest.id)) {
    res.json({ user: toPrivateMe(user), alreadyClaimed: true });
    return;
  }
  const value = quest.metric === 'friendsCount' ? user.friends.length : user.stats[quest.metric];
  if (value < quest.target) {
    res.status(400).json({ error: 'Quest is not complete yet.' });
    return;
  }
  user.claimedQuests.push(quest.id);
  user.xp += quest.rewardXp;
  user.coins += quest.rewardCoins;
  evaluateBadges(user);
  scheduleSave();
  res.json({ user: toPrivateMe(user), rewardXp: quest.rewardXp, rewardCoins: quest.rewardCoins });
});

// --- Friends & social ---
app.get('/api/users/search', requireAuth, (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  if (!allowRate(`search:${user.id}`, 30, 60_000)) {
    res.status(429).json({ error: 'Searching too quickly. Wait a moment.' });
    return;
  }
  const q = sanitizeText(req.query.q, 40).toLowerCase();
  if (q.length < 2) {
    res.json({ users: [] });
    return;
  }
  const results = Object.values(db.users)
    .filter((u) => {
      if (u.id === user.id) return false;
      if (user.blocked.includes(u.id) || u.blocked.includes(user.id)) return false;
      const exactIdOrCode =
        u.id.toLowerCase() === q || u.friendCode.toLowerCase() === q;
      const canMatchName = canSeePlayerName(user, u) && u.usernameLower.includes(q);
      return exactIdOrCode || canMatchName;
    })
    .slice(0, 15)
    .map((u) => toPublicSummary(u, user));
  res.json({ users: results });
});

app.get('/api/users/:userId/profile', requireAuth, (req: AuthedRequest, res: Response) => {
  const me = req.user!;
  const target = db.users[sanitizeText(req.params.userId, 40)];
  if (!target || target.blocked.includes(me.id)) {
    res.status(404).json({ error: 'Player not found.' });
    return;
  }
  const isFriend = me.friends.includes(target.id);
  if (target.privacy === 'private' && target.id !== me.id) {
    res.json({ profile: { ...toPublicSummary(target, me), private: true } });
    return;
  }
  if (target.privacy === 'friends' && !isFriend && target.id !== me.id) {
    res.json({ profile: { ...toPublicSummary(target, me), private: true } });
    return;
  }
  res.json({
    profile: {
      ...toPublicSummary(target, me),
      stats: target.stats,
      achievements: target.achievements,
      badges: target.badges,
      private: false,
    },
  });
});

app.post('/api/friends/request', requireAuth, (req: AuthedRequest, res: Response) => {
  const me = req.user!;
  if (!allowRate(`fr:${me.id}`, 20, 60_000)) {
    res.status(429).json({ error: 'Too many friend requests. Please slow down.' });
    return;
  }
  const targetQuery = sanitizeText(req.body?.target ?? '', 40).toLowerCase();
  if (!targetQuery) {
    res.status(400).json({ error: 'Enter a username, player ID, or friend code.' });
    return;
  }
  const target = Object.values(db.users).find(
    (u) =>
      u.id.toLowerCase() === targetQuery ||
      u.friendCode.toLowerCase() === targetQuery ||
      (areInSameRoom(me.id, u.id) && u.usernameLower === targetQuery)
  );
  if (!target || target.id === me.id) {
    res.status(404).json({ error: 'Player not found.' });
    return;
  }
  if (me.blocked.includes(target.id) || target.blocked.includes(me.id)) {
    res.status(403).json({ error: 'Unable to send friend request to this player.' });
    return;
  }
  if (me.friends.includes(target.id)) {
    res.status(409).json({ error: 'Already friends!' });
    return;
  }
  if (me.outgoingRequests.includes(target.id)) {
    res.status(409).json({ error: 'Friend request already pending.' });
    return;
  }

  // If the other player already requested us, auto-accept
  if (me.incomingRequests.includes(target.id)) {
    me.incomingRequests = me.incomingRequests.filter((id) => id !== target.id);
    target.outgoingRequests = target.outgoingRequests.filter((id) => id !== me.id);
    me.friends.push(target.id);
    target.friends.push(me.id);
    addNotification(target, {
      type: 'friend_accepted',
      fromUserId: me.id,
      fromUsername: me.username,
      message: `${me.username} accepted your friend request!`,
    });
    scheduleSave();
    res.json({ user: toPrivateMe(me), accepted: true });
    return;
  }

  const senderLabel = canSeePlayerName(target, me) ? me.username : maskedPlayerName(me);
  me.outgoingRequests.push(target.id);
  target.incomingRequests.push(me.id);
  addNotification(target, {
    type: 'friend_request',
    fromUserId: me.id,
    fromUsername: senderLabel,
    message: `${senderLabel} (${me.friendCode}) sent you a friend request.`,
  });
  scheduleSave();
  res.json({ user: toPrivateMe(me) });
});

app.post('/api/friends/respond', requireAuth, (req: AuthedRequest, res: Response) => {
  const me = req.user!;
  const fromId = sanitizeText(req.body?.userId, 40);
  const action = req.body?.action;
  const other = db.users[fromId];
  me.incomingRequests = me.incomingRequests.filter((id) => id !== fromId);
  if (other) other.outgoingRequests = other.outgoingRequests.filter((id) => id !== me.id);

  if (action === 'accept' && other) {
    if (!me.friends.includes(other.id)) me.friends.push(other.id);
    if (!other.friends.includes(me.id)) other.friends.push(me.id);
    addNotification(other, {
      type: 'friend_accepted',
      fromUserId: me.id,
      fromUsername: me.username,
      message: `${me.username} accepted your friend request!`,
    });
    notifyFriendsPresence(me.id);
    notifyFriendsPresence(other.id);
  } else if (action === 'block' && other) {
    me.friends = me.friends.filter((id) => id !== other.id);
    other.friends = other.friends.filter((id) => id !== me.id);
    if (!me.blocked.includes(other.id)) me.blocked.push(other.id);
  }
  scheduleSave();
  res.json({ user: toPrivateMe(me) });
});

app.delete('/api/friends/:friendId', requireAuth, (req: AuthedRequest, res: Response) => {
  const me = req.user!;
  const fid = sanitizeText(req.params.friendId, 40);
  me.friends = me.friends.filter((id) => id !== fid);
  const other = db.users[fid];
  if (other) {
    other.friends = other.friends.filter((id) => id !== me.id);
  }
  scheduleSave();
  res.json({ user: toPrivateMe(me) });
});

app.post('/api/friends/report', requireAuth, (req: AuthedRequest, res: Response) => {
  const me = req.user!;
  if (!allowRate(`rep:${me.id}`, 10, 60_000)) {
    res.status(429).json({ error: 'Too many reports.' });
    return;
  }
  const targetId = sanitizeText(req.body?.targetId, 40);
  const reason = sanitizeText(req.body?.reason, 200);
  if (!targetId || !db.users[targetId]) {
    res.status(404).json({ error: 'Player not found.' });
    return;
  }
  db.reports.push({
    id: `rpt_${crypto.randomBytes(6).toString('hex')}`,
    reporterId: me.id,
    targetId,
    reason,
    createdAt: Date.now(),
  });
  scheduleSave();
  res.json({ ok: true });
});

// --- Leaderboard ---
app.get('/api/leaderboard', requireAuth, (req: AuthedRequest, res: Response) => {
  const viewer = req.user!;
  const ranked = Object.values(db.users)
    .filter((u) => u.privacy !== 'private')
    .sort((a, b) => b.xp - a.xp || b.stats.bossesDefeated - a.stats.bossesDefeated)
    .slice(0, 25)
    .map((u) => ({
      ...toPublicSummary(u, viewer),
      xp: u.xp,
      bossesDefeated: u.stats.bossesDefeated,
      achievementsCount: u.achievements.length,
    }));
  res.json({ leaderboard: ranked });
});

// --- Multiplayer Rooms (up to 5 players) ---
app.get('/api/rooms', requireAuth, (req: AuthedRequest, res: Response) => {
  const me = req.user!;
  const rooms = Object.values(db.rooms)
    .filter((r) => !r.isPrivate || r.hostId === me.id || r.invitedUserIds.includes(me.id))
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 30)
    .map((r) => toRoomSummary(r, me));
  res.json({ rooms });
});

app.post('/api/rooms', requireAuth, (req: AuthedRequest, res: Response) => {
  const me = req.user!;
  const name = sanitizeText(req.body?.name, 28) || `${me.username}'s Realm`;
  const isPrivate = Boolean(req.body?.isPrivate);
  const worldSize =
    req.body?.worldSize === 'medium' || req.body?.worldSize === 'large'
      ? req.body.worldSize
      : 'small';
  const evilId = req.body?.evilId === 'crimson' ? 'crimson' : 'corruption';
  const rawSeed = Number(req.body?.seed);
  const seed = Number.isFinite(rawSeed) && rawSeed > 0
    ? Math.floor(Math.abs(rawSeed))
    : crypto.randomInt(10000, 999999);

  let code = makeRoomCode();
  const codes = new Set(Object.values(db.rooms).map((r) => r.code));
  while (codes.has(code)) code = makeRoomCode();

  const room: RoomRecord = {
    id: `rm_${crypto.randomBytes(6).toString('hex')}`,
    code,
    name,
    hostId: me.id,
    hostUsername: me.username,
    isPrivate,
    seed,
    worldSize,
    evilId,
    maxPlayers: MAX_ROOM_PLAYERS,
    invitedUserIds: [me.id],
    tileDeltas: [],
    chat: [],
    createdAt: Date.now(),
  };
  db.rooms[room.id] = room;
  me.stats.coopRoomsJoined += 1;
  me.stats.worldsExplored += 1;
  evaluateBadges(me);
  scheduleSave();
  res.status(201).json({ room: toRoomSummary(room, me) });
});

app.post('/api/rooms/join', requireAuth, (req: AuthedRequest, res: Response) => {
  const me = req.user!;
  const roomId = sanitizeText(req.body?.roomId, 40);
  const code = sanitizeText(req.body?.code, 12).toUpperCase();
  const room = Object.values(db.rooms).find((r) => (roomId && r.id === roomId) || (code && r.code === code));
  if (!room) {
    res.status(404).json({ error: 'Room not found.' });
    return;
  }
  const currentCount = roomSockets.get(room.id)?.size ?? 0;
  if (currentCount >= room.maxPlayers) {
    res.status(409).json({ error: 'Room is full (5/5 players).' });
    return;
  }
  if (room.isPrivate && !code && room.hostId !== me.id && !room.invitedUserIds.includes(me.id)) {
    res.status(403).json({ error: 'Private room requires an invite or room code.' });
    return;
  }
  if (!room.invitedUserIds.includes(me.id)) {
    room.invitedUserIds.push(me.id);
  }
  me.stats.coopRoomsJoined += 1;
  evaluateBadges(me);
  scheduleSave();
  res.json({ room: toRoomSummary(room, me) });
});

app.post('/api/rooms/:roomId/invite', requireAuth, (req: AuthedRequest, res: Response) => {
  const me = req.user!;
  const room = db.rooms[sanitizeText(req.params.roomId, 40)];
  const friendId = sanitizeText(req.body?.friendId, 40);
  const friend = db.users[friendId];
  if (!room || !friend) {
    res.status(404).json({ error: 'Room or friend not found.' });
    return;
  }
  if (!me.friends.includes(friend.id)) {
    res.status(403).json({ error: 'You can only invite friends.' });
    return;
  }
  if (!room.invitedUserIds.includes(friend.id)) {
    room.invitedUserIds.push(friend.id);
  }
  addNotification(friend, {
    type: 'room_invite',
    fromUserId: me.id,
    fromUsername: me.username,
    message: `${me.username} invited you to "${room.name}" (Code: ${room.code})`,
    roomId: room.id,
    roomCode: room.code,
  });
  scheduleSave();
  res.json({ ok: true });
});

async function startServer(): Promise<void> {
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let client: LiveClient | null = null;

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        return;
      }

      if (msg.type === 'auth') {
        const token = typeof msg.token === 'string' ? msg.token : '';
        const user = getUserFromToken(token);
        if (!user) {
          sendJson(ws, { type: 'error', message: 'Invalid session token' });
          ws.close();
          return;
        }
        client = {
          ws,
          userId: user.id,
          username: user.username,
          roomId: null,
          playerState: null,
          lastActivity: Date.now(),
        };
        liveClients.set(ws, client);
        let set = userSockets.get(user.id);
        if (!set) {
          set = new Set();
          userSockets.set(user.id, set);
        }
        set.add(ws);
        sendJson(ws, { type: 'auth:ok', userId: user.id });
        notifyFriendsPresence(user.id);
        return;
      }

      if (!client) return;
      client.lastActivity = Date.now();

      if (msg.type === 'room:join') {
        const roomId = sanitizeText(msg.roomId, 40);
        const room = db.rooms[roomId];
        if (!room) {
          sendJson(ws, { type: 'error', message: 'Room not found' });
          return;
        }
        if (room.isPrivate && room.hostId !== client.userId && !room.invitedUserIds.includes(client.userId)) {
          sendJson(ws, { type: 'error', message: 'Private room requires an invite or room code' });
          return;
        }
        const existingSet = roomSockets.get(roomId) ?? new Set<WebSocket>();
        if (!existingSet.has(ws) && existingSet.size >= room.maxPlayers) {
          sendJson(ws, { type: 'error', message: 'Room is full (5/5)' });
          return;
        }
        // Leave previous room first
        if (client.roomId && client.roomId !== roomId) {
          const prevSet = roomSockets.get(client.roomId);
          prevSet?.delete(ws);
          broadcastToRoom(client.roomId, { type: 'player:left', userId: client.userId });
        }
        client.roomId = roomId;
        existingSet.add(ws);
        roomSockets.set(roomId, existingSet);

        const peers: Array<Record<string, unknown>> = [];
        for (const peerWs of existingSet) {
          if (peerWs === ws) continue;
          const peer = liveClients.get(peerWs);
          if (peer && peer.playerState) {
            peers.push({
              id: peer.userId,
              username: peer.username,
              ...peer.playerState,
            });
          }
        }
        sendJson(ws, {
          type: 'room:init',
          room: toRoomSummary(room),
          tileDeltas: room.tileDeltas,
          chat: room.chat.slice(-40),
          peers,
        });
        broadcastToRoom(
          roomId,
          { type: 'player:joined', userId: client.userId, username: client.username },
          ws
        );
        notifyFriendsPresence(client.userId);
        return;
      }

      if (msg.type === 'room:leave' && client.roomId) {
        const prevRoom = client.roomId;
        roomSockets.get(prevRoom)?.delete(ws);
        client.roomId = null;
        broadcastToRoom(prevRoom, { type: 'player:left', userId: client.userId });
        notifyFriendsPresence(client.userId);
        return;
      }

      if (!client.roomId) return;
      const room = db.rooms[client.roomId];
      if (!room) return;

      if (msg.type === 'player:state') {
        const x = Number(msg.x);
        const y = Number(msg.y);
        const facing = msg.facing === -1 ? -1 : 1;
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        client.playerState = {
          x: Math.round(x),
          y: Math.round(y),
          facing,
          appearance: msg.appearance,
        };
        broadcastToRoom(
          client.roomId,
          {
            type: 'player:state',
            id: client.userId,
            username: client.username,
            x: client.playerState.x,
            y: client.playerState.y,
            facing,
            appearance: msg.appearance,
          },
          ws
        );
        return;
      }

      if (msg.type === 'tile:update') {
        const tx = Math.floor(Number(msg.tx));
        const ty = Math.floor(Number(msg.ty));
        const tileId = Math.floor(Number(msg.tileId));
        if (!Number.isFinite(tx) || !Number.isFinite(ty) || !Number.isFinite(tileId)) return;
        if (tx < 0 || ty < 0 || tx > 1024 || ty > 512 || tileId < 0 || tileId > 255) return;

        // Idempotent last-write-wins update
        const existingIdx = room.tileDeltas.findIndex(([x, y]) => x === tx && y === ty);
        if (existingIdx >= 0) {
          room.tileDeltas[existingIdx][2] = tileId;
        } else {
          room.tileDeltas.push([tx, ty, tileId]);
          if (room.tileDeltas.length > MAX_TILE_DELTAS) room.tileDeltas.shift();
        }
        scheduleSave();
        broadcastToRoom(
          client.roomId,
          { type: 'tile:update', tx, ty, tileId, byUserId: client.userId },
          ws
        );
        return;
      }

      if (msg.type === 'room:chat') {
        const text = sanitizeText(msg.text, 240);
        if (!text) return;
        const entry = {
          id: `msg_${crypto.randomBytes(5).toString('hex')}`,
          userId: client.userId,
          username: client.username,
          text,
          at: Date.now(),
        };
        room.chat.push(entry);
        if (room.chat.length > 80) room.chat.shift();
        scheduleSave();
        broadcastToRoom(client.roomId, { type: 'room:chat', message: entry });
        return;
      }

      if (msg.type === 'room:boss') {
        const bossId = sanitizeText(msg.bossId, 40);
        if (!bossId) return;
        broadcastToRoom(
          client.roomId,
          { type: 'room:boss', bossId, byUsername: client.username },
          ws
        );
      }
    });

    ws.on('close', () => {
      if (!client) return;
      liveClients.delete(ws);
      const set = userSockets.get(client.userId);
      if (set) {
        set.delete(ws);
        if (set.size === 0) userSockets.delete(client.userId);
      }
      if (client.roomId) {
        roomSockets.get(client.roomId)?.delete(ws);
        broadcastToRoom(client.roomId, { type: 'player:left', userId: client.userId });
      }
      notifyFriendsPresence(client.userId);
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Realamor server listening on http://localhost:${PORT}`);
  });
}

void startServer();
