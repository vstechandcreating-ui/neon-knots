/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Pin, Rope, Intersection, Point } from '../types';
import { checkIntersection, getIntersectionPoint, getGridPositions, scrambleLevel } from '../levels';
import { Plus, Link, Move, Trash2, Code, Copy, Check, Play, RefreshCw, Layers, Clock, Zap, AlertTriangle, ShieldCheck, ArrowLeft, Trophy, HelpCircle } from 'lucide-react';
import { neonAudio } from '../audio';
import { NeonGrid } from './NeonGrid';

export const LevelEditor: React.FC = () => {
  const [pins, setPins] = useState<Pin[]>([]);
  const [ropes, setRopes] = useState<Rope[]>([]);

  // Playtesting states
  const [isPlayTesting, setIsPlayTesting] = useState<boolean>(false);
  const [playPins, setPlayPins] = useState<Pin[]>([]);
  const [playMoves, setPlayMoves] = useState<number>(0);
  const [playSeconds, setPlaySeconds] = useState<number>(0);
  const [isPlaySolved, setIsPlaySolved] = useState<boolean>(false);
  
  // Timer runner for sandbox play mode
  useEffect(() => {
    let interval: any = null;
    if (isPlayTesting && !isPlaySolved) {
      interval = setInterval(() => {
        setPlaySeconds(prev => prev + 1);
      }, 1000);
    } else {
      if (interval) {
        clearInterval(interval);
      }
    }
    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isPlayTesting, isPlaySolved]);

  const formatTimer = (totalSeconds: number): string => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startPlayTest = () => {
    if (pins.length < 3 || ropes.length < 2) return;
    
    // Scramble pins to setup playtest
    const fakeLvl = {
      id: 999,
      name: "Custom Knot",
      description: "Custom designed sandbox knot",
      difficulty: "Medium" as const,
      parMoves: pins.length + 3,
      pins,
      ropes,
    };
    
    const scrambled = scrambleLevel(fakeLvl);
    setPlayPins(scrambled.scrambledPins);
    setPlayMoves(0);
    setPlaySeconds(0);
    setIsPlaySolved(false);
    setIsPlayTesting(true);
    
    neonAudio.playResolved();
  };

  const stopPlayTest = () => {
    setIsPlayTesting(false);
    setIsPlaySolved(false);
    neonAudio.playClick();
  };

  const restartPlayTest = () => {
    const fakeLvl = {
      id: 999,
      name: "Custom Knot",
      description: "Custom designed sandbox knot",
      difficulty: "Medium" as const,
      parMoves: pins.length + 3,
      pins,
      ropes,
    };
    const scrambled = scrambleLevel(fakeLvl);
    setPlayPins(scrambled.scrambledPins);
    setPlayMoves(0);
    setPlaySeconds(0);
    setIsPlaySolved(false);
    neonAudio.playResolved();
  };

  const handlePlayPinsUpdate = (newPins: Pin[], finalSolved: boolean) => {
    setPlayPins(newPins);
    if (finalSolved) {
      setIsPlaySolved(true);
      neonAudio.playLevelComplete();
    }
  };

  const countPinsIntersections = (pinsToTest: Pin[]): number => {
    let count = 0;
    const len = ropes.length;
    for (let i = 0; i < len; i++) {
      for (let j = i + 1; j < len; j++) {
        const r1 = ropes[i];
        const r2 = ropes[j];

        if (
          r1.fromPinId === r2.fromPinId ||
          r1.fromPinId === r2.toPinId ||
          r1.toPinId === r2.fromPinId ||
          r1.toPinId === r2.toPinId
        ) {
          continue;
        }

        const p1 = pinsToTest.find(p => p.id === r1.fromPinId);
        const p2 = pinsToTest.find(p => p.id === r1.toPinId);
        const p3 = pinsToTest.find(p => p.id === r2.fromPinId);
        const p4 = pinsToTest.find(p => p.id === r2.toPinId);

        if (!p1 || !p2 || !p3 || !p4) continue;

        if (checkIntersection(p1, p2, p3, p4)) {
          count++;
        }
      }
    }
    return count;
  };
  
  // Editor Tool Mode: 'SELECT_MOVE' | 'ADD_PIN' | 'CONNECT_ROPE' | 'DELETE'
  const [toolMode, setToolMode] = useState<'SELECT_MOVE' | 'ADD_PIN' | 'CONNECT_ROPE' | 'DELETE'>('ADD_PIN');
  
  // Connect ropes helper
  const [selectedPinForRope, setSelectedPinForRope] = useState<string | null>(null);

  // Dragging pin in Editor Mode
  const [editorDraggingPinId, setEditorDraggingPinId] = useState<string | null>(null);

  const [copiedNotification, setCopiedNotification] = useState<boolean>(false);
  const editorContainerRef = useRef<SVGSVGElement | null>(null);

  // Label supply for generating sequential unique IDs: A, B, C, D...
  const alphaLabels = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

  const getNextPinId = (): string => {
    // Collect next unused character
    for (let i = 0; i < alphaLabels.length; i++) {
      const char = alphaLabels[i];
      if (!pins.some(p => p.id === char)) {
        return char;
      }
    }
    return `P${pins.length + 1}`;
  };

  // Convert click coordinates to 10x10 grid indices
  const getGridCoordsFromEvent = (e: React.MouseEvent<SVGSVGElement>): Point => {
    if (!editorContainerRef.current) return { x: 0, y: 0 };
    const rect = editorContainerRef.current.getBoundingClientRect();
    
    // Scale click space (100 to 900 in SVG coordinates)
    const padding = 100;
    const size = 800;

    const clickSvgX = ((e.clientX - rect.left) / rect.width) * 1000;
    const clickSvgY = ((e.clientY - rect.top) / rect.height) * 1000;

    const gx = (clickSvgX - padding) / (size / 9);
    const gy = (clickSvgY - padding) / (size / 9);

    return {
      x: Math.max(0, Math.min(9, Math.round(gx))),
      y: Math.max(0, Math.min(9, Math.round(gy))),
    };
  };

  // Canvas interaction
  const handleGridClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const coords = getGridCoordsFromEvent(e);

    if (toolMode === 'ADD_PIN') {
      // Check if slot has already been occupied
      const occupied = pins.some(p => p.x === coords.x && p.y === coords.y);
      if (!occupied) {
        const nextId = getNextPinId();
        const newPin: Pin = {
          id: nextId,
          x: coords.x,
          y: coords.y,
        };
        setPins([...pins, newPin]);
        neonAudio.playClick();
      }
    }
  };

  const handlePinInteraction = (e: React.MouseEvent, pin: Pin) => {
    e.stopPropagation();

    if (toolMode === 'DELETE') {
      // Remove pin AND associated ropes
      setPins(pins.filter(p => p.id !== pin.id));
      setRopes(ropes.filter(r => r.fromPinId !== pin.id && r.toPinId !== pin.id));
      neonAudio.playTangled();
      setSelectedPinForRope(null);
    } 
    else if (toolMode === 'CONNECT_ROPE') {
      if (!selectedPinForRope) {
        setSelectedPinForRope(pin.id);
        neonAudio.playClick();
      } else {
        if (selectedPinForRope === pin.id) {
          // Deselect
          setSelectedPinForRope(null);
        } else {
          // Connect
          const ropeExists = ropes.some(
            r => (r.fromPinId === selectedPinForRope && r.toPinId === pin.id) ||
                 (r.fromPinId === pin.id && r.toPinId === selectedPinForRope)
          );

          if (!ropeExists) {
            const nextRope = {
              id: `R${ropes.length + 1}`,
              fromPinId: selectedPinForRope,
              toPinId: pin.id,
            };
            setRopes([...ropes, nextRope]);
            neonAudio.playSnap();
          }
          setSelectedPinForRope(null);
        }
      }
    }
    else if (toolMode === 'SELECT_MOVE') {
      // Start Dragging
      setEditorDraggingPinId(pin.id);
      neonAudio.playClick();
    }
  };

  const handlePointerMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (editorDraggingPinId && toolMode === 'SELECT_MOVE') {
      const coords = getGridCoordsFromEvent(e);
      // Ensure we don't overlapping anchor position
      const isOccupied = pins.some(
        p => p.id !== editorDraggingPinId && p.x === coords.x && p.y === coords.y
      );

      if (!isOccupied) {
        setPins(prev =>
          prev.map(p => (p.id === editorDraggingPinId ? { ...p, x: coords.x, y: coords.y } : p))
        );
      }
    }
  };

  const handlePointerUp = () => {
    if (editorDraggingPinId) {
      setEditorDraggingPinId(null);
      neonAudio.playSnap();
    }
  };

  // Calculations for display
  const computeIntersections = (): Intersection[] => {
    const list: Intersection[] = [];
    const len = ropes.length;
    for (let i = 0; i < len; i++) {
      for (let j = i + 1; j < len; j++) {
        const r1 = ropes[i];
        const r2 = ropes[j];

        if (
          r1.fromPinId === r2.fromPinId ||
          r1.fromPinId === r2.toPinId ||
          r1.toPinId === r2.fromPinId ||
          r1.toPinId === r2.toPinId
        ) {
          continue;
        }

        const p1 = pins.find(p => p.id === r1.fromPinId);
        const p2 = pins.find(p => p.id === r1.toPinId);
        const p3 = pins.find(p => p.id === r2.fromPinId);
        const p4 = pins.find(p => p.id === r2.toPinId);

        if (!p1 || !p2 || !p3 || !p4) continue;

        const intersect = getIntersectionPoint(p1, p2, p3, p4);
        if (intersect) {
          list.push({
            id: `int-${r1.id}-${r2.id}`,
            x: intersect.x,
            y: intersect.y,
            rope1Id: r1.id,
            rope2Id: r2.id,
          });
        }
      }
    }
    return list;
  };

  const activeIntersections = computeIntersections();
  const crossingsCount = activeIntersections.length;

  const entangledRopeIds = new Set<string>();
  activeIntersections.forEach(int => {
    entangledRopeIds.add(int.rope1Id);
    entangledRopeIds.add(int.rope2Id);
  });

  // Generate formatted JSON representing this level structure
  const getLevelConfigJSON = (): string => {
    const jsonStr = {
      id: 999,
      name: "Custom Created Level",
      description: "Custom tangle created inside the Neon Knots Sandbox Editor.",
      difficulty: pins.length < 6 ? "Easy" : pins.length < 9 ? "Medium" : "Hard",
      parMoves: pins.length + 3,
      pins: pins.map(p => ({ id: p.id, x: p.x, y: p.y })),
      ropes: ropes.map(r => ({ id: r.id, fromPinId: r.fromPinId, toPinId: r.toPinId })),
    };
    return JSON.stringify(jsonStr, null, 2);
  };

  const copyToClipboard = () => {
    const textStr = getLevelConfigJSON();
    navigator.clipboard.writeText(textStr).then(() => {
      setCopiedNotification(true);
      setTimeout(() => setCopiedNotification(false), 2000);
    });
  };

  const clearSandbox = () => {
    setPins([]);
    setRopes([]);
    setSelectedPinForRope(null);
    neonAudio.playTangled();
  };

  // Scramble the sandbox config to test untangling action!
  const scrambleSandbox = () => {
    if (pins.length < 4) return;
    const fakeLvl = {
      id: 99,
      name: "Sandbox",
      description: "",
      difficulty: "Medium" as const,
      parMoves: 10,
      pins,
      ropes,
    };
    const scrambled = scrambleLevel(fakeLvl);
    setPins(scrambled.scrambledPins);
    neonAudio.playResolved();
  };

  // Convert coordinates to Viewbox coords
  const SVG_PADDING = 100;
  const SVG_SIZE = 800;
  const getSvgCoordinates = (gx: number, gy: number) => {
    return {
      x: SVG_PADDING + gx * (SVG_SIZE / 9),
      y: SVG_PADDING + gy * (SVG_SIZE / 9),
    };
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6">
      
      {/* Title block */}
      <div className="mb-8 text-center sm:text-left">
        <h2 className="text-3xl font-extrabold text-white uppercase tracking-tight">
          <span className="text-[#00f3ff] drop-shadow-[0_0_10px_#00f3ff]">Neon</span> Sandbox Studio
        </h2>
        <p className="text-xs font-mono text-slate-400 mt-1">
          DESIGN, SIMULATE, AND SOLVE CUSTOM PLANAR CYBERNEURAL NETWORKS
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Interactive Designer Sandbox or Playtest Grid */}
        <div className="lg:col-span-7 bg-[#0a0a0c] border border-[#1a1a1e] rounded-[32px] p-6 relative">
          
          {isPlayTesting ? (
            // Playtest active grid canvas
            <div>
              <div className="flex items-center justify-between mb-5 bg-[#050505] px-4 py-3 rounded-2xl border border-[#1a1a1e]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#39ff14] animate-ping" />
                  <span className="text-xs font-mono font-black uppercase text-slate-100 tracking-wider">LIVE PLAYROOM SIMULATION</span>
                </div>
                <div className="text-[10px] font-mono text-[#00f3ff] uppercase font-bold tracking-widest animate-pulse">
                  TEST MODE
                </div>
              </div>

              <div className="mb-6 flex justify-center items-center">
                <NeonGrid
                  pins={playPins}
                  ropes={ropes}
                  isSolved={isPlaySolved}
                  onPinsUpdate={handlePlayPinsUpdate}
                  incrementMove={() => setPlayMoves(prev => prev + 1)}
                />
              </div>

              {/* Playtest Quick Actions */}
              <div className="flex gap-4 justify-between items-center border-t border-[#1a1a1e] pt-5 text-xs font-mono">
                <span className="text-slate-500 uppercase">Interactive play Actions</span>
                <div className="flex gap-2">
                  <button
                    id="restart-sandbox-play-btn"
                    onClick={restartPlayTest}
                    className="px-4 py-2.5 bg-[#1a1a1e] hover:bg-[#2a2a2e] text-[#00f3ff] border border-[#00f3ff]/20 hover:border-[#00f3ff]/40 rounded-xl flex items-center gap-1.5 transition-all text-xs cursor-pointer font-bold font-mono uppercase"
                  >
                    <RefreshCw size={12} />
                    <span>RE-SCRAMBLE</span>
                  </button>
                  <button
                    id="stop-sandbox-play-btn"
                    onClick={stopPlayTest}
                    className="px-4 py-2.5 bg-rose-950/20 text-rose-400 border border-rose-900/30 hover:bg-rose-950/40 rounded-xl flex items-center gap-1.5 transition-all text-xs cursor-pointer font-bold font-mono uppercase"
                  >
                    <ArrowLeft size={12} />
                    <span>EXIT</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            // Editor Active Mode
            <>
              {/* Tool Selector Bar */}
              <div className="flex flex-wrap gap-2.5 items-center justify-between mb-5 bg-[#050505] px-4 py-3 rounded-2xl border border-[#1a1a1e]">
                <span className="text-xs font-mono text-slate-500 uppercase tracking-widest font-bold">Designer Tools</span>
                <div className="flex gap-1.5 items-center">
                  <button
                    id="tool-add-pin"
                    onClick={() => {
                      setToolMode('ADD_PIN');
                      setSelectedPinForRope(null);
                    }}
                    className={`p-2.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 transition-all ${
                      toolMode === 'ADD_PIN'
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.15)]'
                        : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                    title="Click any grid coordinate to drop a component pin"
                  >
                    <Plus size={14} />
                    <span>+ PIN</span>
                  </button>

                  <button
                    id="tool-connect"
                    onClick={() => {
                      setToolMode('CONNECT_ROPE');
                    }}
                    className={`p-2.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 transition-all ${
                      toolMode === 'CONNECT_ROPE'
                        ? 'bg-fuchsia-500/20 border-fuchsia-400 text-fuchsia-400 shadow-[0_0_15px_rgba(217,70,239,0.15)]'
                        : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                    title="Tap pin A then pin B to tie a neon rope"
                  >
                    <Link size={14} />
                    <span>ROPE</span>
                  </button>

                  <button
                    id="tool-drag"
                    onClick={() => {
                      setToolMode('SELECT_MOVE');
                      setSelectedPinForRope(null);
                    }}
                    className={`p-2.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 transition-all ${
                      toolMode === 'SELECT_MOVE'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.15)]'
                        : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Move size={14} />
                    <span>DRAG</span>
                  </button>

                  <button
                    id="tool-delete"
                    onClick={() => {
                      setToolMode('DELETE');
                      setSelectedPinForRope(null);
                    }}
                    className={`p-2.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 transition-all ${
                      toolMode === 'DELETE'
                        ? 'bg-rose-500/20 border-rose-400 text-rose-400 shadow-[0_0_15px_rgba(239,68,68,0.15)]'
                        : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Trash2 size={14} />
                    <span>REMOVE</span>
                  </button>
                </div>
              </div>

              {/* Core Interactive Editor SVG */}
              <div className="relative w-full aspect-square bg-[#0c0c10] border border-white/5 rounded-2xl overflow-hidden mb-6">
                <svg
                  id="editor-canvas"
                  ref={editorContainerRef}
                  viewBox="0 0 1000 1000"
                  className="w-full h-full select-none touch-none"
                  onClick={handleGridClick}
                  onMouseMove={handlePointerMove}
                  onMouseUp={handlePointerUp}
                  onMouseLeave={handlePointerUp}
                >
                  {/* Reference Grid Dots */}
                  <g id="editor-reference-dots" opacity="0.15">
                    {Array.from({ length: 10 }).map((_, r) =>
                      Array.from({ length: 10 }).map((_, c) => {
                        const pos = getSvgCoordinates(r, c);
                        return <circle key={`ed-ref-${r}-${c}`} cx={pos.x} cy={pos.y} r="3.5" fill="#cfd8dc" />;
                      })
                    )}
                  </g>

                  {/* Ropes Layer */}
                  <g id="editor-ropes-render">
                    {ropes.map(r => {
                      const p1 = pins.find(p => p.id === r.fromPinId);
                      const p2 = pins.find(p => p.id === r.toPinId);
                      if (!p1 || !p2) return null;

                      const c1 = getSvgCoordinates(p1.x, p1.y);
                      const c2 = getSvgCoordinates(p2.x, p2.y);
                      const isEntangled = entangledRopeIds.has(r.id);

                      return (
                        <g key={r.id}>
                          <line
                            x1={c1.x}
                            y1={c1.y}
                            x2={c2.x}
                            y2={c2.y}
                            stroke={isEntangled ? '#ff007f' : '#00f3ff'}
                            strokeWidth="3"
                            strokeLinecap="round"
                            opacity="0.8"
                          />
                        </g>
                      );
                    })}
                  </g>

                  {/* Active Crossings / Intersection Markers */}
                  <g id="editor-crossings-render">
                    {activeIntersections.map(int => {
                      const pos = getSvgCoordinates(int.x, int.y);
                      return (
                        <g key={int.id}>
                          <circle cx={pos.x} cy={pos.y} r="14" fill="#ff0000" opacity="0.3" />
                          <circle cx={pos.x} cy={pos.y} r="6" fill="#ffffff" stroke="#ff0000" strokeWidth="2" />
                        </g>
                      );
                    })}
                  </g>

                  {/* Active Pins Layer */}
                  <g id="editor-pins-render">
                    {pins.map(pin => {
                      const pos = getSvgCoordinates(pin.x, pin.y);
                      const isSelected = selectedPinForRope === pin.id;
                      const isDragging = editorDraggingPinId === pin.id;

                      let bColor = '#00f3ff';
                      if (isSelected) bColor = '#ff00f0';
                      else if (isDragging) bColor = '#f3ff00';

                      return (
                        <g
                          key={pin.id}
                          onClick={(e) => handlePinInteraction(e, pin)}
                          className="cursor-pointer"
                        >
                          {/* Generous touch container */}
                          <circle cx={pos.x} cy={pos.y} r="45" fill="transparent" />
                          {/* Shell representation */}
                          <circle
                            cx={pos.x}
                            cy={pos.y}
                            r="18"
                            fill="#030306"
                            stroke={bColor}
                            strokeWidth="3.5"
                          />
                          <circle cx={pos.x} cy={pos.y} r="6" fill={bColor} />
                          <text
                            x={pos.x}
                            y={pos.y - 25}
                            textAnchor="middle"
                            fill="#fff"
                            fontFamily="monospace"
                            fontSize="13"
                            fontWeight="bold"
                          >
                            {pin.id}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                </svg>

                {/* Hover overlay explaining state */}
                {pins.length === 0 && (
                  <div className="absolute inset-0 flex flex-col justify-center items-center text-center p-8 pointer-events-none">
                    <Layers size={40} className="text-slate-700 mb-2 animate-bounce" />
                    <span className="text-xs font-mono text-slate-400 font-bold uppercase">EMPTY WORKSPACE</span>
                    <span className="text-[11px] font-mono text-slate-500 mt-1 max-w-xs leading-relaxed">
                      Toggle "+ PIN" mode above and tap coordinates on the canvas grid to begin forming rope structures.
                    </span>
                  </div>
                )}
              </div>

              {/* Quick Stats & Controls box */}
              <div className="flex flex-wrap gap-4 items-center justify-between border-t border-slate-900 pt-5 text-xs font-mono">
                <div className="flex items-center gap-4 text-slate-400">
                  <span>PINS: <span className="font-bold text-cyan-400">{pins.length}</span></span>
                  <span>ROPES: <span className="font-bold text-fuchsia-400">{ropes.length}</span></span>
                  <span>CROSSINGS: <span className={`font-bold ${crossingsCount > 0 ? "text-pink-500" : "text-emerald-400"}`}>{crossingsCount}</span></span>
                </div>

                <div className="flex gap-2">
                  <button
                    id="scramble-sandbox-btn"
                    onClick={scrambleSandbox}
                    disabled={pins.length < 4}
                    className="px-3 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-slate-300 font-bold border border-slate-800 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                    title="Verify solvability by scrambling vertex coordinates"
                  >
                    <RefreshCw size={12} />
                    <span>SCRAMBLE TEST</span>
                  </button>
                  <button
                    id="clear-sandbox-btn"
                    onClick={clearSandbox}
                    className="px-3 py-2 border border-rose-950/40 text-rose-400 hover:bg-rose-950/20 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Trash2 size={12} />
                    <span>CLEAR</span>
                  </button>
                </div>
              </div>
            </>
          )}

        </div>

        {/* Right Column: Dynamic Playroom Panel instead of Export JSON */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          
          {isPlayTesting ? (
            // Active Playtest Diagnostics & Panel
            <div className="bg-[#0a0a0c] border border-[#1a1a1e] rounded-[32px] p-6 flex flex-col gap-6 shadow-[0_0_30px_rgba(0,243,255,0.02)]">
              <div className="text-center pb-4 border-b border-[#1a1a1e]">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-cyan-950/20 border border-[#00f3ff]/20 text-[#00f3ff] rounded-full text-[10px] font-mono font-bold tracking-wider uppercase mb-2">
                  <Clock size={10} className="animate-pulse" />
                  <span>MATRIX SIMULATION ACTIVE</span>
                </div>
                <h3 className="text-xl font-black text-white tracking-widest uppercase mb-1">
                  PLAYROOM CONSOLE
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  Sandbox Solver Verification
                </p>
              </div>

              {/* Grid Metrics */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#050505] border border-[#1a1a1e] rounded-2xl p-4 flex flex-col items-center justify-center text-center">
                  <div className="flex items-center gap-1 text-slate-500 mb-1">
                    <Zap size={10} className="text-amber-400" />
                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider">MOVES</span>
                  </div>
                  <span className="text-xl font-black font-mono text-white">
                    {playMoves}
                  </span>
                </div>

                <div className="bg-[#050505] border border-[#1a1a1e] rounded-2xl p-4 flex flex-col items-center justify-center text-center">
                  <div className="flex items-center gap-1 text-slate-500 mb-1">
                    <Clock size={10} className="text-[#00f3ff]" />
                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider">DURATION</span>
                  </div>
                  <span className="text-xl font-black font-mono text-white">
                    {formatTimer(playSeconds)}
                  </span>
                </div>
              </div>

              {/* Intersections remaining panel */}
              <div className="bg-[#050505] border border-[#1a1a1e] rounded-2xl p-4 flex flex-col items-center justify-center text-center">
                <span className="text-[9px] font-mono text-slate-500 mb-1 uppercase tracking-wider">
                  Remaining Intersections
                </span>
                <span className={`text-3xl font-black font-mono ${countPinsIntersections(playPins) > 0 ? "text-[#ff00ff] drop-shadow-[0_0_8px_rgba(255,0,255,0.4)]" : "text-[#39ff14] drop-shadow-[0_0_8px_rgba(57,255,20,0.4)]"}`}>
                  {countPinsIntersections(playPins)}
                </span>
              </div>

              {/* Status Message / Success Celebration */}
              {isPlaySolved ? (
                <div className="bg-[#39ff14]/5 border border-[#39ff14]/20 rounded-2xl p-5 text-center animate-fade-in">
                  <div className="inline-flex p-3 bg-[#39ff14]/10 border border-[#39ff14]/30 text-[#39ff14] rounded-full mb-3 shadow-[0_0_15px_rgba(57,255,20,0.2)]">
                    <Trophy size={24} className="animate-bounce" />
                  </div>
                  <h4 className="text-sm font-black text-[#39ff14] uppercase tracking-wider">
                    DECRYPT SUCCESS!
                  </h4>
                  <p className="text-xs text-slate-300 mt-1 font-mono">
                    Knot resolved successfully in {playMoves} moves and {formatTimer(playSeconds)}!
                  </p>
                  <button
                    id="win-return-btn"
                    onClick={stopPlayTest}
                    className="mt-4 w-full py-2.5 bg-[#39ff14] hover:bg-emerald-400 text-black font-mono font-black uppercase tracking-widest rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-[0_0_10px_rgba(57,255,20,0.3)]"
                  >
                    <span>CONSTRUCT NEW DESIGN</span>
                  </button>
                </div>
              ) : (
                <div className="bg-[#050505] border border-[#1a1a1e] rounded-2xl p-4 text-xs text-slate-400 leading-relaxed font-mono">
                  <div className="text-slate-300 font-bold mb-1 uppercase flex items-center gap-1.5">
                    <span className="text-[#00f3ff]">◆</span> TACTICAL DIRECTIVE:
                  </div>
                  Untangle the random grid scrambled coordinates. Drag the pins relative to the 10x10 mapping system. Grid automatically registers completion when all lines trace green cleanly.
                </div>
              )}

            </div>
          ) : (
            // Editor Options / Launch Sandbox Playroom
            <div className="bg-[#0a0a0c] border border-[#1a1a1e] rounded-[32px] p-6 flex flex-col gap-6 shadow-[0_0_30px_rgba(0,0,0,0.5)]">
              
              <div>
                <h3 className="text-lg font-black text-white uppercase tracking-widest mb-1 flex items-center gap-2">
                  <Play size={16} className="text-[#00f3ff] animate-pulse" />
                  <span>PLAYROOM</span>
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed font-mono">
                  Live play simulator. Bring your customized cyber networks to life and test their feasibility!
                </p>
              </div>

              {/* Requirement diagnostics */}
              <div className="bg-[#050505] border border-[#1a1a1e] rounded-2xl p-4 flex flex-col gap-3 font-mono text-xs">
                <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">
                  KNOT PLAUSIBILITY CHECKS
                </span>
                
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Anchor Pins placed (&gt;= 3):</span>
                  {pins.length >= 3 ? (
                    <span className="text-[#39ff14] flex items-center gap-1 font-bold">
                      <ShieldCheck size={14} />
                      {pins.length} PLACED
                    </span>
                  ) : (
                    <span className="text-amber-500 flex items-center gap-1 font-bold">
                      <AlertTriangle size={14} />
                      {pins.length}/3 BLOCKED
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Rope links bound (&gt;= 2):</span>
                  {ropes.length >= 2 ? (
                    <span className="text-[#39ff14] flex items-center gap-1 font-bold">
                      <ShieldCheck size={14} />
                      {ropes.length} SECURED
                    </span>
                  ) : (
                    <span className="text-amber-500 flex items-center gap-1 font-bold">
                      <AlertTriangle size={14} />
                      {ropes.length}/2 BLOCKED
                    </span>
                  )}
                </div>
              </div>

              {/* Action play button */}
              {pins.length >= 3 && ropes.length >= 2 ? (
                <button
                  id="start-playtest-btn"
                  onClick={startPlayTest}
                  className="w-full py-4 bg-[#00f3ff] text-black font-mono font-black uppercase tracking-widest rounded-2xl shadow-[0_0_20px_rgba(0,243,255,0.35)] hover:scale-[1.02] active:scale-[0.98] transition-transform cursor-pointer text-xs flex items-center justify-center gap-2"
                >
                  <Play size={14} fill="currentColor" />
                  <span>PLAY CUSTOM KNOT</span>
                </button>
              ) : (
                <div className="w-full py-4 bg-slate-950 text-slate-500 font-mono text-[10px] uppercase tracking-wider text-center rounded-2xl border border-dashed border-[#1a1a1e]">
                  BUILD VALID CONNECTIONS TO PLAY
                </div>
              )}

              <div className="text-[10px] text-slate-500 font-mono leading-relaxed mt-2 uppercase">
                *The play emulator will automatically scramble the designed pins into random coordinates. Untangle them to prove your puzzle structure works!
              </div>

            </div>
          )}

        </div>

      </div>

    </div>
  );
};
