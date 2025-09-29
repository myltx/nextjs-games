// 模拟WebSocket服务器，用于测试多人游戏功能

// 棋盘单元格类型
type BoardCell = 'black' | 'white' | null;

// 游戏状态类型
interface GameState {
  board: BoardCell[];
  currentPlayer: 'black' | 'white';
  gameOver: boolean;
  winner: 'black' | 'white' | null;
  players: PlayerInfo[];
}

// 游戏结果类型
interface GameResult {
  winner: 'black' | 'white' | null;
}

// 玩家信息类型
interface PlayerInfo {
  id: string;
  name: string;
  color?: 'black' | 'white';
}

// 模拟游戏房间接口
interface MockGameRoom {
  id: string;
  name: string;
  gameName: string;
  players: PlayerInfo[];
  board: BoardCell[];
  currentPlayer: 'black' | 'white';
  gameOver: boolean;
  winner: 'black' | 'white' | null;
}

// 模拟连接接口
interface MockConnection {
  id: string;
  username: string;
  rooms: string[];
  callbacks: {
    onGameUpdate: (roomId: string, gameState: GameState) => void;
    onGameEnd: (roomId: string, result: GameResult) => void;
    onPlayerJoined: (roomId: string, player: PlayerInfo) => void;
    onPlayerLeft: (roomId: string, playerId: string) => void;
    onRoomCreated: (room: MockGameRoom) => void;
    onRoomsListUpdate: (rooms: MockGameRoom[]) => void;
  };
}

export class MockWsServer {
  private connections: Map<string, MockConnection> = new Map();
  private rooms: Map<string, MockGameRoom> = new Map();
  private mockDelay = 100; // 模拟网络延迟

  constructor() {
    console.log('Mock WebSocket Server initialized');
  }

  // 创建连接
  connect(username: string): string {
    const connectionId = `conn_${Math.random().toString(36).substr(2, 9)}`;
    const connection: MockConnection = {
      id: connectionId,
      username,
      rooms: [],
      callbacks: {
        onGameUpdate: () => {},
        onGameEnd: () => {},
        onPlayerJoined: () => {},
        onPlayerLeft: () => {},
        onRoomCreated: () => {},
        onRoomsListUpdate: () => {}
      }
    };
    
    this.connections.set(connectionId, connection);
    console.log(`User ${username} connected with id ${connectionId}`);
    
    // 模拟连接成功后发送房间列表
    setTimeout(() => {
      this.sendRoomsList(connectionId);
    }, this.mockDelay);
    
    return connectionId;
  }

  // 设置回调函数
  setCallback<T extends keyof MockConnection['callbacks']>(connectionId: string, callbackName: T, callback: MockConnection['callbacks'][T]) {
    const connection = this.connections.get(connectionId);
    if (connection) {
      connection.callbacks[callbackName] = callback as any;
    }
  }

  // 创建房间
  createRoom(connectionId: string, gameName: string, roomName: string): MockGameRoom | null {
    const connection = this.connections.get(connectionId);
    if (!connection) return null;

    const roomId = `room_${Math.random().toString(36).substr(2, 9)}`;
    const room: MockGameRoom = {
      id: roomId,
      name: roomName,
      gameName,
      players: [{ id: connectionId, name: connection.username, color: 'black' }],
      board: Array(15 * 15).fill(null), // 15x15棋盘
      currentPlayer: 'black',
      gameOver: false,
      winner: null
    };

    this.rooms.set(roomId, room);
    connection.rooms.push(roomId);

    console.log(`Room ${roomName} created with id ${roomId} by ${connection.username}`);
    
    // 通知创建者房间已创建
    setTimeout(() => {
      if (connection.callbacks.onRoomCreated) {
        connection.callbacks.onRoomCreated(this.sanitizeRoom(room));
      }
      this.sendRoomsList();
    }, this.mockDelay);

    return room;
  }

  // 加入房间
  joinRoom(connectionId: string, roomId: string): boolean {
    const connection = this.connections.get(connectionId);
    const room = this.rooms.get(roomId);
    
    if (!connection || !room || room.players.length >= 2) {
      return false;
    }

    // 检查用户是否已经在房间中
    if (connection.rooms.includes(roomId)) {
      return true;
    }

    // 添加用户到房间
    room.players.push({
      id: connectionId,
      name: connection.username,
      color: room.players[0].color === 'black' ? 'white' : 'black'
    });
    connection.rooms.push(roomId);

    console.log(`${connection.username} joined room ${roomId}`);

    // 通知房间内的所有用户
    setTimeout(() => {
      this.notifyRoomPlayers(roomId, 'onPlayerJoined', roomId, { id: connectionId, name: connection.username });
      this.sendRoomsList();
    }, this.mockDelay);

    return true;
  }

  // 离开房间
  leaveRoom(connectionId: string, roomId: string): boolean {
    const connection = this.connections.get(connectionId);
    const room = this.rooms.get(roomId);
    
    if (!connection || !room) {
      return false;
    }

    // 从房间中移除用户
    const playerIndex = room.players.findIndex(p => p.id === connectionId);
    if (playerIndex !== -1) {
      room.players.splice(playerIndex, 1);
    }

    // 从用户的房间列表中移除
    const roomIndex = connection.rooms.indexOf(roomId);
    if (roomIndex !== -1) {
      connection.rooms.splice(roomIndex, 1);
    }

    console.log(`${connection.username} left room ${roomId}`);

    // 如果房间为空，删除房间
    if (room.players.length === 0) {
      this.rooms.delete(roomId);
    } else {
      // 否则，通知其他玩家
      setTimeout(() => {
        this.notifyRoomPlayers(roomId, 'onPlayerLeft', roomId, connectionId);
        this.sendRoomsList();
      }, this.mockDelay);
    }

    return true;
  }

  // 下棋移动
  makeMove(connectionId: string, roomId: string, index: number, playerColor: 'black' | 'white'): boolean {
    const connection = this.connections.get(connectionId);
    const room = this.rooms.get(roomId);
    
    if (!connection || !room || room.gameOver) {
      return false;
    }

    // 检查是否是当前玩家的回合
    const player = room.players.find(p => p.id === connectionId);
    if (!player || player.color !== room.currentPlayer || room.board[index] !== null) {
      return false;
    }

    // 执行移动
    room.board[index] = playerColor;
    
    // 检查游戏是否结束
    const winner = this.checkWinner(room.board, index, playerColor);
    if (winner) {
      room.gameOver = true;
      room.winner = winner;
      
      // 通知游戏结束
      setTimeout(() => {
        this.notifyRoomPlayers(roomId, 'onGameEnd', roomId, { winner });
        this.sendRoomsList();
      }, this.mockDelay);
    } else {
      // 切换玩家
      room.currentPlayer = room.currentPlayer === 'black' ? 'white' : 'black';
      
      // 通知游戏状态更新
      setTimeout(() => {
        this.notifyRoomGameUpdate(roomId);
      }, this.mockDelay);
    }

    return true;
  }

  // 检查获胜条件（简化版五子连珠检测）
  private checkWinner(board: BoardCell[], index: number, player: 'black' | 'white'): 'black' | 'white' | null {
    const size = 15;
    const row = Math.floor(index / size);
    const col = index % size;
    
    // 检查方向：水平、垂直、对角线
    const directions = [
      [0, 1],  // 水平
      [1, 0],  // 垂直
      [1, 1],  // 对角线1
      [1, -1]  // 对角线2
    ];

    for (const [dx, dy] of directions) {
      let count = 1;  // 当前位置已经有一个棋子
      
      // 向一个方向查找
      for (let i = 1; i < 5; i++) {
        const newRow = row + dx * i;
        const newCol = col + dy * i;
        const newIndex = newRow * size + newCol;
        
        if (newRow >= 0 && newRow < size && newCol >= 0 && newCol < size && board[newIndex] === player) {
          count++;
        } else {
          break;
        }
      }
      
      // 向相反方向查找
      for (let i = 1; i < 5; i++) {
        const newRow = row - dx * i;
        const newCol = col - dy * i;
        const newIndex = newRow * size + newCol;
        
        if (newRow >= 0 && newRow < size && newCol >= 0 && newCol < size && board[newIndex] === player) {
          count++;
        } else {
          break;
        }
      }
      
      // 如果有五个连续的棋子，返回获胜者
      if (count >= 5) {
        return player;
      }
    }
    
    return null;
  }

  // 断开连接
  disconnect(connectionId: string): void {
    const connection = this.connections.get(connectionId);
    if (!connection) return;

    // 从所有房间中移除
    connection.rooms.forEach(roomId => {
      this.leaveRoom(connectionId, roomId);
    });

    this.connections.delete(connectionId);
    console.log(`User ${connection.username} disconnected`);
  }

  // 获取所有房间
  getRooms(): MockGameRoom[] {
    return Array.from(this.rooms.values()).map(this.sanitizeRoom);
  }

  // 发送房间列表
  private sendRoomsList(connectionId?: string): void {
    const rooms = this.getRooms();
    
    if (connectionId) {
      // 发送给特定连接
      const connection = this.connections.get(connectionId);
      if (connection && connection.callbacks.onRoomsListUpdate) {
        connection.callbacks.onRoomsListUpdate(rooms);
      }
    } else {
      // 发送给所有连接
      this.connections.forEach(connection => {
        if (connection.callbacks.onRoomsListUpdate) {
          connection.callbacks.onRoomsListUpdate(rooms);
        }
      });
    }
  }

  // 通知房间内的游戏状态更新
  private notifyRoomGameUpdate(roomId: string): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    const gameState = {
      board: room.board,
      currentPlayer: room.currentPlayer,
      gameOver: room.gameOver,
      winner: room.winner,
      players: room.players
    };

    room.players.forEach(player => {
      const connection = this.connections.get(player.id);
      if (connection && connection.callbacks.onGameUpdate) {
        connection.callbacks.onGameUpdate(roomId, gameState);
      }
    });
  }

  // 通知房间内的所有玩家
  private notifyRoomPlayers(roomId: string, eventName: keyof MockConnection['callbacks'], ...args: unknown[]): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    room.players.forEach(player => {
      const connection = this.connections.get(player.id);
      if (connection && connection.callbacks[eventName]) {
        // 使用类型断言解决类型不匹配问题
        (connection.callbacks[eventName] as (...args: unknown[]) => void)(...args);
      }
    });
  }

  // 清理房间数据（移除敏感信息）
  private sanitizeRoom(room: MockGameRoom): MockGameRoom {
    return {
      ...room,
      players: room.players.map(p => ({ ...p }))
    };
  }
}

// 创建单例实例
export const mockWsServer = new MockWsServer();