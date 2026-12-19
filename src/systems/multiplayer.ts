/**
 * Real multiplayer sync combining the server-backed WebSocket room channel
 * (up to 5 players across devices) with optional local cross-tab BroadcastChannel sync.
 */

import type { CharacterAppearance } from '../data/classes';
import { onlineClient } from './onlineClient';

export interface RemotePeer {
  id: string;
  username?: string;
  x: number;
  y: number;
  facing: 1 | -1;
  appearance: CharacterAppearance;
  lastSeen: number;
}

type SyncMessage =
  | { type: 'state'; peerId: string; x: number; y: number; facing: 1 | -1; appearance: CharacterAppearance }
  | { type: 'tile'; peerId: string; tx: number; ty: number; tileId: number }
  | { type: 'leave'; peerId: string };

export class CoopSync {
  readonly peerId: string;
  private channel: BroadcastChannel | null = null;
  peers = new Map<string, RemotePeer>();
  onlinePeers = new Map<string, RemotePeer>();
  enabled = false;
  onlineRoomId: string | null = null;
  private sendTimer = 0;
  private onRemoteTile: ((tx: number, ty: number, tileId: number) => void) | null = null;

  constructor() {
    this.peerId = `p_${Math.random().toString(36).slice(2, 9)}`;
  }

  setTileHandler(cb: (tx: number, ty: number, tileId: number) => void): void {
    this.onRemoteTile = cb;
  }

  setOnlineRoom(roomId: string | null): void {
    this.onlineRoomId = roomId;
    if (!roomId) {
      this.onlinePeers.clear();
    }
  }

  upsertOnlinePeer(peer: Omit<RemotePeer, 'lastSeen'>): void {
    this.onlinePeers.set(peer.id, { ...peer, lastSeen: performance.now() });
  }

  removeOnlinePeer(userId: string): void {
    this.onlinePeers.delete(userId);
  }

  setEnabled(next: boolean): void {
    if (this.enabled === next) return;
    this.enabled = next;
    if (next) {
      if (typeof BroadcastChannel === 'undefined') {
        this.enabled = false;
        return;
      }
      this.channel = new BroadcastChannel('deepforge_coop');
      this.channel.onmessage = (e: MessageEvent<SyncMessage>) => {
        const msg = e.data;
        if (!msg || msg.peerId === this.peerId) return;
        if (msg.type === 'state') {
          this.peers.set(msg.peerId, {
            id: msg.peerId,
            x: msg.x,
            y: msg.y,
            facing: msg.facing,
            appearance: msg.appearance,
            lastSeen: performance.now(),
          });
        } else if (msg.type === 'tile') {
          this.onRemoteTile?.(msg.tx, msg.ty, msg.tileId);
        } else if (msg.type === 'leave') {
          this.peers.delete(msg.peerId);
        }
      };
    } else {
      this.channel?.postMessage({ type: 'leave', peerId: this.peerId });
      this.channel?.close();
      this.channel = null;
      this.peers.clear();
    }
  }

  broadcastTile(tx: number, ty: number, tileId: number): void {
    if (this.onlineRoomId) {
      onlineClient.sendTileUpdate(tx, ty, tileId);
    }
    if (!this.enabled || !this.channel) return;
    const msg: SyncMessage = { type: 'tile', peerId: this.peerId, tx, ty, tileId };
    this.channel.postMessage(msg);
  }

  update(dt: number, x: number, y: number, facing: 1 | -1, appearance: CharacterAppearance): void {
    this.sendTimer += dt;
    if (this.sendTimer >= 0.08) {
      this.sendTimer = 0;
      if (this.onlineRoomId) {
        onlineClient.sendPlayerState(x, y, facing, appearance);
      }
      if (this.enabled && this.channel) {
        const msg: SyncMessage = {
          type: 'state',
          peerId: this.peerId,
          x: Math.round(x),
          y: Math.round(y),
          facing,
          appearance,
        };
        this.channel.postMessage(msg);
      }
    }

    const now = performance.now();
    for (const [id, peer] of this.peers) {
      if (now - peer.lastSeen > 5000) this.peers.delete(id);
    }
    for (const [id, peer] of this.onlinePeers) {
      if (now - peer.lastSeen > 8000) this.onlinePeers.delete(id);
    }
  }

  getPeerList(): RemotePeer[] {
    if (this.onlinePeers.size > 0 && this.peers.size > 0) {
      return [...this.onlinePeers.values(), ...this.peers.values()];
    }
    return this.onlinePeers.size > 0
      ? Array.from(this.onlinePeers.values())
      : Array.from(this.peers.values());
  }

  dispose(): void {
    this.setEnabled(false);
    this.onlinePeers.clear();
  }
}
