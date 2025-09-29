import React from 'react';
import { motion, easeOut } from 'framer-motion';
import GameCard from './GameCard';
import type { Game } from '../types/game';

interface GameListProps {
  games: Game[];
  onGameSelect: (gameId: string) => void;
}

const GameList: React.FC<GameListProps> = ({ games, onGameSelect }) => {
  // 如果没有游戏数据，显示加载状态
  if (games.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] py-16">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="text-6xl mb-6"
        >
          🎮
        </motion.div>
        <motion.p 
          className="text-xl text-gray-600 dark:text-gray-300"
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 2 }}
        >
          加载游戏中...
        </motion.p>
      </div>
    );
  }

  // 动画变体配置
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: easeOut
      }
    }
  };

  return (
    <div className="flex justify-center w-full">
      <motion.div
        initial="hidden"
        animate="visible"
        variants={containerVariants}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-[20px] w-full"
      >
        {games.map((game, index) => (
          <motion.div
            key={game.id}
            variants={itemVariants}
            whileHover={{ scale: 1.05, boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)" }}
            transition={{ type: "spring", stiffness: 300, damping: 15 }}
            className="bg-white dark:bg-gray-800 rounded-xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300"
          >
            <GameCard game={game} onClick={onGameSelect} />
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
};

export default GameList;