# 蝶眼样式审查

本轮全局清理前后，蝶眼专属 CSS 从 1,957 行、270 个规则块、1,054 条声明变为 646 行、169 个规则块、470 条声明。统计包含组件 CSS Modules。

以下为首次审查时的历史快照，行号对应首次审查的源码。只统计蝶眼专属 CSS，不含公共样式、内联样式、SVG 定义和第三方库。逗号组合选择器按一个规则块计；关键帧步骤计规则，@media 和 @keyframes 容器不重复计数。声明数包括自定义变量。下面的用途按实际源码归类，不代表每条都需要独立保留。

| 样式表 | 物理行 | 规则块 | 声明 |
|---|---:|---:|---:|
| [ButterflyBackground.module](../client/project/LepidEye/components/ButterflyBackground.module.css) | 22 | 9 | 22 |
| [CategorySelect.module](../client/project/LepidEye/components/CategorySelect.module.css) | 6 | 6 | 42 |
| [SceneBackground.module](../client/project/LepidEye/components/SceneBackground.module.css) | 54 | 9 | 19 |
| [controls](../client/project/LepidEye/styles/controls.css) | 166 | 21 | 89 |
| [dialogs](../client/project/LepidEye/styles/dialogs.css) | 580 | 77 | 321 |
| [index](../client/project/LepidEye/styles/index.css) | 10 | 0 | 0 |
| [introduction](../client/project/LepidEye/styles/introduction.css) | 257 | 31 | 139 |
| [layout](../client/project/LepidEye/styles/layout.css) | 42 | 4 | 24 |
| [plans](../client/project/LepidEye/styles/plans.css) | 205 | 25 | 101 |
| [responsive](../client/project/LepidEye/styles/responsive.css) | 112 | 22 | 29 |
| [statistics](../client/project/LepidEye/styles/statistics.css) | 138 | 23 | 66 |
| [theme](../client/project/LepidEye/styles/theme.css) | 45 | 2 | 40 |
| [timeline](../client/project/LepidEye/styles/timeline.css) | 297 | 37 | 133 |
| [tooltip](../client/project/LepidEye/styles/tooltip.css) | 48 | 5 | 34 |
| **合计** | **1982** | **271** | **1059** |

## 审查结论

### 可以先做的等价清理

- tooltip.css：同一个选择器先设置 pointer-events: none，随后无条件改为 auto。保留 auto，浮层里的编辑按钮仍然可点。
- plans.css：计划名卡先写右边框和下边框，随后同块的 border 简写覆盖两者。保留最终 border；状态边框仍生效。
- theme.css：日夜模式用了相同的页面渐变公式，只是两个端点色不同；保留公式一次。两个主题的 --track 在当前 app/client 中没有对应的 var() 消费者。
- introduction.css：四种管理动作的第一层高光、渐变方向相同；共用一个背景公式，只传不同色值。可保持原配色。
- dialogs.css / tooltip.css：节点操作按钮与浮层编辑按钮具有相同的上移和增亮反馈，可合并悬停声明。触发器键盘焦点、危险操作配色和禁用态各有用途，仍需保留。字段输入与筛选输入已共享基础表面；两者高度、圆角及亮色底不同，若要完全统一应列为有损变更。

### 值得有损简化的视觉层

浏览器在隔离的演示数据上采样，桌面 1100px，强制切换页面壳的两种主题类，打开新增事务弹窗，并实际悬停主线计划卡。下表是计算样式，阴影为逗号分隔的有效项，后续规则覆盖前值时只算最终结果。没有做 GPU 或帧率测试。

| 元素 | 当前合成 | 建议及代价 |
|---|---|---|
| 主线计划名卡 | 本体 2 层渐变、4 项阴影和边框；悬停时阴影替换为 3 项，另有提亮和上移 | 优先试：留状态色边框、一层浅底、一个悬停反馈。会减少发光和立体感；保留文字、轨道节点及状态差异。 |
| 编辑弹窗 | 遮罩用径向高光和 10px 背景模糊；弹窗本体再叠两层渐变、26px 背景模糊和一层阴影。浅色两层渐变都接近不透明 | 把景深交给遮罩，本体用清晰的主题底色、边框和一层阴影。浅色最值得先试；深色单独看对比度。两处模糊作用于不同元素，不是简单相加。 |
| 普通面板 | 本体一层渐变、18px 背景模糊和一层阴影；::before 在上面又画两层装饰渐变 | 保留基础面板与内容分界，先移除一层装饰高光对照。此改动会影响所有面板，范围大于计划名卡。 |
| 时间线事务 | 基础块有 2 项文字阴影和 2 项盒阴影；暗色嵌套及悬停有 3 项盒阴影；重叠区另外用斜纹区分 | 可减文字光晕和卡片外光。保留重叠条纹、嵌套缩进、日期列边界：这些表达数据，不只是装饰。这里按源码分析，未逐状态采样。 |
| 圆环统计 | 底部投影、内外侧面、顶面光泽、中心盘投影分别绘制 | 若保留立体圆环，先比较取消顶面光泽或中心投影；侧壁决定形体，改平面图属于新设计。 |

场景背景还有一处值得先核实意图：公共规则声明 background-size: 200% 200%，随后昼夜各自使用 background 简写。夜景的浏览器计算结果是 auto，因而不能直接把源码里的 200% 当作实际流动效果。如果要恢复放大渐变，应视为视觉变更；如果认可当前效果，可先做停用动画的对照。

### 验收边界

等价清理与有损变更分开审查。有损优先只改主线计划名卡，对照常态、悬停、日夜主题和不同计划状态。保留时间轴裁剪、弹窗与下拉框的焦点、被选中项和系统减少动画偏好。不要把未在这次浏览器路径中命中的样式视作死代码。

## 全部规则索引

### ButterflyBackground.module

| 用途 | 规则数 | 起始行及选择器（含媒体条件、关键帧名称） |
|---|---:|---|
| 蝴蝶图层不拦截输入 | 1 | 1 `.layer` |
| 路径、朝向和移动时间 | 1 | 2 `.flight` |
| 精灵显示及呼吸动画 | 1 | 11 `.sprite` |
| 飞行关键帧 | 2 | 17 `from @keyframes fly`；17 `to @keyframes fly` |
| 透明度关键帧 | 2 | 18 `0%, 100% @keyframes breathe`；18 `50% @keyframes breathe` |
| 尊重系统减少动画偏好 | 2 | 20 `.layer @media (prefers-reduced-motion: reduce)`；21 `.flight, .sprite @media (prefers-reduced-motion: reduce)` |

### CategorySelect.module

| 用途 | 规则数 | 起始行及选择器（含媒体条件、关键帧名称） |
|---|---:|---|
| 控件定位和宽度 | 1 | 1 `.root` |
| 打开筛选器的按钮 | 1 | 2 `.trigger` |
| 浮层边界和滚动 | 1 | 3 `.menu` |
| 选项的常态与唯一焦点高亮 | 2 | 4 `.option`；5 `.option:focus` |
| 键盘操作时的触发器焦点 | 1 | 6 `.trigger:focus-visible` |

### SceneBackground.module

| 用途 | 规则数 | 起始行及选择器（含媒体条件、关键帧名称） |
|---|---:|---|
| 固定场景层和穿透输入 | 1 | 1 `.background` |
| 两张昼夜背景及切换 | 3 | 8 `.day, .night`；17 `.day`；21 `.night` |
| 背景流动的关键帧 | 3 | 26 `0% @keyframes gradientFlow`；30 `50% @keyframes gradientFlow`；34 `100% @keyframes gradientFlow` |
| 叠加纹理与亮色差异 | 2 | 39 `.texture`；49 `.light .texture` |

### controls

| 用途 | 规则数 | 起始行及选择器（含媒体条件、关键帧名称） |
|---|---:|---|
| 面板内边距、时间线高度和内部滚动 | 4 | 1 `.timeline-panel, .plan-panel, .stats-panel, .ai-panel`；8 `.timeline-panel`；17 `.timeline-panel @media (width > 960px)`；23 `.timeline-panel .timeline-scroll` |
| 计划面板跨列及底部区域布局 | 2 | 29 `.plan-panel, .bottom-row`；34 `.bottom-row` |
| 面板标题与工具栏 | 4 | 40 `.panel h2`；47 `.panel-head`；54 `.panel-head span`；60 `.panel-controls` |
| 大类筛选标签 | 1 | 68 `.category-filter` |
| 自定义复选框，含选中标记与悬停 | 7 | 77 `.inline-toggle`；87 `.inline-toggle input`；93 `.inline-toggle-box`；109 `.inline-toggle-box::after`；122 `.inline-toggle input:checked + .inline-toggle-box`；132 `.inline-toggle input:checked + .inline-toggle-box::after`；137 `.inline-toggle:hover .inline-toggle-box` |
| 日期尺度切换与选中态 | 3 | 141 `.scale-switch`；147 `.scale-btn`；161 `.scale-btn.active` |

### dialogs

| 用途 | 规则数 | 起始行及选择器（含媒体条件、关键帧名称） |
|---|---:|---|
| 弹窗定位、遮罩和日夜面板表面 | 5 | 1 `.lepid-eye-dialog-root`；11 `.lepid-eye-dialog-backdrop`；21 `.lepid-eye-dialog`；37 `.light .lepid-eye-dialog-backdrop`；43 `.light .lepid-eye-dialog` |
| 标题、副标题及关闭按钮 | 5 | 51 `.dialog-head`；59 `.dialog-head h3`；66 `.dialog-eyebrow`；73 `.dialog-close`；86 `.dialog-close:hover` |
| 表单布局与编辑对象摘要 | 4 | 92 `.dialog-form`；98 `.dialog-summary`；106 `.dialog-summary summary`；114 `.dialog-summary-grid` |
| 字段布局、标签、行内及跨列变体 | 5 | 123 `.dialog-field`；129 `.dialog-field.inline`；135 `.dialog-field.inline span`；139 `.dialog-field.wide`；143 `.dialog-field span` |
| 表单与筛选器输入表面、焦点、日夜配色 | 6 | 150 `.dialog-field :is(input, select, textarea), .selector-add-filter select, .selector-filter-row input, .selector-filter-row select`；161 `.dialog-field :is(input, select, textarea)`；170 `.dialog-field :is(input, select, textarea):focus`；176 `.dialog-field textarea`；181 `.light .dialog-field :is(input, select, textarea), .light .dialog-color-control`；187 `.light .dialog-summary, .light .selector-record, .light .selector-add-filter select, .light .selector-filter-row input, .light .selector-filter-row select` |
| 颜色选择器和色值文字 | 3 | 196 `.dialog-color-control`；207 `.dialog-color-control input[type="color"]`；217 `.dialog-color-control strong` |
| 计划节点编辑区和标题 | 4 | 223 `.plan-node-section`；231 `.plan-node-section-head`；238 `.plan-node-section-head strong`；244 `.plan-node-section-head p` |
| 节点添加、移除与悬停态 | 3 | 251 `.plan-node-add-btn, .plan-node-remove-btn`；266 `.plan-node-remove-btn`；271 `.plan-node-add-btn:hover, .plan-node-remove-btn:hover` |
| 节点列表、卡片、网格及空状态 | 5 | 277 `.plan-node-list`；282 `.plan-node-card`；291 `.plan-node-card-head`；298 `.plan-node-grid`；304 `.plan-node-empty` |
| 表单错误提示 | 1 | 314 `.dialog-error` |
| 底部操作区及按钮主次、禁用和危险状态 | 8 | 325 `.dialog-actions`；332 `.dialog-btn`；346 `.dialog-btn:hover`；351 `.dialog-btn:disabled`；357 `.dialog-btn.secondary`；362 `.dialog-btn.compact`；368 `.dialog-btn.primary`；375 `.dialog-btn.danger` |
| 节点卡片浅色覆盖 | 1 | 382 `.light .plan-node-card, .light .plan-node-empty` |
| 选择器工具栏与紧凑控件 | 3 | 388 `.selector-toolbar`；396 `.selector-add-filter`；402 `.selector-add-filter select, .selector-filter-row input, .selector-filter-row select` |
| 筛选条件行、标签和移除按钮 | 4 | 410 `.selector-filters`；416 `.selector-filter-row`；423 `.selector-filter-label`；429 `.selector-filter-remove` |
| 记录列表、分组及折叠按钮 | 5 | 441 `.selector-list`；449 `.selector-group`；454 `.selector-group-head`；459 `.selector-group-toggle`；477 `.selector-group-toggle strong` |
| 分组复选框、内容及空分组 | 4 | 482 `.selector-group-check`；492 `.selector-group-check input`；498 `.selector-group-body`；504 `.selector-group-empty` |
| 可选记录卡与标题 | 4 | 510 `.selector-record`；523 `.selector-record:hover`；529 `.selector-record-head`；536 `.selector-record-head strong` |
| 次要文字、元信息和无结果状态 | 3 | 541 `.selector-record-head span, .selector-record-meta span, .selector-empty`；549 `.selector-record-meta`；555 `.selector-empty` |
| 遮罩淡入的关键帧 | 2 | 561 `from @keyframes dialogBackdropIn`；565 `to @keyframes dialogBackdropIn` |
| 弹窗入场的关键帧 | 2 | 571 `from @keyframes dialogIn`；576 `to @keyframes dialogIn` |

### index

集中导入 10 个样式表。

### introduction

| 用途 | 规则数 | 起始行及选择器（含媒体条件、关键帧名称） |
|---|---:|---|
| 介绍面板、正文和段落 | 3 | 1 `.doc-panel`；5 `.doc-intro`；10 `.doc-intro p` |
| 当前访问者徽标及日间样式 | 4 | 17 `.viewer-badge`；40 `.light .viewer-badge`；46 `.viewer-badge-label`；53 `.viewer-badge strong` |
| 权限横幅与左右装饰箭头 | 5 | 63 `.access-banner`；74 `.access-arrow`；82 `.access-arrow::before`；91 `.access-arrow.left::before`；95 `.access-arrow.right::before` |
| 权限徽章、标题和等级 | 3 | 99 `.access-core`；115 `.access-caption`；122 `.access-level` |
| 权限矩阵和管理入口布局 | 2 | 130 `.access-matrix`；137 `.admin-actions-card` |
| 管理按钮共用形态与交互 | 3 | 143 `.admin-action-btn`；164 `.admin-action-btn:hover`；172 `.admin-action-btn:disabled` |
| 四种管理员动作的配色 | 4 | 182 `.admin-action-btn.event-create`；188 `.admin-action-btn.event-edit`；194 `.admin-action-btn.plan-create`；200 `.admin-action-btn.plan-edit` |
| 权限矩阵表头与数据行 | 4 | 206 `.access-row`；217 `.access-row:first-child`；221 `.access-row span:last-child`；225 `.access-head` |
| 眉题、装饰点和页面标题 | 3 | 233 `.eyebrow`；243 `.eyebrow::before`；251 `.doc-title` |

### layout

| 用途 | 规则数 | 起始行及选择器（含媒体条件、关键帧名称） |
|---|---:|---|
| 正文容器与页面过渡 | 1 | 1 `.page-body` |
| 主页双列网格 | 1 | 10 `.grid-layout` |
| 公共面板底色、边框、阴影、模糊 | 1 | 17 `.panel` |
| 面板的装饰高光 | 1 | 34 `.panel::before` |

### plans

| 用途 | 规则数 | 起始行及选择器（含媒体条件、关键帧名称） |
|---|---:|---|
| 计划名列与独立滚动日期列的边界、表头和行高对齐 | 6 | 1 `.plan-board`；6 `.plan-names, .plan-scroll`；14 `.plan-scroll`；19 `.plan-header`；23 `.plan-day-head`；27 `.plan-side-head, .plan-header` |
| 今天的垂直定位线 | 1 | 32 `.plan-track::before` |
| 计划名卡片的基础表面 | 1 | 45 `.plan-label` |
| 按计划状态表现颜色与层次 | 3 | 63 `.plan-label.active`；70 `.plan-label.primary`；82 `.plan-label.abandoned` |
| 卡片标题、副标题和换行 | 2 | 93 `.plan-label strong`；100 `.plan-label span` |
| 轨道网格和截止日标记 | 2 | 109 `.plan-track`；119 `.plan-due-cell` |
| 时间段的基础形态和状态编码 | 6 | 130 `.plan-bar`；144 `.plan-bar.primary`；148 `.plan-bar.active`；153 `.plan-bar.inactive`；160 `.plan-bar.done`；164 `.plan-bar.abandoned` |
| 节点圆点 | 1 | 170 `.plan-node` |
| 卡片和节点的悬停反馈 | 3 | 186 `.plan-label:hover, .plan-node:hover`；191 `.plan-label:hover`；199 `.plan-node:hover` |

### responsive

| 用途 | 规则数 | 起始行及选择器（含媒体条件、关键帧名称） |
|---|---:|---|
| 平板单列布局及计划面板跨列复位 | 3 | 2 `.grid-layout @media (max-width: 960px)`；6 `.plan-panel, .bottom-row @media (max-width: 960px)`；11 `.bottom-row, .stats-content, .pie-block, .admin-actions-card, .dialog-form @media (max-width: 960px)` |
| 窄屏筛选工具与条件行 | 3 | 19 `.selector-toolbar, .selector-add-filter, .selector-group-head, .selector-record-head, .selector-record-meta @media (max-width: 960px)`；27 `.selector-group-check @media (max-width: 960px)`；31 `.selector-filter-row @media (max-width: 960px)` |
| 手机页面边距、面板及标题 | 4 | 37 `.page-body @media (max-width: 768px)`；43 `.panel @media (max-width: 768px)`；47 `.doc-title @media (max-width: 768px)`；51 `.doc-panel, .timeline-panel, .plan-panel, .stats-panel, .ai-panel @media (max-width: 768px)` |
| 手机权限区域间距和徽章宽度 | 2 | 59 `.access-banner @media (max-width: 768px)`；63 `.viewer-badge @media (max-width: 768px)` |
| 手机弹窗、节点表单和全宽按钮 | 6 | 67 `.lepid-eye-dialog @media (max-width: 768px)`；72 `.dialog-head h3 @media (max-width: 768px)`；76 `.dialog-actions @media (max-width: 768px)`；80 `.plan-node-section-head, .plan-node-card-head @media (max-width: 768px)`；86 `.plan-node-grid @media (max-width: 768px)`；90 `.dialog-btn @media (max-width: 768px)` |
| 手机统计图宽度 | 1 | 94 `.pie-tilt @media (max-width: 768px)` |
| 手机面板工具栏与时间线滚动边距 | 3 | 99 `.panel-head @media (max-width: 768px)`；104 `.panel-controls @media (max-width: 768px)`；108 `.timeline-scroll @media (max-width: 768px)` |

### statistics

| 用途 | 规则数 | 起始行及选择器（含媒体条件、关键帧名称） |
|---|---:|---|
| 统计双栏布局 | 1 | 1 `.stats-content` |
| 图表、指标、占位符的共用卡面 | 1 | 8 `.pie-block, .stat-list, .ai-placeholder` |
| 图表与图例排布及 SVG 尺寸 | 3 | 16 `.pie-block`；24 `.pie-tilt`；31 `.pie-svg` |
| 投影、环壁、环顶边界和光泽 | 7 | 38 `.pie-floor-shadow`；43 `.light .pie-floor-shadow`；47 `.pie-side-wall`；51 `.pie-inner-wall`；55 `.pie-top-segment`；60 `.light .pie-top-segment`；64 `.pie-top-sheen` |
| 中心圆盘阴影与标签 | 3 | 69 `.pie-core-disc`；73 `.light .pie-core-disc`；77 `.pie-core-label` |
| 图例和统计卡行的共用排版 | 3 | 84 `.pie-list`；89 `.pie-item, .stat-card`；98 `.pie-item strong, .stat-card strong` |
| 图例色点 | 1 | 104 `.pie-dot` |
| 统计列表和指标卡 | 2 | 112 `.stat-list`；118 `.stat-card` |
| AI 占位布局 | 2 | 124 `.ai-panel`；129 `.ai-placeholder` |

### theme

| 用途 | 规则数 | 起始行及选择器（含媒体条件、关键帧名称） |
|---|---:|---|
| 深色基础主题变量与页面壳 | 1 | 1 `.lepid-eye-shell` |
| 浅色覆写 | 1 | 27 `.lepid-eye-shell.light` |

### timeline

| 用途 | 规则数 | 起始行及选择器（含媒体条件、关键帧名称） |
|---|---:|---|
| 时间线和计划轴共用滚动条 | 3 | 1 `.timeline-scroll, .plan-scroll`；8 `.timeline-scroll::-webkit-scrollbar, .plan-scroll::-webkit-scrollbar`；14 `.timeline-scroll::-webkit-scrollbar-thumb, .plan-scroll::-webkit-scrollbar-thumb` |
| 网格、固定表头和固定小时列 | 4 | 20 `.timeline-header, .timeline-grid`；26 `.timeline-grid`；30 `.timeline-header`；38 `.timeline-head-side, .timeline-hour` |
| 事务与计划共用日期表头及今日标记 | 4 | 46 `.timeline-head-side, .timeline-day-head, .plan-side-head, .plan-day-head`；61 `.plan-side-head, .plan-day-head`；68 `.timeline-head-side`；72 `.timeline-day-head.today, .plan-day-head.today` |
| 小时标签 | 1 | 78 `.timeline-hour` |
| 过去、今日、当前时间单元格 | 5 | 89 `.timeline-cell`；97 `.timeline-cell.past`；101 `.timeline-cell.today`；105 `.timeline-cell.current`；109 `.timeline-cell.current::after` |
| 当前时间标记的呼吸关键帧 | 2 | 119 `0%, 100% @keyframes currentTimePulse`；125 `50% @keyframes currentTimePulse` |
| 事务块形状、文字与表面 | 1 | 131 `.timeline-task` |
| 并行事务重叠标记与强冲突区分 | 2 | 159 `.timeline-overlap-marker`；180 `.timeline-overlap-marker.strong` |
| 定位、裁剪和指针分派 | 3 | 187 `.timeline-event-layer`；195 `.timeline-day-overlay`；203 `.timeline-day-overlay .timeline-task, .timeline-day-overlay .timeline-overlap-marker` |
| 嵌套事务和文字容器 | 2 | 208 `.timeline-task.nested`；218 `.timeline-task-text` |
| 时间格浅色状态 | 3 | 228 `.light .timeline-cell.today`；232 `.light .timeline-cell.current`；236 `.light .timeline-cell.current::after` |
| 事务边框状态 | 2 | 241 `.timeline-task.focus`；245 `.timeline-task.mix` |
| 浅色事务、重叠标记和嵌套状态 | 3 | 249 `.light .timeline-task`；259 `.light .timeline-overlap-marker`；274 `.light .timeline-task.nested` |
| 两种主题的悬停反馈 | 2 | 282 `.timeline-task:hover`；291 `.light .timeline-task:hover` |

### tooltip

| 用途 | 规则数 | 起始行及选择器（含媒体条件、关键帧名称） |
|---|---:|---|
| 悬浮说明的定位、表面、交互与文字 | 3 | 1 `.lepid-eye-tooltip`；18 `.lepid-eye-tooltip`；22 `.lepid-eye-tooltip strong` |
| 悬浮说明的编辑按钮及悬停 | 2 | 29 `.tooltip-edit-btn`；45 `.tooltip-edit-btn:hover` |
