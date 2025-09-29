import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../stores/gameStore';
import { getRandomInt, shuffleArray } from '../utils/gameUtils';
import ScoreDisplay from '../components/ScoreDisplay';

interface MoleHole {
  id: number;
  isActive: boolean;
  x: number;
  y: number;
}

const WhackAMole: React.FC = () => {
  const { currentGameState, updateGameState, addLeaderboardEntry } = useGameStore();
  const [holes, setHoles] = useState<MoleHole[]>([]);
  const [isGameOver, setIsGameOver] = useState(false);
  const [moleTimeout, setMoleTimeout] = useState<NodeJS.Timeout | null>(null);
  const [gameInterval, setGameInterval] = useState<NodeJS.Timeout | null>(null);

  // 游戏配置
  const GAME_DURATION = 60; // 60秒
  const BOARD_SIZE = 4; // 4x4网格
  const MOLE_SHOW_TIME = 1500 - currentGameState.level * 100; // 随着等级提升，地鼠出现时间变短
  const MOLE_HIDE_TIME = 1000; // 地鼠隐藏时间

  // 初始化地洞
  useEffect(() => {
    const newHoles: MoleHole[] = [];
    for (let i = 0; i < BOARD_SIZE * BOARD_SIZE; i++) {
      const row = Math.floor(i / BOARD_SIZE);
      const col = i % BOARD_SIZE;
      newHoles.push({
        id: i,
        isActive: false,
        x: col,
        y: row
      });
    }
    setHoles(newHoles);
  }, []);

  // 游戏开始时的设置
  useEffect(() => {
    if (currentGameState.isPlaying && !isGameOver) {
      // 清除之前的定时器
      if (moleTimeout) clearTimeout(moleTimeout);
      if (gameInterval) clearInterval(gameInterval);

      // 启动游戏定时器
      const interval = setInterval(() => {
        updateGameState({
          timeElapsed: currentGameState.timeElapsed + 1
        });

        // 检查游戏是否结束
        if (currentGameState.timeElapsed >= GAME_DURATION) {
          endGame();
        }
      }, 1000);
      setGameInterval(interval);

      // 随机显示地鼠
      showRandomMole();

      return () => {
        if (interval) clearInterval(interval);
      };
    }
  }, [currentGameState.isPlaying, currentGameState.timeElapsed, isGameOver]);

  // 随机显示地鼠
  const showRandomMole = useCallback(() => {
    if (!currentGameState.isPlaying || isGameOver) return;

    // 选择一个随机的地洞
    const inactiveHoles = holes.filter(hole => !hole.isActive);
    if (inactiveHoles.length === 0) {
      // 如果没有空闲的地洞，稍后再试
      const timeout = setTimeout(showRandomMole, 100);
      setMoleTimeout(timeout);
      return;
    }

    const shuffledHoles = shuffleArray(inactiveHoles);
    const selectedHole = shuffledHoles[0];

    // 显示地鼠
    setHoles(prevHoles => 
      prevHoles.map(hole => 
        hole.id === selectedHole.id ? { ...hole, isActive: true } : hole
      )
    );

    // 设置地鼠隐藏的定时器
    const timeout = setTimeout(() => {
      setHoles(prevHoles => 
        prevHoles.map(hole => 
          hole.id === selectedHole.id ? { ...hole, isActive: false } : hole
        )
      );
      
      // 短暂延迟后显示下一个地鼠
      setTimeout(showRandomMole, getRandomInt(500, 1000));
    }, MOLE_SHOW_TIME);
    setMoleTimeout(timeout);
  }, [holes, currentGameState.isPlaying, isGameOver]);

  // 打地鼠
  const whackMole = useCallback((holeId: number) => {
    if (!currentGameState.isPlaying || isGameOver) return;

    const hole = holes.find(h => h.id === holeId);
    if (hole && hole.isActive) {
      // 击中地鼠，增加分数
      const points = getRandomInt(10, 30) * currentGameState.level;
      updateGameState({
        score: currentGameState.score + points
      });

      // 隐藏被击中的地鼠
      setHoles(prevHoles => 
        prevHoles.map(hole => 
          hole.id === holeId ? { ...hole, isActive: false } : hole
        )
      );

      // 立即显示下一个地鼠
      setTimeout(showRandomMole, 200);

      // 检查是否升级
      if (currentGameState.score > currentGameState.level * 200) {
        updateGameState({
          level: currentGameState.level + 1
        });
      }
    }
  }, [holes, currentGameState.isPlaying, currentGameState.score, currentGameState.level, isGameOver]);

  // 结束游戏
  const endGame = useCallback(() => {
    setIsGameOver(true);
    updateGameState({ isPlaying: false });
    
    // 保存分数到排行榜
    if (currentGameState.score > 0) {
      const username = prompt('游戏结束！请输入您的名字:', '玩家1') || '匿名玩家';
      addLeaderboardEntry({
        gameId: 'whack-a-mole',
        username,
        score: currentGameState.score
      });
    }

    // 清除所有定时器
    if (moleTimeout) clearTimeout(moleTimeout);
    if (gameInterval) clearInterval(gameInterval);
  }, [currentGameState.score, addLeaderboardEntry, moleTimeout, gameInterval]);

  // 重新开始游戏
  const restartGame = () => {
    updateGameState({
      isPlaying: true,
      score: 0,
      level: 1,
      timeElapsed: 0
    });
    setIsGameOver(false);
    setHoles(prevHoles => prevHoles.map(hole => ({ ...hole, isActive: false })));
  };

  // 组件卸载时清除定时器
  useEffect(() => {
    return () => {
      if (moleTimeout) clearTimeout(moleTimeout);
      if (gameInterval) clearInterval(gameInterval);
    };
  }, [moleTimeout, gameInterval]);

  // 渲染游戏界面
  if (!currentGameState.isPlaying && !isGameOver) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold mb-4">打地鼠游戏</h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
            在60秒内尽可能多地击中地鼠，获得高分！
          </p>
          <button 
            className="py-3 px-8 bg-primary text-white rounded-lg font-bold text-lg hover:bg-primary/90 transition-colors"
            onClick={restartGame}
          >
            开始游戏
          </button>
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-2 gap-4 max-w-md w-full"
        >
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
            <h3 className="font-bold text-lg mb-2">游戏规则</h3>
            <ul className="text-sm text-gray-600 dark:text-gray-300 space-y-2">
              <li>• 点击出现的地鼠获得分数</li>
              <li>• 游戏时间为60秒</li>
              <li>• 等级越高，地鼠出现的速度越快</li>
              <li>• 击中地鼠获得10-30分×当前等级</li>
            </ul>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
            <h3 className="font-bold text-lg mb-2">游戏技巧</h3>
            <ul className="text-sm text-gray-600 dark:text-gray-300 space-y-2">
              <li>• 关注即将出现的地洞</li>
              <li>• 保持点击的准确性</li>
              <li>• 等级提升后要加快反应速度</li>
              <li>• 尽量连续击中地鼠</li>
            </ul>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      {/* 分数显示 */}
      <ScoreDisplay 
        score={currentGameState.score} 
        level={currentGameState.level} 
        timeElapsed={GAME_DURATION - currentGameState.timeElapsed} 
        showTime={true}
        showLevel={true}
        showLives={false}
      />
      
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-center">打地鼠游戏</h1>
        {isGameOver && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-4 text-center p-4 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg"
          >
            <h2 className="text-2xl font-bold mb-2">游戏结束！</h2>
            <p className="text-xl mb-4">你的最终得分：{currentGameState.score}</p>
            <button 
              className="py-2 px-6 bg-primary text-white rounded-lg font-bold hover:bg-primary/90 transition-colors"
              onClick={restartGame}
            >
              再玩一次
            </button>
          </motion.div>
        )}
      </div>

      {/* 游戏棋盘 */}
      <div className={`grid grid-cols-${BOARD_SIZE} gap-4 max-w-2xl w-full`}>
        {holes.map((hole) => (
          <div 
            key={hole.id} 
            className="aspect-square bg-gray-200 dark:bg-gray-700 rounded-full relative overflow-hidden"
          >
            {/* 地洞背景 */}
            <div className="absolute inset-0 bg-gray-300 dark:bg-gray-600 rounded-full transform translate-y-4 scale-90">
              <div className="absolute inset-0 bg-gradient-to-t from-gray-500 dark:from-gray-800 to-gray-400 dark:to-gray-700 rounded-full" />
            </div>
            
            {/* 地鼠 */}
            <AnimatePresence>
              {hole.isActive && (
                <motion.div
                  className="absolute inset-0 cursor-pointer flex items-center justify-center"
                  onClick={() => whackMole(hole.id)}
                  initial={{ y: 100, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 100, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 100, damping: 10 }}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <motion.div 
                    className="text-4xl md:text-5xl"
                    animate={{ 
                      y: [0, -10, 0],
                      transition: { repeat: Infinity, duration: 1.5, ease: "easeInOut" }
                    }}
                  >
                    🐭
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WhackAMole;