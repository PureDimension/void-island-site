export interface Seat {
  uuid: string;
  username: string;
  avatar: string;
  role: string;
  joinedAt: number;
  reconnectUntil?: number;
}

export interface Passenger {
  identityId: string;
  uuid: string;
  username: string;
  role: string;
  profile: string;
  currentAvatar: string;
  unlockedAvatars: string;
}

export interface PublicPassenger {
  playerId: string;
  username: string;
  avatar: string;
}

export interface Viewer extends Omit<Passenger, "identityId" | "unlockedAvatars"> {
  account: string;
  expiredAt: string | null;
  unlockedAvatars: string[];
  myRoomId: string | null;
}

export interface GameMeta {
  id: string;
  name: string;
  version: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
}

export type RoomStatus = "WAITING" | "PLAYING" | "FINISHED";
export type DisconnectReason = "disconnect" | "logout" | "expired";
export type DepartureReason = "voluntary" | "reconnectTimeout" | "logout";

export interface RoomSummary {
  roomId: string;
  roomName: string;
  ruleId: string;
  meta: { name: string };
  status: RoomStatus;
  seats: ({ avatar: string } | null)[];
}

export interface LobbySnapshot {
  version: number;
  rooms: RoomSummary[];
  players: (Partial<PublicPassenger> & { roomId: string | null })[];
}

export interface Feedback { type: string; message: string }
export type ProfileField = "username" | "profile" | "currentAvatar";

export interface GameMusicControl {
  register: (operation: () => void) => () => void;
  run: () => void;
}

export interface GameViewProps {
  gameState: unknown;
  settlement: Settlement | null | undefined;
  players: (Seat | null)[];
  myUuid: string;
  onAction: (action: string, data?: Record<string, unknown>) => boolean;
  musicControl: GameMusicControl;
}

export interface GameView {
  viewKey: string;
  data: unknown;
}

export interface RankingEntry {
  playerId: string;
  rank: number;
}

export interface SettlementPlayer {
  playerId: string;
  username: string;
  avatar: string;
}

export interface Settlement {
  winners: SettlementPlayer[];
  ranking: (RankingEntry & SettlementPlayer)[];
  view?: GameView;
  endsAt: number;
}

export interface RoomView {
  roomId: string;
  roomName: string;
  ruleId: string;
  meta: GameMeta;
  hostId?: string;
  status: RoomStatus;
  seats: (Seat | null)[];
  readyStatus: Record<string, boolean>;
  serverTime: number;
  version: number;
  matchId: string | null;
  gameView?: GameView | null;
  settlement?: Settlement | null;
}

export type MatchEvent =
  | { type: "matchStarted" }
  | { type: "playerAction"; playerId: string; action: string; data?: unknown }
  | { type: "timerFired"; timerId: string; data?: unknown }
  | { type: "playerReconnectPending"; playerId: string; reconnectUntil: number; reason: DisconnectReason }
  | { type: "playerReconnected"; playerId: string }
  | { type: "playerLeft"; playerId: string; reason: DepartureReason }
  | { type: "matchClosed"; reason: string };

export type SetView = { type: "setView"; shared?: GameView; players?: Record<string, GameView> };
export type EnterSettlement = { type: "enterSettlement"; winners: string[]; ranking?: RankingEntry[]; view?: GameView };
export type MatchEffect =
  | SetView
  | EnterSettlement
  | { type: "notify"; playerId?: string; message: string }
  | { type: "scheduleTimer"; timerId: string; at: number; data?: unknown }
  | { type: "cancelTimer"; timerId: string };

export interface MatchInput<State = unknown> {
  matchId: string;
  eventId: string;
  version: number;
  occurredAt: number;
  players: Seat[];
  seats: (Seat | null)[];
  state: State | null;
  event: MatchEvent;
}

export type MatchResult<State = unknown> = { state: State; effects?: MatchEffect[] } | { error: string };

export interface GameScript<State = unknown> {
  events?: readonly MatchEvent["type"][];
  handleEvent(input: MatchInput<State>): MatchResult<State> | Promise<MatchResult<State>>;
}

export interface GameDefinition {
  meta: GameMeta;
  createScript(): GameScript;
}

export interface RoomSettings {
  ruleId?: string;
  maxSeats?: number;
  roomName?: string;
}

export interface RoomCommand {
  action: string;
  roomId?: string;
  data?: { ruleId?: string; targetUuid?: string; newSeatIndex?: number; ready?: boolean; config?: RoomSettings };
  expectedVersion?: number;
  requestId?: string;
}

export interface GameCommand {
  roomId: string;
  matchId: string;
  action: string;
  data?: Record<string, unknown>;
}

export interface CommandResult {
  success?: boolean;
  msg?: string;
  isEmpty?: boolean;
  seatIndex?: number;
  isReady?: boolean;
  currentRoomId?: string;
  roomId?: string;
}
