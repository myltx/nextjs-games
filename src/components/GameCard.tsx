import React from 'react';
import { motion } from 'framer-motion';
import type { Game } from '../types/game';

interface GameCardProps {
  game: Game;
  onClick: (gameId: string) => void;
  className?: string;
}

const GameCard: React.FC<GameCardProps> = ({ game, onClick, className = '' }) => {
  // 根据游戏类别获取不同的渐变色
  const getCategoryGradient = (category: string) => {
    switch(category) {
      case 'puzzle': return 'from-blue-500 to-purple-600';
      case 'arcade': return 'from-red-500 to-orange-400';
      case 'strategy': return 'from-green-500 to-teal-400';
      case 'casual': return 'from-pink-500 to-rose-400';
      default: return 'from-indigo-500 to-purple-500';
    }
  };

  return (
    <motion.div
      className={`group relative w-full overflow-hidden rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-lg transition-all duration-500 hover:shadow-2xl ${className}`}
      onClick={() => onClick(game.id)}
      whileHover={{ 
        y: -8, 
        transition: { duration: 0.3, ease: "easeOut" } 
      }}
      whileTap={{ 
        scale: 0.98, 
        transition: { duration: 0.1 } 
      }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* 卡片顶部渐变装饰 */}
      <div className={`h-2 bg-gradient-to-r ${getCategoryGradient(game.category)}`}></div>
      
      {/* 游戏缩略图区域 */}
      <div className="relative h-48 overflow-hidden">
        <motion.div 
          className="w-full h-full bg-cover bg-center"
          style={{ 
            backgroundImage: game.thumbnailUrl.startsWith('http') 
              ? `url(${game.thumbnailUrl})` 
              : `url(/assets/${game.thumbnailUrl})` 
          }}
          whileHover={{ 
            scale: 1.15, 
            transition: { duration: 0.8 } 
          }}
        />
        {/* 高级渐变叠加层 */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-90" />
        
        {/* 游戏信息覆盖层 */}
        <div className="absolute bottom-0 left-0 right-0 p-4 pb-5">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            {/* 类别标签 */}
            <span className={`inline-block px-3 py-1 bg-gradient-to-r ${getCategoryGradient(game.category)} text-white text-xs font-semibold rounded-full mb-2 shadow-md`}>
              {game.category === 'puzzle' ? '益智解谜' : 
               game.category === 'arcade' ? '街机游戏' : 
               game.category === 'strategy' ? '策略游戏' : '休闲游戏'}
            </span>
            {/* 游戏名称 */}
            <h3 className="text-white text-xl font-bold drop-shadow-lg">{game.name}</h3>
          </motion.div>
        </div>
        
        {/* 悬浮效果：播放图标 */}
        <motion.div 
          className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          whileHover={{ scale: 1.1 }}
        >
          <div className="w-16 h-16 rounded-full bg-white/30 backdrop-blur-sm flex items-center justify-center">
            <div className="w-0 h-0 border-t-8 border-t-transparent border-b-8 border-b-transparent border-l-12 border-l-white ml-1"></div>
          </div>
        </motion.div>
      </div>
      
      {/* 卡片内容区域 */}
      <div className="p-4">
        {/* 游戏描述 */}
        <p className="text-gray-600 dark:text-gray-300 text-sm line-clamp-2 mb-5 leading-relaxed">
          {game.description}
        </p>
        
        {/* 开始游戏按钮 */}
        <motion.button 
          className={`w-full py-2.5 px-4 rounded-lg font-medium text-white relative overflow-hidden transition-all duration-500`}
          style={{ 
            background: `linear-gradient(90deg, var(--color-primary), #818cf8)`
          }}
          onClick={(e) => {
            e.stopPropagation();
            onClick(game.id);
          }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          {/* 按钮渐变光效 */}
          <motion.div 
            className="absolute inset-0 bg-white/20" 
            style={{ x: '-100%', skewX: '-20deg' }}
            animate={{ x: '100%' }}
            transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
          />
          <span className="relative z-10">开始游戏</span>
        </motion.button>
      </div>
      
      {/* 卡片底部装饰线 */}
      <div className={`h-1 bg-gradient-to-r ${getCategoryGradient(game.category)}`}></div>
    </motion.div>
  );
};

export default GameCard;