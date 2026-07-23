# AI Moments Studio — Web 版

直接双击 `index.html` 即可运行；也可在此目录启动任意静态服务器：

```bash
python -m http.server 8080
```

然后访问 `http://localhost:8080`。

Web 版保留了 Android 原型的页面、导航、设计系统和交互模拟。应用状态保存在浏览器 `localStorage` 中；分享使用 Web Share API（不支持时复制文案），导出会生成演示文件。

原 Android 工程引用的 Stitch 图片与字体二进制文件未包含在仓库中，因此当前使用稳定的在线占位图片和 Web 字体。若后续补齐原始素材，只需替换 `app.js` 中的 `image()` 返回地址即可。
