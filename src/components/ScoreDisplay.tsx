import React, { useEffect } from 'react';
import { motion, useAnimation, easeOut } from 'framer-motion';
import { formatTime } from '../utils/gameUtils';

interface ScoreDisplayProps {
  score: number;
  level?: number;
  lives?: number;
  timeElapsed?: number;
  showLevel?: boolean;
  showLives?: boolean;
  showTime?: boolean;
  prevScore?: number;
}

const ScoreDisplay: React.FC<ScoreDisplayProps> = ({
  score,
  level = 1,
  lives = 3,
  timeElapsed = 0,
  showLevel = true,
  showLives = true,
  showTime = true,
  prevScore = 0
}) => {
  const scoreControls = useAnimation();

  // 当分数增加时，添加动画效果
  useEffect(() => {
    if (score > prevScore) {
      scoreControls.start({
        scale: [1, 1.2, 1],
        transition: { duration: 0.3 }
      });
    }
  }, [score, prevScore, scoreControls]);

  // 格式化显示的生命图标
  const renderLives = () => {
    const hearts = [];
    for (let i = 0; i < lives; i++) {
      hearts.push(
        <motion.div
          key={i}
          className="text-red-500 text-lg"
          initial={{ scale: 1 }}
          animate={{ 
            scale: [1, 1.1, 1],
            color: i === 0 ? ['#ef4444', '#f87171', '#ef4444'] : '#ef4444'
          }}
          transition={{ 
            duration: 0.3, 
            repeat: i === 0 ? Infinity : 0, 
            repeatDelay: 2 
          }}
        >
          ❤️
        </motion.div>
      );
    }
    return hearts;
  };

  // 动画变体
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
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: easeOut
      }
    }
  };

  const iconVariants = {
    hidden: { scale: 0 },
    visible: {
      scale: 1,
      transition: {
        type: "spring" as const,
        stiffness: 200,
        damping: 15
      }
    }
  };

  return (
    <motion.div 
      className="glass-effect rounded-xl p-4 shadow-xl flex items-center justify-between flex-wrap gap-6"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {/* 分数显示 */}
      <motion.div 
        className="flex items-center gap-3"
        variants={itemVariants}
      >
        <motion.div 
          className="bg-gradient-to-br from-yellow-400 to-yellow-600 text-yellow-900 p-3 rounded-2xl shadow-lg"
          whileHover={{ scale: 1.1, rotate: 5 }}
          variants={iconVariants}
        >
          <span className="text-2xl">🏆</span>
        </motion.div>
        <div>
          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wider">得分</p>
          <motion.p 
            className="text-2xl font-bold text-gray-900 dark:text-white"
            animate={scoreControls}
            initial={{ scale: 1 }}
          >
            {score.toLocaleString()}
          </motion.p>
        </div>
      </motion.div>

      {/* 等级显示 */}
      {showLevel && (
        <motion.div 
          className="flex items-center gap-3"
          variants={itemVariants}
        >
          <motion.div 
            className="bg-gradient-to-br from-blue-400 to-blue-600 text-blue-900 p-3 rounded-2xl shadow-lg"
            whileHover={{ scale: 1.1, rotate: -5 }}
            variants={iconVariants}
          >
            <span className="text-2xl">⭐</span>
          </motion.div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wider">等级</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{level}</p>
          </div>
        </motion.div>
      )}

      {/* 生命值显示 */}
      {showLives && (
        <motion.div 
          className="flex items-center gap-3"
          variants={itemVariants}
        >
          <motion.div 
            className="bg-gradient-to-br from-red-400 to-red-600 text-red-900 p-3 rounded-2xl shadow-lg"
            whileHover={{ scale: 1.1, rotate: 5 }}
            variants={iconVariants}
          >
            <span className="text-2xl">❤️</span>
          </motion.div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wider">生命</p>
            <div className="flex gap-1">
              {renderLives()}
            </div>
          </div>
        </motion.div>
      )}

      {/* 时间显示 */}
      {showTime && (
        <motion.div 
          className="flex items-center gap-3 ml-auto"
          variants={itemVariants}
        >
          <motion.div 
            className="bg-gradient-to-br from-green-400 to-green-600 text-green-900 p-3 rounded-2xl shadow-lg"
            whileHover={{ scale: 1.1, rotate: -5 }}
            variants={iconVariants}
          >
            <span className="text-2xl">⏱️</span>
          </motion.div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wider">时间</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatTime(timeElapsed)}</p>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

export default ScoreDisplay;