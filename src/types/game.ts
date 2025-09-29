// 游戏类型定义
export interface Game {
  id: string;
  name: string;
  description: string;
  thumbnailUrl: string;
  category: GameCategory;
  supportsMultiplayer: boolean; // 是否支持多人游戏
}

export type GameCategory = 'puzzle' | 'arcade' | 'strategy' | 'casual';

// 游戏状态定义
export interface GameState {
  isPlaying: boolean;
  score: number;
  level: number;
  lives: number;
  timeElapsed: number;
  currentPlayer?: 'black' | 'white'; // 当前玩家
  winner?: 'black' | 'white' | 'draw'; // 获胜方
}

// 通用游戏配置
export interface GameConfig {
  difficulty: 'easy' | 'medium' | 'hard';
  soundEnabled: boolean;
  musicEnabled: boolean;
  vibrationEnabled: boolean;
  gameMode: GameMode; // 游戏模式
  aiDifficulty?: 'easy' | 'medium' | 'hard'; // AI难度
}

// 排行榜记录
export interface LeaderboardEntry {
  id: string;
  gameId: string;
  username: string;
  score: number;
  date: Date;
}

// 游戏模式
export type GameMode = 'single-player' | 'player-vs-ai' | 'player-vs-player' | 'online-multiplayer';

// 玩家信息
export interface Player {
  id: string;
  name: string;
  color?: 'black' | 'white';
  isOnline: boolean;
  lastActive: Date;
}

// 游戏房间
export interface GameRoom {
  id: string;
  name: string;
  gameId: string;
  host: Player;
  players: Player[];
  maxPlayers: number;
  status: 'waiting' | 'playing' | 'completed';
  createdAt: Date;
  startedAt?: Date;
  endedAt?: Date;
  gameState?: any;
  currentPlayer?: 'black' | 'white'; // 当前玩家
  player1?: Player; // 黑方玩家
  player2?: Player; // 白方玩家
  board?: any[]; // 游戏棋盘状态
  winner?: 'black' | 'white' | null; // 获胜方
}

// 游戏移动
export interface GameMove {
  id: string;
  roomId: string;
  playerId: string;
  moveData: any;
  timestamp: Date;
}

// 游戏结果
export interface GameResult {
  id: string;
  roomId: string;
  winnerId?: string;
  loserId?: string;
  resultType: 'win' | 'loss' | 'draw' | 'forfeit';
  score?: number;
  completedAt: Date;
}