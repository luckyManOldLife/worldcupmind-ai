# WorldCupMind AI

[English](README.md)

[![CI](https://github.com/luckyManOldLife/worldcupmind-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/luckyManOldLife/worldcupmind-ai/actions/workflows/ci.yml)
[![CodeQL](https://github.com/luckyManOldLife/worldcupmind-ai/actions/workflows/codeql.yml/badge.svg)](https://github.com/luckyManOldLife/worldcupmind-ai/actions/workflows/codeql.yml)
[![Release](https://img.shields.io/github/v/release/luckyManOldLife/worldcupmind-ai)](https://github.com/luckyManOldLife/worldcupmind-ai/releases)
[![License](https://img.shields.io/github/license/luckyManOldLife/worldcupmind-ai)](LICENSE)

WorldCupMind AI 是一款可自托管的世界杯研究与预测问数产品。它将兼容 OpenAI Responses API 的模型网关、结构化足球数据、受控联网研究、流式回答、会话上下文和用户历史整合为一个 GPT 风格工作台。

它定位为研究助手，而不是投注系统。预测结论应同时说明证据、数据时间和不确定性。

![WorldCupMind AI 对话界面](docs/assets/chat.webp)

## 60 秒体验

内置演示模式不需要 API Key、模型代理或足球数据账号。

~~~bash
git clone https://github.com/luckyManOldLife/worldcupmind-ai.git
cd worldcupmind-ai
npm run demo
~~~

打开 <http://127.0.0.1:8080>，使用本地演示账号：

~~~text
用户名：demo
密码：demo
~~~

演示服务只绑定本机地址，使用内置样例证据，不访问外部服务，但会完整展示登录、研究进度、流式 Markdown、历史记录和模型选择。

Docker 演示：

~~~bash
docker compose -f docker-compose.yml -f docker-compose.demo.yml up --build
~~~

## 主要能力

![WorldCupMind AI 登录界面](docs/assets/login.webp)

- GPT 风格流式对话与停止生成
- 可见的研究计划和工具执行过程
- 世界杯赛程、阵容、伤停、首发、晋级路径与冷门风险分析
- 可选 API-Football、football-data.org、OpenLigaDB
- 支持任意兼容 OpenAI Responses API 的模型网关
- Cookie 登录，不开放公共注册
- 独立用户历史、会话上下文和修改密码
- 模型生成的中文赛前推荐问题
- 桌面端与移动端响应式界面

## 系统架构

~~~mermaid
flowchart LR
    Browser[浏览器] -->|Cookie + SSE| Server[Node.js 服务]
    Server --> Auth[认证与历史]
    Server --> Agent[研究规划 Agent]
    Agent --> Structured[结构化足球数据]
    Agent --> Search[官网与新闻检索]
    Agent --> Files[只读知识文件]
    Agent --> Model[Responses API 模型网关]
    Auth --> Store[(持久化用户数据)]
~~~

每个问题都受到研究时间、工具调用、网页数量、供应商额度、并发、缓存和输出长度限制。详细设计见 [架构文档](docs/architecture.md)。

## 生产部署

~~~bash
cp .env.example .env
~~~

至少配置：

~~~text
MODEL_API_BASE_URL=http://host.docker.internal:8000/v1
MODEL_API_KEY=replace-with-model-api-key
MODEL_DEFAULT=gpt-4.1-mini
MODEL_ALLOWLIST=gpt-4.1-mini
BOOTSTRAP_USERS=admin:admin:Admin
BOOTSTRAP_PASSWORD=replace-with-a-strong-password
~~~

启动：

~~~bash
docker compose up -d --build
docker compose ps
~~~

公开 Compose 默认只绑定本机，并启用只读根文件系统、能力移除、进程和资源限制、健康检查及持久化数据卷。

## 镜像

正式版本会发布多平台镜像：

~~~text
ghcr.io/luckymanoldlife/worldcupmind-ai
~~~

生产环境应固定版本标签，不建议长期使用 `latest`。

## 安全边界

- scrypt 加盐密码哈希
- HttpOnly、SameSite Cookie 和会话过期
- 登录限流
- 网页抓取 SSRF 与重定向检查
- 静态文件白名单和 CSP
- `*_FILE` Docker Secret 支持
- Gitleaks、CodeQL、Dependabot、Push Protection 和发布扫描
- 最小化健康检查响应

## 开发检查

~~~bash
npm run check
npm run compose:check
npm run release:check
~~~

## 文档

- [架构](docs/architecture.md)
- [配置参考](docs/configuration.md)
- [HTTP 与 SSE API](docs/api.md)
- [部署](docs/deployment.md)
- [路线图](ROADMAP.md)
- [贡献指南](CONTRIBUTING.md)

## 项目状态

0.2 版本提供稳定的自托管基础。后续重点是把研究数据源和存储层进一步接口化，并支持可配置赛事与预测结果回测。

本项目与 FIFA 或任何赛事组织方不存在隶属或背书关系。

## 许可证

代码及 [ASSETS.md](ASSETS.md) 中列出的项目自产资源使用 Apache-2.0。
