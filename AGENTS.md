# AGENTS.md — workbuddy 作品集项目约定

> 本文件是本项目唯一的 AI 协作规范来源。所有改动（含 HTML/CSS/JS、文案、图片、本文件本身）都必须遵守以下流程与约束。改动前先读本文件。

---

## 0. 真相源与关键文件

| 文件 | 角色 | 说明 |
|---|---|---|
| `index.html` | **线上作品集（唯一真相源）** | 用户对外展示的作品集，所有"新增项目/修改展示"都改这里 |
| `css/style.css` | 样式 | 与 index.html 配套 |
| `js/main.js` | 交互 | 侧栏高亮、modal 翻页，靠 `data-modal`/`data-group` 自动工作 |
| `assets/` | 图片/PDF | `assets/ks/` 放快手项目图，`assets/pdf_hi/`、`assets/docx_images/`、`assets/portfolio_pngs/`、`assets/photo/` 为既有分组 |
| `_collection.html` | 印刷版 PDF 源（独立产物） | 由 index.html 派生，用于导出 PDF；**与 index.html 不同步是允许的**，改动需单独 git 基线 |

**强约束**：用户说的"作品集"默认指 `index.html`。不要把 `index.html` 的改动误写到 `_collection.html`，反之亦然。若不确定，先问。

---

## 1. 作品集结构（index.html）

页面由左侧 `aside.sidebar` 导航 + 右侧 `main` 内容组成。main 的顶层区块（section）编号：

1. Hero（封面）
2. About（关于）
3. Experience（经历时间线）
4—7. Works（作品集大区，内部含 4 个 `.stage`）
   - `4` Anker 产品设计（`#stage-anker`）
   - `5` 股票产品设计（`#stage-stock`）
   - `6` 独立项目（`#stage-project`）
   - `7` 快手广告投放（`#stage-kuaishou`）
8. Photography（摄影）
9. Interests（爱好）
10. Honors（荣誉）
11. Contact（联系）

**新增一个作品项目**的标准做法（扩展模式，不自创样式）：

1. 在 `index.html` 的 **Works 大区 `<section class="works" id="works">`** 内，找到对应 `.stage`，或新建一个 `.stage`（如快手）。
2. 每个项目用既有模块：
   ```html
   <article class="work work--image-led reveal" id="w-xxx">
     <div class="work__header">
       <div class="work__tag">分组 · 子类</div>
       <h4 class="work__title">项目标题</h4>
       <div class="work__sub">一句话说明 · 关键数据</div>
     </div>
     <figure class="work__hero" data-modal="assets/分组/图.png" data-alt="说明" data-group="xxx">
       <img src="assets/分组/图.png" alt="说明" loading="lazy" />
       <span class="work__zoom">…点击查看…</span>
     </figure>
   </article>
   ```
3. 同步更新：
   - 左侧 `sidebar__nav`（新增/调整 `sidebar__nav-item` 与 `sidebar__nav-num`，**后续编号顺延**）
   - Works 大区 header 的 `section__num`（如 `4—6` → `4—7`）
   - Works `section__lede` 文案按顺序枚举各 stage
4. **编号一致性铁律**：sidebar 顶层编号、section 编号、stage 编号三者必须连续且不重复。改一处必查全部。

---

## 2. 图片规范

- 新增图片放入对应的 `assets/<分组>/`，文件名用项目语义（中文或英文均可，但需与 `data-modal`/`src` 完全一致）。
- PDF 类素材用 PyMuPDF 渲染首页为 PNG（dpi 150 足够）：
  ```powershell
  & "C:\Users\Administrator\AppData\Local\Programs\Python\Python312\python.exe" -c "
  import fitz
  doc=fitz.open('源.pdf'); doc[0].get_pixmap(dpi=150).save('assets/分组/图.png')
  "
  ```
- 图片只需放「首页/代表图」即可（作品集不罗列多页缩略图，除非原模块就有 `page-strip`）。

---

## 3. 确定流程（每次改动必走）

1. **建基线**：改动前 `git add -A && git commit -q -m "基线：<本次改动>前快照"`，记录基线 commit hash 给用户，便于回滚。
2. **按模板扩展**：只复用既有 `.stage`/`.work`/`.sidebar__nav-*` 结构与类名，**禁止引入新样式、新颜色、新字体、emoji、花哨阴影/渐变**。
3. **校验编号**：改完用脚本核对 sidebar 编号、section 编号、stage 编号连续无重复。
4. **本地预览**：`python -m http.server` 或浏览器打开 `index.html` 目测。
5. **强制提交**：完成即 `git add -A && git commit -q -m "<本次改动说明>"`，不询问、不等待确认。
6. **回报**：告知用户基线 hash、本次 commit hash、改了哪些文件。

> 视觉/前端改动若涉及"设计判断"（布局、留白、层级），先调用 `use_skill("web-design-engineer")` 加载设计系统再执行；纯模板扩展（如本次加两个同构 `.work`）可跳过，但必须复用既有视觉词汇。

---

## 4. 必须保留的硬约束（来自历史约定，不得违反）

- **链接锁定**：所有「查看完整作品 →」「打开网页作品集 →」按钮永久指向 `https://trinitytingchuan-alt.github.io/Shang-s-Portfolio/`，严禁改动。
- **侧栏浅色**：左侧导航栏必须为浅色，禁用黑色背景。
- **留白与层级**：整体留白充足、层级清晰，避免文字堆叠。
- **证据可溯源**（若涉及分析报告类内容）：断言需带可追溯出处（E##/V## 或数据集来源）。

---

## 4.5 发布前性能门禁（摄影背景图 · 永久规则）

`modify2/index.html` / `portfolio/index.html` 用摄影图做区块背景，曾因背景图导致公网首屏 load 24 秒。以下为永久硬约束，每次发布公网前必须逐条核对：

1. **背景图只用轻量专用版**：CSS `background-image` 只能引用 `assets/photo/bg/` 下的轻量图，由 `tools/optimize_bg.py` 生成（缩到 1400px、轻模糊、q52）。原图只用于 `<img>` 展示位，禁止直接当 CSS 背景。新增背景图先跑该工具。
2. **`background-attachment: fixed` 只允许用于已轻量化的视口级背景图（见第 1 条），禁止用于全尺寸大图**：超高区块（如 `modify2` 的 `.works` 高约 1.7 万 px）若用 `cover`，背景图会被按区块高度放大近 20 倍而严重模糊；此时必须用 `fixed` 让图按视口原生尺寸显示（≈1.0 倍，不放大）。全尺寸大图 + fixed 的视差才会每帧重绘全屏大图致卡顿，图经轻量化后该代价已消除（实测滚动 12 屏 390ms、load 仅 +540ms）。`position: fixed` 布局不受此限。
3. **所有 `<img>` 必须带 `loading`**：非首屏图一律 `loading="lazy"`，禁止遗漏。
4. **首屏 hero 背景加 preload**：`<link rel="preload" as="image" ... fetchpriority="high">`，保证 LCP。
5. **非首屏 section 背景走 IO 懒加载**：CSS 用 `var(--lbg, none)` 占位，URL 存 JS 数组，由 `</body>` 前的脚本用 IntersectionObserver + scroll 兜底注入。脚本必须放 body 末尾（放前面时后段 section DOM 未就绪，`querySelector` 返回 null，背景永远空白）；兜底计时必须 ≥12s（3.5s 会在首屏 load 前注入全部背景拖慢 load）。
6. **发布前实测**：Chrome 模拟 Fast 3G 测 load/FCP，验收线 load ≤5s、FCP ≤1.5s，并滚动到底确认每个区块背景都注入、0 JS 错误。

> 达标基线（commit `8a59ca9`）：load 4.16s、FCP 1.4s、首屏 2 图 255KB、9 区块背景 100% 注入。改动后若指标回退，按上述 6 条逐项排查，不要靠加兜底计时掩盖。
>
> 清晰度优先例外（2026-11-17）：区块背景用 `background-attachment: fixed` 按视口原生尺寸铺底，避免 `cover` 对超高区块放大近 20 倍致糊（图宽 1600 与容器/视口宽对齐，不放大）。实测 `fixed` 相比 `cover` load 增加约 540ms、滚动 12 屏 390ms（无卡帧）、放大倍数 19.75→1.00。不要改回纯 `cover`，也不要改成 `100% auto`（超高区块中下部会露底）。

---

## 4.6 图片展示与对比度（永久规则 · 2026-11-17 用户要求写入，下次不得再犯）

适用 `modify2/index.html` 与 `portfolio/index.html`（两页必须始终逐字节一致，改一页即 `Copy-Item` 同步另一页）：

1. **新品机会发现系统（`#stage-ai` / `#ai-deck`）背景用「威海 · 下雪的海边」+ 深灰遮罩、底边对齐（2026-11-18 用户定稿，覆盖此前京都口径）**：背景锁定 `assets/photo/bg/微信图片_20260805194602_19_5.webp`（权威源 `C:\Users\Administrator\Desktop\zg\sumwork\微信图片_20260805194602_19_5.jpg`，2250×4000 高清竖图）。**用户要求（2026-11-19 最终定稿，覆盖此前「按高度铺满/随内容滚动」口径）：整图不裁剪、按源分辨率 2250×4000 直接转 WebP q80（648KB，不缩小防糊）；图片宽度精确=窗口宽（`background-size:100% auto`），用 `background-attachment:fixed` 承载保证全程铺满视口，再由文末 `.ai-bg-parallax` IIFE 随区块滚动把 `background-position` 从图顶线性推到图底（位移=图高−视口高，滚动跨度=区块高−视口高），模块滚完时整图恰好展示完**。`#stage-ai` 区块高约 5950px；视口 1440 宽时图高=2560px、可移动 1660px。禁止改回 `auto 100%`（按高度铺满被否）、禁止只 `scroll` 不视差（会留白）、禁止 `#stage-ai{background-attachment:scroll}` 覆盖 fixed（曾致留白）。脚本用视口宽算图高（fixed 定位区域是视口，非 `clientWidth`）。此前 1600 宽缩版大屏放大被投诉"好糊"、中段横带裁剪被否、纯 fixed 不动画被否。遮罩 `linear-gradient(180deg, rgba(26,28,27,.72), rgba(18,20,19,.84))`（2026-11-19 用户要求加深：雪景颜色杂会干扰字体，加深压杂色突出白字；文字靠 `.main` 深色投影体系分离）。验证脚本 `_verify_parallax.cjs`（五处滚动采样：位置 0→-1660、全程有图、无 JS 错误）。**注意**：京都街道是 `32_5.jpg`，`photo_doc_2.jpg` 是「伊犁 · 果子沟」不是京都；威海雪滩是 `19_5.jpg`（assets 内副本为 900×1600，务必用 sumwork 高清源），勿认错。
2. **背景图不得重复**：底部 `lazyBgs` 数组里每个区块的图必须互不相同；换图前先在数组内查重。当前分配：`#stage-ai`=19_5（威海下雪的海边，sumwork 高清源 2250×4000，整图缩到 1600×2844、`center bottom` 底边对齐）、`#interests`=photo_doc_2（伊犁果子沟）、`#honors`=photo_doc_1.webp（乌兰察布大红山，原图 818×460 是素材上限，全项目三处副本都这个尺寸；整图用 FSRCNN x2 超分(`_fsrcnn_x2.pb` cv2.dnn_superres)→1636×920→LANCZOS 缩到 1600×900→UnsharpMask(1.1,70,3)→q90 WebP，比纯插值锐利；2026-11-18 用户要"高清导入"）、`#stage-anker`/`.works`=31_5、`#stage-kuaishou`=22_5、`#stage-bgy`=DSC04718、`#stage-project`=DSC04238、`#about`=DSC04912。已用过的图不再分配给别的区块。
2c. **竞赛区文字全白 + 仅柔影、无黑色描边（2026-11-18 用户最终定稿）**：`#honors` 下 section 标题/标题英文/序号/导语 + `.honor__level/__title/__date/__desc` 全部 `color:#ffffff`，覆盖 `.main` 深色投影为**仅两层柔和阴影** `text-shadow:0 2px 10px rgba(0,0,0,.8),0 4px 22px rgba(0,0,0,.6)`。**禁止**再加四向 1px 硬描边（`0 ±1px 1px` / `±1px 0 1px` 那套）——用户明确"不要描边黑色，只加阴影"。放 style 块末尾确保覆盖默认色（golden level / 灰色 desc 都要刷白）。
2d. **竞赛底图高清源（2026-11-18 用户提供）**：`C:\Users\Administrator\Desktop\zg\sumwork\DJI_0067-编辑.jpg`（4000×2250，真高清大红山航拍）是权威源，已缩小到 1600×900 q90 存 `assets/photo/bg/photo_doc_1.webp`。之前 818×460 的 photo_doc_1 与 FSRCNN 超分版均作废。以后换高清底图优先找用户提供的高分辨率原片，别再用项目内 818×460 的小图超分凑数。
8. **高级交互升级层（2026-11-18 用户要求"全部升级高级 UI"）**：用**独立 CSS 块 + 独立 IIFE script**（放在懒加载脚本后、`</body>` 前）实现，可整体移除、不动 `js/main.js`：① `#ux-progress` 顶部阅读进度金线（scaleX 随滚动）；② 覆盖 `.reveal` 为位移+微缩放入场；③ `.capability/.honor/.interest` 鼠标跟随柔光（rAF 节流写 `--mx/--my`）+ hover 微抬升内描边；④ `#ux-toast` 复制成功玻璃胶囊提示；⑤ 同组 `.reveal` 交错 delay（i*70ms，封顶420）；⑥ 灯箱 `MutationObserver` 监听 is-open 做舞台 scale 入场；⑦ `prefers-reduced-motion` 降级。**禁止**把这些混进 main.js，验证用 `_verify_ux.cjs`（进度/scroll、柔光变量、toast、交错、灯箱、侧栏高亮、0 JS 错误）。
2a. **背景图必须整图铺满容器宽，禁止虚化边框（2026-11-18 用户明确否掉虚化做法）**：用户要"图片宽度和容器显示宽度一致"。正确做法是**整图等比放大到 1600×900 铺满**，让浏览器 cover 缩放=1.0；不要用"中心 1:1 原尺寸 + 四周 GaussianBlur 虚化延展 + 羽化"——用户明确说"边框做了模糊处理，这样不行"。小图放大用 LANCZOS + 轻度 UnsharpMask(radius≈1.4,percent≈95,threshold≈3) 补偿锐度，q88 存 WebP。唯一例外：竖图比例与 16:9 差太远无法整图放大时（如京都 32_5 竖图 900×1600），才裁主体段放大铺满（见第 1 条），且也不能虚化边框。
2b. **竞赛底图必须高清**：白字/大区块背景禁止用长边 < 1200px 的原图（放大必糊）。换背景图前先用 PIL 查原图尺寸，优先 1600×900；`tools/optimize_bg.py` 生成 WebP q82（4:4:4 无色度抽样）。`photo_doc_1/2/3/4` 均 < 1200px，只适合小图展示或摄影网格，不适合全屏固定背景。
3. **图片预览框一律半透明毛玻璃，禁纯黑底**：`.work__hero` / `.page-strip__item` / `.photo-item` 用 `background:rgba(255,249,240,.12)` + `backdrop-filter:blur(18px) saturate(1.2)` + `border:1px solid rgba(255,249,240,.16)`；全屏遮罩 `.modal` 用 `rgba(18,15,12,.58)` + `blur(24px)`；角标 `.work__zoom` 用 `rgba(28,24,20,.52)` + `blur(14px)`。用户明确投诉纯黑底"非常突兀"。**禁止**把预览框写成纯色黑块。
4. **禁止畸形 rgba 值**：如 `rgba(255,244,222,.04).68)` 这类写法会被浏览器整条丢弃，导致露出 `html` 黑底。写 rgba 时核对括号配对、参数数量。
5. **改完必须验证**：用 Chrome 逐段滚动（不要一次性跳到底，否则 IO 未触发会误报背景为空），确认 ①`#stage-ai` 内联 `--lbg` 指向 19_5（威海雪滩）且白字可读、滚动时背景 `background-position` 从 0 线性推到 -(图高−视口高)（用 `_verify_parallax.cjs`）②背景图无重复 ③预览框/modal 计算样式含 `blur()` 且背景为半透明 rgba ④0 JS 错误，再提交。
9. **AI 作品四子项导航须顺滑跳转（2026-11-19 用户要求）**：主侧栏 `data-group="ai"` 的四个子项与 `#ai-deck` 内部 `.ad-sidebar__nav-link` 都走文末导航 IIFE 的**两段式**：距离 > 1.25 屏时先瞬时落到目标前一屏（0.85 屏处）再短距平滑滚完；瞬时跳必须显式临时关掉 `document.documentElement.style.scrollBehavior`（`css/style.css` 有全局 `html{scroll-behavior:smooth}`，否则瞬时跳会被拖成平滑、整页飞越）。用 `document` capture 先于 main.js 处理、避免重复滚动；非 AI 子组导航仍走 main.js 原逻辑不动。验证脚本 `_diag_nav.cjs`（落点≈24px、约 400ms 滚完、0 JS 错误）。
6. **文字必须带深色投影（2026-11-18 用户要求）**：主内容所有文字叠在摄影杂色背景上，必须靠 `text-shadow` 从背景中分离出来。因 `text-shadow` 可继承，统一在主 style 块近末尾给 `.main` 设一次 `text-shadow:0 1px 2px rgba(0,0,0,.92),0 2px 12px rgba(0,0,0,.58)`（近影勾字形 + 远影托起），标题/导语/正文/标签/序号全部自动继承，**不要逐个文字类分别加**。侧栏为纯深色底无杂色，不参与；`.hero__title` 保留自身 `0 2px 30px` 大柔光。hover 金色微光须在深色投影之上叠加（同优先级后写覆盖）：`.section__title:hover,.work__title:hover` 与 `a:hover`、`[data-copy]:hover` 各写「深色影 + 金光」双影，禁止只留发光导致字发虚。禁止删除 `.main` 的这条投影。
7b. **棱镜玻璃包边示范（2026-11-19 用户要求「全局 UI 流光五彩边缘」，先在左侧导航做效果；覆盖此前流动竖线方案）**：`#prism-edge` 独立 fixed 元素（`<div>` 放 `</body>` 前，`z-index:101`、`pointer-events:none`、覆盖整个侧栏 0/0/宽=侧栏宽/高=100vh），用 `conic-gradient(from 210deg)` 同时呈现粉/橙/绿/蓝/紫五色（**不是流动变色**，不同位置不同色），`padding:1.2px` + `-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude` 只保留四周 1.2px 透明描边包住整个侧栏，动画 `@keyframes prism-breathe{0%,100%{opacity:.55}50%{opacity:.95}}` 6s 轻微明灭闪烁。侧栏 `border-right:0` 由包边承担边缘；**隐藏侧栏滚动条**（`scrollbar-width:none` + `::-webkit-scrollbar{display:none}`，用户嫌竖线丑，内容仍可滚动）。移动端 `max-width:900px` 隐藏、`prefers-reduced-motion` 停动画取 opacity .75。**用户否掉的方案：右侧 2px 流动竖线+blur 光晕（太丑、像滚动条）；推广其它边框须用「整体包边+多色同时存在+透明」而非单条流动线**。验证 `_verify_prism.cjs`（四边覆盖、conic 五色、明灭、滚动条 none、移动端隐藏、0 JS 错误）。

7a. **左侧导航用苹果风深灰毛玻璃（2026-11-19 用户要求，去死黑）**：`.sidebar` 不再用近黑 `--color-bg-soft`，改为与联系区同款但**不透明度与模糊加强**的深灰玻璃：背景 `linear-gradient(135deg, rgba(255,255,255,.14), transparent 42%)` + `linear-gradient(155deg, rgba(64,64,68,.86), rgba(34,35,40,.92))`，`backdrop-filter:blur(36px) saturate(1.6)`（联系区是 .64/.76 + blur30，侧栏更实以压住导航文字背景），右侧流光白边 `border-right:1px solid rgba(255,255,255,.38)` + `inset 1px 0 0 rgba(255,255,255,.20)`/`inset -1px 0 0 rgba(255,255,255,.08)` 内高光。验证 `_verify_sidebar.cjs`（计算样式含 blur + 截图 + 0 JS 错误）。**禁**改回纯近黑实色。

7. **摄影区与联系区用苹果风深灰毛玻璃 + 浅色文字（2026-11-18 用户最终定稿，覆盖此前"浅灰"与"近黑"两版口径）**：用户先否近黑（死黑丑）、再否浅灰（太丑），最终要深灰底 + 加强毛玻璃半透明高级质感 + 周边流光白，仿苹果。两区统一：背景 `linear-gradient(135deg, rgba(255,255,255,.11), transparent 38%)` + `linear-gradient(160deg, rgba(56,56,60,.64), rgba(34,34,38,.76))` + `backdrop-filter:blur(30px) saturate(1.5)`；流光白边用 `border-top:1px solid rgba(255,255,255,.42)` + `box-shadow:inset 0 1px 0 rgba(255,255,255,.18), inset 1px 0 0 rgba(255,255,255,.06), inset -1px 0 0 rgba(255,255,255,.06)`（inset 高光模拟玻璃厚度；摄影区 `::before/::after` 已被金线分隔占用，故流光边只用 border+inset，勿用伪元素）。**深底配浅字**：文字用默认浅色系（`.contact{color:#f5f1ea}` 等），靠第 6 条 `.main` 深色投影分离，禁止在末尾再用浅灰版的深字浅影覆盖段。**不要**覆盖 `.photo-item__caption`（压在照片上，深底白字保原样）。**禁止**改成近黑纯色、浅灰底，禁删 backdrop-filter 与流光白边。
7b. **摄影网格禁分层衬板（2026-11-18 用户要求）**：用户嫌照片墙外那层小衬板与 section 大底形成"两层黑底"。`.photo-grid` 必须 `background:transparent; backdrop-filter:none; border:0; padding:0; box-shadow:none;`，让照片直接铺在 section 大毛玻璃底上；分栏布局沿用 `style.css` 的 `column-count`，勿在 modify2 内联重加背景/边框/内边距/阴影。

---

## 5. 干扰文件清理清单

项目根目录的临时/遗留文件，**不应纳入版本库、不应被 AI 当作规范来源**：

- `_check.png`、`_4567.html`、`_resume_text.txt` — 临时/遗留，可删
- `_del.py` / `_check.py` 等一次性脚本 — 用完即删，不提交
- 各类 `_chrome_*/` 临时目录 — 已被 .gitignore 忽略，忽略即可

> 凡以 `_` 开头且非 `_collection.html` 的文件，默认视为临时文件；提交时勿 `git add` 它们（除非用户明确要保留）。

---

## 6. Git 约定（来自历史记忆）

- 主分支 `main`，本地领先远程，推送需用户许可。
- 每次改动**强制提交**，不询问。
- 回滚方式：`git log` 找基线 commit → `git checkout <commit> -- <file>` 恢复源文件。
- `.gitignore` 已忽略 `*.pdf` 与 `_chrome_*/`；PDF 可由 `_collection.html` 重建，不入库。
