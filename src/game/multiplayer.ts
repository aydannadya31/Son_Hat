import type { BulletEffectId, ShieldStyleId, WeaponSkinId } from './customization';
import type { WeaponArchetypeId } from './inventory';

export interface RemoteSquadPlayer {
  uid: string;
  displayName: string;
  level: number;
  slotIndex: number;
  isHost: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  moveSpeedRatio: number;
  isDashing: boolean;
  isCarrying: boolean;
  shieldActive: boolean;
  weaponId: WeaponArchetypeId;
  fireRecoil: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  helmetTier: number;
  vestTier: number;
  alive: boolean;
  downed?: boolean;
  skinId?: WeaponSkinId;
  effectId?: BulletEffectId;
  shieldStyleId?: ShieldStyleId;
}

export interface RemoteShotEvent {
  uid: string;
  ox: number;
  oy: number;
  oz: number;
  dx: number;
  dy: number;
  dz: number;
  weaponId: WeaponArchetypeId;
  effectId?: BulletEffectId;
}

export interface SquadAssistDamageEvent {
  fromUid: string;
  damage: number;
  target: 'enemy' | 'boss';
  tx: number;
  tz: number;
}

export interface RoomStartEvent {
  roomId: string;
  mapId: string;
  playerCount: number;
  difficultyMult: number;
}

export interface MultiplayerCallbacks {
  onRoster?: (
    players: RemoteSquadPlayer[],
    playerCount: number,
    difficultyMult: number,
    mapId: string,
  ) => void;
  onPlayerState?: (player: RemoteSquadPlayer) => void;
  onPlayerLeft?: (uid: string, displayName: string) => void;
  onRemoteShot?: (shot: RemoteShotEvent) => void;
  onAssistDamage?: (evt: SquadAssistDamageEvent) => void;
  onRoomStart?: (evt: RoomStartEvent) => void;
  onRemotePing?: (evt: { uid: string; senderName: string; kind: string; x: number; z: number }) => void;
  onRemoteComm?: (evt: { uid: string; senderName: string; kind: string; message: string }) => void;
  onRemoteRevive?: (evt: { fromUid: string; reviverName: string; targetUid: string }) => void;
  onConnectionChange?: (connected: boolean) => void;
}

interface JoinParams {
  roomId: string;
  uid: string;
  displayName: string;
  level: number;
  mapId: string;
  isHost: boolean;
  weaponId: WeaponArchetypeId;
  skinId?: WeaponSkinId;
  effectId?: BulletEffectId;
  shieldStyleId?: ShieldStyleId;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private callbacks: MultiplayerCallbacks;
  private joinParams: JoinParams | null = null;
  private reconnectTimer: number | null = null;
  private intentionalClose = false;
  private connected = false;

  constructor(callbacks: MultiplayerCallbacks) {
    this.callbacks = callbacks;
  }

  public isConnected(): boolean {
    return this.connected;
  }

  public getRoomId(): string | null {
    return this.joinParams?.roomId ?? null;
  }

  public connect(params: JoinParams): void {
    this.disconnect();
    this.joinParams = params;
    this.intentionalClose = false;
    this.openSocket();
  }

  private openSocket(): void {
    if (!this.joinParams || this.intentionalClose) return;
    const configuredWsUrl = (import.meta.env?.VITE_WS_URL as string | undefined)?.trim();
    if (!configuredWsUrl && window.location.hostname.endsWith('.github.io')) {
      // Static GitHub Pages has no Node WebSocket backend; Firestore room lobby still works
      this.callbacks.onConnectionChange?.(false);
      return;
    }
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = configuredWsUrl || `${protocol}//${window.location.host}/ws`;

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        this.connected = true;
        this.callbacks.onConnectionChange?.(true);
        if (this.joinParams) {
          this.send({ type: 'join', ...this.joinParams });
        }
      };

      ws.onmessage = (ev) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
        } catch {
          return;
        }
        const type = String(msg.type || '');
        if (type === 'room:roster') {
          const players = Array.isArray(msg.players)
            ? (msg.players as RemoteSquadPlayer[])
            : [];
          this.callbacks.onRoster?.(
            players,
            Number(msg.playerCount) || players.length || 1,
            Number(msg.difficultyMult) || 1.0,
            String(msg.mapId || this.joinParams?.mapId || 'labyrinth_mega'),
          );
        } else if (type === 'player:state' && msg.player) {
          this.callbacks.onPlayerState?.(msg.player as RemoteSquadPlayer);
        } else if (type === 'player:left') {
          this.callbacks.onPlayerLeft?.(
            String(msg.uid || ''),
            String(msg.displayName || 'Operatif'),
          );
        } else if (type === 'player:shot') {
          this.callbacks.onRemoteShot?.({
            uid: String(msg.uid || ''),
            ox: Number(msg.ox) || 0,
            oy: Number(msg.oy) || 1.3,
            oz: Number(msg.oz) || 0,
            dx: Number(msg.dx) || 0,
            dy: Number(msg.dy) || 0,
            dz: Number(msg.dz) || -1,
            weaponId: (msg.weaponId as WeaponArchetypeId) || 'ar_pulse',
            effectId: msg.effectId as BulletEffectId | undefined,
          });
        } else if (type === 'squad:assist_damage') {
          this.callbacks.onAssistDamage?.({
            fromUid: String(msg.fromUid || ''),
            damage: Number(msg.damage) || 20,
            target: msg.target === 'boss' ? 'boss' : 'enemy',
            tx: Number(msg.tx) || 0,
            tz: Number(msg.tz) || 0,
          });
        } else if (type === 'room:start') {
          this.callbacks.onRoomStart?.({
            roomId: String(msg.roomId || ''),
            mapId: String(msg.mapId || 'labyrinth_mega'),
            playerCount: Number(msg.playerCount) || 1,
            difficultyMult: Number(msg.difficultyMult) || 1.0,
          });
        } else if (type === 'player:ping') {
          this.callbacks.onRemotePing?.({
            uid: String(msg.uid || ''),
            senderName: String(msg.senderName || 'Operatif'),
            kind: String(msg.kind || 'enemy'),
            x: Number(msg.x) || 0,
            z: Number(msg.z) || 0,
          });
        } else if (type === 'player:comm') {
          this.callbacks.onRemoteComm?.({
            uid: String(msg.uid || ''),
            senderName: String(msg.senderName || 'Operatif'),
            kind: String(msg.kind || 'defend'),
            message: String(msg.message || ''),
          });
        } else if (type === 'player:revive') {
          this.callbacks.onRemoteRevive?.({
            fromUid: String(msg.fromUid || ''),
            reviverName: String(msg.reviverName || 'Operatif'),
            targetUid: String(msg.targetUid || ''),
          });
        }
      };

      ws.onclose = () => {
        this.connected = false;
        this.callbacks.onConnectionChange?.(false);
        this.ws = null;
        if (!this.intentionalClose && this.joinParams) {
          this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null;
            this.openSocket();
          }, 1800);
        }
      };

      ws.onerror = () => {
        // onclose handles reconnect
      };
    } catch {
      this.connected = false;
      this.callbacks.onConnectionChange?.(false);
    }
  }

  public sendPlayerState(state: Omit<RemoteSquadPlayer, 'uid' | 'displayName' | 'level' | 'slotIndex' | 'isHost'>): void {
    this.send({ type: 'player:state', ...state });
  }

  public sendShot(shot: Omit<RemoteShotEvent, 'uid'>): void {
    this.send({ type: 'player:shot', ...shot });
  }

  public sendAssistDamage(evt: Omit<SquadAssistDamageEvent, 'fromUid'>): void {
    this.send({ type: 'squad:assist_damage', ...evt });
  }

  public sendStartMatch(mapId: string): void {
    this.send({ type: 'room:start', mapId });
  }

  public sendPing(kind: string, x: number, z: number): void {
    this.send({ type: 'player:ping', kind, x, z });
  }

  public sendQuickComm(kind: string, message: string): void {
    this.send({ type: 'player:comm', kind, message });
  }

  public sendRevive(targetUid: string): void {
    this.send({ type: 'player:revive', targetUid });
  }

  private send(payload: Record<string, unknown>): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  public disconnect(): void {
    this.intentionalClose = true;
    this.joinParams = null;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        if (this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify({ type: 'leave' }));
        }
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.connected = false;
  }
}
