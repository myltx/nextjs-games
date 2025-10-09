This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

# Next.js Games Collection

一个基于 Next.js 的现代游戏集合平台，提供多种经典小游戏体验，支持单人游戏和多人对战功能。

## 🎮 游戏列表

### 街机游戏

- **打地鼠** - 在限定时间内尽可能多地击中出现的地鼠，获得高分！
- **贪吃蛇** - 控制蛇吃食物，让它变得越来越长，但要小心不要撞到墙壁或自己。

### 益智游戏

- **记忆配对** - 翻转卡片找到所有匹配的对，锻炼你的记忆力和反应速度。
- **2048 游戏** - 合并相同数字的方块，尝试创建 2048 方块，挑战你的逻辑思维能力。

### 策略游戏

- **井字棋** - 经典的井字棋游戏，可以与朋友对战或挑战 AI 对手。
- **五子棋** - 经典的五子棋游戏，率先在一行、一列或一条对角线上连成五个同色棋子获胜。

## ✨ 功能特点

- 🎨 **现代化 UI 设计** - 采用渐变色和玻璃拟态效果，提供沉浸式游戏体验
- 🎮 **丰富的游戏选择** - 包含多种类型的经典游戏，满足不同玩家需求
- 👥 **多人游戏功能** - 支持井字棋和五子棋的多人在线对战
- 🚀 **高性能渲染** - 使用 Turbopack 和 Framer Motion 实现流畅的动画效果
- 💾 **状态管理** - 基于 Zustand 的高效状态管理
- 📱 **响应式设计** - 适配各种屏幕尺寸，在移动设备上也能良好运行

## 🛠️ 技术栈

- **前端框架**：Next.js 15 (with Turbopack)
- **UI 组件**：React 19
- **类型系统**：TypeScript
- **样式方案**：Tailwind CSS 4
- **状态管理**：Zustand
- **动画效果**：Framer Motion
- **多人游戏通信**：Socket.io-client
- **构建工具**：Next.js Build Tools

## 🚀 快速开始

### 前提条件

确保你已安装以下软件：

- [Node.js](https://nodejs.org/) (v18+)
- [npm](https://www.npmjs.com/) 或 [yarn](https://yarnpkg.com/), [pnpm](https://pnpm.io/)

### 安装步骤

1. **克隆项目**

```bash
git clone https://github.com/your-username/nextjs-games.git
cd nextjs-games
```

2. **安装依赖**

```bash
npm install
# 或
yarn install
# 或
pnpm install
```

3. **运行开发服务器**

```bash
npm run dev
# 或
yarn dev
# 或
pnpm dev
```

4. **打开浏览器**
   访问 [http://localhost:3000](http://localhost:3000) 开始游戏体验

## 🏗️ 项目结构

```
nextjs-games/
├── src/
│   ├── app/              # 应用页面和布局
│   ├── components/       # 可复用组件
│   ├── games/            # 游戏实现
│   ├── stores/           # 状态管理
│   ├── types/            # TypeScript类型定义
│   └── utils/            # 工具函数和模拟数据
├── public/               # 静态资源
├── next.config.ts        # Next.js配置
├── tsconfig.json         # TypeScript配置
└── package.json          # 项目依赖和脚本
```

## 🎯 开发说明

### 游戏组件开发

1. 在 `src/games/` 目录下创建新的游戏组件
2. 在 `src/types/game.ts` 中定义游戏相关类型
3. 在 `src/utils/mockGames.ts` 中添加游戏信息
4. 在 `src/app/page.tsx` 中注册游戏组件

### 多人游戏实现

项目使用模拟 WebSocket 服务器实现多人游戏功能：

- `src/utils/mockWsServer.ts` - 模拟 WebSocket 服务器
- `src/utils/wsClient.ts` - 客户端 WebSocket 工具类
- `src/components/MultiplayerRoom.tsx` - 多人游戏房间组件

## 🔧 脚本命令

```bash
npm run dev       # 启动开发服务器
npm run build     # 构建生产版本
npm run start     # 启动生产服务器
npm run lint      # 运行代码检查
```

## 🚀 部署指南

### Vercel 部署

1. 访问 [Vercel](https://vercel.com/) 并登录
2. 点击 "New Project" 并导入你的 GitHub 仓库
3. 配置项目设置并点击 "Deploy"

### 自定义部署

1. 构建生产版本：`npm run build`
2. 启动生产服务器：`npm run start`
3. 也可以使用 Docker 等容器化技术进行部署

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request 来帮助改进这个项目。在提交代码前，请确保：

1. 运行 `npm run lint` 检查代码质量
2. 测试所有游戏功能是否正常
3. 遵循现有的代码风格和结构

## 📝 许可证

该项目采用 [MIT License](LICENSE)。
