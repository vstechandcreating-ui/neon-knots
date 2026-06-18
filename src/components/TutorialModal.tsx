/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, HelpCircle, ArrowRight, Check, Award, Sparkles, Orbit } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { neonAudio } from '../audio';
import { NeonKnotsLogo } from './NeonKnotsLogo';

interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TutorialModal: React.FC<TutorialModalProps> = ({ isOpen, onClose }) => {
  const [slide, setSlide] = useState<number>(1);

  if (!isOpen) return null;

  const handleNext = () => {
    neonAudio.playClick();
    if (slide < 3) {
      setSlide(slide + 1);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    neonAudio.playClick();
    if (slide > 1) {
      setSlide(slide - 1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
      
      {/* Outer Modal card */}
      <div className="w-full max-w-lg bg-[#0a0a0c] border border-[#1a1a1e] rounded-[32px] p-6 relative shadow-[0_0_80px_rgba(0,243,255,0.1)] max-h-[90vh] overflow-y-auto">
        
        {/* Close Button top-right */}
        <button
          id="close-tutorial-top-btn"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 border border-[#1a1a1e] bg-[#050505] text-slate-400 hover:text-white rounded-full hover:bg-slate-950 transition-colors"
        >
          <X size={16} />
        </button>

        {/* Content Slides */}
        <div className="py-2">
          <AnimatePresence mode="wait">
            {slide === 1 && (
              <motion.div
                key="slide1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="text-center"
              >
                <div className="flex justify-center mb-5">
                  <NeonKnotsLogo size={120} />
                </div>
                <h3 className="text-xl font-black text-white uppercase tracking-tight">
                  THE GRID & NEURAL PINS
                </h3>
                <p className="text-xs font-mono text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                  The game board consists of a static <span className="text-cyan-400 font-bold">10x10 matrix grid</span>. Large circular nodes represent quantum transmitter pins.
                </p>
                
                {/* Visual simulator figure */}
                <div className="my-6 bg-[#050505] border border-[#1a1a1e] rounded-2xl p-5 flex justify-center items-center gap-6">
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="w-12 h-12 rounded-full border-2 border-cyan-400 bg-cyan-950/20 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.4)]">
                      <div className="w-2.5 h-2.5 rounded-full bg-cyan-200" />
                    </div>
                    <span className="text-[10px] font-mono text-slate-500">Node Pin</span>
                  </div>
                  <div className="text-slate-600 font-mono text-lg font-bold">➔</div>
                  <div className="text-left text-xs font-mono max-w-[180px] text-slate-400 leading-normal">
                    Drag/swipe Pin nodes to move them. They snap seamlessly onto empty grid sockets.
                  </div>
                </div>
              </motion.div>
            )}

            {slide === 2 && (
              <motion.div
                key="slide2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="text-center"
              >
                <div className="inline-flex p-3.5 bg-fuchsia-950/20 border border-fuchsia-500/20 rounded-full text-fuchsia-400 mb-4 animate-pulse">
                  <HelpCircle size={32} />
                </div>
                <h3 className="text-xl font-black text-white uppercase tracking-tight">
                  UNTANGLE THE ROPE CROSSINGS
                </h3>
                <p className="text-xs font-mono text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                  Segments connecting two pins form glowing neon ropes. If cables overlap or cross inside the 2D plane:
                </p>

                {/* Overlap visual diagram */}
                <div className="my-6 bg-[#050505] border border-[#1a1a1e] rounded-2xl p-4 flex justify-around items-center">
                  <div className="flex flex-col items-center gap-1">
                    <div className="w-12 h-1 rounded-sm bg-fuchsia-500 shadow-[0_0_10px_rgba(217,70,239,0.5)]" />
                    <span className="text-[9px] font-mono text-fuchsia-400 mt-1">Crossed (Red Dot)</span>
                  </div>
                  <span className="text-slate-600 font-mono text-lg font-bold">➔</span>
                  <div className="text-left text-xs font-mono max-w-[200px] text-slate-400">
                    Intersecting routes glow <span className="text-fuchsia-400 font-bold">crimson magenta</span> and cast a glowing red impact collision dot at the crossing point.
                  </div>
                </div>
              </motion.div>
            )}

            {slide === 3 && (
              <motion.div
                key="slide3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="text-center"
              >
                <div className="inline-flex p-3.5 bg-emerald-950/20 border border-emerald-500/20 rounded-full text-emerald-400 mb-4 animate-pulse">
                  <Award size={32} />
                </div>
                <h3 className="text-xl font-black text-white uppercase tracking-tight">
                  0 INTERSECTIONS IS THE GOAL
                </h3>
                <p className="text-xs font-mono text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                  Carefully untangle the cables by spacing the connections. Once all crossings are completely resolved:
                </p>

                {/* Success image mock */}
                <div className="my-6 bg-[#050505] border border-[#1a1a1e] rounded-2xl p-4 text-center">
                  <div className="flex gap-4 justify-center items-center mb-1">
                    <div className="w-12 h-1 bg-emerald-400 shadow-[0_0_15px_rgba(57,255,20,0.6)] rounded" />
                    <span className="font-mono text-xs text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-0.5">
                      <Sparkles size={11} className="animate-spin" />
                      GREEN UNTANGLED!
                    </span>
                  </div>
                  <p className="text-[10px] font-mono text-slate-500 mt-2">
                    All cables transform to soothing emerald glow and the system clusters clear.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Step Indicator and Footer Actions */}
        <div className="border-t border-slate-900/80 pt-5 flex justify-between items-center text-xs font-mono">
          
          {/* Slides dots */}
          <div className="flex gap-1.5">
            {[1, 2, 3].map(dot => (
              <div
                key={dot}
                className={`w-2 h-2 rounded-full transition-all ${
                  slide === dot ? 'bg-cyan-400 w-4' : 'bg-slate-800'
                }`}
              />
            ))}
          </div>

          <div className="flex gap-2">
            {slide > 1 && (
              <button
                id="prev-slide-btn"
                onClick={handlePrev}
                className="px-3.5 py-1.5 bg-slate-950 border border-slate-900 text-slate-300 rounded-lg hover:border-slate-800 transition-colors"
              >
                Back
              </button>
            )}
            <button
              id="next-slide-btn"
              onClick={handleNext}
              className="px-4 py-1.5 bg-gradient-to-r from-cyan-600 to-fuchsia-600 text-white rounded-lg hover:from-cyan-500 hover:to-fuchsia-500 flex items-center gap-1 shadow-md transition-all font-bold"
            >
              <span>{slide === 3 ? "BEGIN PLAY" : "Next"}</span>
              <ArrowRight size={12} />
            </button>
          </div>

        </div>

      </div>

    </div>
  );
};
