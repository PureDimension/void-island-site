---
title: 🎮 虹月台 · 游戏模块开发手册
---

> 本手册对应重构后的「虹月台」事件驱动架构。所有类型定义以 `contracts/aether.ts` 为准，仓库内现成的 `game-scripts/rps/script.ts` 与 `game-scripts/LibraryRun1/script.ts` 是最直接的对照实现。

---

## 1. 先搞懂分工：站台管人，脚本管局

在旧版里，游戏逻辑需要直接读写房间对象；新版把职责彻底拆开了：

- **站台（Platform）负责**：建房、占座、换座、准备、踢人、发车校验、断线 5 分钟保座、结算后 10 秒自动回候车。
- **你的脚本（`script.ts`）负责**：维护一局游戏自己的 `state`。它是一个纯事件驱动的状态机——平台把「上一版状态 + 当前事件 + 对局信息」送进来，你算完返回 `{ state, effects }`（或者 `{ error }` 拒绝这次操作），剩下的状态提交、消息广播、定时器调度全由平台接手。
- **你的视图（`view.tsx`）负责**：把平台推送给当前玩家的 `gameState` 画出来，并通过 `onAction(action, data)` 把玩家操作发回脚本。

这样做的好处是：**你不用再管并发竞争、Socket 广播时机和断线清理**，只需要关心「收到什么事件、怎么变状态、给谁看什么画面」。

---

## 2. 目录结构与启用配置

每个游戏是 `game-scripts/` 下的一个独立目录，目录名就是游戏 ID（`ruleId`）：

```text
game-scripts/<id>/
├── meta.json    # 游戏元信息（推荐独立出来，也可直接写在 script.ts）
├── script.ts    # 必需：服务端脚本入口，具名导出 game
└── view.tsx     # 必需：前端视图组件（也支持 view.jsx），默认导出组件
```

### ID 与 `meta` 约束

服务启动时（`gameRegistry.ts`）会逐项校验，任何一条不满足都会直接拒绝加载：

| 字段 | 要求 |
|---|---|
| `id` | 必须与目录名完全一致；以英文字母开头，只能包含字母、数字和连字符（`^[A-Za-z][A-Za-z0-9-]*$`） |
| `name` | 非空字符串，展示在站台列表和规则选择下拉框中 |
| `version` | 非空字符串，房间面板会显示为 `Version v<version>` |
| `description` | 字符串，展示在房间顶部的规则说明栏（支持 `\n` 换行） |
| `minPlayers` / `maxPlayers` | 安全整数，满足 `1 <= minPlayers <= maxPlayers <= 12` |

### 如何启用与构建

1. **配置启用列表**：默认读取 `config/aether-games.json` 中的数组（例如 `["rps", "LibraryRun1"]`），**数组第一项会作为新建站台的默认规则**。部署或测试时也可以用环境变量覆盖，注意不能有重复 ID：
   ```sh
   AETHER_GAME_LIST='["my-game"]' npm start
   ```
2. **构建与本地调试**：
   - `tsconfig.server.json` 会把 `game-scripts/**/script.ts` 编译到 `.server-build/`；`next build` 会把前端视图打包进去。
   - 完整构建运行 `npm run build`；本地开发运行 `npm run dev`（会先执行 `npm run build:server` 再启动服务）。如果只改了服务端脚本，重新编译服务端并重启进程即可。

---

## 3. 生命周期与运行边界

房间生命周期只有三个状态：

```text
WAITING（候车） ──房主发车──▶ PLAYING（对局中） ──enterSettlement──▶ FINISHED（结算 10 秒）
      ▲                                                                    │
      └──────────────────────── 10 秒结束，清空准备状态 ────────────────────┘
```

写脚本前有几条运行规则必须心里有数：

1. **一局一个实例**：每次成功发车前，平台都会调用一次 `game.createScript()` 生成本局专用脚本。不要在模块顶层放跨局共享的可变全局变量。
2. **按局严格串行**：同一局内的所有事件（玩家操作、定时器、断线通知）都在同一条 Promise 链上排队执行，不存在并发重入问题。`handleEvent` 既可以同步返回，也可以返回 `Promise`。
3. **纯 JSON 序列化边界**：平台在传入 `input` 之前、读取你的返回值之后，都会做一次 `JSON.parse(JSON.stringify(...))` 深拷贝。所以 **`state`、`view.data`、`timer.data`、`action.data` 必须全部是可 JSON 序列化的普通值**（不要塞函数、`Map`、`Set`、`Date` 实例或 `undefined` 属性）。
4. **必须显式带上 `state`**：只要不是返回 `{ error }`，返回值里就必须包含 `state` 字段；哪怕本次事件没有改动状态，也要原样返回 `{ state }`。
5. **拒绝操作与开局失败**：
   - 返回 `{ error: "错误提示" }` 时，本次状态与 `version` 不会推进，操作者客户端会收到提示，适合用来拦截非法出牌、回合不对、重复提交等。
   - 如果在 `matchStarted` 阶段返回 `{ error }` 或抛出异常，本次发车会直接中止，房间停留在 `WAITING`。

---

## 4. 服务端脚本：`script.ts`

```ts
import type { GameDefinition, GameScript } from "../../contracts/aether";
import meta from "./meta.json";

export const game: GameDefinition = {
  meta,
  createScript(): GameScript<MyState> {
    return {
      // 可选：声明需要额外监听的房间成员事件
      events: ["playerLeft"],
      handleEvent(input) {
        // 根据 input.event.type 处理并推进 state
        return { state: nextState, effects: [...] };
      },
    };
  },
};
```

### 4.1 `handleEvent(input)` 收到的上下文

`input` 的类型为 `MatchInput<State>`：

| 字段 | 类型 | 说明 |
|---|---|---|
| `matchId` | `string` | 本局唯一 ID |
| `eventId` | `string` | 本次事件的唯一 ID（可用于幂等日志或追踪） |
| `version` | `number` | 当前已提交的状态版本号；`matchStarted` 时为 `0`，每次成功提交加 `1` |
| `occurredAt` | `number` | 服务端统一毫秒时间戳。**所有游戏计时都应该以它为基准**，不要自己调 `Date.now()` |
| `players` | `Seat[]` | 发车时锁定的本局参战玩家列表，整局不会增减 |
| `seats` | `(Seat \| null)[]` | 当前房间座位快照（长度等于座位数，空位为 `null`） |
| `state` | `State \| null` | 上一版已提交状态；`matchStarted` 时固定为 `null` |
| `event` | `MatchEvent` | 本次触发的事件对象 |

其中 `Seat` 的结构为：

```ts
interface Seat {
  uuid: string;
  username: string;
  avatar: string;
  role: string;
  joinedAt: number;
  reconnectUntil?: number; // 掉线等待重连时存在，表示截止毫秒时间戳
}
```

### 4.2 七种事件类型（`MatchEvent`）

**默认就会投递的事件**（不用在 `events` 里写）：

- **`matchStarted`**：`{ type: "matchStarted" }`  
  发车校验通过后触发。通常在这里初始化 `state`、下发首屏 `setView`，有开局倒计时的话也在这里 `scheduleTimer`。
- **`playerAction`**：`{ type: "playerAction", playerId: string, action: string, data?: unknown }`  
  前端调用 `onAction(action, data)` 时投递。平台已经验证过 `playerId` 在房间且 `matchId` 匹配，但**是否轮到他、当前阶段是否允许、参数格式对不对，全由脚本自己检查**。
- **`timerFired`**：`{ type: "timerFired", timerId: string, data?: unknown }`  
  之前用 `scheduleTimer` 设定的计时器到期时投递。如果计时器已被取消、被同 `timerId` 覆盖、或对局已进入结算/关闭，不会再触发。

**需要在 `events` 数组中显式订阅的事件**：

- **`playerReconnectPending`**：`{ type: "playerReconnectPending", playerId, reconnectUntil, reason }`  
  玩家断线进入 5 分钟重连宽限时触发。`reason` 为 `"disconnect" | "logout" | "expired"`。
- **`playerReconnected`**：`{ type: "playerReconnected", playerId }`  
  玩家在宽限期内重连回到原座位时触发。
- **`playerLeft`**：`{ type: "playerLeft", playerId, reason }`  
  玩家真正离开对局时触发（`reason` 为 `"voluntary"` 主动离开、`"reconnectTimeout"` 超时未重连、或 `"logout"` 退出登录）。如果这是多人局，常见做法是在这里判负或直接跳过他。
- **`matchClosed`**：`{ type: "matchClosed", reason }`  
  对局结束销毁时触发（例如房主解散站台 `"roomClosed"`、结算展示结束 `"settlementEnded"`）。

> ⚠️ **终止通知的返回值会被忽略**：当最后一名玩家离场导致站台清空关闭时，平台投递的 `playerLeft` 和 `matchClosed` 仅用于收尾通知，它们返回的 `state` 和 `effects` 不会再被应用。

---

## 5. 副作用指令：`effects`

每次 `handleEvent` 都可以附带一个 `effects: MatchEffect[]` 数组，平台在状态校验通过后按顺序执行：

### `setView` — 更新玩家看到的画面

```ts
{
  type: "setView",
  shared?: { viewKey: string; data: unknown },
  players?: Record<string, { viewKey: string; data: unknown }>,
}
```

- `viewKey` 通常填 `meta.id`（也可以填其他已有游戏目录名，前端会按 `@/game-scripts/${viewKey}/view` 加载对应组件）。
- **下发优先级**：推送给玩家 `playerId` 时，优先取 `players[playerId]`，没有才回退到 `shared`。
- **整体替换、持续保留**：平台会记住最近一次 `setView` 的结果。每次需要更新前端画面时，请把当前完整的 `setView` 发出来；如果某次事件没发 `setView`，前端会保持上一版画面。
- **信息隔离原则**：`players` 的 key 必须是本局 `players` 中的 `uuid`。**凡是有隐藏信息的游戏（手牌、身份、未揭晓的出拳），千万不要把完整状态放进 `shared`**，而是用 `players` 为每个玩家分别构造脱敏数据。

### `notify` — 发送房间气泡提示

```ts
{ type: "notify", playerId?: string, message: string }
```

会在站台界面左下角弹出提示（约 3.5 秒后消失）。填了 `playerId`（必须是本局玩家）时仅本人可见，不填则全房广播。

### `scheduleTimer` / `cancelTimer` — 定时推进

```ts
{ type: "scheduleTimer", timerId: string, at: number, data?: unknown }
{ type: "cancelTimer", timerId: string }
```

- `at` 是**绝对毫秒时间戳**（推荐写 `occurredAt + delayMs`），必须为安全整数，且不能超过当前时间 `2_147_483_647` 毫秒（约 24.8 天）。
- 同一个 `timerId` 重复调用 `scheduleTimer` 会自动取消前一个还没响的计时器。
- 进入结算或关闭对局时，平台会自动清理所有未触发的计时器。

### `enterSettlement` — 结束对局并进入结算

```ts
{
  type: "enterSettlement",
  winners: string[],
  ranking?: Array<{ playerId: string; rank: number }>,
  view?: { viewKey: string; data: unknown },
}
```

- **必须放在 `effects` 数组的最后一项**，放在前面会校验报错。
- **行为**：平台会立即停掉所有计时器，把房间切换为 `FINISHED` 状态，**10 秒后自动关闭本局、清空全员准备状态并回到 `WAITING`**。
- **默认结算 vs 自定义结算**：
  - 不传 `view` 时，平台使用内置的默认结算面板展示 `winners`（可为空数组 `[]` 表示无胜者）和按 `rank` 升序排列的 `ranking`（`rank` 必须为正整数）。
  - 传了 `view` 时，平台在结算阶段会继续挂载 `game-scripts/${view.viewKey}/view`，把 `view.data` 作为 `gameState`、把完整 `settlement` 对象作为 `settlement` 传给你的视图组件自行展示（参考 `game-scripts/LibraryRun1/settlement.ts`）。

---

## 6. 前端视图：`view.tsx`

视图文件默认导出一个客户端 React 组件，接收的 Props 定义为 `GameViewProps`：

| Prop | 类型 | 说明 |
|---|---|---|
| `gameState` | `unknown` | 当前玩家收到视图里的 `data`（首次挂载或过渡瞬间可能为空，记得做空值兜底） |
| `settlement` | `Settlement \| null \| undefined` | 仅在使用自定义结算视图时存在，包含 `winners`、`ranking`、`view`、`endsAt` |
| `players` | `(Seat \| null)[]` | 当前房间座位数组，长度固定且保留空位 `null`，顺序即座位顺序 |
| `myUuid` | `string` | 当前登录玩家自己的 `uuid` |
| `onAction` | `(action: string, data?: Record<string, unknown>) => boolean` | 发送操作给脚本。返回 `true` 表示已发出，`false` 表示当前未连接或未登录 |
| `musicControl` | `GameMusicControl` | 游戏自有音乐控制协调器 |

### 几个实用约定

- **玩家头像路径**：直接拼 `/avatar/${seat.avatar}.png`。
- **业务状态放服务端，本地只放 UI 态**：像选中了哪张牌、悬停提示、弹窗开关可以放 `useState`；真实的对局数值与阶段永远以 `gameState` 为准，否则刷新重连后会丢状态。
- **别引入后端文件**：`view.tsx` 跑在浏览器里，严禁 `import` `server/` 下的文件或 Node 原生模块。
- **自带 BGM 时接入 `musicControl`**：如果游戏里有自己的背景音乐，可以在组件挂载时调用 `musicControl.register(toggleOrStopFn)`。只要这个注册还没注销，虹月台会自动暂停并隐藏全站悬浮音乐播放器；`register` 返回的清理函数放到 `useEffect` / `useLayoutEffect` 的 `return` 里，离开房间或对局结束时站点音乐就会自动恢复。

---

## 7. 完整最小示例：10 秒反应快打

下面这个例子麻雀虽小五脏俱全，涵盖了 **元信息 + 开局初始化 + 计时器 + 防重复提交 + 结算**：

`game-scripts/quick-tap/meta.json`

```json
{
  "id": "quick-tap",
  "name": "十秒连点",
  "version": "1.0.0",
  "description": "发车后 10 秒内看谁点得最快，时间到自动结算。",
  "minPlayers": 1,
  "maxPlayers": 8
}
```

`game-scripts/quick-tap/script.ts`

```ts
import type { GameDefinition, MatchEffect, MatchInput, MatchResult } from "../../contracts/aether";
import meta from "./meta.json";

interface QuickTapState {
  scores: Record<string, number>;
  endsAt: number;
}

const durationMs = 10_000;

function render(state: QuickTapState, ...extra: MatchEffect[]): MatchResult<QuickTapState> {
  return {
    state,
    effects: [{ type: "setView", shared: { viewKey: meta.id, data: state } }, ...extra],
  };
}

function settle(state: QuickTapState): MatchResult<QuickTapState> {
  const sorted = Object.entries(state.scores).toSorted((a, b) => b[1] - a[1]);
  const topScore = sorted[0]?.[1] ?? 0;
  const winners = topScore > 0 ? sorted.filter(([, s]) => s === topScore).map(([id]) => id) : [];
  const ranking = sorted.map(([playerId], idx) => ({ playerId, rank: idx + 1 }));
  return render(state, { type: "enterSettlement", winners, ranking });
}

export const game: GameDefinition = {
  meta,
  createScript() {
    return {
      handleEvent({ state, event, players, occurredAt }: MatchInput<QuickTapState | null>) {
        if (event.type === "matchStarted") {
          const scores = Object.fromEntries(players.map(p => [p.uuid, 0]));
          const initial: QuickTapState = { scores, endsAt: occurredAt + durationMs };
          return render(initial, { type: "scheduleTimer", timerId: "end", at: initial.endsAt });
        }

        if (!state) return { error: "对局尚未开始" };

        if (event.type === "playerAction") {
          if (event.action !== "tap") return { error: "未知操作" };
          if (!(event.playerId in state.scores)) return { error: "你不在本局名单中" };
          const next: QuickTapState = {
            ...state,
            scores: { ...state.scores, [event.playerId]: state.scores[event.playerId] + 1 },
          };
          return render(next);
        }

        if (event.type === "timerFired" && event.timerId === "end") {
          return settle(state);
        }

        return { state };
      },
    };
  },
};
```

`game-scripts/quick-tap/view.tsx`

```tsx
import type { GameViewProps } from "../../contracts/aether";

interface QuickTapViewData {
  scores: Record<string, number>;
  endsAt: number;
}

export default function QuickTapView({ gameState, players, myUuid, onAction }: GameViewProps) {
  const data = gameState as QuickTapViewData | null;
  if (!data) return <div className="text-slate-500">正在同步桌面...</div>;

  return (
    <div className="flex flex-col items-center gap-6 p-6">
      <button
        type="button"
        onClick={() => onAction("tap")}
        className="px-10 py-4 rounded-2xl bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-black text-lg transition"
      >
        点我得分（当前 {data.scores[myUuid] ?? 0}）
      </button>

      <div className="flex flex-wrap justify-center gap-4">
        {players.map((seat) => seat && (
          <div key={seat.uuid} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/70 shadow-sm">
            <img src={`/avatar/${seat.avatar}.png`} alt={seat.username} className="w-8 h-8 rounded-lg object-cover" />
            <span className="text-sm font-bold text-slate-700">{seat.username}</span>
            <span className="text-sm font-mono text-blue-600">{data.scores[seat.uuid] ?? 0}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
```

写完以上三个文件后，把 `"quick-tap"` 加进 `config/aether-games.json`（或通过 `AETHER_GAME_LIST` 指定），跑一遍 `npm run build`（开发时直接 `npm run dev`），就能在虹月台创建站台测试了。

---

## 8. 进阶参考

- **多人信息隔离 + 淘汰排名**：看 `game-scripts/rps/script.ts` 和 `game-scripts/rps/view.tsx`，重点关注它是怎么用 `setView.players` 在出拳阶段把对手手势脱敏成 `"WAITING"`、并在有人掉线超时离场时通过 `events: ["playerLeft"]` 自动推进回合的。
- **单人长流程 + 音乐控制 + 自定义结算**：看 `game-scripts/LibraryRun1/script.ts`、`game-scripts/LibraryRun1/settlement.ts` 和 `game-scripts/LibraryRun1/view.jsx`。
