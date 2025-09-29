'use client';
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useGameStore } from '../stores/gameStore';
import GameList from '../components/GameList';
import WhackAMole from '../games/WhackAMole';
import TicTacToe from '../games/TicTacToe';
import Gomoku from '../games/Gomoku';
import { mockGames } from '../utils/mockGames';

// 仅在客户端渲染的装饰组件
function ClientDecorations() {
  // 使用useState来存储随机生成的位置和图标，确保服务端渲染时不会执行随机逻辑
  const [decorations, setDecorations] = useState<Array<{ id: number, left: string, top: string, icon: string }>>([]);

  useEffect(() => {
    // 只在客户端渲染时执行
    const decorElements = [...Array(20)].map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      icon: ['🎮', '🕹️', '🎲', '🧩', '🎯'][Math.floor(Math.random() * 5)]
    }));
    setDecorations(decorElements);
  }, []);

  return (
    <div className="absolute inset-0 z-0 opacity-10">
      {decorations.map((dec) => (
        <motion.div
          key={dec.id}
          className="absolute text-4xl"
          style={{ left: dec.left, top: dec.top }}
          animate={{ 
            y: [0, -10, 0],
            opacity: [0.3, 0.6, 0.3]
          }}
          transition={{ 
            duration: 2 + Math.random() * 3, 
            repeat: Infinity,
            delay: Math.random() * 2
          }}
        >
          {dec.icon}
        </motion.div>
      ))}
    </div>
  );
}
// 标记为客户端组件
ClientDecorations.displayName = 'ClientDecorations';

// 游戏组件映射
const gameComponents: Record<string, React.FC> = {
  'whack-a-mole': WhackAMole,
  'tic-tac-toe': TicTacToe,
  'gomoku': Gomoku
};

export default function Home() {
  const { selectedGameId, setSelectedGameId } = useGameStore();

  // 处理游戏选择
  const handleGameSelect = (gameId: string) => {
    setSelectedGameId(gameId);
  };

  // 返回游戏列表
  const handleBackToList = () => {
    setSelectedGameId(null);
  };

  // 如果选中了游戏，显示游戏界面
  if (selectedGameId && gameComponents[selectedGameId]) {
    const GameComponent = gameComponents[selectedGameId];
    const gameInfo = mockGames.find(game => game.id === selectedGameId);

    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-900 dark:to-gray-800 flex flex-col">
        {/* 固定的游戏界面头部 */}
        <header className="glass-effect py-4 px-6 flex justify-between items-center sticky top-0 z-50 shadow-md">
          <div className="flex items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.1, backgroundColor: 'rgba(255,255,255,0.1)' }}
              whileTap={{ scale: 0.95 }}
              className="p-3 rounded-full hover:bg-gray-100/50 dark:hover:bg-gray-700/50 transition-colors"
              onClick={handleBackToList}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
            >
              ←
            </motion.button>
            <motion.h1 
              className="text-2xl font-bold bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
            >
              {gameInfo?.name || '游戏'}
            </motion.h1>
          </div>
          {gameInfo && (
            <motion.div
              className="text-sm text-gray-500 dark:text-gray-400"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.2 }}
            >
              {gameInfo.category === 'arcade' && '🎮 街机游戏'}
              {gameInfo.category === 'puzzle' && '🧩 益智游戏'}
              {gameInfo.category === 'strategy' && '⚔️ 策略游戏'}
              {gameInfo.category === 'casual' && '🎲 休闲游戏'}
            </motion.div>
          )}
        </header>
        
        {/* 可滚动的游戏内容区 */}
        <main className="flex-1 w-full p-[20px] overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <GameComponent />
          </motion.div>
        </main>
        
        {/* 游戏界面页脚 - 无背景 */}
        <footer className="py-4 px-6 text-center text-gray-500 dark:text-gray-400 text-sm sticky bottom-0 z-10">
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            按返回按钮返回游戏列表
          </motion.p>
        </footer>
      </div>
    );
  }

  // 显示游戏列表
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-900 dark:to-gray-800 flex flex-col">
      {/* 固定的头部 - 现代化设计 */}
      <header className="py-6 px-6 text-center relative overflow-hidden bg-white/90 dark:bg-gray-900/90 shadow-md backdrop-blur-sm flex items-center justify-center">
        {/* 背景装饰 - 使用use client组件确保只在客户端渲染 */}
        <ClientDecorations />
        

        <motion.div 
          className="relative z-10 w-full"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
        >
          {/* 现代化标题设计 */}
          <div className="relative">
            <motion.h1 
              className="text-3xl md:text-5xl font-bold mb-2 bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent font-['Inter',sans-serif]"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            >
              网页游戏合集
            </motion.h1>
            {/* 装饰元素 - 标题下划线 */}
            <motion.div
              className="h-1 w-24 bg-gradient-to-r from-primary to-purple-500 mx-auto mt-2 rounded-full"
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: "6rem", opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.3, ease: "easeOut" }}
            />
          </div>
          
          {/* 现代化副标题 */}
          <motion.p 
            className="text-base md:text-lg text-gray-600 dark:text-gray-300 max-w-lg mx-auto font-light tracking-wide mt-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2, ease: "easeOut" }}
          >
            选择一款游戏开始你的娱乐之旅！
          </motion.p>
        </motion.div>
      </header>
      
      {/* 可滚动的主内容区 */}
      <main className="flex-1 w-full p-[20px] pb-24 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
        >
          <GameList games={mockGames} onGameSelect={handleGameSelect} />
        </motion.div>
      </main>
      
      {/* 页脚 - 无背景 */}
      <footer className="py-6 px-6 text-center text-gray-500 dark:text-gray-400 text-sm sticky bottom-0 z-10">
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.5 }}
        >
          © {new Date().getFullYear()} 网页游戏合集 - 用 Next.js 打造的游戏平台
        </motion.p>
      </footer>
    </div>
  );
}
