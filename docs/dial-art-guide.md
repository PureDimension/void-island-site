# 首页六扇形表盘插画设计档案与本地跑图参考指南

> **文档目的**：完整沉淀「空岛档案馆」首页六扇形表盘（花点期）的视觉世界观设定、画风锚点、实测排坑经验与 Prompt 模板，避免后续迭代或上下文压缩时遗忘细节，方便随时在本地（NovelAI / ComfyUI / SD / Flux）补齐其余 5 张扇形插画。

---

## 一、核心构图与空间对齐规范

### 1. 与加载页（`Loading.module.css`）严格同步的六色方位

表盘中心梅花为原点 `(220, 220)`，`0°` 为正上方（12 点钟），顺时针每 `60°` 一个扇区，零缝隙无缝拼合：

| 方位角 | 栏目 ID | 标题（日常 / 滤网开启） | 主题光色 | 状态 |
| :---: | :--- | :--- | :--- | :--- |
| **`0°`** | `island-world` | 空岛世界 / 架空世界介绍 | 橙 `#ffa500` | ✅ 已接入（`/home/dial/island-world.jpg`） |
| **`60°`** | `fog-radio` | 雾岛电台 / 故事文学创作 | 浅蓝 `#add8e6` | ⏳ 待跑图（当前为程序化矢量景深底纹） |
| **`120°`** | `cloud-leaf` | 云叶之乡 / 现实生活记录 | 浅绿 `#90ee90` | ⏳ 待跑图（当前为程序化矢量景深底纹） |
| **`180°`** | `white-hall` | 纯白礼堂 / 理性技术专栏 | 纯白 `#ffffff` | ⏳ 待跑图（当前为程序化矢量景深底纹） |
| **`240°`** | `ark` | 末日方舟 / 未来工作计划 | 灰 `#808080` | ⏳ 待跑图（当前为程序化矢量景深底纹） |
| **`300°`** | `star-dream` | 星穹之梦 / 电波文学思考 | 紫罗兰 `#ee82ee` | ⏳ 待跑图（当前为程序化矢量景深底纹） |

### 2. 扇形无缝拼接与裁切安全区
* 6 张图均不带任何画框、白边、水印或内嵌文字，四周保留大气云雾/空间过渡，使相邻扇区在交界线处自然衔接而不产生明显“双边界”。
* 主景意象尽量集中在画布中上部或对应扇区外中带，保留圆心附近与标题落位区的通透空间。

---

## 二、已验证的画风基准与排坑总结（NAI 4.5 实测经验）

以《天气之子（Grand Escape）》封面质感为视觉锚点——**高明度、透明呼吸感、日系空气感云雾光影，避免油腻厚涂或过暗压抑**。

1. **核心画师基底**：`{shinkai makoto}, {mocha}, [loundraw]`
   * `shinkai makoto`：负责晴空积雨云、斜向风带线条与通透光束；
   * `mocha`：专精浮空群岛、幻想遗迹与高空场景结构；
   * `[loundraw]`（轻权重）：负责洗亮阴影与水彩透明空气感（**注意不要双层加重括号 `{{loundraw}}` 或加 `bleached / low-contrast`，否则会过曝泛白成一片**）。
2. **平视视角控制**：必须用 `eye-level view, looking straight ahead`，并将 `aerial view, from above, top-down, bird's-eye view` 放入负向词，否则会变成强俯视镜头。
3. **防出人 & 防长出地面**：使用 `scenery, no humans`，将 `1girl, 1boy, human, ground, horizon line, ocean, beach` 放入负向词；**不要加 `landscape`**（容易在底边长出地面地平线）。
4. **避免中间长出单个“大云 Boss”**：用 `sweeping diagonal cloud layers` 代替 `tall cumulus cloud`，同时加 `asymmetric composition` 与负向 `symmetrical composition, single giant central cloud`。
5. **岛屿下界色调**：空岛世界下方不是深蓝宇宙大气层，而是**更浅、更明亮的淡白/浅天蓝雾气**（`pale bright cloud veil underneath, soft light-blue lower sky`），负向词屏蔽 `deep navy blue, dark storm`。
6. **若要给后续图叠花瓣**：前端已内置轻量 SVG 花瓣/粒子动效层，画作本身只需少量自然点缀，不必在提示词里用三层大括号强加巨大花瓣。

---

## 三、六个扇区的世界观视觉详设与 Prompt 模板

### 0. `0° · 橙` 空岛世界（`island-world`，已出图定稿）
* **世界观设定**：多个散落的浮空群岛（高度略低于云层），风流变幻莫测（无需打雷暴风雨，重点表现明亮通透、流动变幻的风带），点缀花点期橙色花瓣。
* **已采用提示词基准**（NAI V4.5 Full，`1024×1024`，28 步，CFG `5.0–5.5`）：
```text
masterpiece, very aesthetic, scenery, no humans, eye-level view, looking straight ahead, asymmetric composition, wide shot, anime background, {shinkai makoto}, {mocha}, [loundraw], luminous pastel sky blue gradient, translucent airy sunlight, sweeping diagonal cloud layers drifting across the upper sky, wind-swept multi-layered clouds, several floating sky islands of varied sizes scattered in natural depth, one mid-ground floating island with lush grass, a stone windmill tower and slender waterfall, smaller distant floating islands fading into soft atmospheric mist, pale bright cloud veil underneath, crisp clear air, {abundant delicate orange flower petals swirling on wind currents}, fine sparkling light motes, delicate anime brushwork
```

---

### 1. `60° · 浅蓝` 雾岛电台（`fog-radio`）
* **世界观设定**：没有大海，地面隐隐约约看不清在哪里；主体不是灯塔，而是**一盏带有花状设计的发光提灯**，照射周围迷雾形成漂亮的**丁达尔效应**。
* **Prompt**：
```text
masterpiece, very aesthetic, scenery, no humans, eye-level view, anime background, {shinkai makoto}, {mocha}, [loundraw], ethereal pale ice-blue mist filling the entire space, invisible ground hidden in soft translucent fog, a delicate floating flower-shaped glowing lantern as the main focal point, soft luminous cyan-white light beaming outward through mist creating crisp volumetric Tyndall god rays, faint drifting radio-wave light ripples, airy pastel ice-blue and silver-white palette, translucent misty glow, delicate anime brushwork
```
* **Undesired Content**：
```text
1girl, 1boy, human, person, ocean, sea, beach, water surface, lighthouse, clear ground, dark gloomy black, realistic, 3d, overexposed, text, watermark, border, frame, lowres, worst quality, blurry
```

---

### 2. `120° · 浅绿` 云叶之乡（`cloud-leaf`）
* **世界观设定**：并非平铺大陆，而是一个**从上方逆时针包到右下方的月牙形半包围摇篮状结构**，内部呈现出充满云叶特点的苍翠生态与温馨村落。
* **Prompt**：
```text
masterpiece, very aesthetic, scenery, no humans, eye-level wide view, anime background, {mocha}, {loundraw}, [shinkai makoto], a giant crescent-shaped floating cradle landform curving smoothly from upper left counterclockwise down to lower right enclosing an airy sunlit sky hollow, lush emerald-green giant leaves and cloud-like moss lining the inner arc of the crescent cradle, tiny cozy village houses with warm window lights nestled inside the protective green arc, translucent fresh mint-green and pale sky-blue haze, gentle sunlit foliage, delicate anime brushwork
```
* **Undesired Content**：
```text
1girl, 1boy, human, person, flat continent, ordinary valley, dark forest, ocean, realistic, 3d, heavy contrast, text, watermark, border, frame, lowres, worst quality, blurry
```

---

### 3. `180° · 纯白` 纯白礼堂（`white-hall`）
* **世界观设定**：周围通体纯白，**几乎不依靠显式黑色粗线条**，全靠**高透明度、光影明暗和凹凸浮雕感**隐约塑形出一个空旷圣洁的礼堂结构，**正中心悬浮一个纯白立方体**。
* **Prompt**：
```text
masterpiece, very aesthetic, scenery, no humans, symmetrical architectural view, anime background, {asteroid_ill}, [loundraw], vast minimalist pure white cathedral hall, lineless soft shading, subtle translucent white-on-white planes, delicate pale silver-gray light gradients and shallow reliefs subtly sculpting tall empty colonnades and arches without dark ink outlines, a single pure white geometric cube floating serenely at the exact center, soft luminous alabaster mist, high-key pearlescent white glow, serene rational space
```
* **Undesired Content**：
```text
1girl, 1boy, human, person, black ink outlines, dark shadows, colorful, neon, clutter, realistic photo, 3d render, text, watermark, border, frame, lowres, worst quality, blurry
```

---

### 4. `240° · 灰` 末日方舟（`ark`）
* **世界观设定**：空岛世界的黑暗版。完整展现空岛地貌 know-how——**一个巨大的主岛 + 围绕主岛且高度略高一圈的空岛带**；主岛中心是一个**巨大的黑暗下坠漩涡**，黑暗从中心向四周扩散；外围空岛化作**方舟**向外突围航行；**主色调为橙、蓝、白**（衬在灰暗基座中）。
* **Prompt**：
```text
masterpiece, very aesthetic, scenery, no humans, dramatic angled view, anime background, {mocha}, {krenz}, [shinkai makoto], dark corrupted version of the floating sky archipelago, one massive central floating island encircled by a slightly higher ring of outer sky islands, a colossal downward dark abyssal vortex swirling at the center of the main island spreading shadow outward, sleek angular ark-ships transformed from sky islands breaking outward away from the vortex, stark dramatic color palette strictly in cool slate-gray, crisp white, electric sky-blue and fiery amber-orange highlights, cinematic anime brushwork
```
* **Undesired Content**：
```text
1girl, 1boy, human, person, peaceful sunny meadow, rainbow, bright cheerful green grass, realistic, 3d, text, watermark, border, frame, lowres, worst quality, blurry
```

---

### 5. `300° · 紫罗兰` 星穹之梦（`star-dream`）
* **世界观设定**：空岛世界上方有一座**天圆地方的可调色天盖**，此时被调成了**最美丽的紫罗兰色**，笼罩静止星穹与飘荡电波。
* **Prompt**：
```text
masterpiece, very aesthetic, scenery, no humans, looking slightly upward, anime background, {shinkai makoto}, {asteroid_ill}, [loundraw], majestic celestial canopy above a floating sky realm — a luminous round sky dome arching over a subtle square horizon frame — glowing in the most exquisite translucent violet and amethyst-lavender hues, frozen crystalline starlight, delicate iridescent purple aurora ribbons and dreamy radio-wave light arcs drifting softly beneath the violet canopy, ethereal anime transparency
```
* **Undesired Content**：
```text
1girl, 1boy, human, person, muddy dark brown, pitch black sky, realistic, 3d, text, watermark, border, frame, lowres, worst quality, blurry
```

---

## 四、本地出图后一键接入代码

1. 将裁切好（建议 `900×900` 或 `1024×1024`）的扇形插画放入 `public/home/dial/`，例如 `fog-radio.jpg`。
2. 打开 [`client/home/dialConfig.ts`](../client/home/dialConfig.ts)，给对应板块添上 `image: { src: "/home/dial/fog-radio.jpg", x, y, width, height }` 即可（参考 `island-world` 的坐标系参数：`440×440` 表盘圆心 `(220, 220)`、扇区半径 `176`、外环星轨半径 `198`）。
