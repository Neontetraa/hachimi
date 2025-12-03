# 轻量聊天室与 AI/天气助手（精简版）

本目录包含已筛选的源代码，去除了虚拟环境与敏感配置，适合直接提交到 GitHub。

## 功能
- 群聊：基于 WebSocket 的单房间广播（`/ws`）。
- AI 助手：`/ai` 以 SSE 流式返回硅基流（OpenAI 兼容）响应。
- 天气查询：`/weather` 透传 OpenWeatherMap 查询结果，支持中文城市名。

## 目录
- `server.py`：Tornado 后端与路由。
- `chat.html`：前端聊天页，支持指令：`@圆头耄耄`、`@圆头耄耋`、`@天气`、`@音乐`、`@新闻`、`@小视频`。
- `login.html`：登录页，选择服务器并进入聊天室。
- `plugins.js`：前端功能封装（AI SSE、天气、新闻、音乐、小视频、电影解析）。
- `config.sample.json`：安全示例配置（无敏感密钥）。
- `.gitignore`：忽略本地敏感与无关文件（如 `venv/`、`config.json`）。

## 快速开始
1) 安装依赖
```
pip install tornado
```
2) 设置环境变量（推荐，不提交真实密钥）
```
$env:SILICONFLOW_API_KEY="你的硅基流Key"
$env:SILICONFLOW_MODEL="Qwen/Qwen2.5-7B-Instruct"
$env:SILICONFLOW_API_URL="https://api.siliconflow.cn/v1"
$env:WEATHER_API_KEY="你的OpenWeatherMapKey"
```
3) 启动服务（建议端口 8891）
```
$env:PORT=8891; python server.py
```
4) 打开页面
- 登录页：`http://localhost:8891/login.html`
- 聊天页：`http://localhost:8891/chat.html`

登录后下拉选择服务器：`ws://127.0.0.1:8891/ws`

## 配置说明
- 真实密钥通过环境变量注入；示例文件 `config.sample.json` 仅用于参考。
- 若需使用文件配置，可复制为 `config.json` 并写入你的值，但不要将含真实密钥的 `config.json` 提交到仓库。

## 提交到 GitHub
```
git init
git branch -M main
git add server.py chat.html login.html plugins.js README.md config.sample.json .gitignore
git commit -m "Init: chatroom + AI/Weather frontend & backend"
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

## 注意
- 不要提交包含真实密钥的文件。
- 如遇 WinError 10048 端口占用，请更换端口或结束旧进程后重试。
