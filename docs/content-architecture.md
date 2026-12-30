# 主页与博客

## 边界

`app` 保留 Next.js 页面和 HTTP 入口。页面挂载 `client` 中的组件；浏览器打开页面后请求 JSON。
`client` 通过 `/api/v1` 读取业务数据。`server` 负责内容查询，依赖方向为 HTTP 入口 → Service → Repository。
`contracts/openapi.yaml` 是接口契约，`client/api/generated/schema.d.ts` 由契约生成。
主页、博客、星伞计划介绍和蝶眼已接入独立读取接口。蝶眼的分页、统计和认证边界见[蝶眼代码组织](./lepid-eye-architecture.md)。天境列车和游戏模块沿用各自入口。
全站共享前端组件统一位于 `client/shared/components`，主题和滤网状态位于 `client/shared/state`；所有使用方引用同一实现。

主页介绍栏区域由组件声明。区域中的文档、社交链接、友情链接入口、强调标记、栏目和项目入口
由 `config/site.json` 配置；增加或调整条目只需修改配置。
栏目标题、描述和配色集中配置，配色的具体渲染方式归前端。

## 查询

- `/api/v1/home`：主页配置、友情链接数量和最近五条更新摘要。
- `/api/v1/blog/sections`：栏目配置及每个栏目完整标签集合。
- `/api/v1/blog/posts?section=...&tag=...&page=1&pageSize=20`：服务端筛选、排序后分页。
- `/api/v1/blog/posts/{section}/{slug}`：正文或密文及解密参数。

列表只返回摘要。按置顶值降序、发布日期降序、slug 升序稳定排列；缺失置顶值和日期排在同类有效值后。
标签切换重置列表；接近列表底部加载下一页，并提供加载更多、错误重试和终点状态。
页码分页适用于低频更新内容；浏览期间插入新文章可能造成跨页漂移，客户端按 slug 去重，刷新重新查询。
`?post=` 分享链接直接请求详情，与已加载页数无关；加密文章保持浏览器解密。

Repository 缓存文件元数据，按 mtime/ctime/size 失效，详情按需读正文。
`data/blog-history.json` 记录文件修改时间，由 `bash commit-log-generate.sh` 生成；它不是 Git 提交时间。
文件不存在时更新时间为 null，最近文章按发布日期排序。文件修改时间索引在内容部署时重新生成。

## 开发与验证

```sh
npm run api:generate
npm run api:check
npm run test:content
npm run build
```

修改契约后重新生成类型。API 请求函数使用生成类型；运行时参数校验与契约响应测试负责验证实际数据。
生成文件纳入版本管理，`api:check` 检查生成结果漂移与请求函数类型。
公开图片继续使用 public 资源 URL。后续替换后端时保持 HTTP 契约，并将 `/api/v1` 转发到新服务。

## 根目录归属检查

| 文件或目录 | 用途与处理 |
| --- | --- |
| package.json、package-lock.json | 依赖和命令，保留根目录 |
| next.config.mjs、postcss.config.mjs、eslint.config.mjs、tsconfig.json、tsconfig.server.json | 构建、样式、检查与路径配置，保留根目录 |
| server.js | 兼容原有启动命令，加载由 `server/start.ts` 编译出的 Node 入口 |
| README.md、LICENSE、.gitignore | 工程说明、授权和忽略规则，保留根目录 |
| .env.local | 本地环境配置，保持忽略，不纳入提交 |
| deploy.example.sh、scripts/deploy-site.sh | 安装前者为服务器部署入口，串行拉取 main 后执行仓库内的部署脚本。认证服务通过检查后，再启动网站并检查两个项目的认证接口。 |
| local-deploy.sh、webhook-server.py | 本地启动脚本和 GitHub webhook。Webhook 只为 main 的 push 启动部署。 |
| commit-log-generate.sh | 部署兼容入口，调用 scripts/generate-blog-history.py |
| update-commit-log.py | 原多步生成脚本，已由单次生成 JSON 的脚本替代 |
| encrypt-blog.js | 加密工具，移至 scripts/encrypt-blog.js |
| butterfly-eye-showcase.html | 蝶眼设计展示，移至 docs/reference |
| live-blog.html、live-layout.css | 历史页面与样式快照，移至 docs/reference；引用旧构建资源，仅作为参考资料 |
| commit-log.js、commit-log.txt | 本地旧生成产物，已无运行引用，保留在本地供检查，可清理 |
| data/ | 新生成的文章时间索引，忽略版本控制 |
| database.db、database.db.localbak-*、backup/ | 业务数据和备份，本轮保持原位 |
| .next/、node_modules/、.idea/ | 构建、依赖和 IDE 本地数据 |
| blog/、project/、game-scripts/、public/ | 文章、项目内容、游戏和公开资源，保持原内容归属 |
| components/ | 已整体迁入 client/shared，原目录移除 |
| lib/ | 保留项目内容读取和蝶眼服务端适配；主题状态已迁入 client/shared/state |

部署脚本未执行，业务数据库、备份和暂存的 WhiteListWorld 草稿均保持原状。

## 默认加载效果

`client/shared/components/Loading` 提供六色波浪加载效果，默认全屏，`variant="inline"` 用于分页和弹窗。
`app/loading.tsx` 为路由级默认 fallback；页面自己的 `loading.tsx` 优先，例如天境列车复用 `AetherLoading`。
客户端数据请求通过 `LoadStatus` 使用同一默认组件；需要定制时传入 `loadingComponent`。
路由 loading 边界负责路由等待，客户端请求仍需显式接入加载状态。六色属于加载前可用的视觉 token，不依赖内容 API。
动画遵循系统减少动态效果设置。

前端独立预览：先运行 `npm run build`，再运行 `npm run preview:frontend`。此入口隔离 API 和 Socket 请求，默认返回 503。
使用 `npm run preview:frontend -- --pending-api` 可让请求持续等待，观察加载动画；这仅用于预览，生产请求行为保持原样。
六色点固定方位，按假想驱动点的距离独立放大并向外移动；驱动点顶部最慢、底部最快，周围点按圆周距离同时渐变放大，保持点之间的空隙。

内圈延续逆时针方向，与六点共用变速相位，每个 2 秒周期累计旋转 277°，跨周期连续。弧线颜色独立平滑渐变，每个 2 秒波浪周期过渡到下一个颜色，12 秒完成六色循环。

## 星伞计划

`GET /api/v1/projects/celis/overview` 无请求参数，返回 `title`、`content`、`format: markdown`。
原文保留在 `project/Celis/description.md`；星伞自己的 Repository 只读取这份介绍文件。
文件不存在返回 404 / OVERVIEW_NOT_FOUND。前端位于 `client/project/Celis`，通过 API 加载并沿用默认加载与重试组件。

Markdown 渲染统一由 `client/shared/components/MarkdownContent` 提供：GFM、仓库内 HTML、标题锚点及元素渲染规则。
博客弹窗负责弹窗、解密和专题外观，ProjectContent 负责项目阅读布局和目录；两者共用渲染器。
项目目录读取渲染后的标题，确保重名标题、标点和格式化标题的锚点一致，并排除代码块中的伪标题。
Markdown 为仓库维护者提供的可信内容；未来接入用户提交内容时需另行定义 HTML 允许范围。

### 页面转场

公共布局的 `PageTransition` 持续挂载，站内跨页面链接通过 `TransitionLink` 进入转场。支持 View Transition API 时先捕获旧画面，再执行导航：目标页面在 200ms 内就绪则直接交叉渐变 180ms，超过该时间先渐变到可替换的 Loading，再等待数据。快照等待有上限，持续等待后端时仍能显示加载动画。

容器等待 `PageLoading` 和博客首批列表的加载登记全部释放；请求失败时释放等待并显示页面重试入口。分页、标签筛选和文章弹窗保留局部反馈。快照期间浏览器会暂停动画帧，数据就绪检测通过任务队列完成。

页面通过 `TransitionLink` 指定跳转目标，通过 `usePageLoading(loading)` 登记首屏是否仍在加载，也可以用 `PageLoading` 提供自己的加载组件。转场时长和内部阶段由容器管理。

`PageLoading` 的 children 可替换遮罩内部动画，天境列车沿用 `AetherLoading`；未指定时使用六色 Loading。容器也支持 `loadingComponent` 设置统一默认内容。首次访问直接显示遮罩。浏览器不支持快照 API 时沿用遮罩淡入淡出；减少动态效果设置会省略动画。浏览器前进后退、直接调用 `router.push` 的既有项目流程继续使用原有加载反馈，快照入口目前为公共 `TransitionLink`。

实现参考：[Chrome 同文档 View Transitions 文档](https://developer.chrome.com/docs/web-platform/view-transitions/same-document)。

六色 Loading 专用于整页加载与切页。局部分页显示简短文字；文章等待期间保留当前页面，在底部显示可取消的读取提示，拿到正文再打开弹窗。

### 接口契约文件

`contracts/openapi.yaml` 为总入口，通过标准外部 `$ref` 引用 `home.yaml`、`blog.yaml`、`celis.yaml` 中的接口和数据结构；`common.yaml` 存放共用错误结构。类型生成仍从总入口执行，接口测试同时装载各契约文件验证跨文件引用。
