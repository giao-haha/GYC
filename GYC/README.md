# Star Memories — 3D 星空粒子回忆网站

灵感参考 `star.imhjm.com` 的 **3D 星空粒子记忆空间**（纯原生 HTML/CSS/JS + Three.js + Bloom 辉光 + MediaPipe 摄像头手势交互，无需 `npm` 构建，可直接用 VS Code 打开并一键发布到 GitHub Pages）。

## 功能特点
- **3D 粒子形态切换**：支持 **爱心**、**圣诞树**、**星河** 三种 3D 粒子造型，带 `UnrealBloomPass` 金色星光辉光。
- **聚合 / 散开交互**：点击底部 `散开` / `聚合` 按钮，或开启 **手势控制**（✊ 握拳聚合、✋ 张手散开、👌 捏合放大照片）。
- **3D 悬浮拍立得照片墙**：记忆照片会在星空中环绕漂浮，点击任意照片即可居中放大展示日期与故事。
- **内置八音盒旋律 & 自定义音乐**：左上角音乐按钮自带柔和八音盒旋律，也支持上传本地 MP3 或填入音乐路径。
- **一键分享链接（兼容 GitHub Pages）**：在右上角 `设置 -> 分享链接` 中生成包含标题、形态、配色与照片的 `#s=...` 分享网址，支持开启 **礼盒纯净模式**（对方打开时不显示设置按钮）。
- **禅模式 & 右侧配置面板**：支持隐藏所有 HUD 界面，支持实时修改标题、配色、辉光亮度，并一键 **导出配置** 粘贴到 `config.js`。

## 在 VS Code 中自定义
1. 用 VS Code 打开 `/Users/jay/.gemini/antigravity/scratch/star-memories`。
2. 把你们的合照放进 `assets/photos/`（如 `assets/photos/beach.jpg`）。
3. 打开 [config.js](config.js) 修改 `headline`、`subtitle`、`photos` 列表和可选的 `musicUrl`。
4. 用 VS Code 的 **Live Server** 插件点击 **Go Live** 预览效果（注意：Three.js 使用 ES Module，需通过本地服务器如 Live Server 打开，不能直接双击 `file://`）。

## 上传到 GitHub Pages
```bash
git init
git add .
git commit -m "Initial 3D star memories website"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/star-memories.git
git push -u origin main
```
然后在 GitHub 仓库的 **Settings -> Pages** 中选择 `main` 分支 `/ (root)` 保存即可上线。
