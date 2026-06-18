/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, RotateCcw, HelpCircle, ArrowLeft, Clock, Zap, Target } from 'lucide-react';
import { neonAudio } from '../audio';

interface GameHUDProps {
  levelNumber: number;
  levelName: string;
  difficulty: "Easy" | "Medium" | "Hard" | "Specialist";
  parMoves: number;
  moves: number;
  elapsedTime: number; // in seconds
  isSolved: boolean;
  onBack: () => void;
  onRestart: () => void;
  onHelp: () => void;
  isEndlessPlay?: boolean;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  levelNumber,
  levelName,
  difficulty,
  parMoves,
  moves,
  elapsedTime,
  isSolved,
  onBack,
  onRestart,
  onHelp,
  isEndlessPlay = false,
}) => {
  const [isMuted, setIsMuted] = useState<boolean>(neonAudio.getMutedState());

  const handleToggleVolume = () => {
    const nextMuted = neonAudio.toggleMute();
    setIsMuted(nextMuted);
    
    // Play test click if unmuting
    if (!nextMuted) {
      setTimeout(() => neonAudio.playClick(), 50);
    }
  };

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'Easy': return 'text-cyan-400 bg-cyan-950/20 border-cyan-500/20';
      case 'Medium': return 'text-amber-400 bg-amber-950/20 border-amber-500/20';
      case 'Hard': return 'text-fuchsia-400 bg-fuchsia-950/20 border-fuchsia-500/20';
      case 'Specialist': return 'text-red-400 bg-red-950/20 border-red-500/20';
      default: return 'text-slate-400 bg-slate-950/20 border-slate-500/20';
    }
  };

  const formatTime = (secs: number): string => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="w-full max-w-lg mx-auto bg-[#0a0a0c] border border-[#1a1a1e] rounded-[32px] p-5 mb-5 shadow-2xl relative z-20">
      
      {/* Top Controls Row */}
      <div className="flex items-center justify-between gap-4 mb-4">
        
        {/* Back Arrow */}
        <button
          id="hud-back-btn"
          onClick={onBack}
          className="flex items-center gap-1.5 px-3 py-1.5 border border-[#1a1a1e] bg-[#050505]/80 text-slate-400 hover:text-white hover:border-slate-700 rounded-xl font-mono text-xs transition-all duration-150"
        >
          <ArrowLeft size={13} />
          <span>EXIT</span>
        </button>

        {/* Level Identity Title & Tag */}
        <div className="text-center flex-1">
          <div className="inline-flex items-center gap-1 bg-[#050505] border border-[#1a1a1e] px-2.5 py-0.5 rounded-full mb-1">
            <span className={`text-[10px] font-mono font-black ${getDifficultyColor(difficulty)}`}>
              {difficulty.toUpperCase()}
            </span>
          </div>
          <h1 id="active-level-heading" className="text-sm font-black text-slate-100 tracking-wide uppercase line-clamp-1">
            {isEndlessPlay ? "ENDLESS" : `KNOT #${levelNumber}`}: {levelName}
          </h1>
        </div>

        {/* Utility volume icon button */}
        <div className="flex gap-2">
          <button
            id="hud-help-btn"
            onClick={onHelp}
            className="p-2 border border-[#1a1a1e] bg-[#0c0c14] text-slate-400 hover:text-white rounded-xl hover:border-slate-700 transition-colors"
            title="Read puzzle tutorial"
          >
            <HelpCircle size={14} />
          </button>
          <button
            id="hud-mute-btn"
            onClick={handleToggleVolume}
            className="p-2 border border-[#1a1a1e] bg-[#0c0c14] text-slate-400 hover:text-white rounded-xl hover:border-slate-700 transition-colors"
            title={isMuted ? "Unmute sounds" : "Mute sounds"}
          >
            {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
        </div>

      </div>

      {/* Grid of crucial Gameplay metrics */}
      <div className="grid grid-cols-3 gap-3">
        
        {/* Moves metric */}
        <div className="bg-[#050505] border border-[#1a1a1e] rounded-2xl p-3 flex flex-col items-center justify-center text-center">
          <div className="flex items-center gap-1 text-slate-500 mb-1">
            <Zap size={10} className="text-amber-400" />
            <span className="text-[9px] font-mono font-bold uppercase tracking-wider">MOVES</span>
          </div>
          <span className="text-base font-bold font-mono text-slate-250">
            {moves} <span className="text-xs text-slate-600">/ {isEndlessPlay ? "-" : parMoves}</span>
          </span>
        </div>

        {/* Timer metric */}
        <div className="bg-[#050505] border border-[#1a1a1e] rounded-2xl p-3 flex flex-col items-center justify-center text-center">
          <div className="flex items-center gap-1 text-slate-500 mb-1">
            <Clock size={10} className="text-[#00f3ff]" />
            <span className="text-[9px] font-mono font-bold uppercase tracking-wider">DURATION</span>
          </div>
          <span className="text-base font-bold font-mono text-slate-250">
            {formatTime(elapsedTime)}
          </span>
        </div>

        {/* Level reset/reload action button */}
        <button
          id="hud-restart-btn"
          onClick={onRestart}
          className="bg-[#050505] border border-[#1a1a1e] hover:border-slate-700 active:bg-[#0c0c10] transition-all rounded-2xl p-3 flex flex-col items-center justify-center text-center group cursor-pointer"
          title="Re-scramble current node geometry"
        >
          <div className="p-1 border border-[#1a1a1e] bg-[#0a0a0c] text-slate-400 group-hover:text-[#00f3ff] group-hover:scale-110 transition-all rounded-lg mb-1.5">
            <RotateCcw size={11} className="group-hover:rotate-45 transition-transform" />
          </div>
          <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-wider">RE-SCRAMBLE</span>
        </button>

      </div>

    </div>
  );
};
