/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Pin, Rope, Intersection, Point } from '../types';
import { checkIntersection, getIntersectionPoint } from '../levels';
import { neonAudio } from '../audio';
import { motion } from 'motion/react';

interface NeonGridProps {
  pins: Pin[];
  ropes: Rope[];
  isSolved: boolean;
  onPinsUpdate: (newPins: Pin[], finalDone: boolean) => void;
  incrementMove: () => void;
}

export const NeonGrid: React.FC<NeonGridProps> = ({
  pins,
  ropes,
  isSolved,
  onPinsUpdate,
  incrementMove,
}) => {
  const containerRef = useRef<SVGSVGElement | null>(null);

  // Dragging states
  const [dragInfo, setDragInfo] = useState<{
    pinId: string;
    origX: number; // grid coords
    origY: number;
    currentSvgX: number; // svg space coords
    currentSvgY: number;
  } | null>(null);

  // Local placement state of pins (allows smooth sub-grid visual dragging)
  const [localPins, setLocalPins] = useState<Pin[]>(pins);

  // Sync when parent pins change (e.g. changing level)
  useEffect(() => {
    setLocalPins(pins);
  }, [pins]);

  // Size constants for SVG Viewbox (1000x1000)
  const SVG_PADDING = 100;
  const SVG_SIZE = 800; // grid covers 100 to 900

  const getSvgPos = (gx: number, gy: number): Point => {
    return {
      x: SVG_PADDING + gx * (SVG_SIZE / 9),
      y: SVG_PADDING + gy * (SVG_SIZE / 9),
    };
  };

  const getGridPos = (svgX: number, svgY: number): Point => {
    const gx = (svgX - SVG_PADDING) / (SVG_SIZE / 9);
    const gy = (svgY - SVG_PADDING) / (SVG_SIZE / 9);
    return {
      x: Math.max(0, Math.min(9, Math.round(gx))),
      y: Math.max(0, Math.min(9, Math.round(gy))),
    };
  };

  // Convert client pointer event (screen space) to SVG coordinate space
  const getPointerSvgCoords = (e: React.PointerEvent<SVGSVGElement>): Point => {
    if (!containerRef.current) return { x: 500, y: 500 };
    const rect = containerRef.current.getBoundingClientRect();
    
    // Scale coordinates to 0..1000 viewbox
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    
    return {
      x: (clientX / rect.width) * 1000,
      y: (clientY / rect.height) * 1000,
    };
  };

  // Pointer event handlers for grid interaction
  const handlePointerDown = (e: React.PointerEvent<SVGGElement>, pin: Pin) => {
    e.stopPropagation();
    // Capture pointer to maintain drag outside the pin radius
    e.currentTarget.setPointerCapture(e.pointerId);

    const coords = getPointerSvgCoords(e);
    setDragInfo({
      pinId: pin.id,
      origX: pin.x,
      origY: pin.y,
      currentSvgX: coords.x,
      currentSvgY: coords.y,
    });

    neonAudio.playClick();
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragInfo) return;
    e.preventDefault();

    const coords = getPointerSvgCoords(e);
    
    // Smooth grid snapping visual preview while dragging
    // We update local pins to reflect intermediate float coordinates
    const sizeUnit = SVG_SIZE / 9;
    const floatGridX = (coords.x - SVG_PADDING) / sizeUnit;
    const floatGridY = (coords.y - SVG_PADDING) / sizeUnit;

    const clampedGridX = Math.max(0, Math.min(9, floatGridX));
    const clampedGridY = Math.max(0, Math.min(9, floatGridY));

    setLocalPins(prev =>
      prev.map(p =>
        p.id === dragInfo.pinId
          ? { ...p, x: clampedGridX, y: clampedGridY }
          : p
      )
    );

    // Play high-tech slide ticker sounds occasionally during motion
    if (Math.random() < 0.15) {
      neonAudio.playTick();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragInfo) return;
    e.stopPropagation();

    // Release pointer capture if held
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch (_) {}

    const finalGridCoords = getGridPos(
      localPins.find(p => p.id === dragInfo.pinId)?.x * (SVG_SIZE / 9) + SVG_PADDING || 500,
      localPins.find(p => p.id === dragInfo.pinId)?.y * (SVG_SIZE / 9) + SVG_PADDING || 500
    );

    // Check if slot is occupied by ANOTHER pin
    const isOccupied = pins.some(
      p => p.id !== dragInfo.pinId && p.x === finalGridCoords.x && p.y === finalGridCoords.y
    );

    let nextPins: Pin[];
    if (isOccupied) {
      // Revert back
      nextPins = pins.map(p =>
        p.id === dragInfo.pinId ? { ...p, x: dragInfo.origX, y: dragInfo.origY } : p
      );
      neonAudio.playSnap();
    } else {
      // Set to snapped coordinate
      nextPins = pins.map(p =>
        p.id === dragInfo.pinId ? { ...p, x: finalGridCoords.x, y: finalGridCoords.y } : p
      );

      // Play soft snap down audio
      neonAudio.playSnap();

      // Only count as move if coordinates genuinely changed
      if (dragInfo.origX !== finalGridCoords.x || dragInfo.origY !== finalGridCoords.y) {
        incrementMove();
      }
    }

    setLocalPins(nextPins);

    // Dynamic Check Intersections of this prospective next pin configuration
    const currentCrossings = countIntersections(pins, ropes);
    const nextCrossings = countIntersections(nextPins, ropes);

    if (nextCrossings === 0 && currentCrossings > 0) {
      // Transitioned to fully solved!
      neonAudio.playResolved();
    } else if (nextCrossings < currentCrossings) {
      // Successfully untangled a subset of ropes
      neonAudio.playResolved();
    } else if (nextCrossings > currentCrossings) {
      // Created more tanglements
      neonAudio.playTangled();
    }

    // Callback to parent
    onPinsUpdate(nextPins, nextCrossings === 0);
    setDragInfo(null);
  };

  // Compute intersections based on current render layout (local pins, allowing drag-level smoothness)
  const computeIntersections = (): Intersection[] => {
    const list: Intersection[] = [];
    const ropesLength = ropes.length;

    for (let i = 0; i < ropesLength; i++) {
      for (let j = i + 1; j < ropesLength; j++) {
        const r1 = ropes[i];
        const r2 = ropes[j];

        // Shared endpoints cannot intersect
        if (
          r1.fromPinId === r2.fromPinId ||
          r1.fromPinId === r2.toPinId ||
          r1.toPinId === r2.fromPinId ||
          r1.toPinId === r2.toPinId
        ) {
          continue;
        }

        const p1 = localPins.find(p => p.id === r1.fromPinId);
        const p2 = localPins.find(p => p.id === r1.toPinId);
        const p3 = localPins.find(p => p.id === r2.fromPinId);
        const p4 = localPins.find(p => p.id === r2.toPinId);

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

  // Helper helper
  const countIntersections = (testPins: Pin[], targetRopes: Rope[]): number => {
    let count = 0;
    const len = targetRopes.length;
    for (let i = 0; i < len; i++) {
      for (let j = i + 1; j < len; j++) {
        const r1 = targetRopes[i];
        const r2 = targetRopes[j];

        if (
          r1.fromPinId === r2.fromPinId ||
          r1.fromPinId === r2.toPinId ||
          r1.toPinId === r2.fromPinId ||
          r1.toPinId === r2.toPinId
        ) {
          continue;
        }

        const p1 = testPins.find(p => p.id === r1.fromPinId)!;
        const p2 = testPins.find(p => p.id === r1.toPinId)!;
        const p3 = testPins.find(p => p.id === r2.fromPinId)!;
        const p4 = testPins.find(p => p.id === r2.toPinId)!;

        if (checkIntersection(p1, p2, p3, p4)) {
          count++;
        }
      }
    }
    return count;
  };

  const activeIntersections = computeIntersections();
  const currentIntersectionsCount = activeIntersections.length;

  // Let's check which ropes are currently entangled
  const entangledRopeIds = new Set<string>();
  activeIntersections.forEach(int => {
    entangledRopeIds.add(int.rope1Id);
    entangledRopeIds.add(int.rope2Id);
  });

  return (
    <div className="relative w-full max-w-lg mx-auto aspect-square bg-[#0c0c10] rounded-3xl border border-white/5 overflow-hidden shadow-2xl">
      
      {/* Absolute positioning background grid effect */}
      <div className="absolute inset-0 bg-[radial-gradient(#1a1a1e_1px,transparent_1px)] [background-size:20px_20px] opacity-40 pointer-events-none" />

      {/* Primary SVG Playground */}
      <svg
        id="neon-knots-viewport"
        ref={containerRef}
        viewBox="0 0 1000 1000"
        className="w-full h-full select-none touch-none relative z-10"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <defs>
          {/* Intense Neon bloom filters */}
          <filter id="neon-glow-cyan" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="5" result="blur1" />
            <feGaussianBlur stdDeviation="12" result="blur2" />
            <feMerge>
              <feMergeNode in="blur2" />
              <feMergeNode in="blur1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="neon-glow-magenta" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="5" result="blur1" />
            <feGaussianBlur stdDeviation="12" result="blur2" />
            <feMerge>
              <feMergeNode in="blur2" />
              <feMergeNode in="blur1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="neon-glow-lime" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" result="blur1" />
            <feGaussianBlur stdDeviation="15" result="blur2" />
            <feMerge>
              <feMergeNode in="blur2" />
              <feMergeNode in="blur1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="neon-glow-red" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="blur1" />
            <feGaussianBlur stdDeviation="10" result="blur2" />
            <feMerge>
              <feMergeNode in="blur2" />
              <feMergeNode in="blur1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <radialGradient id="socket-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00f3ff" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#000" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* 10x10 Static sockets/anchor grid */}
        <g id="sockets-layer">
          {Array.from({ length: 10 }).map((_, rIdx) =>
            Array.from({ length: 10 }).map((_, cIdx) => {
              const pos = getSvgPos(rIdx, cIdx);
              const isOccupied = localPins.some(
                p => Math.abs(p.x - rIdx) < 0.1 && Math.abs(p.y - cIdx) < 0.1
              );
              return (
                <g key={`sock-${rIdx}-${cIdx}`}>
                  {isOccupied && (
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r="25"
                      fill="url(#socket-glow)"
                      className="animate-pulse"
                    />
                  )}
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r="4"
                    fill={isOccupied ? '#00f3ff' : '#1e293b'}
                    opacity={isOccupied ? 0.8 : 0.3}
                  />
                  {/* Subtle cross coordinates */}
                  <line x1={pos.x - 6} y1={pos.y} x2={pos.x + 6} y2={pos.y} stroke={isOccupied ? '#00f3ff' : '#1e1e2d'} strokeWidth={1} opacity={0.15} />
                  <line x1={pos.x} y1={pos.y - 6} x2={pos.x} y2={pos.y + 6} stroke={isOccupied ? '#00f3ff' : '#1e1e2d'} strokeWidth={1} opacity={0.15} />
                </g>
              );
            })
          )}
        </g>

        {/* Outer Grid board edge coordinates */}
        <g id="grid-labels" className="text-[14px] font-mono select-none" fill="#334155" opacity="0.5">
          {Array.from({ length: 10 }).map((_, idx) => {
            const posCol = getSvgPos(idx, 0);
            const posRow = getSvgPos(0, idx);
            return (
              <React.Fragment key={`lbl-${idx}`}>
                <text x={posCol.x} y="40" textAnchor="middle">{idx + 1}</text>
                <text x="40" y={posRow.y + 5} textAnchor="middle">{String.fromCharCode(65 + idx)}</text>
              </React.Fragment>
            );
          })}
        </g>

        {/* Ropes (connected wires) layer */}
        <g id="ropes-layer">
          {ropes.map(rope => {
            const p1 = localPins.find(p => p.id === rope.fromPinId);
            const p2 = localPins.find(p => p.id === rope.toPinId);
            if (!p1 || !p2) return null;

            const coord1 = getSvgPos(p1.x, p1.y);
            const coord2 = getSvgPos(p2.x, p2.y);

            const isEntangled = entangledRopeIds.has(rope.id);

            // Glowing line colors:
            // - If solved overall: Glowing Green (Lime)
            // - If not solved but this specific rope has NO crossings: Cyan
            // - If this rope has active crossings (entangled): Crimson/Magenta
            let strokeColor = '#00f3ff';
            let glowFilter = 'url(#neon-glow-cyan)';
            if (isSolved) {
              strokeColor = '#39ff14';
              glowFilter = 'url(#neon-glow-lime)';
            } else if (isEntangled) {
              strokeColor = '#ff007f';
              glowFilter = 'url(#neon-glow-magenta)';
            }

            return (
              <g key={rope.id}>
                {/* Thick glowing underlay line */}
                <line
                  id={`glow-${rope.id}`}
                  x1={coord1.x}
                  y1={coord1.y}
                  x2={coord2.x}
                  y2={coord2.y}
                  stroke={strokeColor}
                  strokeWidth="8"
                  strokeLinecap="round"
                  filter={glowFilter}
                  opacity={isSolved ? 0.35 : 0.25}
                />
                {/* Sharp core vector line */}
                <line
                  id={`core-${rope.id}`}
                  x1={coord1.x}
                  y1={coord1.y}
                  x2={coord2.x}
                  y2={coord2.y}
                  stroke={isSolved ? '#b2ff59' : (isEntangled ? '#ff3385' : '#e0ffff')}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </g>
            );
          })}
        </g>

        {/* Intersections glowing red dots */}
        <g id="intersections-layer">
          {activeIntersections.map(int => {
            const pos = getSvgPos(int.x, int.y);
            return (
              <g key={int.id}>
                {/* Radiant Bloom Outer circle */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r="22"
                  fill="#ff3333"
                  opacity="0.2"
                  filter="url(#neon-glow-red)"
                />
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r="14"
                  fill="#ff3333"
                  opacity="0.4"
                  filter="url(#neon-glow-red)"
                />
                {/* Core intersection dot */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r="7"
                  fill="#ffffff"
                  stroke="#ff0000"
                  strokeWidth="3"
                />
                {/* Mini radiation lines */}
                <line x1={pos.x - 12} y1={pos.y} x2={pos.x + 12} y2={pos.y} stroke="#ff3333" strokeWidth="2" opacity="0.6" />
                <line x1={pos.x} y1={pos.y - 12} x2={pos.x} y2={pos.y + 12} stroke="#ff3333" strokeWidth="2" opacity="0.6" />
              </g>
            );
          })}
        </g>

        {/* Active Pins (glowing interactive nodes) layer */}
        <g id="pins-layer">
          {localPins.map(pin => {
            const pos = getSvgPos(pin.x, pin.y);
            const isDragging = dragInfo?.pinId === pin.id;

            let pinColor = '#00f3ff';
            let pinGlow = 'url(#neon-glow-cyan)';
            if (isSolved) {
              pinColor = '#39ff14';
              pinGlow = 'url(#neon-glow-lime)';
            } else if (isDragging) {
              pinColor = '#f3ff00';
              pinGlow = 'url(#neon-glow-lime)';
            }

            return (
              <g
                id={`pin-node-${pin.id}`}
                key={pin.id}
                onPointerDown={(e) => handlePointerDown(e, pin)}
                className="cursor-grab active:cursor-grabbing group"
              >
                {/* Touch targets helper */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r="50"
                  fill="transparent"
                />

                {/* Outer Glowing halo */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={isDragging ? '32' : '22'}
                  fill="none"
                  stroke={pinColor}
                  strokeWidth="4"
                  filter={pinGlow}
                  opacity={isDragging ? 0.9 : 0.6}
                  className="transition-all duration-150"
                />

                {/* Internal socket circle */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r="14"
                  fill="#030306"
                  stroke={isDragging ? '#ffffff' : pinColor}
                  strokeWidth="3"
                  className="transition-colors duration-150"
                />

                {/* Center Core LED */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r="6"
                  fill={isDragging ? '#ffffff' : pinColor}
                />

                {/* Decorative overlay index identifier */}
                <text
                  x={pos.x}
                  y={pos.y - 28}
                  textAnchor="middle"
                  fill={isDragging ? '#f3ff00' : '#cfd8dc'}
                  className="text-[12px] font-mono font-bold tracking-wider select-none pointer-events-none"
                  opacity={isDragging ? 1.0 : 0.7}
                >
                  {pin.id}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Floating status display */}
      <div className="absolute bottom-4 left-4 right-4 flex justify-between items-center z-20 pointer-events-none bg-[#0a0a0c]/90 backdrop-blur-md px-4 py-2.5 rounded-xl border border-[#1a1a1e] shadow-[0_0_15px_rgba(0,0,0,0.8)]">
        <span className="text-xs font-mono text-slate-400">
          STATUS: {isSolved ? <span className="text-[#39ff14] font-black">SOLVED</span> : <span className="text-[#ff00ff] font-black">KNOTTED</span>}
        </span>
        <span className="text-xs font-mono text-slate-400">
          INTERSECTIONS: <span className={currentIntersectionsCount > 0 ? "text-[#ff00ff] font-bold font-mono" : "text-[#39ff14] font-bold font-mono"}>{currentIntersectionsCount}</span>
        </span>
      </div>
    </div>
  );
};
