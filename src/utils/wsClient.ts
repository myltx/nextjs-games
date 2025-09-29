import { mockWsServer } from './mockWsServer';

// 棋盘单元格类型
export type BoardCell = 'black' | 'white' | null;

// 游戏状态类型
export interface GameState {
  board: BoardCell[];
  currentPlayer: 'black' | 'white';
  gameOver: boolean;
  winner: 'black' | 'white' | null;
  players: PlayerInfo[];
}

// 游戏结果类型
export interface GameResult {
  winner: 'black' | 'white' | null;
}

// 玩家信息类型
export interface PlayerInfo {
  id: string;
  name: string;
  color?: 'black' | 'white';
}

// 模拟游戏房间接口
export interface MockGameRoom {
  id: string;
  name: string;
  gameName: string;
  players: PlayerInfo[];
  board: BoardCell[];
  currentPlayer: 'black' | 'white';
  gameOver: boolean;
  winner: 'black' | 'white' | null;
}

// 移动数据类型
export interface MoveData {
  index: number;
  player: 'black' | 'white';
}

// WebSocket客户端工具类，用于处理双人对战的实时通信
class WSClient {
  private connectionId: string | null = null;
  private eventListeners: Map<string, Function[]> = new Map();
  private isConnected: boolean = false;
  private userId: string | null = null;
  
  constructor() {
    this.initializeEventListeners();
  }
  
  private initializeEventListeners(): void {
    // 初始化事件监听器映射
    ['connect', 'disconnect', 'error', 'gameUpdate', 'gameEnd', 'playerJoined', 'playerLeft', 'roomCreated', 'roomsListUpdate', 'room:joined', 'room:player-joined', 'room:player-left', 'room:game-started', 'room:game-ended', 'game:move', 'game:state-update'].forEach(event => {
      this.eventListeners.set(event, []);
    });
  }
  
  // 连接（使用模拟服务器）
  connect(username: string): Promise<boolean> {
    return new Promise((resolve) => {
      try {
        console.log('Connecting to mock WebSocket server for user:', username);
        // 使用模拟服务器创建连接
        this.connectionId = mockWsServer.connect(username);
        this.isConnected = true;
        
        // 设置模拟服务器的回调函数
        mockWsServer.setCallback(this.connectionId, 'onGameUpdate', (roomId: string, gameState: GameState) => {
          this.emit('gameUpdate', roomId, gameState);
        });
        
        mockWsServer.setCallback(this.connectionId, 'onGameEnd', (roomId: string, result: GameResult) => {
          this.emit('gameEnd', roomId, result);
        });
        
        mockWsServer.setCallback(this.connectionId, 'onPlayerJoined', (roomId: string, player: PlayerInfo) => {
          this.emit('playerJoined', roomId, player);
          this.emit('room:player-joined', { roomId, player });
        });
        
        mockWsServer.setCallback(this.connectionId, 'onPlayerLeft', (roomId: string, playerId: string) => {
          this.emit('playerLeft', roomId, playerId);
          this.emit('room:player-left', { roomId, playerId });
        });
        
        mockWsServer.setCallback(this.connectionId, 'onRoomCreated', (room: MockGameRoom) => {
          this.emit('roomCreated', room);
        });
        
        mockWsServer.setCallback(this.connectionId, 'onRoomsListUpdate', (rooms: MockGameRoom[]) => {
          this.emit('roomsListUpdate', rooms);
        });
        
        // 触发连接成功事件
        setTimeout(() => {
          this.emit('connect');
          resolve(true);
        }, 100);
      } catch (error) {
        console.error('Failed to create mock WebSocket connection:', error);
        this.emit('error', error);
        resolve(false);
      }
    });
  }
  
  // 断开连接
  disconnect(): void {
    if (this.connectionId) {
      mockWsServer.disconnect(this.connectionId);
      this.connectionId = null;
    }
    this.isConnected = false;
    this.userId = null;
    this.eventListeners.clear();
    this.emit('disconnect');
  }
  
  // 获取连接状态
  getConnectionStatus(): boolean {
    return this.isConnected;
  }
  
  // 设置用户ID
  setUserId(userId: string): void {
    this.userId = userId;
  }
  
  // 创建游戏房间
  createRoom(gameName: string, roomName: string): void {
    if (this.isConnected && this.connectionId) {
      mockWsServer.createRoom(this.connectionId, gameName, roomName);
    }
  }
  
  // 加入游戏房间
  joinRoom(roomId: string): void {
    if (this.isConnected && this.connectionId) {
      const success = mockWsServer.joinRoom(this.connectionId, roomId);
      if (!success) {
        console.error('Failed to join room:', roomId);
      } else {
        this.emit('room:joined', { roomId });
      }
    }
  }
  
  // 离开游戏房间
  leaveRoom(roomId: string): void {
    if (this.isConnected && this.connectionId) {
      mockWsServer.leaveRoom(this.connectionId, roomId);
    }
  }
  
  // 发送游戏移动
  sendGameMove(roomId: string, move: MoveData): void {
    if (this.isConnected && this.connectionId) {
      const success = mockWsServer.makeMove(this.connectionId, roomId, move.index, move.player);
      if (!success) {
        console.error('Invalid move:', { roomId, move });
      }
    }
  }
  
  // 发送移动请求（简化版API）
  makeMove(roomId: string, index: number, player: 'black' | 'white'): void {
    if (this.isConnected && this.connectionId) {
      const success = mockWsServer.makeMove(this.connectionId, roomId, index, player);
      if (!success) {
        console.error('Invalid move:', { roomId, index, player });
      }
    }
  }
  
  // 发送游戏状态更新
  sendGameStateUpdate(roomId: string, state: GameState): void {
    if (this.isConnected && this.connectionId) {
      // 在模拟服务器中可能不需要此方法，因为游戏状态更新通常由服务器推送
      console.log('Send game state update:', { roomId, state });
    }
  }
  
  // 开始游戏
  startGame(roomId: string): void {
    if (this.isConnected && this.connectionId) {
      // 模拟开始游戏
      console.log('Start game request:', roomId);
      setTimeout(() => {
        this.emit('room:game-started', { roomId });
      }, 100);
    }
  }
  
  // 注册事件监听器 - 使用函数重载支持多种回调签名
  on(event: 'connect', callback: () => void): void;
  on(event: 'disconnect', callback: () => void): void;
  on(event: 'error', callback: (error: unknown) => void): void;
  on(event: 'gameUpdate', callback: (roomId: string, gameState: GameState) => void): void;
  on(event: 'gameEnd', callback: (roomId: string, result: GameResult) => void): void;
  on(event: 'playerJoined', callback: (roomId: string, player: PlayerInfo) => void): void;
  on(event: 'playerLeft', callback: (roomId: string, playerId: string) => void): void;
  on(event: 'roomCreated', callback: (room: MockGameRoom) => void): void;
  on(event: 'roomsListUpdate', callback: (rooms: MockGameRoom[]) => void): void;
  on(event: 'room:joined', callback: ({ roomId }: { roomId: string }) => void): void;
  on(event: 'room:player-joined', callback: ({ roomId, player }: { roomId: string; player: PlayerInfo }) => void): void;
  on(event: 'room:player-left', callback: ({ roomId, playerId }: { roomId: string; playerId: string }) => void): void;
  on(event: 'room:game-started', callback: ({ roomId }: { roomId: string }) => void): void;
  on(event: 'room:game-ended', callback: ({ roomId, result }: { roomId: string; result: GameResult }) => void): void;
  on(event: 'game:move', callback: ({ roomId, move, player }: { roomId: string; move: number; player: 'black' | 'white' }) => void): void;
  on(event: 'game:state-update', callback: ({ roomId, state }: { roomId: string; state: GameState }) => void): void;
  on(event: string, callback: Function): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event)?.push(callback);
  }
  
  // 移除事件监听器 - 使用函数重载支持多种回调签名
  off(event: 'connect', callback: () => void): void;
  off(event: 'disconnect', callback: () => void): void;
  off(event: 'error', callback: (error: unknown) => void): void;
  off(event: 'gameUpdate', callback: (roomId: string, gameState: GameState) => void): void;
  off(event: 'gameEnd', callback: (roomId: string, result: GameResult) => void): void;
  off(event: 'playerJoined', callback: (roomId: string, player: PlayerInfo) => void): void;
  off(event: 'playerLeft', callback: (roomId: string, playerId: string) => void): void;
  off(event: 'roomCreated', callback: (room: MockGameRoom) => void): void;
  off(event: 'roomsListUpdate', callback: (rooms: MockGameRoom[]) => void): void;
  off(event: 'room:joined', callback: ({ roomId }: { roomId: string }) => void): void;
  off(event: 'room:player-joined', callback: ({ roomId, player }: { roomId: string; player: PlayerInfo }) => void): void;
  off(event: 'room:player-left', callback: ({ roomId, playerId }: { roomId: string; playerId: string }) => void): void;
  off(event: 'room:game-started', callback: ({ roomId }: { roomId: string }) => void): void;
  off(event: 'room:game-ended', callback: ({ roomId, result }: { roomId: string; result: GameResult }) => void): void;
  off(event: 'game:move', callback: ({ roomId, move, player }: { roomId: string; move: number; player: 'black' | 'white' }) => void): void;
  off(event: 'game:state-update', callback: ({ roomId, state }: { roomId: string; state: GameState }) => void): void;
  off(event: string, callback?: Function): void {
    if (!this.eventListeners.has(event)) return;

    if (callback) {
      const callbacks = this.eventListeners.get(event);
      if (callbacks) {
        const index = callbacks.indexOf(callback);
        if (index !== -1) {
          callbacks.splice(index, 1);
        }
      }
    } else {
      this.eventListeners.delete(event);
    }
  }
  
  // 触发事件
  private emit(event: string, ...args: unknown[]): void {
    const callbacks = this.eventListeners.get(event);
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(...args);
        } catch (error) {
          console.error(`Error in callback for event ${event}:`, error);
        }
      });
    }
  }
  
  // 生成唯一用户ID
  generateUserId(): string {
    return `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  // 便捷方法，为常用事件提供更友好的API
  onConnect(callback: () => void): void {
    this.on('connect', callback);
  }
  
  onDisconnect(callback: () => void): void {
    this.on('disconnect', callback);
  }
  
  onError(callback: (error: unknown) => void): void {
    this.on('error', callback);
  }
  
  onGameUpdate(callback: (roomId: string, gameState: GameState) => void): void {
    this.on('gameUpdate', callback);
  }
  
  onGameEnd(callback: (roomId: string, result: GameResult) => void): void {
    this.on('gameEnd', callback);
  }
  
  onPlayerJoined(callback: (roomId: string, player: PlayerInfo) => void): void {
    this.on('playerJoined', callback);
  }
  
  onPlayerLeft(callback: (roomId: string, playerId: string) => void): void {
    this.on('playerLeft', callback);
  }
  
  onRoomCreated(callback: (room: MockGameRoom) => void): void {
    this.on('roomCreated', callback);
  }
  
  onRoomsListUpdate(callback: (rooms: MockGameRoom[]) => void): void {
    this.on('roomsListUpdate', callback);
  }
  
  // 便捷方法 - 移除事件监听器
  offConnect(callback: () => void): void {
    this.off('connect', callback);
  }
  
  offDisconnect(callback: () => void): void {
    this.off('disconnect', callback);
  }
  
  offError(callback: (error: unknown) => void): void {
    this.off('error', callback);
  }
  
  offGameUpdate(callback: (roomId: string, gameState: GameState) => void): void {
    this.off('gameUpdate', callback);
  }
  
  offGameEnd(callback: (roomId: string, result: GameResult) => void): void {
    this.off('gameEnd', callback);
  }
  
  offPlayerJoined(callback: (roomId: string, player: PlayerInfo) => void): void {
    this.off('playerJoined', callback);
  }
  
  offPlayerLeft(callback: (roomId: string, playerId: string) => void): void {
    this.off('playerLeft', callback);
  }
  
  offRoomCreated(callback: (room: MockGameRoom) => void): void {
    this.off('roomCreated', callback);
  }
  
  offRoomsListUpdate(callback: (rooms: MockGameRoom[]) => void): void {
    this.off('roomsListUpdate', callback);
  }
}

// 创建单例实例
export const wsClient = new WSClient();

export default WSClient;