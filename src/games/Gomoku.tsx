import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../stores/gameStore';
import { wsClient } from '../utils/wsClient';
import MultiplayerRoom from '../components/MultiplayerRoom';

export default function Gomoku() {
  // 游戏状态
  const BOARD_SIZE = 15; // 15x15的五子棋棋盘
  const [board, setBoard] = useState(Array(BOARD_SIZE * BOARD_SIZE).fill(null));
  const [currentPlayer, setCurrentPlayer] = useState('black'); // black, white
  const [winner, setWinner] = useState(null);
  const [gameOver, setGameOver] = useState(false);
  const [showParticles, setShowParticles] = useState<boolean>(false);
  const [gameMode, setGameMode] = useState<'player-vs-player' | 'player-vs-ai' | 'online-multiplayer'>('player-vs-player'); // player-vs-player, player-vs-ai, online-multiplayer
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium'); // easy, medium, hard
  const [showGameRules, setShowGameRules] = useState<boolean>(false);
  const [showGameModeSelection, setShowGameModeSelection] = useState<boolean>(true); // 控制是否显示游戏模式选择界面
  const [showMultiplayerRoom, setShowMultiplayerRoom] = useState<boolean>(false); // 控制是否显示多人游戏房间界面
  const [currentRoomId, setCurrentRoomId] = useState<string | null>(null); // 当前房间ID

  // 检查获胜条件 - 五子连珠
  useEffect(() => {
    const checkWinner = () => {
      // 检查所有可能的获胜情况
      for (let i = 0; i < BOARD_SIZE; i++) {
        for (let j = 0; j < BOARD_SIZE; j++) {
          const index = i * BOARD_SIZE + j;
          const cell = board[index];
          
          if (!cell) continue;
          
          // 检查水平方向
          if (j <= BOARD_SIZE - 5) {
            let win = true;
            for (let k = 0; k < 5; k++) {
              if (board[index + k] !== cell) {
                win = false;
                break;
              }
            }
            if (win) {
              setWinner(cell);
              setGameOver(true);
              setShowParticles(true);
              return;
            }
          }
          
          // 检查垂直方向
          if (i <= BOARD_SIZE - 5) {
            let win = true;
            for (let k = 0; k < 5; k++) {
              if (board[index + k * BOARD_SIZE] !== cell) {
                win = false;
                break;
              }
            }
            if (win) {
              setWinner(cell);
              setGameOver(true);
              setShowParticles(true);
              return;
            }
          }
          
          // 检查对角线方向 (右下)
          if (i <= BOARD_SIZE - 5 && j <= BOARD_SIZE - 5) {
            let win = true;
            for (let k = 0; k < 5; k++) {
              if (board[index + k * (BOARD_SIZE + 1)] !== cell) {
                win = false;
                break;
              }
            }
            if (win) {
              setWinner(cell);
              setGameOver(true);
              setShowParticles(true);
              return;
            }
          }
          
          // 检查对角线方向 (右上)
          if (i <= BOARD_SIZE - 5 && j >= 4) {
            let win = true;
            for (let k = 0; k < 5; k++) {
              if (board[index + k * (BOARD_SIZE - 1)] !== cell) {
                win = false;
                break;
              }
            }
            if (win) {
              setWinner(cell);
              setGameOver(true);
              setShowParticles(true);
              return;
            }
          }
        }
      }
      
      // 检查平局
      if (board.every(cell => cell !== null) && !winner) {
        setGameOver(true);
      }
    };

    checkWinner();
  }, [board, winner, BOARD_SIZE]);

  // AI 移动逻辑
  useEffect(() => {
    if (gameMode === 'player-vs-ai' && currentPlayer === 'white' && !gameOver) {
      const makeAIMove = () => {
        // 在执行移动前再次检查游戏是否已结束
        if (gameOver) {
          return;
        }
        
        if (difficulty === 'easy') {
          // 简单AI：随机选择空位
          const emptyCells = board.map((cell, index) => (cell === null ? index : null)).filter(Boolean);
          if (emptyCells.length > 0) {
            const randomIndex = emptyCells[Math.floor(Math.random() * emptyCells.length)];
            handleCellClick(randomIndex as number);
          }
        } else if (difficulty === 'medium') {
          // 中等AI：先检查是否能赢，再检查是否需要防守，最后选择中心区域
          const bestMove = findBestMove(board, 'white', 'black', difficulty);
          if (bestMove !== -1) {
            handleCellClick(bestMove);
          }
        } else {
          // 困难AI：使用简化的评分算法
          const bestMove = findBestMove(board, 'white', 'black', difficulty);
          if (bestMove !== -1) {
            handleCellClick(bestMove);
          }
        }
      };

      // 添加一点延迟，让AI看起来更自然
      setTimeout(makeAIMove, 800);
    }
  }, [currentPlayer, board, gameMode, difficulty, gameOver]);

  // 评估对手的威胁程度
  const evaluateThreat = (boardState: (string | null)[], opponent: string): { position: number; threatLevel: number } => {
    let maxThreat = { position: -1, threatLevel: 0 };
    
    // 定义一个假的对手值，用于评估
    const dummyOpponent = opponent === 'black' ? 'white' : 'black';
    
    for (let i = 0; i < BOARD_SIZE * BOARD_SIZE; i++) {
      if (boardState[i] === null) {
        // 假设对手在这个位置落子，评估威胁程度
        const threatLevel = evaluatePosition(boardState, i, opponent, dummyOpponent);
        
        if (threatLevel > maxThreat.threatLevel) {
          maxThreat = { position: i, threatLevel };
        }
      }
    }
    
    return maxThreat;
  };

  // 查找最佳移动位置的算法
  const findBestMove = useCallback((boardState: (string | null)[], player: string, opponent: string, level: 'easy' | 'medium' | 'hard'): number => {
    // 检查当前玩家是否能赢
    for (let i = 0; i < BOARD_SIZE * BOARD_SIZE; i++) {
      if (boardState[i] === null) {
        const newBoard = [...boardState];
        newBoard[i] = player;
        if (checkWin(newBoard, player)) {
          return i;
        }
      }
    }

    // 检查对手是否能赢，如果是，阻止他
    for (let i = 0; i < BOARD_SIZE * BOARD_SIZE; i++) {
      if (boardState[i] === null) {
        const newBoard = [...boardState];
        newBoard[i] = opponent;
        if (checkWin(newBoard, opponent)) {
          return i;
        }
      }
    }

    // 对于中等和困难模式，评估对手的威胁并优先防守
    if (level === 'medium' || level === 'hard') {
      const threat = evaluateThreat(boardState, opponent);
      
      // 如果对手有明显威胁（如冲四、活三），优先防守
      if (threat.threatLevel >= 100 && threat.position !== -1) {
        return threat.position;
      }
    }

    // 如果是困难模式，使用评分算法选择最佳位置
    if (level === 'hard') {
      let bestScore = -Infinity;
      let bestMove = -1;
      
      // 对每个空位进行评分
      for (let i = 0; i < BOARD_SIZE * BOARD_SIZE; i++) {
        if (boardState[i] === null) {
          // 评估AI自己的进攻价值
          const attackScore = evaluatePosition(boardState, i, player, opponent);
          
          // 评估防守价值（阻止对手形成威胁）
          const tempBoard = [...boardState];
          tempBoard[i] = opponent; // 假设对手在此位置落子
          const defenseScore = evaluatePosition(boardState, i, opponent, player) * 0.8; // 防守价值稍低于进攻
          
          // 中心位置有额外加分
          const centerBonus = calculateCenterBonus(i);
          const totalScore = attackScore + defenseScore + centerBonus;
          
          if (totalScore > bestScore) {
            bestScore = totalScore;
            bestMove = i;
          }
        }
      }
      
      if (bestMove !== -1) {
        return bestMove;
      }
    }

    // 如果是中等模式，使用简化的评分算法
    if (level === 'medium') {
      let bestScore = -Infinity;
      let bestMove = -1;
      
      for (let i = 0; i < BOARD_SIZE * BOARD_SIZE; i++) {
        if (boardState[i] === null) {
          const score = evaluatePosition(boardState, i, player, opponent);
          const centerBonus = calculateCenterBonus(i);
          const totalScore = score + centerBonus;
          
          if (totalScore > bestScore) {
            bestScore = totalScore;
            bestMove = i;
          }
        }
      }
      
      if (bestMove !== -1) {
        return bestMove;
      }
    }

    // 如果以上都不适用，优先选择中心区域
    const centerArea = getCenterArea();
    for (const i of centerArea) {
      if (boardState[i] === null) {
        return i;
      }
    }

    // 如果没有更好的选择，选择第一个空位
    for (let i = 0; i < BOARD_SIZE * BOARD_SIZE; i++) {
      if (boardState[i] === null) {
        return i;
      }
    }

    return -1;
  }, [BOARD_SIZE]);

  // 评估位置的分数
  const evaluatePosition = (boardState: (string | null)[], index: number, player: string, opponent: string): number => {
    let score = 0;
    const directions: [number, number][] = [
      [1, 0],  // 水平
      [0, 1],  // 垂直
      [1, 1],  // 对角线右下
      [1, -1]  // 对角线右上
    ];
    
    const row = Math.floor(index / BOARD_SIZE);
    const col = index % BOARD_SIZE;
    
    // 对每个方向进行评分
    for (const [dx, dy] of directions) {
      // 检查当前方向上的连续棋子
      let count = 0;
      let blockedEnds = 0;
      
      // 正向检查
      for (let i = 1; i <= 4; i++) {
        const newRow = row + i * dx;
        const newCol = col + i * dy;
        const newIndex = newRow * BOARD_SIZE + newCol;
        
        if (newRow >= 0 && newRow < BOARD_SIZE && newCol >= 0 && newCol < BOARD_SIZE) {
          if (boardState[newIndex] === player) {
            count++;
          } else if (boardState[newIndex] === opponent) {
            blockedEnds++;
            break;
          } else {
            break;
          }
        } else {
          blockedEnds++;
          break;
        }
      }
      
      // 反向检查
      for (let i = 1; i <= 4; i++) {
        const newRow = row - i * dx;
        const newCol = col - i * dy;
        const newIndex = newRow * BOARD_SIZE + newCol;
        
        if (newRow >= 0 && newRow < BOARD_SIZE && newCol >= 0 && newCol < BOARD_SIZE) {
          if (boardState[newIndex] === player) {
            count++;
          } else if (boardState[newIndex] === opponent) {
            blockedEnds++;
            break;
          } else {
            break;
          }
        } else {
          blockedEnds++;
          break;
        }
      }
      
      // 根据连续棋子数和阻塞情况给予评分
      if (count >= 4) score += 10000;  // 五子连珠
      else if (count === 3 && blockedEnds === 0) score += 1000;  // 活四
      else if (count === 3 && blockedEnds === 1) score += 100;   // 冲四
      else if (count === 2 && blockedEnds === 0) score += 100;   // 活三
      else if (count === 2 && blockedEnds === 1) score += 10;    // 冲三
      else if (count === 1 && blockedEnds === 0) score += 10;    // 活二
    }
    
    return score;
  };

  // 计算中心位置的额外分数
  const calculateCenterBonus = (index: number): number => {
    const row = Math.floor(index / BOARD_SIZE);
    const col = index % BOARD_SIZE;
    const centerRow = Math.floor(BOARD_SIZE / 2);
    const centerCol = Math.floor(BOARD_SIZE / 2);
    const distance = Math.max(Math.abs(row - centerRow), Math.abs(col - centerCol));
    
    // 距离中心越近，分数越高
    const maxDistance = Math.floor(BOARD_SIZE / 2);
    return Math.max(0, (maxDistance - distance) * 2);
  };

  // 获取中心区域的位置
  const getCenterArea = (): number[] => {
    const center: number[] = [];
    const centerRow = Math.floor(BOARD_SIZE / 2);
    const centerCol = Math.floor(BOARD_SIZE / 2);
    const radius = 3; // 中心区域半径
    
    for (let i = centerRow - radius; i <= centerRow + radius; i++) {
      for (let j = centerCol - radius; j <= centerCol + radius; j++) {
        if (i >= 0 && i < BOARD_SIZE && j >= 0 && j < BOARD_SIZE) {
          center.push(i * BOARD_SIZE + j);
        }
      }
    }
    
    return center;
  };

  // 检查胜利的辅助函数
  const checkWin = (boardState: (string | null)[], player: string): boolean => {
    // 检查所有可能的获胜情况
    for (let i = 0; i < BOARD_SIZE; i++) {
      for (let j = 0; j < BOARD_SIZE; j++) {
        const index = i * BOARD_SIZE + j;
        
        if (boardState[index] !== player) continue;
        
        // 检查水平方向
        if (j <= BOARD_SIZE - 5) {
          let win = true;
          for (let k = 0; k < 5; k++) {
            if (boardState[index + k] !== player) {
              win = false;
              break;
            }
          }
          if (win) return true;
        }
        
        // 检查垂直方向
        if (i <= BOARD_SIZE - 5) {
          let win = true;
          for (let k = 0; k < 5; k++) {
            if (boardState[index + k * BOARD_SIZE] !== player) {
              win = false;
              break;
            }
          }
          if (win) return true;
        }
        
        // 检查对角线方向 (右下)
        if (i <= BOARD_SIZE - 5 && j <= BOARD_SIZE - 5) {
          let win = true;
          for (let k = 0; k < 5; k++) {
            if (boardState[index + k * (BOARD_SIZE + 1)] !== player) {
              win = false;
              break;
            }
          }
          if (win) return true;
        }
        
        // 检查对角线方向 (右上)
        if (i <= BOARD_SIZE - 5 && j >= 4) {
          let win = true;
          for (let k = 0; k < 5; k++) {
            if (boardState[index + k * (BOARD_SIZE - 1)] !== player) {
              win = false;
              break;
            }
          }
          if (win) return true;
        }
      }
    }
    
    return false;
  };

  // 处理单元格点击
  const handleCellClick = useCallback((index: number) => {
    // 如果单元格已被占用或游戏结束，不执行任何操作
    if (board[index] !== null || gameOver) {
      return;
    }

    // 在多人游戏模式下，只有轮到自己时才能移动
    if (gameMode === 'online-multiplayer' && currentRoomId) {
      const currentUser = useGameStore.getState().currentUser;
      const currentRoom = useGameStore.getState().gameRooms.find(room => room.id === currentRoomId);
      
      if (!currentRoom || 
          !currentUser || 
          (currentRoom.currentPlayer !== currentPlayer) || 
          (currentPlayer === 'black' && currentRoom.player1?.id !== currentUser.id) || 
          (currentPlayer === 'white' && currentRoom.player2?.id !== currentUser.id)) {
        return;
      }
      
      // 发送移动信息到服务器
      wsClient.makeMove(currentRoomId, index, currentPlayer);
    } else {
      // 本地游戏模式
      // 创建新的棋盘状态
      const newBoard = [...board];
      newBoard[index] = currentPlayer;
      setBoard(newBoard);

      // 切换玩家
      setCurrentPlayer(prev => prev === 'black' ? 'white' : 'black');
    }
  }, [board, gameOver, currentPlayer, gameMode, currentRoomId]);

  // 重新开始游戏
  const resetGame = useCallback(() => {
    setBoard(Array(BOARD_SIZE * BOARD_SIZE).fill(null));
    setCurrentPlayer('black');
    setWinner(null);
    setGameOver(false);
    setShowParticles(false);
  }, [BOARD_SIZE]);

  // 返回游戏模式选择
  const returnToGameModeSelection = useCallback(() => {
    resetGame();
    setShowGameModeSelection(true);
  }, [resetGame]);

  // 在多人游戏模式下，监听游戏状态更新
  useEffect(() => {
    if (gameMode !== 'online-multiplayer' || !currentRoomId) {
      return;
    }

    // 监听游戏状态更新
    const handleGameUpdate = (roomId: string, gameState: any) => {
      if (roomId === currentRoomId) {
        if (gameState.board) {
          setBoard(gameState.board);
        }
        if (gameState.currentPlayer !== undefined) {
          setCurrentPlayer(gameState.currentPlayer);
        }
        if (gameState.gameOver !== undefined) {
          setGameOver(gameState.gameOver);
        }
        if (gameState.winner !== undefined) {
          setWinner(gameState.winner);
        }
      }
    };

    // 监听游戏结束
    const handleGameEnd = (roomId: string, result: any) => {
      if (roomId === currentRoomId) {
        setGameOver(true);
        setWinner(result.winner);
        setShowParticles(true);
      }
    };

    // 监听玩家离开
    const handlePlayerLeft = (roomId: string, playerId: string) => {
      if (roomId === currentRoomId) {
        setGameOver(true);
        setWinner(null);
        alert('对手已离开游戏');
      }
    };

    // 添加事件监听器
    wsClient.onGameUpdate(handleGameUpdate);
    wsClient.onGameEnd(handleGameEnd);
    wsClient.onPlayerLeft(handlePlayerLeft);

    // 组件卸载时移除事件监听器
    return () => {
      wsClient.offGameUpdate(handleGameUpdate);
      wsClient.offGameEnd(handleGameEnd);
      wsClient.offPlayerLeft(handlePlayerLeft);
    };
  }, [gameMode, currentRoomId]);

  // 渲染棋盘单元格
  const renderCell = (index: number) => {
    const row = Math.floor(index / BOARD_SIZE);
    const col = index % BOARD_SIZE;
    
    return (
      <motion.div
        key={index}
        className={`w-8 h-8 md:w-10 md:h-10 flex items-center justify-center cursor-pointer transition-all border border-gray-300 dark:border-gray-700`}
        style={{
          borderTopWidth: row === 0 ? 1 : 1,
          borderLeftWidth: col === 0 ? 1 : 1,
          borderBottomWidth: row === BOARD_SIZE - 1 ? 1 : 1,
          borderRightWidth: col === BOARD_SIZE - 1 ? 1 : 1
        }}
        onClick={() => handleCellClick(index)}
        whileHover={{ backgroundColor: 'rgba(59, 130, 246, 0.1)' }}
        whileTap={{ scale: 0.95 }}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
      >
        {board[index] === 'black' && (
          <div className="w-6 h-6 md:w-8 md:h-8 rounded-full bg-black dark:bg-white"></div>
        )}
        {board[index] === 'white' && (
          <div className="w-6 h-6 md:w-8 md:h-8 rounded-full bg-white border-2 border-gray-800 dark:bg-gray-800 dark:border-white"></div>
        )}
        {/* 标记棋盘中心点 */}
        {row === 7 && col === 7 && board[index] === null && (
          <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
        )}
      </motion.div>
    );
  };

  // 如果显示游戏模式选择界面
  if (showGameModeSelection) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-8 relative overflow-hidden bg-gray-50 dark:bg-gray-900">
        {/* 背景装饰 - 科技感网格 */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900/10 to-purple-900/10"></div>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(66,153,225,0.15)_0,_transparent_70%)]"></div>
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiMyMjIiIGZpbGwtb3BhY2l0eT0iMC4wOCI+PHBhdGggZD0iTTM2IDM0aDR2MWgtNHYtMXptMC0yaDF2NWgtMXYtNXptLTggOGgxdjFoLTF2LTF6bTAgMnYxaDFWMzZoLTF6bS00LTR2MWgtMXYtMXptMiAyaDF2MWgtMXYtNXoiLz48L2c+PC9nPjwvc3ZnPg==')]"></div>
        </div>

        {/* 主要内容 */}
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="text-center mb-16 z-10"
        >
          {/* 标题 */}
          <h1 className="text-5xl md:text-6xl font-bold text-blue-500 mb-10">
            五子棋游戏
          </h1>
          
          {/* 副标题 */}
          <motion.p
            className="text-xl text-gray-700 dark:text-gray-300 mb-12 max-w-lg mx-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            选择游戏模式，挑战朋友或AI！
          </motion.p>
          
          {/* 游戏模式选择 */}
          <motion.div
            className="flex flex-col gap-4 mb-16 max-w-md mx-auto"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <motion.button
              className={`py-4 px-8 rounded-xl font-bold text-lg transition-all relative overflow-hidden ${gameMode === 'player-vs-player' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/30 border border-blue-500/50' : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 border border-gray-300 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-600'}`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setGameMode('player-vs-player')}
            >
              玩家对战
            </motion.button>
            
            <motion.button
              className={`py-4 px-8 rounded-xl font-bold text-lg transition-all relative overflow-hidden ${gameMode === 'player-vs-ai' ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/30 border border-purple-500/50' : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 border border-gray-300 dark:border-gray-700 hover:border-purple-400 dark:hover:border-purple-600'}`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setGameMode('player-vs-ai')}
            >
              人机对战
            </motion.button>
            
            <motion.button
              className={`py-4 px-8 rounded-xl font-bold text-lg transition-all relative overflow-hidden ${gameMode === 'online-multiplayer' ? 'bg-gradient-to-r from-green-600 to-teal-600 text-white shadow-lg shadow-green-500/30 border border-green-500/50' : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 border border-gray-300 dark:border-gray-700 hover:border-green-400 dark:hover:border-green-600'}`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setGameMode('online-multiplayer')}
            >
              在线多人游戏
            </motion.button>
          </motion.div>
          
          {/* AI难度选择 - 只有在选择人机对战时显示 */}
          {gameMode === 'player-vs-ai' && (
            <motion.div
              className="mb-16"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              transition={{ duration: 0.4 }}
            >
              <p className="text-lg mb-4 text-gray-700 dark:text-gray-300">选择难度:</p>
              <div className="flex flex-wrap justify-center gap-3">
                <motion.button
                  className={`px-5 py-2 rounded-full text-sm font-medium ${difficulty === 'easy' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'}`}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setDifficulty('easy')}
                >
                  简单
                </motion.button>
                
                <motion.button
                  className={`px-5 py-2 rounded-full text-sm font-medium ${difficulty === 'medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'}`}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setDifficulty('medium')}
                >
                  中等
                </motion.button>
                
                <motion.button
                  className={`px-5 py-2 rounded-full text-sm font-medium ${difficulty === 'hard' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'}`}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setDifficulty('hard')}
                >
                  困难
                </motion.button>
              </div>
            </motion.div>
          )}
          
          {/* 开始游戏按钮 */}
          <motion.button
            className="py-4 px-12 rounded-xl font-bold text-lg bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg shadow-blue-500/30 border border-blue-500/50 hover:shadow-blue-500/50 transition-all"
            whileHover={{ scale: 1.05, boxShadow: '0 20px 25px -5px rgba(59, 130, 246, 0.4), 0 10px 10px -5px rgba(59, 130, 246, 0.3)' }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              if (gameMode === 'online-multiplayer') {
                // 在线多人游戏模式，显示房间界面
                setShowGameModeSelection(false);
                setShowMultiplayerRoom(true);
              } else {
                // 本地游戏模式，直接开始游戏
                setShowGameModeSelection(false);
                // 重置游戏状态
                setBoard(Array(BOARD_SIZE * BOARD_SIZE).fill(null));
                setCurrentPlayer('black');
                setWinner(null);
                setGameOver(false);
              }
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.6 }}
          >
            {gameMode === 'online-multiplayer' ? '进入多人游戏' : '开始游戏'}
          </motion.button>
          
          {/* 游戏规则按钮 */}
          <motion.button
            className="mt-8 text-sm text-blue-500 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
            onClick={() => setShowGameRules(!showGameRules)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.8 }}
          >
            {showGameRules ? '隐藏规则' : '查看游戏规则'}
          </motion.button>
          
          {/* 游戏规则 */}
          <AnimatePresence>
            {showGameRules && (
              <motion.div
                className="mt-8 p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 max-w-lg mx-auto text-left"
                initial={{ opacity: 0, height: 0, y: -20 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -20 }}
                transition={{ duration: 0.3 }}
              >
                <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-4">五子棋游戏规则</h3>
                <ul className="space-y-2 text-gray-700 dark:text-gray-300">
                  <li className="flex items-start">
                    <span className="inline-block w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs flex items-center justify-center mr-2 mt-0.5">1</span>
                    游戏在15x15的棋盘上进行
                  </li>
                  <li className="flex items-start">
                    <span className="inline-block w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs flex items-center justify-center mr-2 mt-0.5">2</span>
                    玩家轮流在交叉点上放置自己的棋子（黑方或白方）
                  </li>
                  <li className="flex items-start">
                    <span className="inline-block w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs flex items-center justify-center mr-2 mt-0.5">3</span>
                    率先在一行、一列或一条对角线上连成五个同色棋子的玩家获胜
                  </li>
                  <li className="flex items-start">
                    <span className="inline-block w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs flex items-center justify-center mr-2 mt-0.5">4</span>
                    黑方先行
                  </li>
                  <li className="flex items-start">
                    <span className="inline-block w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs flex items-center justify-center mr-2 mt-0.5">5</span>
                    点击&quot;重新开始&quot;可以随时重置游戏
                  </li>
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* 科技感背景光晕 */}
        <div className="absolute top-1/3 left-1/4 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/3 right-1/4 w-72 h-72 bg-purple-500/10 rounded-full blur-3xl"></div>
      </div>
    );
  }

  // 如果显示多人游戏房间界面
  if (showMultiplayerRoom) {
    return (
      <MultiplayerRoom
        gameName="五子棋"
        onStartGame={(roomId) => {
          setCurrentRoomId(roomId);
          setShowMultiplayerRoom(false);
          // 重置游戏状态
          setBoard(Array(BOARD_SIZE * BOARD_SIZE).fill(null));
          setCurrentPlayer('black');
          setWinner(null);
          setGameOver(false);
        }}
        onBack={() => {
          setShowMultiplayerRoom(false);
          setShowGameModeSelection(true);
        }}
      />
    );
  }

  // 游戏进行中或已结束的界面
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-8 relative overflow-hidden bg-gray-50 dark:bg-gray-900">
      {/* 背景装饰 */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/10 to-purple-900/10"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(66,153,225,0.15)_0,_transparent_70%)]"></div>
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiMyMjIiIGZpbGwtb3BhY2l0eT0iMC4wOCI+PHBhdGggZD0iTTM2IDM0aDR2MWgtNHYtMXptMC0yaDF2NWgtMXYtNXptLTggOGgxdjFoLTF2LTF6bTAgMnYxaDFWMzZoLTF6bS00LTR2MWgtMXYtMXptMiAyaDF2MWgtMXYtNXoiLz48L2c+PC9nPjwvc3ZnPg==')]"></div>
      </div>

      {/* 粒子效果 - 游戏结束时显示 */}
      <AnimatePresence>
        {showParticles && (
          <div className="absolute inset-0 z-0 pointer-events-none">
            {Array.from({ length: 50 }).map((_, i) => {
              // 为每个粒子生成随机的位置、大小、颜色和动画延迟
              const randomX = Math.random() * 100;
              const randomY = Math.random() * 100;
              const randomSize = Math.floor(Math.random() * 10) + 5;
              const randomDelay = Math.random() * 0.5;
              const randomColor = `hsl(${Math.random() * 60 + 200}, 70%, ${Math.random() * 20 + 60}%)`; // 蓝色到紫色的色调范围
              
              return (
                <motion.div
                  key={i}
                  className="absolute rounded-full opacity-60"
                  style={{
                    left: `${randomX}%`,
                    top: `${randomY}%`,
                    width: `${randomSize}px`,
                    height: `${randomSize}px`,
                    backgroundColor: randomColor,
                    boxShadow: `0 0 ${randomSize * 2}px ${randomColor}`
                  }}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 0.6, x: Math.random() * 100 - 50, y: Math.random() * 100 - 50 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{
                    type: "spring",
                    stiffness: 100,
                    delay: randomDelay,
                    duration: 0.8
                  }}
                />
              );
            })}
          </div>
        )}
      </AnimatePresence>

      {/* 游戏标题 */}
      <motion.h1
        className="text-4xl md:text-5xl font-bold text-blue-500 mb-6 z-10"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        五子棋游戏
      </motion.h1>

      {/* 当前玩家指示器 */}
      {!gameOver && (
        <motion.div
          className="text-xl mb-6 z-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <span className="font-medium text-gray-700 dark:text-gray-300">当前玩家: </span>
          <span className={`font-bold ${currentPlayer === 'black' ? 'text-black dark:text-white' : 'text-white dark:text-gray-100 bg-black dark:bg-white px-2 py-0.5 rounded'}`}>
            {currentPlayer === 'black' ? '黑方' : '白方'}
          </span>
        </motion.div>
      )}

      {/* 游戏结果显示 */}
      <AnimatePresence>
        {gameOver && (
          <motion.div
            className="text-2xl font-bold mb-6 z-10"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            {winner ? (
              <span className={`font-bold ${winner === 'black' ? 'text-black dark:text-white' : 'text-white dark:text-gray-100 bg-black dark:bg-white px-3 py-1 rounded'}`}>
                {winner === 'black' ? '黑方' : '白方'} 获胜！
              </span>
            ) : (
              <span className="text-gray-500">平局！</span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 棋盘容器 - 添加滚动和缩放功能 */}
      <div className="relative mb-8 overflow-auto max-w-full max-h-[70vh] z-10 border-2 border-gray-300 dark:border-gray-700 rounded-lg shadow-xl">
        <motion.div
          className={`grid grid-cols-15 gap-0 bg-amber-50 dark:bg-amber-900/30 p-2`}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          style={{
            // 确保棋盘大小合适
            minWidth: `${BOARD_SIZE * 32}px`,
            minHeight: `${BOARD_SIZE * 32}px`
          }}
        >
          {Array.from({ length: BOARD_SIZE * BOARD_SIZE }).map((_, index) => renderCell(index as number))}
        </motion.div>
      </div>

      {/* 控制按钮 */}
      <motion.div
        className="flex flex-wrap gap-4 justify-center z-10"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.6 }}
      >
        {/* 重新开始按钮 */}
        <motion.button
          className="py-3 px-8 rounded-lg font-medium bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-md hover:shadow-lg transition-all"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={resetGame}
        >
          重新开始
        </motion.button>
        
        {/* 返回游戏模式选择按钮 */}
        <motion.button
          className="py-3 px-8 rounded-lg font-medium bg-white dark:bg-gray-800 text-gray-800 dark:text-white shadow-md border border-gray-300 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-600 transition-all"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={returnToGameModeSelection}
        >
          选择模式
        </motion.button>
      </motion.div>

      {/* 科技感背景光晕 */}
      <div className="absolute top-1/3 left-1/4 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-1/3 right-1/4 w-72 h-72 bg-purple-500/10 rounded-full blur-3xl"></div>
    </div>
  );
}