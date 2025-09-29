
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function TicTacToe() {
  // 游戏状态
  const [board, setBoard] = useState(Array(9).fill(null));
  const [currentPlayer, setCurrentPlayer] = useState('X');
  const [winner, setWinner] = useState(null);
  const [gameOver, setGameOver] = useState(false);
  const [showParticles, setShowParticles] = useState(false);
  const [gameMode, setGameMode] = useState('player-vs-player'); // player-vs-player, player-vs-ai
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium'); // easy, medium, hard
  const [showGameRules, setShowGameRules] = useState(false);
  const [showGameModeSelection, setShowGameModeSelection] = useState(true); // 新增状态，控制是否显示游戏模式选择界面

  // 检查获胜条件
  useEffect(() => {
    const checkWinner = () => {
      const winPatterns = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // 行
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // 列
        [0, 4, 8], [2, 4, 6] // 对角线
      ];

      for (let pattern of winPatterns) {
        const [a, b, c] = pattern;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
          setWinner(board[a]);
          setGameOver(true);
          // 显示粒子效果
          setShowParticles(true);
          return;
        }
      }

      // 检查平局
      if (board.every(cell => cell !== null) && !winner) {
        setGameOver(true);
      }
    };

    checkWinner();
  }, [board, winner]);

  // AI 移动逻辑
  useEffect(() => {
    if (gameMode === 'player-vs-ai' && currentPlayer === 'O' && !gameOver) {
      const makeAIMove = () => {
        if (difficulty === 'easy') {
          // 简单AI：随机选择空位
          const emptyCells = board.map((cell, index) => (cell === null ? index : null)).filter(Boolean);
          if (emptyCells.length > 0) {
            const randomIndex = emptyCells[Math.floor(Math.random() * emptyCells.length)] as number;
            handleCellClick(randomIndex);
          }
        } else if (difficulty === 'medium') {
          // 中等AI：先检查是否能赢，再检查是否需要防守，最后随机
          const bestMove = findBestMove(board, 'O', 'X', difficulty);
          if (bestMove !== -1) {
            handleCellClick(bestMove);
          }
        } else {
          // 困难AI：使用极小极大算法
          const bestMove = findBestMove(board, 'O', 'X', difficulty);
          if (bestMove !== -1) {
            handleCellClick(bestMove);
          }
        }
      };

      // 添加一点延迟，让AI看起来更自然
      setTimeout(makeAIMove, 800);
    }
  }, [currentPlayer, board, gameMode, difficulty, gameOver]);

  // 极小极大算法
  const findBestMove = useCallback((boardState: Array<'X' | 'O' | null>, player: 'X' | 'O', opponent: 'X' | 'O', level: 'easy' | 'medium' | 'hard') => {
    // 检查当前玩家是否能赢
    for (let i = 0; i < 9; i++) {
      if (boardState[i] === null) {
        const newBoard = [...boardState];
        newBoard[i] = player;
        if (checkWin(newBoard, player)) {
          return i;
        }
      }
    }

    // 检查对手是否能赢，如果是，阻止他
    for (let i = 0; i < 9; i++) {
      if (boardState[i] === null) {
        const newBoard = [...boardState];
        newBoard[i] = opponent;
        if (checkWin(newBoard, opponent)) {
          return i;
        }
      }
    }

    // 如果是困难模式，使用完整的极小极大算法
    if (level === 'hard') {
      let bestScore = -Infinity;
      let bestMove = -1;

      for (let i = 0; i < 9; i++) {
        if (boardState[i] === null) {
          const newBoard = [...boardState];
          newBoard[i] = player;
          const score = minimax(newBoard, 0, false, player, opponent);
          if (score > bestScore) {
            bestScore = score;
            bestMove = i;
          }
        }
      }

      return bestMove;
    }

    // 如果是中等模式，在中心和角落优先选择
    const priorityCells = [4, 0, 2, 6, 8]; // 中心和角落
    for (let i of priorityCells) {
      if (boardState[i] === null) {
        return i;
      }
    }

    // 如果以上都不适用，选择第一个空位
    for (let i = 0; i < 9; i++) {
      if (boardState[i] === null) {
        return i;
      }
    }

    return -1;
  }, []);

  // 极小极大辅助函数
  const minimax = (boardState: Array<'X' | 'O' | null>, depth: number, isMaximizing: boolean, player: 'X' | 'O', opponent: 'X' | 'O'): number => {
    if (checkWin(boardState, player)) {
      return 10 - depth;
    }
    if (checkWin(boardState, opponent)) {
      return depth - 10;
    }
    if (boardState.every(cell => cell !== null)) {
      return 0;
    }

    if (isMaximizing) {
      let bestScore = -Infinity;
      for (let i = 0; i < 9; i++) {
        if (boardState[i] === null) {
          const newBoard = [...boardState];
          newBoard[i] = player;
          const score = minimax(newBoard, depth + 1, false, player, opponent);
          bestScore = Math.max(bestScore, score);
        }
      }
      return bestScore;
    } else {
      let bestScore = Infinity;
      for (let i = 0; i < 9; i++) {
        if (boardState[i] === null) {
          const newBoard = [...boardState];
          newBoard[i] = opponent;
          const score = minimax(newBoard, depth + 1, true, player, opponent);
          bestScore = Math.min(bestScore, score);
        }
      }
      return bestScore;
    }
  };

  // 检查胜利的辅助函数
  const checkWin = (boardState: Array<'X' | 'O' | null>, player: 'X' | 'O'): boolean => {
    const winPatterns = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];

    return winPatterns.some(pattern => {
      const [a, b, c] = pattern;
      return boardState[a] === player && boardState[b] === player && boardState[c] === player;
    });
  };

  // 处理单元格点击
  const handleCellClick = useCallback((index: number) => {
    // 如果单元格已被占用或游戏结束，不执行任何操作
    if (board[index] !== null || gameOver) {
      return;
    }

    // 创建新的棋盘状态
    const newBoard = [...board];
    newBoard[index] = currentPlayer;
    setBoard(newBoard);

    // 切换玩家
    setCurrentPlayer(prev => prev === 'X' ? 'O' : 'X');
  }, [board, gameOver, currentPlayer]);

  // 重新开始游戏
  const resetGame = useCallback(() => {
    setBoard(Array(9).fill(null));
    setCurrentPlayer('X');
    setWinner(null);
    setGameOver(false);
    setShowParticles(false);
  }, []);

  // 返回游戏模式选择
  const returnToGameModeSelection = useCallback(() => {
    resetGame();
    setShowGameModeSelection(true);
  }, [resetGame]);

  // 渲染棋盘单元格
  const renderCell = (index: number) => {
    return (
      <motion.div
        key={index}
        className={`w-24 h-24 md:w-32 md:h-32 flex items-center justify-center text-4xl md:text-6xl font-bold cursor-pointer transition-all border-2 ${board[index] === 'X' ? 'text-blue-500' : board[index] === 'O' ? 'text-purple-500' : 'border-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
        style={{
          borderTopWidth: index < 3 ? 0 : 2,
          borderLeftWidth: index % 3 === 0 ? 0 : 2
        }}
        onClick={() => handleCellClick(index)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
      >
        {board[index]}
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
            井字棋游戏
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
            className="flex flex-col sm:flex-row gap-6 mb-16 max-w-md mx-auto"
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
              // 开始游戏，隐藏游戏模式选择界面
              setShowGameModeSelection(false);
              // 重置游戏状态
              setBoard(Array(9).fill(null));
              setCurrentPlayer('X');
              setWinner(null);
              setGameOver(false);
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.6 }}
          >
            开始游戏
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
                <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-4">井字棋游戏规则</h3>
                <ul className="space-y-2 text-gray-700 dark:text-gray-300">
                  <li className="flex items-start">
                    <span className="inline-block w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs flex items-center justify-center mr-2 mt-0.5">1</span>
                    游戏在3x3的棋盘上进行
                  </li>
                  <li className="flex items-start">
                    <span className="inline-block w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs flex items-center justify-center mr-2 mt-0.5">2</span>
                    玩家轮流在空格中放置自己的标记（X或O）
                  </li>
                  <li className="flex items-start">
                    <span className="inline-block w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs flex items-center justify-center mr-2 mt-0.5">3</span>
                    率先在一行、一列或一条对角线上放置三个相同标记的玩家获胜
                  </li>
                  <li className="flex items-start">
                    <span className="inline-block w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs flex items-center justify-center mr-2 mt-0.5">4</span>
                    如果棋盘被填满但没有玩家获胜，则为平局
                  </li>
                  <li className="flex items-start">
                    <span className="inline-block w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-xs flex items-center justify-center mr-2 mt-0.5">5</span>
                    点击"重新开始"可以随时重置游戏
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
        className="text-4xl md:text-5xl font-bold text-blue-500 mb-12 z-10"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        井字棋游戏
      </motion.h1>

      {/* 当前玩家指示器 */}
      {!gameOver && (
        <motion.div
          className="text-xl mb-8 z-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <span className="font-medium text-gray-700 dark:text-gray-300">当前玩家: </span>
          <span className={`font-bold ${currentPlayer === 'X' ? 'text-blue-500' : 'text-purple-500'}`}>
            {currentPlayer}
          </span>
        </motion.div>
      )}

      {/* 游戏结果显示 */}
      <AnimatePresence>
        {gameOver && (
          <motion.div
            className="text-2xl font-bold mb-8 z-10"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            {winner ? (
              <span className={`${winner === 'X' ? 'text-blue-500' : 'text-purple-500'}`}>
                玩家 {winner} 获胜！
              </span>
            ) : (
              <span className="text-gray-500">平局！</span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 棋盘 */}
      <motion.div
        className="grid grid-cols-3 gap-0 relative z-10"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        {Array.from({ length: 9 }).map((_, index) => renderCell(index))}
      </motion.div>

      {/* 控制按钮 */}
      <motion.div
        className="flex flex-wrap gap-4 mt-12 justify-center z-10"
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
