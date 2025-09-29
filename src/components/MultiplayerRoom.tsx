import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../stores/gameStore';
import { wsClient } from '../utils/wsClient';
import type { GameRoom } from '../types/game';

interface MultiplayerRoomProps {
  gameName: string;
  onStartGame: (roomId: string) => void;
  onBack: () => void;
}

const MultiplayerRoom: React.FC<MultiplayerRoomProps> = ({ gameName, onStartGame, onBack }) => {
  const [roomName, setRoomName] = useState('');
  const [roomId, setRoomId] = useState('');
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);
  const [isJoiningRoom, setIsJoiningRoom] = useState(false);
  const [error, setError] = useState('');
  const [showRoomList, setShowRoomList] = useState(false);

  // 从游戏store获取状态和方法
  const {
    currentUser,
    gameRooms,
    currentRoom,
    onlineStatus,
    setCurrentUser,
    setGameRooms,
    addGameRoom,
    updateGameRoom,
    removeGameRoom,
    setCurrentRoom,
    updateOnlineStatus,
    setConnectedToServer
  } = useGameStore();

  // 初始化WebSocket连接
  useEffect(() => {
    const initWebSocket = async () => {
      updateOnlineStatus('connecting');
      
      // 使用wsClient连接到模拟服务器
      const connected = await wsClient.connect(`Player_${Math.floor(Math.random() * 10000)}`);
      
      setConnectedToServer(connected);
      
      if (connected) {
        // 生成随机用户名和用户ID
        const randomUserId = wsClient.generateUserId();
        const randomUsername = `Player_${Math.floor(Math.random() * 10000)}`;
        
        setCurrentUser({
          id: randomUserId,
          name: randomUsername,
          isOnline: true,
          lastActive: new Date()
        });
        
        // 监听WebSocket事件
        setupWebSocketListeners();
      } else {
        updateOnlineStatus('offline');
        setError('Failed to connect to server. Please try again later.');
      }
    };

    if (!currentUser) {
      initWebSocket();
    }

    return () => {
      // 清理WebSocket连接和事件监听
      wsClient.disconnect();
    };
  }, [currentUser]);

  // 设置WebSocket事件监听
  const setupWebSocketListeners = () => {
    // 监听房间相关事件
    wsClient.on('room:joined', handleRoomJoined);
    wsClient.on('room:player-joined', handlePlayerJoined);
    wsClient.on('room:player-left', handlePlayerLeft);
    wsClient.on('room:game-started', handleGameStarted);
    wsClient.on('room:game-ended', handleGameEnded);
    
    // 使用便捷方法监听游戏相关事件
    wsClient.onGameUpdate((roomId, gameState) => {
      console.log('Game state updated:', roomId, gameState);
    });
    
    wsClient.onGameEnd((roomId, result) => {
      console.log('Game ended:', roomId, result);
    });
    
    wsClient.onPlayerJoined((roomId, player) => {
      console.log('Player joined:', roomId, player);
      if (roomId && player) {
        // 确保player对象符合Player类型，添加缺失的属性
        const playerWithRequiredFields = {
          ...player,
          isOnline: true,
          lastActive: new Date()
        };
        updateGameRoom(roomId, {
          players: [playerWithRequiredFields] // 简化处理，实际应用中应获取完整玩家列表
        });
      }
    });
    
    wsClient.onPlayerLeft((roomId, playerId) => {
      console.log('Player left:', roomId, playerId);
      if (roomId && playerId) {
        const room = gameRooms.find(r => r.id === roomId);
        if (room) {
          const updatedPlayers = room.players.filter(p => p.id !== playerId);
          updateGameRoom(roomId, { players: updatedPlayers });
        }
      }
    });
    
    wsClient.onRoomCreated((room) => {
        console.log('Room created:', room);
        if (room && room.players && room.players.length > 0) {
          // 转换MockGameRoom为GameRoom类型，添加缺失的属性
          const hostPlayer = {
            ...room.players[0],
            isOnline: true,
            lastActive: new Date()
          };
          
          const gameRoomWithRequiredFields = {
            ...room,
            gameId: room.gameName,
            host: hostPlayer,
            maxPlayers: 2,
            status: 'waiting' as 'waiting' | 'playing' | 'completed',
            createdAt: new Date(),
            players: [hostPlayer]
          };
          addGameRoom(gameRoomWithRequiredFields);
        }
      });
      
      wsClient.onRoomsListUpdate((rooms) => {
        console.log('Rooms list updated:', rooms);
        // 转换每个MockGameRoom为GameRoom类型
        const gameRoomsWithRequiredFields = rooms.map(room => {
          if (room && room.players && room.players.length > 0) {
            const hostPlayer = {
              ...room.players[0],
              isOnline: true,
              lastActive: new Date()
            };
            
            const playersWithRequiredFields = room.players.map(player => ({
              ...player,
              isOnline: true,
              lastActive: new Date()
            }));
            
            return {
              ...room,
              gameId: room.gameName,
              host: hostPlayer,
              maxPlayers: 2,
              status: (room.players.length < 2 ? 'waiting' : 'playing') as 'waiting' | 'playing' | 'completed',
              createdAt: new Date(),
              players: playersWithRequiredFields
            };
          }
          return room as any; // 类型断言作为最后的保障
        }).filter(Boolean);
        setGameRooms(gameRoomsWithRequiredFields);
      });
  };

  // 处理房间加入事件
  const handleRoomJoined = (data: any) => {
    console.log('Joined room:', data);
    if (data.room) {
      setCurrentRoom(data.room);
      addGameRoom(data.room);
    }
  };

  // 处理玩家加入事件
  const handlePlayerJoined = (data: any) => {
    console.log('Player joined:', data);
    if (data.roomId && data.player) {
      updateGameRoom(data.roomId, { 
        players: data.players || []
      });
    }
  };

  // 处理玩家离开事件
  const handlePlayerLeft = (data: any) => {
    console.log('Player left:', data);
    if (data.roomId && data.playerId) {
      updateGameRoom(data.roomId, { 
        players: data.players || []
      });
    }
  };

  // 处理游戏开始事件
  const handleGameStarted = (data: any) => {
    console.log('Game started:', data);
    if (data.roomId) {
      updateGameRoom(data.roomId, { 
        status: 'playing',
        startedAt: new Date()
      });
    }
  };

  // 处理游戏结束事件
  const handleGameEnded = (data: any) => {
    console.log('Game ended:', data);
    if (data.roomId) {
      updateGameRoom(data.roomId, { 
        status: 'completed',
        endedAt: new Date()
      });
    }
  };

  // 处理游戏移动事件
  const handleGameMove = (data: any) => {
    console.log('Game move received:', data);
    // 这里需要根据具体游戏类型处理移动
  };

  // 处理游戏状态更新事件
  const handleGameStateUpdate = (data: any) => {
    console.log('Game state updated:', data);
    // 这里需要根据具体游戏类型更新状态
  };

  // 创建游戏房间
  const handleCreateRoom = async () => {
    if (!roomName.trim()) {
      setError('请输入房间名称');
      return;
    }

    setIsCreatingRoom(true);
    setError('');

    try {
      // 使用wsClient创建房间
      wsClient.createRoom(gameName, roomName);
      
      // 重置表单
      setRoomName('');
    } catch (err) {
      setError('创建房间失败，请重试。');
      console.error('创建房间时出错:', err);
    } finally {
      setIsCreatingRoom(false);
    }
  };

  // 加入游戏房间
  const handleJoinRoom = async () => {
    if (!roomId.trim()) {
      setError('请输入房间ID');
      return;
    }

    setIsJoiningRoom(true);
    setError('');

    try {
      // 使用wsClient加入房间
      wsClient.joinRoom(roomId);
      
      // 重置表单
      setRoomId('');
    } catch (err) {
      setError('加入房间失败，请重试。');
      console.error('加入房间时出错:', err);
    } finally {
      setIsJoiningRoom(false);
    }
  };

  // 离开当前房间
  const handleLeaveRoom = () => {
    if (!currentRoom) return;

    try {
      // 使用wsClient离开房间
      wsClient.leaveRoom(currentRoom.id);
      setCurrentRoom(null);
    } catch (err) {
      console.error('离开房间时出错:', err);
    }
  };

  // 开始游戏
  const handleStartGame = () => {
    if (!currentRoom) return;

    try {
      // 更新房间状态为游戏中
      updateGameRoom(currentRoom.id, {
        status: 'playing',
        startedAt: new Date()
      });
      
      // 调用回调函数通知父组件开始游戏
      if (onStartGame) {
        onStartGame(currentRoom.id);
      }
    } catch (err) {
      console.error('开始游戏时出错:', err);
    }
  };

  // 切换房间列表显示
  const toggleRoomList = () => {
    setShowRoomList(!showRoomList);
  };

  return (
    <motion.div 
      className="multiplayer-room-container w-full max-w-2xl mx-auto p-6 bg-gray-900/80 backdrop-blur-lg rounded-xl border border-gray-800"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <button 
            onClick={onBack}
            className="p-2 rounded-full bg-gray-800 hover:bg-gray-700 text-white transition duration-200"
            aria-label="返回"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </button>
          <h2 className="text-2xl font-bold text-white">多人游戏</h2>
        </div>
        <div className={`text-sm px-3 py-1 rounded-full flex items-center ${onlineStatus === 'online' ? 'bg-green-600 text-white' : onlineStatus === 'connecting' ? 'bg-yellow-600 text-white' : 'bg-red-600 text-white'}`}>
          <span className="inline-block w-2 h-2 rounded-full mr-2 animate-pulse"></span>
          {onlineStatus === 'online' ? '已连接' : onlineStatus === 'connecting' ? '连接中...' : '未连接'}
        </div>
      </div>

      {error && (
        <motion.div 
          className="mb-4 px-4 py-3 bg-red-900/50 text-red-300 rounded-lg border border-red-800"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
        >
          {error}
        </motion.div>
      )}

      {currentUser && (
        <div className="mb-6 text-gray-300">
          <p>登录用户: <span className="text-blue-400 font-semibold">{currentUser.name}</span></p>
          <p className="text-sm text-gray-400 mt-1">用户ID: {currentUser.id}</p>
        </div>
      )}

      {/* 当前房间信息 */}
      {currentRoom && (
        <motion.div 
          className="mb-6 p-4 bg-gray-800/70 rounded-lg border border-gray-700"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
        >
          <h3 className="text-xl font-bold text-white mb-3">房间: {currentRoom.host.name}的房间</h3>
          <p className="text-gray-300 mb-2">房间ID: <code className="bg-gray-900 px-2 py-1 rounded text-green-400">{currentRoom.id}</code></p>
          <p className="text-gray-300 mb-3">状态: <span className={`font-medium ${currentRoom.status === 'waiting' ? 'text-yellow-400' : currentRoom.status === 'playing' ? 'text-green-400' : 'text-gray-400'}`}>
            {currentRoom.status === 'waiting' ? '等待玩家' : currentRoom.status === 'playing' ? '游戏进行中' : '已完成'}
          </span></p>

          <div className="mb-4">
            <h4 className="text-gray-200 font-medium mb-2">玩家 ({currentRoom.players.length}/{currentRoom.maxPlayers}):</h4>
            <ul className="space-y-2">
              {currentRoom.players.map((player) => (
                <li key={player.id} className="flex items-center text-gray-300">
                  <span className={`inline-block w-2 h-2 rounded-full mr-2 ${player.isOnline ? 'bg-green-500' : 'bg-gray-500'}`}></span>
                  {player.name} {player.id === currentRoom.host.id && <span className="ml-2 text-xs bg-blue-900/60 text-blue-300 px-2 py-0.5 rounded">房主</span>}
                  {player.id === currentUser?.id && <span className="ml-2 text-xs bg-purple-900/60 text-purple-300 px-2 py-0.5 rounded">你</span>}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex space-x-3">
            {currentRoom.status === 'waiting' && currentUser?.id === currentRoom.host.id && (
              <button 
                onClick={handleStartGame}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition duration-200 flex-1"
                disabled={currentRoom.players.length < 2}
              >
                开始游戏
              </button>
            )}
            <button 
              onClick={handleLeaveRoom}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition duration-200 flex-1"
            >
              离开房间
            </button>
          </div>
        </motion.div>
      )}

      {/* 房间操作区域 */}
      {!currentRoom && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* 创建房间 */}
          <motion.div 
            className="p-5 bg-gray-800/70 rounded-lg border border-gray-700"
            whileHover={{ scale: 1.02 }}
            transition={{ type: 'spring', stiffness: 300 }}
          >
            <h3 className="text-xl font-bold text-white mb-4">创建房间</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-gray-300 mb-2">房间名称</label>
                <input
                  type="text"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="输入房间名称"
                  className="w-full px-4 py-2 bg-gray-900 text-white border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button 
                onClick={handleCreateRoom}
                className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition duration-200 flex items-center justify-center"
                disabled={isCreatingRoom}
              >
                {isCreatingRoom ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    创建房间中...
                  </span>
                ) : '创建房间'}
              </button>
            </div>
          </motion.div>

          {/* 加入房间 */}
          <motion.div 
            className="p-5 bg-gray-800/70 rounded-lg border border-gray-700"
            whileHover={{ scale: 1.02 }}
            transition={{ type: 'spring', stiffness: 300 }}
          >
            <h3 className="text-xl font-bold text-white mb-4">加入房间</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-gray-300 mb-2">房间ID</label>
                <input
                  type="text"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  placeholder="输入房间ID"
                  className="w-full px-4 py-2 bg-gray-900 text-white border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button 
                onClick={handleJoinRoom}
                className="w-full px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg transition duration-200 flex items-center justify-center"
                disabled={isJoiningRoom}
              >
                {isJoiningRoom ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    加入房间中...
                  </span>
                ) : '加入房间'}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* 房间列表（仅在未加入房间时显示） */}
      {!currentRoom && (
        <div className="mt-6">
          <button 
            onClick={toggleRoomList}
            className="w-full px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg transition duration-200 flex items-center justify-center"
          >
            {showRoomList ? '隐藏可用房间' : '显示可用房间'}
          </button>

          <AnimatePresence>
            {showRoomList && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 overflow-hidden"
              >
                <div className="p-4 bg-gray-800/70 rounded-lg border border-gray-700">
                  <h3 className="text-xl font-bold text-white mb-3">可用房间</h3>
                  
                  {gameRooms.length === 0 ? (
                    <p className="text-gray-400 text-center py-4">暂无可用房间，请创建自己的房间！</p>
                  ) : (
                    <div className="space-y-3">
                      {gameRooms
                        .filter(room => room.status === 'waiting' && room.players.length < room.maxPlayers)
                        .map((room) => (
                          <motion.div 
                            key={room.id}
                            className="p-3 bg-gray-900 rounded-lg border border-gray-700 hover:border-blue-500 transition duration-200"
                            whileHover={{ scale: 1.01 }}
                          >
                            <div className="flex justify-between items-center mb-2">
                              <h4 className="font-medium text-white">{room.host.name}的房间</h4>
                              <span className="text-sm bg-blue-900/60 text-blue-300 px-2 py-0.5 rounded">
                                {room.players.length}/{room.maxPlayers}人
                              </span>
                            </div>
                            <p className="text-sm text-gray-400 mb-3">Room ID: {room.id}</p>
                            <button 
                              onClick={() => {
                                setRoomId(room.id);
                                handleJoinRoom();
                              }}
                              className="w-full px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition duration-200"
                            >
                              Join Room
                            </button>
                          </motion.div>
                        ))
                      }
                       
                      {gameRooms.filter(room => room.status === 'waiting' && room.players.length < room.maxPlayers).length === 0 && (
                        <p className="text-gray-400 text-center py-4">所有可用房间已满。</p>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* 底部信息 */}
      <div className="mt-8 text-center text-sm text-gray-500">
        <p>Note: This is a simulated multiplayer experience. For real-time gameplay, a backend server is required.</p>
      </div>
    </motion.div>
  );
};

export default MultiplayerRoom;