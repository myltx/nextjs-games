import type { Game } from '../types/game';

// 模拟游戏数据
export const mockGames: Game[] = [
  {
    id: 'whack-a-mole',
    name: '打地鼠',
    description: '在限定时间内尽可能多地击中出现的地鼠，获得高分！',
    thumbnailUrl: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?q=80&w=2071&auto=format&fit=crop',
    category: 'arcade',
    supportsMultiplayer: false
  },
  {
    id: 'memory-game',
    name: '记忆配对',
    description: '翻转卡片找到所有匹配的对，锻炼你的记忆力和反应速度。',
    thumbnailUrl: 'https://images.unsplash.com/photo-1517842645767-c639042777db?q=80&w=2070&auto=format&fit=crop',
    category: 'puzzle',
    supportsMultiplayer: false
  },
  {
    id: 'snake-game',
    name: '贪吃蛇',
    description: '控制蛇吃食物，让它变得越来越长，但要小心不要撞到墙壁或自己。',
    thumbnailUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=2070&auto=format&fit=crop',
    category: 'arcade',
    supportsMultiplayer: false
  },
  {
    id: '2048',
    name: '2048游戏',
    description: '合并相同数字的方块，尝试创建2048方块，挑战你的逻辑思维能力。',
    thumbnailUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=2070&auto=format&fit=crop',
    category: 'puzzle',
    supportsMultiplayer: false
  },
  {
    id: 'tic-tac-toe',
    name: '井字棋',
    description: '经典的井字棋游戏，可以与朋友对战或挑战AI对手。',
    thumbnailUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2070&auto=format&fit=crop',
    category: 'strategy',
    supportsMultiplayer: true
  },
  {
    id: 'gomoku',
    name: '五子棋',
    description: '经典的五子棋游戏，率先在一行、一列或一条对角线上连成五个同色棋子获胜。',
    thumbnailUrl: 'https://picsum.photos/seed/gomoku/600/400',
    category: 'strategy',
    supportsMultiplayer: true
  },
  {
    id: 'flappy-bird',
    name: '像素鸟',
    description: '点击屏幕让小鸟飞过管道，挑战你的反应速度和手眼协调能力。',
    supportsMultiplayer: false,
    thumbnailUrl: 'https://picsum.photos/seed/flappybird/600/400',
    category: 'arcade'
  }
];