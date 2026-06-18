/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Level, UserProgress } from '../types';
import { Play, Lock, Award, Eye, Flame, ShieldAlert, Sparkles } from 'lucide-react';
import { NeonKnotsLogo } from './NeonKnotsLogo';

interface LevelSelectorProps {
  levels: Level[];
  progress: UserProgress[];
  onSelectLevel: (levelId: number) => void;
  onCheatUnlock: () => void;
  onClearProgress: () => void;
}

export const LevelSelector: React.FC<LevelSelectorProps> = ({
  levels,
  progress,
  onSelectLevel,
  onCheatUnlock,
  onClearProgress,
}) => {
  const [filterDifficulty, setFilterDifficulty] = useState<string>('ALL');

  // Map progress values for quick lookup
  const getProgress = (id: number): UserProgress | undefined => {
    return progress.find(p => p.levelId === id);
  };

  const filteredLevels = levels.filter(lvl => {
    if (filterDifficulty === 'ALL') return true;
    return lvl.difficulty.toUpperCase() === filterDifficulty.toUpperCase();
  });

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'Easy':
        return 'text-cyan-400 border-cyan-500/30 bg-cyan-950/20';
      case 'Medium':
        return 'text-amber-400 border-amber-500/30 bg-amber-950/20';
      case 'Hard':
        return 'text-fuchsia-400 border-fuchsia-500/30 bg-fuchsia-950/20';
      case 'Specialist':
        return 'text-red-400 border-red-500/30 bg-red-950/20';
      default:
        return 'text-slate-400 border-slate-500/30 bg-slate-950/20';
    }
  };

  const getDifficultyGlow = (diff: string) => {
    switch (diff) {
      case 'Easy': return 'shadow-[0_0_15px_rgba(34,211,238,0.15)]';
      case 'Medium': return 'shadow-[0_0_15px_rgba(245,158,11,0.15)]';
      case 'Hard': return 'shadow-[0_0_15px_rgba(217,70,239,0.15)]';
      case 'Specialist': return 'shadow-[0_0_15px_rgba(239,68,68,0.15)]';
      default: return '';
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 md:py-10">
      
      {/* Brand Hero Screen Logo */}
      <div className="flex flex-col items-center justify-center mb-10 text-center animate-fade-in">
        <NeonKnotsLogo size={230} withText={true} />
        
        <div className="mt-8 inline-flex items-center gap-2 px-4 py-1.5 bg-[#0a0a0c] border border-[#1a1a1e] rounded-full text-xs text-slate-400 font-mono shadow-[0_0_15px_rgba(0,243,255,0.04)]">
          <Sparkles size={12} className="text-[#00f3ff] animate-pulse" />
          <span>CAMPAIGN NEURAL PATHWAYS ACTIVATED</span>
        </div>
        
        <p className="text-xs font-mono text-slate-500 max-w-md mx-auto mt-3">
          Untangle planar cybernetworks to decrypt quantum transmission pathways
        </p>
      </div>

      {/* Filter and Developer utility bar */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-[#0a0a0c] border border-[#1a1a1e] px-6 py-4 rounded-2xl mb-6 shadow-md">
        
        {/* Difficulty Filter */}
        <div className="flex items-center gap-1.5 p-1 bg-[#050505] border border-[#1a1a1e] rounded-lg">
          {['ALL', 'EASY', 'MEDIUM', 'HARD', 'SPECIALIST'].map(diff => (
            <button
              id={`filter-${diff}`}
              key={diff}
              onClick={() => setFilterDifficulty(diff)}
              className={`px-3 py-1.5 rounded-md text-xs font-mono transition-all duration-150 ${
                (filterDifficulty === diff)
                  ? 'bg-[#1a1a1e] text-[#00f3ff] shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/30'
              }`}
            >
              {diff}
            </button>
          ))}
        </div>

        {/* Developer Admin Actions */}
        <div className="flex items-center gap-3">
          <button
            id="cheat-unlock-btn"
            onClick={onCheatUnlock}
            className="px-3 py-1.5 text-xs font-mono font-bold text-amber-300 hover:text-amber-200 border border-amber-500/30 bg-amber-950/10 hover:bg-amber-950/30 rounded-lg transition-colors flex items-center gap-1"
            title="Unlock all levels immediately to allow checking the grid layout structures"
          >
            <Lock size={12} className="animate-pulse text-amber-400" />
            <span>DEBUG: UNLOCK ALL</span>
          </button>
          <button
            id="reset-progress-btn"
            onClick={onClearProgress}
            className="px-3 py-1.5 text-xs font-mono text-slate-400 hover:text-rose-400 border border-[#1a1a1e] hover:border-rose-950 rounded-lg transition-colors"
          >
            RESET PROGRESS
          </button>
        </div>
      </div>

      {/* Grid of levels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredLevels.map((level, index) => {
          const prog = getProgress(level.id);
          
          // A level is locked if:
          // It's index > 0 AND the previous level has not been completed AND progress doesn't show it as unlocked
          const prevLvlCompleted = level.id === 1 || getProgress(level.id - 1)?.completed;
          const isLocked = !prevLvlCompleted && !prog?.completed;

          const diffColor = getDifficultyColor(level.difficulty);
          const glowClass = getDifficultyGlow(level.difficulty);

          return (
            <div
              id={`level-card-${level.id}`}
              key={level.id}
              className={`relative group bg-[#0a0a0c] border rounded-[28px] p-5 overflow-hidden transition-all duration-200 ${
                isLocked 
                  ? 'border-[#1a1a1e] opacity-50' 
                  : 'border-[#1a1a1e] hover:border-slate-800 hover:scale-[1.02]'
              } ${glowClass}`}
            >
              
              {/* Diff decoration tags */}
              <div className="flex justify-between items-start mb-4">
                <span className={`text-[10px] font-bold font-mono px-2.5 py-0.5 rounded-full border ${diffColor}`}>
                  {level.difficulty.toUpperCase()}
                </span>
                {prog?.completed && (
                  <span className="flex items-center gap-0.5 text-[10px] font-mono text-[#39ff14] font-bold bg-[#39ff14]/10 border border-[#39ff14]/30 px-2 py-0.5 rounded-full animate-pulse">
                    <Award size={10} />
                    COMPLETED
                  </span>
                )}
              </div>

              {/* Title & Info */}
              <div className="mb-4">
                <h3 className="text-lg font-bold text-slate-100 group-hover:text-[#00f3ff] transition-colors uppercase font-sans tracking-wide">
                  {level.id}. {level.name}
                </h3>
                <p className="text-xs text-slate-450 line-clamp-2 h-8 mt-1">
                  {level.description}
                </p>
              </div>

              {/* Level Graph Metric (Stats) */}
              <div className="flex justify-between items-center bg-[#050505] px-3 py-2 rounded-xl border border-[#1a1a1e] text-[11px] font-mono text-slate-400 mb-5">
                <div>
                  <span className="text-slate-500">PINS / CABLES: </span>
                  <span className="text-slate-200">{level.pins.length} / {level.ropes.length}</span>
                </div>
                <div>
                  <span className="text-slate-500">PAR: </span>
                  <span className="text-slate-200 font-bold">{level.parMoves} moves</span>
                </div>
              </div>

              {/* Highscore HUD */}
              {prog?.completed && (
                <div className="border-t border-[#1a1a1e] pt-3 flex justify-between items-center text-[10px] font-mono text-slate-500 mb-4">
                  <div>
                    <span>BEST MOVES: </span>
                    <span className="text-[#00f3ff] font-bold">{prog.bestMoves}</span>
                  </div>
                  <div>
                    <span>BEST TIME: </span>
                    <span className="text-amber-400 font-bold">{prog.bestTime}s</span>
                  </div>
                </div>
              )}

              {/* Access Button */}
              {isLocked ? (
                <div className="w-full py-2.5 bg-[#050505] text-slate-600 rounded-xl text-xs font-mono font-bold border border-[#1a1a1e] flex items-center justify-center gap-1.5">
                  <Lock size={12} />
                  <span>SECURED PATH</span>
                </div>
              ) : (
                <button
                  id={`play-level-btn-${level.id}`}
                  onClick={() => onSelectLevel(level.id)}
                  className="w-full py-2.5 bg-[#1a1a1e] text-[#00f3ff] hover:text-white rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-1.5 border border-[#00f3ff]/30 shadow-[0_0_12px_rgba(0,243,255,0.1)] group-hover:shadow-[0_0_20px_rgba(0,243,255,0.25)] transition-all duration-150 cursor-pointer"
                >
                  <Play size={12} fill="currentColor" />
                  <span>DECRYPT KNOT</span>
                </button>
              )}

              {/* Decorative side accent glow block */}
              <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-[#00f3ff]/5 to-transparent rounded-full filter blur-xl pointer-events-none" />
            </div>
          );
        })}
      </div>
    </div>
  );
};
