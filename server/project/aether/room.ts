import { createMatch } from './match';
import type { CommandResult, EnterSettlement, GameDefinition, MatchEvent, Passenger, RoomSettings, RoomStatus, Seat, Settlement } from '../../../contracts/aether';

type OccupiedSeat = Pick<Seat, "uuid" | "joinedAt" | "reconnectUntil">;
export type SeatProfile = Pick<Seat, "username" | "avatar" | "role">;

class Room {
    roomId: string;
    roomName: string;
    hostId: string | undefined;
    status: RoomStatus;
    seats: (OccupiedSeat | null)[];
    readyStatus: Record<string, boolean>;
    revision = 0;
    matchId: string | null = null;
    private match: ReturnType<typeof createMatch> | null = null;
    settlement?: Settlement | null;
    finishTimer?: NodeJS.Timeout;
    onNotice?: ((playerId: string | null, message: string) => void) | null;
    onStateChange?: (() => void) | null;


    constructor(
      roomId: string, hostUser: Pick<Passenger, "uuid">, private game: GameDefinition,
      private readonly findGame: (id: string) => GameDefinition | undefined,
      private readonly seatProfile: (uuid: string) => SeatProfile,
    ) {
      this.roomId = roomId;
      this.roomName = `#${roomId} 站台`;
      this.hostId = hostUser.uuid; // 房主 ID
      this.status = 'WAITING'; // WAITING, GAMING, FINISHED

      // 候车时默认开放四个座位。
      this.seats = [null, null, null, null];

      // 玩家准备状态 { uuid: boolean }
      this.readyStatus = {};

      // 自动将房主加入 0 号位
      this.addPlayer({ user: hostUser });

    }

    get ruleId() { return this.game.meta.id; }
    get meta() { return this.game.meta; }

    checkHost(uuid: string) {
      return this.hostId === uuid;
    }

    dispose(departure?: MatchEvent) {
      clearTimeout(this.finishTimer);
      this.match?.close("roomClosed", departure);
      this.match = null;
      this.onNotice = null;
      this.onStateChange = null;
    }

    // 通用分发器：根据函数名调用内部方法
    dispatch(action: string, data: { uuid: string } & Record<string, unknown>): CommandResult {
        const handler = this[action as keyof Room] as ((input: typeof data) => CommandResult) | undefined;
        if (typeof handler === 'function') {
        return handler.call(this, data);
        }
        return { success: false, msg: `未知操作: ${action}` };
    }

    addPlayer({ user }: { user: Pick<Passenger, "uuid"> }): CommandResult {
      // 1. 统一标识符
      const requestUuid = user.uuid;

      // 2. 幂等性校验（解决同账号多开/刷新重连）
      // 只要 this.seats[0] 里的 uuid 还是账号A，账号A重连进来时会匹配到这里
      const existingIndex = this.seats.findIndex(s => s && s.uuid === requestUuid);
      if (existingIndex !== -1) {
        return {
          success: true,
          seatIndex: existingIndex,
          msg: "欢迎回来"
        };
      }

      if (this.status !== "WAITING") return { success: false, msg: "请等待站台返回候车状态" };

      // 3. 寻找真正的物理空位 (null)
      // 这里保证了账号B不会坐到账号A的位置上，因为 A 还没被“清理”
      const firstEmptyIndex = this.seats.findIndex(s => s === null);

      // 4. 满员检查
      if (firstEmptyIndex === -1) {
        return { success: false, msg: "列车满员，请等待下一班" };
      }

      // 5. 坐下
      this.seats[firstEmptyIndex] = {
        uuid: requestUuid,
        joinedAt: Date.now()
      };

      // 6. 状态同步
      this.readyStatus[requestUuid] = false;

      return {
        success: true,
        seatIndex: firstEmptyIndex
      };
    }
    // 换座逻辑
    changeSeat({ uuid, newSeatIndex }: { uuid: string; newSeatIndex: number }): CommandResult {
      if (this.status !== "WAITING") return { success: false, msg: "请等待站台返回候车状态" };
        if (this.seats[newSeatIndex] !== null) return { success: false, msg: "目标位置非空" };
        const oldIndex = this.seats.findIndex(s => s && s.uuid === uuid);
        if (oldIndex === -1) return { success: false, msg: "未在房间内找到该用户" };

        this.seats[newSeatIndex] = this.seats[oldIndex];
        this.seats[oldIndex] = null;
        this.readyStatus[uuid] = false;
        return { success: true };
    }

    // 离开玩家
    removePlayer({ uuid }: { uuid: string }): CommandResult {
        const index = this.seats.findIndex(s => s && s.uuid === uuid);
        if (index !== -1) {
        this.seats[index] = null;
        delete this.readyStatus[uuid];
        return { success: true, isEmpty: this.seats.every(s => s === null) };
        }
        return { success: false };
    }

    // 准备/取消准备
    setReady({ uuid, ready }: { uuid: string; ready: boolean }): CommandResult {
      if (this.status !== "WAITING") return { success: false, msg: "请等待站台返回候车状态" };
      // 1. 房主不需要准备逻辑（对应我们选定的方案 3）
      if (uuid === this.hostId) {
        return { success: false, msg: "列车长无需准备，请直接发车" };
      }

      // 2. 正常切换准备状态
      if (typeof ready !== "boolean") return { success: false, msg: "准备状态无效" };
      this.readyStatus[uuid] = ready;

      // 3. 返回 success 告知 action 处理器进行广播
      return {
        success: true,
        isReady: this.readyStatus[uuid]
      };
    }

// 修改房间配置（名、游戏、人数上限等）
updateConfig({ uuid, config }: { uuid: string; config: RoomSettings }): CommandResult {
  if (!this.checkHost(uuid)) return { success: false, msg: "只有列车长有权调整配置" };
  if (this.status !== 'WAITING') return { success: false, msg: "列车已发车，无法调整配置" };

  const ruleId = config.ruleId ?? this.ruleId;
  const game = this.findGame(ruleId);
  if (!game) return { success: false, msg: "未知的游戏规则" };
  if (config.maxSeats !== undefined) {
      if (!Number.isSafeInteger(config.maxSeats) || config.maxSeats < 1 || config.maxSeats > 12) {
          return { success: false, msg: "座位数无效" };
      }
      const oldMax = this.seats.length;
      const newMax = config.maxSeats;
      const currentPlayers = this.seats.filter(s => s !== null);

      // 1. 基础校验：总坑位数不能少于当前已经在座的人数
      if (newMax < currentPlayers.length) {
          return { success: false, msg: "当前乘客多于目标座位数" };
      }

      if (newMax > oldMax) {
          // 扩充逻辑：直接在末尾补 null
          this.seats = [...this.seats, ...new Array(newMax - oldMax).fill(null)];
      }
      else if (newMax < oldMax) {
          // 缩减逻辑：从后往前定向剔除空位
          let diff = oldMax - newMax; // 需要删掉的空位数量
          let resultSeats = [...this.seats];

          // 从末尾开始遍历
          for (let i = resultSeats.length - 1; i >= 0 && diff > 0; i--) {
              // 只有这个位置是空的，才允许删掉它
              if (resultSeats[i] === null) {
                  resultSeats.splice(i, 1);
                  diff--; // 删掉一个，指标减一
              }
          }

          // 理论上由于前面 check 了人数，这里 diff 一定会减到 0
          // 但为了逻辑严密，如果 diff 还没扣完，说明空位不够删
          if (diff > 0) {
              return { success: false, msg: "空位不足，无法在不移动乘客的情况下缩减" };
          }

          this.seats = resultSeats;
      }
  }
  if (ruleId !== this.ruleId) for (const id of Object.keys(this.readyStatus)) this.readyStatus[id] = false;
  this.game = game;
  if (typeof config.roomName === "string" && config.roomName.trim()) this.roomName = config.roomName.trim().slice(0, 48);
  return { success: true };
}

  // 踢出玩家
  kickPlayer({ uuid, targetUuid }: { uuid: string; targetUuid: string }): CommandResult {
      if (this.status !== "WAITING") return { success: false, msg: "请等待站台返回候车状态" };
    if (!this.checkHost(uuid)) return { success: false, msg: "只有列车长能赶人走" };
    if (targetUuid === this.hostId) return { success: false, msg: "不能踢出你自己" };
    return this.removePlayer({ uuid: targetUuid });
  }

  // 转让房主
  transferHost({ uuid, targetUuid }: { uuid: string; targetUuid: string }): CommandResult {
    if (!this.checkHost(uuid)) return { success: false, msg: "只有现任列车长可以转让权限" };
    const isPresent = this.seats.some(s => s && s.uuid === targetUuid);
    if (!isPresent) return { success: false, msg: "目标玩家不在车厢内" };

    this.hostId = targetUuid;
    return { success: true };
  }

  // 强制关闭房间
  closeRoom({ uuid }: { uuid: string }): CommandResult {
    if (!this.checkHost(uuid)) return { success: false, msg: "无权关闭" };
    this.seats = this.seats.map(() => null); // 清空所有人
    return { success: true, isEmpty: true, msg: "房间已解散" };
  }

  // 开始游戏
  startGame({ uuid }: { uuid: string }): CommandResult | Promise<CommandResult> {
    if (!this.checkHost(uuid)) return { success: false, msg: "只有房主可以开始游戏" };
    if (this.status === 'PLAYING') return { success: false, msg: "游戏进行中" };
    if (this.status === 'FINISHED') return { success: false, msg: "请等待游戏结束公布完毕" };
    if (this.match) return { success: false, msg: "游戏正在启动" };
    if (this.seats.some(seat => seat?.reconnectUntil)) return { success: false, msg: "仍有乘客等待重连" };

    const playerIds = this.seats.filter(s => s !== null).map(s => s.uuid);

    // 基础人数校验
    if (playerIds.length < this.meta.minPlayers) {
      return { success: false, msg: `乘客不足，至少需要 ${this.meta.minPlayers} 人` };
    }
    else if (playerIds.length > this.meta.maxPlayers) {
      return { success: false, msg: `乘客过多，最多只能有 ${this.meta.maxPlayers} 人` };
    }

    // 检查是否全员准备
    const allReady = playerIds.every(id => id === this.hostId || this.readyStatus[id]);
    if (!allReady) return { success: false, msg: "仍有乘客未准备就绪" };

    return this.startMatch(uuid, playerIds.length);
  }

  private async startMatch(hostId: string, playerCount: number): Promise<CommandResult> {
    const seats = () => this.viewSeats();
    const players = seats().filter((seat): seat is Seat => Boolean(seat));
    const waitingVersion = this.revision;
    let match: ReturnType<typeof createMatch> | undefined;
    try {
      match = createMatch({
        script: this.game.createScript(),
        players,
        seats,
        active: starting => this.match === match && (starting
          ? this.status === "WAITING" && this.revision === waitingVersion
          : this.status === "PLAYING"),
        started: () => {
          this.updateConfig({ uuid: hostId, config: { maxSeats: playerCount } });
          this.matchId = match!.id;
          this.status = "PLAYING";
        },
        changed: () => this.broadcastState(),
        settle: (result, participants) => this.enterSettlement(result, participants),
        notify: (playerId, message) => this.onNotice?.(playerId, message),
      });
      this.match = match;
      const result = await match.dispatch({ type: "matchStarted" });
      if (result.success) return result;
      if (this.match === match) this.match = null;
      match.close("startFailed");
      return result;
    } catch (error) {
      if (this.match === match) this.match = null;
      match?.close("startFailed");
      console.error("游戏引擎装载失败", error);
      return { success: false, msg: "游戏引擎装载失败" };
    }
  }

  playerEvent(event: Extract<MatchEvent, { playerId: string }>) {
    if (this.status === "PLAYING" && this.match?.hasPlayer(event.playerId)) {
      this.match.dispatch(event);
    }
  }

  handleGameAction(playerId: string, action: string, data: unknown): Promise<CommandResult> | CommandResult {
    return this.match?.dispatch({ type: "playerAction", playerId, action, data }) ?? { success: false };
  }

  private broadcastState() {
    this.onStateChange?.();
  }

  private enterSettlement({ winners, ranking, view }: EnterSettlement, players: Seat[]) {
    const displayPlayer = (playerId: string) => {
      const { username, avatar } = players.find(player => player.uuid === playerId)!;
      return { playerId, username, avatar };
    };
    this.status = "FINISHED";
    this.settlement = {
      winners: winners.map(displayPlayer),
      ranking: (ranking ?? []).toSorted((a, b) => a.rank - b.rank)
        .map(({ playerId, rank }) => ({ rank, ...displayPlayer(playerId) })),
      view,
      endsAt: Date.now() + 10_000,
    };
    this.scheduleReturn();
  }

  private scheduleReturn() {
    this.finishTimer = setTimeout(() => {
      this.match?.close("settlementEnded");
      this.match = null;
      this.settlement = null;
      this.status = "WAITING";
      for (const id of Object.keys(this.readyStatus)) this.readyStatus[id] = false;
      this.broadcastState();
    }, 10_000).unref();
  }

  /**
   * 5. 序列化（带脱敏）
   * @param {string} targetUuid 为哪个用户进行序列化
   */
  viewSeats(): (Seat | null)[] {
    return this.seats.map(seat => seat && { ...seat, ...this.seatProfile(seat.uuid) });
  }

  serialize(targetUuid: string | null = null) {
    return {
      roomId: this.roomId,
      ruleId: this.ruleId,
      meta: this.meta,
      hostId: this.hostId,
      status: this.status,
      seats: this.viewSeats(),
      readyStatus: this.readyStatus,
      serverTime: Date.now(),
      gameView: this.status === "PLAYING" ? this.match?.viewFor(targetUuid) : undefined,
      settlement: this.settlement,
    };
  }
}

export default Room;
