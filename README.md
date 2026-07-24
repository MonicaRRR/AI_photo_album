# AI Moments Studio — Web 版

零构建、经典脚本。可直接双击 `index.html` 运行核心功能；PWA 安装与离线缓存仅在 HTTP/HTTPS 下启用。

## 快速开始

### 双击运行（file://）

直接双击根目录 `index.html`。主题、导航、创作流程、助手拖动、Sheet 下滑、时间轴键盘重排等均可使用。`file://` 下不会注册 Service Worker。

### 本地静态服务器（推荐，可安装 PWA）

```bash
python -m http.server 8080
```

浏览器打开 `http://localhost:8080`。

## 结构

应用逻辑按序加载（非 ES module，兼容双击）：

- `js/01-utils.js` … `js/08-app.js`
- `styles.css`、`index.html`
- PWA：`manifest.webmanifest`、`sw.js`、`icons/icon.svg`
- 测试：`tests/test.html`

根目录 `app.js` 仅为兼容说明 shim，入口以 `index.html` 为准。

## 功能摘要

- 状态保存在 `localStorage`（`stateVersion: 3`），含 `theme`、`lastRoute`、处理进度与开始时间、有限字幕撤销历史
- 主题：跟随系统 / 浅色 / 深色（「我的 → 外观」），同步浏览器 `theme-color`
- 清理缓存可撤销（Toast「撤销」或「我的 → 撤销清理」）；「重置演示」恢复初始状态
- 处理中途离开可续跑；Sheet 支持橡皮筋边界、速度接续与可中断弹簧；居中确认框不启用下滑
- 支持设备时，在主题切换、助手吸附、处理完成等关键提交点提供轻触觉反馈
- 编辑器时间轴支持拖拽与方向键（←/→/Home/End）重排
- 768px / 1024px 宽屏布局
- 首页采用相册式拼贴，工作室和编辑器在桌面端切换为双栏创作布局
- 编辑器子页（剪辑 / 音频 / 文字 / 特效 / 版本 / 封面）共用同一预览壳与底栏
- 低饱和宇宙蓝主题与胶囊型操作按钮

## 测试

双击或通过静态服务器打开 `tests/test.html`。页面会显示通过/失败摘要，覆盖：

- `escapeHtml`、`fmt`、`clamp` / `clock`、`rubberBand`
- `normalizeState` 非法枚举与 `lastRoute` / `undoSnapshot`
- 路由 hash 与首页 `.homebar` 渲染

## PWA

仅在 `http` / `https` 下注册 Service Worker：

1. 用静态服务器打开站点
2. 浏览器安装到主屏幕 / 安装应用（Chrome：地址栏安装图标）
3. 离线时仍可打开应用壳；已经访问过的外部图片与图标资源也会进入有上限的运行时缓存

### 缓存更新

更新站点后，修改 `sw.js` 中的 `CACHE_NAME`（例如 `ai-moments-v27`）并重新部署。新版本激活时会删除旧缓存。也可在 DevTools → Application → Service Workers 中注销后刷新。

GitHub Actions 会在 push 和 pull request 时对全部 JavaScript 执行语法检查，并确认关键离线文件存在。

### 重置方式

- 「我的 → 清理缓存」：可撤销一次
- 「我的 → 重置演示」：清空演示状态并回到首页
- 或清除站点的 `localStorage` 键 `moments-state`

## 素材说明

原 Android 工程引用的 Stitch 图片与字体二进制未包含在仓库中，当前使用稳定的在线占位图片与 Web 字体。若后续补齐原始素材，替换 `js/01-utils.js` 中的 `image()` 即可。
