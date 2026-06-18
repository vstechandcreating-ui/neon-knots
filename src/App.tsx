/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { getCampaignLevels, generateProceduralLevel, scrambleLevel } from './levels';
import { NeonGrid } from './components/NeonGrid';
import { LevelSelector } from './components/LevelSelector';
import { LevelEditor } from './components/LevelEditor';
import { TutorialModal } from './components/TutorialModal';
import { GameHUD } from './components/GameHUD';
import { NeonKnotsLogo } from './components/NeonKnotsLogo';
import { neonAudio } from './audio';
import { Level, UserProgress } from './types';
import { Play, Award, RotateCcw, Shuffle, Layers, HelpCircle, Trophy, Sparkles, Check, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  // Navigation Router state: 'MAIN_SELECT' | 'PLAYING_CAMPAIGN' | 'PLAYING_ENDLESS' | 'SANDBOX'
  const [currentView, setCurrentView] = useState<'MAIN_SELECT' | 'PLAYING_CAMPAIGN' | 'PLAYING_ENDLESS' | 'SANDBOX'>('MAIN_SELECT');

  // Loaded levels cache
  const [campaignLevels, setCampaignLevels] = useState<Level[]>([]);
  const [activeLevel, setActiveLevel] = useState<Level | null>(null);

  // Active level game status
  const [movesCount, setMovesCount] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [isLevelSolved, setIsLevelSolved] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);

  // Procedural Endless setup
  const [endlessDifficulty, setEndlessDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');

  // Global Lock status & highscores persistent state
  const [userProgress, setUserProgress] = useState<UserProgress[]>([]);

  // Modals overlays
  const [isTutorialOpen, setIsTutorialOpen] = useState<boolean>(false);

  // Game timer tracking refs
  const timerIntervalRef = useRef<number | null>(null);

  // Initialize and load persistent saves on start
  useEffect(() => {
    // 1. Fetch handcrafted levels
    const prepLvl = getCampaignLevels();
    setCampaignLevels(prepLvl);

    // 2. Load LocalStorage user progress
    try {
      const saved = localStorage.getItem('neon_knots_progress_v2');
      if (saved) {
        setUserProgress(JSON.parse(saved));
      } else {
        // First introduction: show tutorial modal
        setIsTutorialOpen(true);
        setUserProgress([{ levelId: 1, completed: false, bestMoves: 999, bestTime: 9999 }]);
      }
    } catch (_) {
      // safe fallback
    }
  }, []);

  // Timer runner for measuring play seconds
  useEffect(() => {
    if (activeLevel && !isLevelSolved && (currentView === 'PLAYING_CAMPAIGN' || currentView === 'PLAYING_ENDLESS')) {
      timerIntervalRef.current = window.setInterval(() => {
        setElapsedSeconds(prev => prev + 1);
      }, 1000);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, [activeLevel, isLevelSolved, currentView]);

  const handleSelectLevel = (levelId: number) => {
    const targetLvl = campaignLevels.find(l => l.id === levelId);
    if (targetLvl) {
      // Re-scramble each time they start so every attempt is fresh
      const scrambled = scrambleLevel(targetLvl);
      setActiveLevel(scrambled);
      setMovesCount(0);
      setElapsedSeconds(0);
      setIsLevelSolved(false);
      setShowVictoryModal(false);
      setCurrentView('PLAYING_CAMPAIGN');
      neonAudio.playClick();
    }
  };

  const handleStartEndless = () => {
    const randomLvlId = Math.floor(Math.random() * 1000) + 13;
    const endlessLvl = generateProceduralLevel(randomLvlId, endlessDifficulty);
    setActiveLevel(endlessLvl);
    setMovesCount(0);
    setElapsedSeconds(0);
    setIsLevelSolved(false);
    setShowVictoryModal(false);
    setCurrentView('PLAYING_ENDLESS');
    neonAudio.playClick();
  };

  const handlePinsUpdate = (newPins: Level['pins'], finalSolved: boolean) => {
    if (!activeLevel) return;
    
    // Update activeLevel coordinates
    setActiveLevel(prev => prev ? { ...prev, scrambledPins: newPins } : null);

    if (finalSolved) {
      setIsLevelSolved(true);
      setShowVictoryModal(true);
      neonAudio.playLevelComplete();

      // If playing campaign, submit the achievement in local progress
      if (currentView === 'PLAYING_CAMPAIGN') {
        const nextProgress = [...userProgress];
        const existingIdx = nextProgress.findIndex(p => p.levelId === activeLevel.id);
        
        const currentRecord = existingIdx >= 0 ? nextProgress[existingIdx] : null;
        const newBestMoves = currentRecord 
          ? Math.min(currentRecord.bestMoves, movesCount + 1) // +1 for the last move registering now
          : movesCount + 1;
        const newBestTime = currentRecord
          ? Math.min(currentRecord.bestTime, elapsedSeconds)
          : elapsedSeconds;

        const record: UserProgress = {
          levelId: activeLevel.id,
          completed: true,
          bestMoves: newBestMoves,
          bestTime: newBestTime
        };

        if (existingIdx >= 0) {
          nextProgress[existingIdx] = record;
        } else {
          nextProgress.push(record);
        }

        // Also pre-unlock the immediate next level if it isn't unlocked
        const nextId = activeLevel.id + 1;
        if (!nextProgress.some(p => p.levelId === nextId)) {
          nextProgress.push({
            levelId: nextId,
            completed: false,
            bestMoves: 999,
            bestTime: 9999
          });
        }

        setUserProgress(nextProgress);
        try {
          localStorage.setItem('neon_knots_progress_v2', JSON.stringify(nextProgress));
        } catch (_) {}
      }
    }
  };

  const handleRestartLevel = () => {
    if (activeLevel) {
      const refreshed = scrambleLevel(activeLevel);
      setActiveLevel(refreshed);
      setMovesCount(0);
      setElapsedSeconds(0);
      setIsLevelSolved(false);
      setShowVictoryModal(false);
      neonAudio.playSnap();
    }
  };

  const handleCheatUnlockAll = () => {
    // Reveal locks on all 12 campaign stages
    neonAudio.playResolved();
    const cheatProgress: UserProgress[] = Array.from({ length: 12 }).map((_, idx) => ({
      levelId: idx + 1,
      completed: true,
      bestMoves: Math.round(9 + (idx * 1.5)),
      bestTime: Math.round(15 + (idx * 5))
    }));
    // Unlock level 13 just in case
    cheatProgress.push({ levelId: 13, completed: false, bestMoves: 999, bestTime: 9999 });

    setUserProgress(cheatProgress);
    try {
      localStorage.setItem('neon_knots_progress_v2', JSON.stringify(cheatProgress));
    } catch (_) {}
  };

  const handleClearProgress = () => {
    neonAudio.playTangled();
    setUserProgress([{ levelId: 1, completed: false, bestMoves: 999, bestTime: 9999 }]);
    try {
      localStorage.removeItem('neon_knots_progress_v2');
    } catch (_) {}
  };

  const handleNextLevel = () => {
    setShowVictoryModal(false);
    if (currentView === 'PLAYING_CAMPAIGN' && activeLevel) {
      const nextId = activeLevel.id + 1;
      const findNext = campaignLevels.find(l => l.id === nextId);
      if (findNext) {
        handleSelectLevel(nextId);
      } else {
        // Finished last campaign level
        setCurrentView('MAIN_SELECT');
        neonAudio.playLevelComplete();
      }
    } else if (currentView === 'PLAYING_ENDLESS') {
      // Create another procedural layout
      handleStartEndless();
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#cfd8dc] flex flex-col font-sans relative overflow-x-hidden select-none">
      
      {/* Decorative Aurora background glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#00f3ff]/5 rounded-full filter blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-[#ff00ff]/5 rounded-full filter blur-[120px] pointer-events-none" />

      {/* Primary Header/Nav Navigation */}
      <header className="border-b border-[#1a1a1e] bg-[#0a0a0c]/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex items-center justify-between">
          
          {/* Logo brand */}
          <button
            onClick={() => setCurrentView('MAIN_SELECT')}
            className="flex items-center gap-3 active:opacity-80 transition-opacity"
          >
            <NeonKnotsLogo size={34} />
            <div className="text-left font-mono">
              <span className="text-sm font-black text-white tracking-widest block uppercase">NEON KNOTS</span>
              <span className="text-[9px] font-bold text-[#39ff14] tracking-wider uppercase block">SOLVER MATRIX LEVEL HUD</span>
            </div>
          </button>

          {/* Nav Mode list */}
          <nav className="flex items-center gap-1.5 p-1 bg-[#050505] border border-[#1a1a1e] rounded-xl text-xs font-mono">
            <button
              id="nav-campaign-btn"
              onClick={() => {
                setCurrentView('MAIN_SELECT');
                neonAudio.playClick();
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                (currentView === 'MAIN_SELECT' || currentView === 'PLAYING_CAMPAIGN')
                  ? 'bg-[#1a1a1e] text-[#00f3ff] border border-white/5 font-bold shadow-[0_0_10px_rgba(0,243,255,0.15)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Campaign
            </button>
            <button
              id="nav-endless-btn"
              onClick={() => {
                setCurrentView('PLAYING_ENDLESS');
                // Trigger an initial automatic endless level if we weren't loaded
                const randomLvlId = Math.floor(Math.random() * 1000) + 13;
                const endlessLvl = generateProceduralLevel(randomLvlId, endlessDifficulty);
                setActiveLevel(endlessLvl);
                setMovesCount(0);
                setElapsedSeconds(0);
                setIsLevelSolved(false);
                setShowVictoryModal(false);
                neonAudio.playClick();
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                currentView === 'PLAYING_ENDLESS'
                  ? 'bg-[#1a1a1e] text-[#00f3ff] border border-white/5 font-bold shadow-[0_0_10px_rgba(0,243,255,0.15)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Endless
            </button>
            <button
              id="nav-sandbox-btn"
              onClick={() => {
                setCurrentView('SANDBOX');
                neonAudio.playClick();
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                currentView === 'SANDBOX'
                  ? 'bg-[#1a1a1e] text-[#00f3ff] border border-white/5 font-bold shadow-[0_0_10px_rgba(0,243,255,0.15)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sandbox Studio
            </button>
          </nav>

          {/* Quick HUD indicator */}
          <button
            id="global-help-header-btn"
            onClick={() => {
              setIsTutorialOpen(true);
              neonAudio.playClick();
            }}
            className="p-2 border border-[#1a1a1e] bg-[#0c0c14] text-slate-400 hover:text-white rounded-xl transition-all hover:bg-[#1a1a1e]/40 hidden md:block"
            title="Show Guide"
          >
            <HelpCircle size={15} />
          </button>

        </div>
      </header>

      {/* Secondary Dynamic Router Content View */}
      <main className="flex-1 w-full flex flex-col relative z-10">
        
        {/* VIEW 1: CAMPAIGN LEVEL SELECTOR */}
        {currentView === 'MAIN_SELECT' && (
          <div className="animate-fade-in py-4">
            <LevelSelector
              levels={campaignLevels}
              progress={userProgress}
              onSelectLevel={handleSelectLevel}
              onCheatUnlock={handleCheatUnlockAll}
              onClearProgress={handleClearProgress}
            />

            {/* Quick overview Endless card */}
            <div className="max-w-4xl mx-auto px-4 mt-4 mb-12">
              <div className="bg-[#0a0a0c] border border-[#1a1a1e] p-6 md:p-8 rounded-3xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 shadow-[0_0_20px_rgba(0,243,255,0.05)]">
                <div className="text-center md:text-left relative z-10 max-w-md">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-cyan-950/20 border border-[#00f3ff]/20 text-[#00f3ff] rounded-full text-[10px] font-mono font-bold tracking-wider uppercase mb-3">
                    <Shuffle size={10} />
                    <span>NEURAL ALGORITHM INSTALLED</span>
                  </div>
                  <h3 className="text-xl font-bold text-white uppercase tracking-tight">
                    Endless Cluster Generator
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 lines-clamp-2 leading-relaxed">
                    Test your geometric untangling wits against custom, infinite mathematically solvable procedural planar layouts.
                  </p>

                  {/* Difficulty selector widget */}
                  <div className="flex gap-2 items-center mt-4">
                    <span className="text-[10px] font-mono text-slate-500">DIFFICULTY:</span>
                    {['Easy', 'Medium', 'Hard'].map(diff => (
                      <button
                        id={`endless-set-${diff}`}
                        key={diff}
                        onClick={() => {
                          setEndlessDifficulty(diff as any);
                          neonAudio.playClick();
                        }}
                        className={`px-3 py-1 text-[10px] font-mono rounded-lg border transition-all ${
                          endlessDifficulty === diff
                            ? 'bg-cyan-500/10 border-cyan-400 text-cyan-400 font-bold'
                            : 'bg-[#050505]/80 border-[#1a1a1e] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {diff.toUpperCase()}
                      </button>
                    ))}
                  </div>

                </div>

                <div className="relative z-10 shrink-0 w-full md:w-auto">
                  <button
                    id="start-endless-home-btn"
                    onClick={handleStartEndless}
                    className="w-full md:w-auto px-6 py-3.5 bg-[#00f3ff] text-black font-mono font-black rounded-2xl text-xs uppercase flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] shadow-[0_0_20px_rgba(0,243,255,0.4)] transition-all cursor-pointer"
                  >
                    <Play size={13} fill="black" />
                    <span>LAUNCH CASUAL MATRIX</span>
                  </button>
                </div>
                
                {/* Visual grid decor inside card info */}
                <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[linear-gradient(to_right,transparent_20%,#0a0a0c_100%)] opacity-30 pointer-events-none" />
              </div>
            </div>

          </div>
        )}

        {/* VIEW 2: ACTIVE GAME PLAY (CAMPAIGN OR ENDLESS) */}
        {(currentView === 'PLAYING_CAMPAIGN' || currentView === 'PLAYING_ENDLESS') && activeLevel && (
          <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-6 md:py-10 flex flex-col justify-center items-center">
            
            <GameHUD
              levelNumber={activeLevel.id}
              levelName={activeLevel.name}
              difficulty={activeLevel.difficulty}
              parMoves={activeLevel.parMoves}
              moves={movesCount}
              elapsedTime={elapsedSeconds}
              isSolved={isLevelSolved}
              onBack={() => {
                setCurrentView('MAIN_SELECT');
                neonAudio.playClick();
              }}
              onRestart={handleRestartLevel}
              onHelp={() => {
                setIsTutorialOpen(true);
                neonAudio.playClick();
              }}
              isEndlessPlay={currentView === 'PLAYING_ENDLESS'}
            />

            <NeonGrid
              pins={activeLevel.scrambledPins}
              ropes={activeLevel.ropes}
              isSolved={isLevelSolved}
              onPinsUpdate={handlePinsUpdate}
              incrementMove={() => setMovesCount(prev => prev + 1)}
            />

          </div>
        )}

        {/* VIEW 3: LEVEL SANDBOX STUDIO */}
        {currentView === 'SANDBOX' && (
          <div className="animate-fade-in flex-1">
            <LevelEditor />
          </div>
        )}

      </main>

      {/* OVERLAY A: DYNAMIC VICTORY SUCCESS SCREEN MODAL */}
      <AnimatePresence>
        {showVictoryModal && activeLevel && (
          <motion.div
            id="victory-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 30 }}
              className="w-full max-w-md bg-[#0a0a0c] border border-[#39ff14]/30 rounded-[32px] p-6 md:p-8 text-center shadow-[0_0_80px_rgba(57,255,20,0.25)] relative overflow-hidden"
            >
              {/* Confetti decoration */}
              <div className="absolute top-[-10%] left-[-10%] w-[120%] h-[120%] bg-[radial-gradient(ellipse_at_center,rgba(57,255,20,0.08)_0%,transparent_70%)] pointer-events-none" />

              {/* Glowing ring icon */}
              <div className="inline-flex p-4 bg-[#39ff14]/10 border border-[#39ff14]/30 text-[#39ff14] rounded-full mb-5 shadow-[0_0_30px_rgba(57,255,20,0.35)]">
                <Trophy size={40} className="animate-bounce" />
              </div>

              <h2 className="text-2xl md:text-3xl font-black text-white uppercase tracking-wider">
                DECRYPT COMPLETE
              </h2>
              <p className="text-xs font-mono text-[#39ff14] mt-1 uppercase font-black tracking-widest">
                Network Tangling Resolved Successfully!
              </p>

              {/* Solved stats details */}
              <div className="my-6 bg-[#050505] border border-[#1a1a1e] rounded-2xl p-4 grid grid-cols-2 gap-4 text-xs font-mono">
                <div className="border-r border-[#1a1a1e] pr-2">
                  <span className="text-slate-500 block">TOTAL MOVES</span>
                  <span className="text-lg font-bold text-slate-100">{movesCount}</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">PAR: {activeLevel.parMoves}</span>
                </div>
                <div className="pl-2">
                  <span className="text-slate-500 block">TIME ELAPSED</span>
                  <span className="text-lg font-bold text-slate-100">{elapsedSeconds}s</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">RATING: {movesCount <= activeLevel.parMoves ? '🌟 OMEGA' : '⭐ CLEAR'}</span>
                </div>
              </div>

              {/* Next/Exit layout controls */}
              <div className="flex flex-col gap-2.5">
                <button
                  id="victory-next-btn"
                  onClick={handleNextLevel}
                  className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-lime-500 text-[#020204] font-mono font-extrabold rounded-2xl text-xs uppercase flex items-center justify-center gap-1.5 shadow-[0_5px_20px_rgba(57,255,20,0.3)] hover:brightness-110 transition-all cursor-pointer"
                >
                  <span>NEXT WAVE SECTOR</span>
                  <ChevronRight size={13} strokeWidth={3} />
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    id="victory-replay-btn"
                    onClick={handleRestartLevel}
                    className="py-2.5 bg-slate-900/50 hover:bg-slate-900 border border-slate-800 text-slate-300 text-xs font-mono rounded-xl flex items-center justify-center gap-1 transition-colors"
                  >
                    <RotateCcw size={12} />
                    <span>REPLAY</span>
                  </button>
                  <button
                    id="victory-exit-btn"
                    onClick={() => {
                      setCurrentView('MAIN_SELECT');
                      setShowVictoryModal(false);
                      neonAudio.playClick();
                    }}
                    className="py-2.5 bg-slate-900/50 hover:bg-slate-900 border border-slate-800 text-slate-300 text-xs font-mono rounded-xl transition-colors"
                  >
                    EXIT
                  </button>
                </div>
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* OVERLAY B: HELP GUIDE MODAL */}
      <TutorialModal
        isOpen={isTutorialOpen}
        onClose={() => {
          setIsTutorialOpen(false);
          neonAudio.playClick();
        }}
      />

      {/* Small Ambient footer */}
      <footer className="border-t border-slate-900/40 bg-black/60 py-4 text-center text-[10px] font-mono text-slate-600 mt-auto">
        <p>NEON KNOTS v2.4.0 </p>
      </footer>

    </div>
  );
}
