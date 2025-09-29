import { create } from 'zustand';
import type { GameState, GameConfig, LeaderboardEntry, GameRoom, Player, GameMove, GameResult } from '../types/game';

// 游戏状态管理store
export interface GameStore {
  // 当前游戏状态
  currentGameState: GameState;
  // 游戏配置
  gameConfig: GameConfig;
  // 排行榜数据
  leaderboard: LeaderboardEntry[];
  // 当前选中的游戏
  selectedGameId: string | null;
  
  // 多人游戏相关状态
  currentUser: Player | null;
  gameRooms: GameRoom[];
  currentRoom: GameRoom | null;
  isConnectedToServer: boolean;
  onlineStatus: 'online' | 'offline' | 'connecting';
  
  // 基础游戏方法
  setSelectedGameId: (gameId: string | null) => void;
  updateGameState: (partialState: Partial<GameState>) => void;
  resetGameState: () => void;
  updateGameConfig: (config: Partial<GameConfig>) => void;
  addLeaderboardEntry: (entry: Omit<LeaderboardEntry, 'id' | 'date'>) => void;
  getGameLeaderboard: (gameId: string) => LeaderboardEntry[];
  
  // 多人游戏方法
  setCurrentUser: (user: Player | null) => void;
  updateOnlineStatus: (status: 'online' | 'offline' | 'connecting') => void;
  setConnectedToServer: (connected: boolean) => void;
  
  // 房间管理
  setGameRooms: (rooms: GameRoom[]) => void;
  addGameRoom: (room: GameRoom) => void;
  updateGameRoom: (roomId: string, partialRoom: Partial<GameRoom>) => void;
  removeGameRoom: (roomId: string) => void;
  setCurrentRoom: (room: GameRoom | null) => void;
  
  // 玩家管理
  addPlayerToRoom: (roomId: string, player: Player) => void;
  removePlayerFromRoom: (roomId: string, playerId: string) => void;
  updatePlayerInRoom: (roomId: string, playerId: string, partialPlayer: Partial<Player>) => void;
  
  // 游戏结果处理
  handleGameResult: (result: GameResult) => void;
}

// 默认游戏状态
const defaultGameState: GameState = {
  isPlaying: false,
  score: 0,
  level: 1,
  lives: 3,
  timeElapsed: 0,
  currentPlayer: 'black',
  winner: undefined
};

// 默认游戏配置
const defaultGameConfig: GameConfig = {
  difficulty: 'medium',
  soundEnabled: true,
  musicEnabled: true,
  vibrationEnabled: false,
  gameMode: 'player-vs-ai',
  aiDifficulty: 'medium'
};

export const useGameStore = create<GameStore>((set, get) => ({
  // 基础游戏状态
  currentGameState: defaultGameState,
  gameConfig: defaultGameConfig,
  leaderboard: [],
  selectedGameId: null,
  
  // 多人游戏相关状态
  currentUser: null,
  gameRooms: [],
  currentRoom: null,
  isConnectedToServer: false,
  onlineStatus: 'offline',
  
  // 基础游戏方法
  setSelectedGameId: (gameId) => {
    set({ selectedGameId: gameId });
    if (gameId !== null) {
      get().resetGameState();
    }
  },
  
  updateGameState: (partialState) => {
    set((state) => ({
      currentGameState: {
        ...state.currentGameState,
        ...partialState
      }
    }));
  },
  
  resetGameState: () => {
    set({ currentGameState: { ...defaultGameState } });
  },
  
  updateGameConfig: (config) => {
    set((state) => ({
      gameConfig: {
        ...state.gameConfig,
        ...config
      }
    }));
  },
  
  addLeaderboardEntry: (entry) => {
    const newEntry: LeaderboardEntry = {
      ...entry,
      id: `entry-${Date.now()}`,
      date: new Date()
    };
    
    set((state) => {
      const updatedLeaderboard = [...state.leaderboard, newEntry];
      // 按分数排序，保留前10名
      updatedLeaderboard.sort((a, b) => b.score - a.score);
      return {
        leaderboard: updatedLeaderboard.slice(0, 10)
      };
    });
  },
  
  getGameLeaderboard: (gameId) => {
    return get().leaderboard
      .filter(entry => entry.gameId === gameId)
      .sort((a, b) => b.score - a.score);
  },
  
  // 多人游戏方法
  setCurrentUser: (user) => {
    set({ currentUser: user });
  },
  
  updateOnlineStatus: (status) => {
    set({ onlineStatus: status });
  },
  
  setConnectedToServer: (connected) => {
    set({ isConnectedToServer: connected });
    if (connected) {
      get().updateOnlineStatus('online');
    } else {
      get().updateOnlineStatus('offline');
    }
  },
  
  // 房间管理
  setGameRooms: (rooms) => {
    set({ gameRooms: rooms });
  },
  
  addGameRoom: (room) => {
    set((state) => {
      // 检查房间是否已存在
      const existingIndex = state.gameRooms.findIndex(r => r.id === room.id);
      if (existingIndex >= 0) {
        const updatedRooms = [...state.gameRooms];
        updatedRooms[existingIndex] = room;
        return { gameRooms: updatedRooms };
      } else {
        return { gameRooms: [...state.gameRooms, room] };
      }
    });
  },
  
  updateGameRoom: (roomId, partialRoom) => {
    set((state) => {
      const updatedRooms = state.gameRooms.map(room => 
        room.id === roomId ? { ...room, ...partialRoom } : room
      );
      
      // 如果当前房间也需要更新
      let updatedCurrentRoom = state.currentRoom;
      if (state.currentRoom && state.currentRoom.id === roomId) {
        updatedCurrentRoom = { ...state.currentRoom, ...partialRoom };
      }
      
      return { 
        gameRooms: updatedRooms,
        currentRoom: updatedCurrentRoom
      };
    });
  },
  
  removeGameRoom: (roomId) => {
    set((state) => ({
      gameRooms: state.gameRooms.filter(room => room.id !== roomId),
      currentRoom: state.currentRoom?.id === roomId ? null : state.currentRoom
    }));
  },
  
  setCurrentRoom: (room) => {
    set({ currentRoom: room });
  },
  
  // 玩家管理
  addPlayerToRoom: (roomId, player) => {
    set((state) => {
      // 更新游戏房间列表中的玩家
      const updatedRooms = state.gameRooms.map(room => {
        if (room.id === roomId) {
          // 检查玩家是否已存在
          const existingIndex = room.players.findIndex(p => p.id === player.id);
          if (existingIndex >= 0) {
            // 更新已有玩家
            const updatedPlayers = [...room.players];
            updatedPlayers[existingIndex] = player;
            return { ...room, players: updatedPlayers };
          } else {
            // 添加新玩家
            return { ...room, players: [...room.players, player] };
          }
        }
        return room;
      });
      
      // 更新当前房间的玩家
      let updatedCurrentRoom = state.currentRoom;
      if (state.currentRoom && state.currentRoom.id === roomId) {
        const existingIndex = state.currentRoom.players.findIndex(p => p.id === player.id);
        if (existingIndex >= 0) {
          const updatedPlayers = [...state.currentRoom.players];
          updatedPlayers[existingIndex] = player;
          updatedCurrentRoom = { ...state.currentRoom, players: updatedPlayers };
        } else {
          updatedCurrentRoom = { 
            ...state.currentRoom, 
            players: [...state.currentRoom.players, player] 
          };
        }
      }
      
      return { 
        gameRooms: updatedRooms,
        currentRoom: updatedCurrentRoom
      };
    });
  },
  
  removePlayerFromRoom: (roomId, playerId) => {
    set((state) => {
      // 从游戏房间列表中移除玩家
      const updatedRooms = state.gameRooms.map(room => {
        if (room.id === roomId) {
          const updatedPlayers = room.players.filter(player => player.id !== playerId);
          return { ...room, players: updatedPlayers };
        }
        return room;
      });
      
      // 从当前房间中移除玩家
      let updatedCurrentRoom = state.currentRoom;
      if (state.currentRoom && state.currentRoom.id === roomId) {
        const updatedPlayers = state.currentRoom.players.filter(
          player => player.id !== playerId
        );
        updatedCurrentRoom = { ...state.currentRoom, players: updatedPlayers };
      }
      
      return { 
        gameRooms: updatedRooms,
        currentRoom: updatedCurrentRoom
      };
    });
  },
  
  updatePlayerInRoom: (roomId, playerId, partialPlayer) => {
    set((state) => {
      // 更新游戏房间列表中的玩家
      const updatedRooms = state.gameRooms.map(room => {
        if (room.id === roomId) {
          const updatedPlayers = room.players.map(player =>
            player.id === playerId ? { ...player, ...partialPlayer } : player
          );
          return { ...room, players: updatedPlayers };
        }
        return room;
      });
      
      // 更新当前房间中的玩家
      let updatedCurrentRoom = state.currentRoom;
      if (state.currentRoom && state.currentRoom.id === roomId) {
        const updatedPlayers = state.currentRoom.players.map(player =>
          player.id === playerId ? { ...player, ...partialPlayer } : player
        );
        updatedCurrentRoom = { ...state.currentRoom, players: updatedPlayers };
      }
      
      return { 
        gameRooms: updatedRooms,
        currentRoom: updatedCurrentRoom
      };
    });
  },
  
  // 游戏结果处理
  handleGameResult: (result) => {
    // 这里可以根据游戏结果进行相应的处理
    // 例如更新排行榜、显示提示信息等
    if (result.score && get().selectedGameId) {
      get().addLeaderboardEntry({
        gameId: get().selectedGameId as string,
        username: get().currentUser?.name || 'Anonymous',
        score: result.score
      });
    }
  }
}));