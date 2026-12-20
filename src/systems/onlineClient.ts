/**
 * Real REST + WebSocket client for Veyloria accounts, friends, notifications,
 * missions, achievements, leaderboard, and 5-player multiplayer rooms.
 * Permanent auth Bearer tokens are kept strictly in JS memory; only an optional
 * guestId string is saved locally so guests can resume on the same device.
 */

import type { CharacterAppearance } from '../data/classes';
import type { WorldEvilId, WorldSizeId } from '../world/chunks';

export type PresenceStatus = 'online' | 'playing' | 'away' | 'dnd' | 'offline';
export type PrivacyLevel = 'public' | 'friends' | 'private';

export interface OnlineStats {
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

export interface OnlineNotification {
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

export interface PublicPlayer {
  id: string;
  username: string;
  nameHidden?: boolean;
  isGuest: boolean;
  friendCode: string;
  avatarId: string;
  profileBg: string;
  title: string;
  featuredBadge: string;
  favouriteClass: string;
  level: number;
  status: PresenceStatus;
  roomId: string | null;
  roomName: string | null;
  lastSeenAt: number;
}

export interface OnlineUser extends Omit<PublicPlayer, 'status' | 'roomId' | 'roomName' | 'lastSeenAt'> {
  email: string;
  statusPref: 'online' | 'away' | 'dnd';
  privacy: PrivacyLevel;
  xp: number;
  coins: number;
  stats: OnlineStats;
  achievements: string[];
  claimedQuests: string[];
  badges: string[];
  friends: PublicPlayer[];
  incomingRequests: PublicPlayer[];
  outgoingRequests: PublicPlayer[];
  blockedCount: number;
  notifications: OnlineNotification[];
  createdAt: number;
}

export interface MultiplayerRoomSummary {
  id: string;
  code: string;
  name: string;
  hostId: string;
  hostUsername: string;
  isPrivate: boolean;
  seed: number;
  worldSize: WorldSizeId;
  evilId: WorldEvilId;
  maxPlayers: number;
  playerCount: number;
  createdAt: number;
}

export interface RoomChatMessage {
  id: string;
  userId: string;
  username: string;
  text: string;
  at: number;
}

export interface RemotePlayerState {
  id: string;
  username: string;
  x: number;
  y: number;
  facing: 1 | -1;
  appearance: CharacterAppearance;
  lastSeen: number;
}

export interface LeaderboardEntry extends PublicPlayer {
  xp: number;
  bossesDefeated: number;
  achievementsCount: number;
}

export class ApiError extends Error {
  status: number;
  retryAfterSec?: number;
  attemptsRemaining?: number;
  maxAttempts?: number;
  lockedUntil?: number;

  constructor(
    message: string,
    status: number,
    meta?: {
      retryAfterSec?: number;
      attemptsRemaining?: number;
      maxAttempts?: number;
      lockedUntil?: number;
    }
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.retryAfterSec = meta?.retryAfterSec;
    this.attemptsRemaining = meta?.attemptsRemaining;
    this.maxAttempts = meta?.maxAttempts;
    this.lockedUntil = meta?.lockedUntil;
  }
}

const GUEST_ID_KEY = 'veyloria_guest_id_v1';

class OnlineClient {
  private token: string | null = null;
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private activeRoomId: string | null = null;
  private intentionalClose = false;

  user: OnlineUser | null = null;
  connected = false;
  pingMs = 0;

  onUserChange?: (user: OnlineUser | null) => void;
  onNotification?: (notif: OnlineNotification) => void;
  onRoomInit?: (payload: {
    room: MultiplayerRoomSummary;
    tileDeltas: Array<[number, number, number]>;
    chat: RoomChatMessage[];
    peers: Array<{ id: string; username: string; x: number; y: number; facing: 1 | -1; appearance: CharacterAppearance }>;
  }) => void;
  onPeerState?: (peer: Omit<RemotePlayerState, 'lastSeen'>) => void;
  onPeerJoined?: (info: { userId: string; username: string }) => void;
  onPeerLeft?: (userId: string) => void;
  onTileUpdate?: (tx: number, ty: number, tileId: number) => void;
  onChatMessage?: (msg: RoomChatMessage) => void;
  onRoomBoss?: (bossId: string, byUsername: string) => void;
  onPresenceUpdate?: (userId: string, status: PresenceStatus, roomId: string | null, roomName: string | null) => void;

  getSavedGuestId(): string | null {
    try {
      return localStorage.getItem(GUEST_ID_KEY);
    } catch {
      return null;
    }
  }

  private setSavedGuestId(id: string | null): void {
    try {
      if (id) localStorage.setItem(GUEST_ID_KEY, id);
      else localStorage.removeItem(GUEST_ID_KEY);
    } catch {
      // ignore
    }
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    };
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }
    const start = performance.now();
    const res = await fetch(path, { ...init, headers });
    this.pingMs = Math.max(1, Math.round(performance.now() - start));
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      retryAfterSec?: number;
      attemptsRemaining?: number;
      maxAttempts?: number;
      lockedUntil?: number;
    };
    if (!res.ok) {
      throw new ApiError(data.error || `Request failed (${res.status})`, res.status, {
        retryAfterSec: data.retryAfterSec,
        attemptsRemaining: data.attemptsRemaining,
        maxAttempts: data.maxAttempts,
        lockedUntil: data.lockedUntil,
      });
    }
    return data as T;
  }

  private setAuth(token: string, user: OnlineUser): void {
    this.token = token;
    this.user = user;
    if (user.isGuest) this.setSavedGuestId(user.id);
    else this.setSavedGuestId(null);
    this.onUserChange?.(user);
    this.connectWs();
  }

  async register(params: {
    username: string;
    email: string;
    password: string;
    avatarId: string;
    dob?: string;
  }): Promise<OnlineUser> {
    const data = await this.request<{ token: string; user: OnlineUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    this.setAuth(data.token, data.user);
    return data.user;
  }

  async login(identifier: string, password: string): Promise<OnlineUser> {
    const data = await this.request<{ token: string; user: OnlineUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    this.setAuth(data.token, data.user);
    return data.user;
  }

  async continueAsGuest(username: string, avatarId: string): Promise<OnlineUser> {
    const data = await this.request<{ token: string; user: OnlineUser }>('/api/auth/guest', {
      method: 'POST',
      body: JSON.stringify({ username, avatarId, guestId: this.getSavedGuestId() ?? undefined }),
    });
    this.setAuth(data.token, data.user);
    return data.user;
  }

  async upgradeGuest(params: { username: string; email: string; password: string }): Promise<OnlineUser> {
    const data = await this.request<{ user: OnlineUser }>('/api/auth/upgrade-guest', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    this.user = data.user;
    this.setSavedGuestId(null);
    this.onUserChange?.(data.user);
    return data.user;
  }

  async logout(): Promise<void> {
    try {
      if (this.token) {
        await this.request('/api/auth/logout', { method: 'POST' });
      }
    } catch {
      // ignore logout network errors
    }
    this.token = null;
    this.user = null;
    this.activeRoomId = null;
    this.disconnectWs();
    this.onUserChange?.(null);
  }

  async refreshMe(): Promise<OnlineUser | null> {
    if (!this.token) return null;
    try {
      const data = await this.request<{ user: OnlineUser }>('/api/me');
      this.user = data.user;
      this.onUserChange?.(data.user);
      return data.user;
    } catch {
      return null;
    }
  }

  async updateProfile(patch: Partial<{
    avatarId: string;
    profileBg: string;
    title: string;
    featuredBadge: string;
    favouriteClass: string;
    statusPref: 'online' | 'away' | 'dnd';
    privacy: PrivacyLevel;
  }>): Promise<OnlineUser> {
    const data = await this.request<{ user: OnlineUser }>('/api/me/profile', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    this.user = data.user;
    this.onUserChange?.(data.user);
    return data.user;
  }

  async markNotificationsRead(): Promise<void> {
    if (!this.token) return;
    const data = await this.request<{ user: OnlineUser }>('/api/me/notifications/read', { method: 'POST' });
    this.user = data.user;
    this.onUserChange?.(data.user);
  }

  async reportProgress(delta: Partial<OnlineStats> & { achievements?: string[] }): Promise<void> {
    if (!this.token) return;
    try {
      const data = await this.request<{ user: OnlineUser }>('/api/me/progress', {
        method: 'POST',
        body: JSON.stringify(delta),
      });
      this.user = data.user;
      this.onUserChange?.(data.user);
    } catch {
      // Keep gameplay smooth if offline
    }
  }

  async claimQuest(questId: string): Promise<{ rewardXp?: number; rewardCoins?: number }> {
    const data = await this.request<{ user: OnlineUser; rewardXp?: number; rewardCoins?: number }>(
      `/api/quests/${encodeURIComponent(questId)}/claim`,
      { method: 'POST' }
    );
    this.user = data.user;
    this.onUserChange?.(data.user);
    return { rewardXp: data.rewardXp, rewardCoins: data.rewardCoins };
  }

  async searchUsers(q: string): Promise<PublicPlayer[]> {
    const data = await this.request<{ users: PublicPlayer[] }>(
      `/api/users/search?q=${encodeURIComponent(q)}`
    );
    return data.users;
  }

  async getPlayerProfile(userId: string): Promise<{
    id: string;
    username: string;
    avatarId: string;
    profileBg: string;
    title: string;
    level: number;
    status: PresenceStatus;
    private: boolean;
    stats?: OnlineStats;
    achievements?: string[];
    badges?: string[];
  }> {
    const data = await this.request<{ profile: ReturnType<OnlineClient['getPlayerProfile']> extends Promise<infer R> ? R : never }>(
      `/api/users/${encodeURIComponent(userId)}/profile`
    );
    return data.profile;
  }

  async sendFriendRequest(target: string): Promise<OnlineUser> {
    const data = await this.request<{ user: OnlineUser }>('/api/friends/request', {
      method: 'POST',
      body: JSON.stringify({ target }),
    });
    this.user = data.user;
    this.onUserChange?.(data.user);
    return data.user;
  }

  async respondFriendRequest(userId: string, action: 'accept' | 'decline' | 'block'): Promise<OnlineUser> {
    const data = await this.request<{ user: OnlineUser }>('/api/friends/respond', {
      method: 'POST',
      body: JSON.stringify({ userId, action }),
    });
    this.user = data.user;
    this.onUserChange?.(data.user);
    return data.user;
  }

  async removeFriend(friendId: string): Promise<OnlineUser> {
    const data = await this.request<{ user: OnlineUser }>(
      `/api/friends/${encodeURIComponent(friendId)}`,
      { method: 'DELETE' }
    );
    this.user = data.user;
    this.onUserChange?.(data.user);
    return data.user;
  }

  async reportPlayer(targetId: string, reason: string): Promise<void> {
    await this.request('/api/friends/report', {
      method: 'POST',
      body: JSON.stringify({ targetId, reason }),
    });
  }

  async getLeaderboard(): Promise<LeaderboardEntry[]> {
    const data = await this.request<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard');
    return data.leaderboard;
  }

  async listRooms(): Promise<MultiplayerRoomSummary[]> {
    const data = await this.request<{ rooms: MultiplayerRoomSummary[] }>('/api/rooms');
    return data.rooms;
  }

  async createRoom(params: {
    name: string;
    isPrivate: boolean;
    worldSize: WorldSizeId;
    evilId: WorldEvilId;
    seed?: number;
  }): Promise<MultiplayerRoomSummary> {
    const data = await this.request<{ room: MultiplayerRoomSummary }>('/api/rooms', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    return data.room;
  }

  async joinRoomHttp(params: { roomId?: string; code?: string }): Promise<MultiplayerRoomSummary> {
    const data = await this.request<{ room: MultiplayerRoomSummary }>('/api/rooms/join', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    return data.room;
  }

  async inviteFriendToRoom(roomId: string, friendId: string): Promise<void> {
    await this.request(`/api/rooms/${encodeURIComponent(roomId)}/invite`, {
      method: 'POST',
      body: JSON.stringify({ friendId }),
    });
  }

  // --- WebSocket real-time channel ---
  connectWs(): void {
    if (!this.token || typeof window === 'undefined') return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.intentionalClose = false;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    this.ws = ws;

    ws.onopen = () => {
      if (this.token) {
        ws.send(JSON.stringify({ type: 'auth', token: this.token }));
      }
    };

    ws.onmessage = (evt) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(evt.data)) as Record<string, unknown>;
      } catch {
        return;
      }

      if (msg.type === 'auth:ok') {
        this.connected = true;
        if (this.activeRoomId) {
          ws.send(JSON.stringify({ type: 'room:join', roomId: this.activeRoomId }));
        }
        return;
      }
      if (msg.type === 'notification' && msg.notification) {
        this.onNotification?.(msg.notification as OnlineNotification);
        void this.refreshMe();
        return;
      }
      if (msg.type === 'presence:update') {
        this.onPresenceUpdate?.(
          String(msg.userId),
          msg.status as PresenceStatus,
          (msg.roomId as string | null) ?? null,
          (msg.roomName as string | null) ?? null
        );
        return;
      }
      if (msg.type === 'room:init') {
        this.onRoomInit?.({
          room: msg.room as MultiplayerRoomSummary,
          tileDeltas: (msg.tileDeltas as Array<[number, number, number]>) ?? [],
          chat: (msg.chat as RoomChatMessage[]) ?? [],
          peers: (msg.peers as Array<{ id: string; username: string; x: number; y: number; facing: 1 | -1; appearance: CharacterAppearance }>) ?? [],
        });
        return;
      }
      if (msg.type === 'player:state') {
        this.onPeerState?.({
          id: String(msg.id),
          username: String(msg.username ?? 'Player'),
          x: Number(msg.x),
          y: Number(msg.y),
          facing: msg.facing === -1 ? -1 : 1,
          appearance: msg.appearance as CharacterAppearance,
        });
        return;
      }
      if (msg.type === 'player:joined') {
        this.onPeerJoined?.({ userId: String(msg.userId), username: String(msg.username) });
        return;
      }
      if (msg.type === 'player:left') {
        this.onPeerLeft?.(String(msg.userId));
        return;
      }
      if (msg.type === 'tile:update') {
        this.onTileUpdate?.(Number(msg.tx), Number(msg.ty), Number(msg.tileId));
        return;
      }
      if (msg.type === 'room:chat' && msg.message) {
        this.onChatMessage?.(msg.message as RoomChatMessage);
        return;
      }
      if (msg.type === 'room:boss') {
        this.onRoomBoss?.(String(msg.bossId), String(msg.byUsername));
      }
    };

    ws.onclose = () => {
      this.connected = false;
      this.ws = null;
      if (!this.intentionalClose && this.token) {
        if (this.reconnectTimer !== null) window.clearTimeout(this.reconnectTimer);
        this.reconnectTimer = window.setTimeout(() => this.connectWs(), 2500);
      }
    };
  }

  disconnectWs(): void {
    this.intentionalClose = true;
    this.connected = false;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
  }

  joinWsRoom(roomId: string): void {
    this.activeRoomId = roomId;
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.connected) {
      this.ws.send(JSON.stringify({ type: 'room:join', roomId }));
    } else {
      this.connectWs();
    }
  }

  leaveWsRoom(): void {
    this.activeRoomId = null;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'room:leave' }));
    }
  }

  sendPlayerState(x: number, y: number, facing: 1 | -1, appearance: CharacterAppearance): void {
    if (!this.activeRoomId || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'player:state', x: Math.round(x), y: Math.round(y), facing, appearance }));
  }

  sendTileUpdate(tx: number, ty: number, tileId: number): void {
    if (!this.activeRoomId || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'tile:update', tx, ty, tileId }));
  }

  sendChat(text: string): void {
    if (!this.activeRoomId || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'room:chat', text }));
  }

  sendBossSpawn(bossId: string): void {
    if (!this.activeRoomId || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'room:boss', bossId }));
  }
}

export const onlineClient = new OnlineClient();
