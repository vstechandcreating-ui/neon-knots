/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Level, Pin, Rope, Point } from './types';

// Helper to shuffle an array
function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Generate all 100 grid positions
export function getGridPositions(): Point[] {
  const positions: Point[] = [];
  for (let x = 0; x < 10; x++) {
    for (let y = 0; y < 10; y++) {
      positions.push({ x, y });
    }
  }
  return positions;
}

/**
 * Scrambles a level by placing its pins at random, distinct grid coordinates.
 * We guarantee the scrambled layout has at least 1-2 crossings to start.
 */
export function scrambleLevel(level: Omit<Level, 'scrambledPins'>): Level {
  const positions = getGridPositions();
  let attempts = 0;
  let scrambledPins: Pin[] = [];

  while (attempts < 50) {
    const shuffledPositions = shuffleArray(positions);
    scrambledPins = level.pins.map((pin, index) => ({
      ...pin,
      x: shuffledPositions[index].x,
      y: shuffledPositions[index].y,
    }));

    // Verify there is at least one intersection in the scrambled state
    let intersectionsCount = 0;
    for (let i = 0; i < level.ropes.length; i++) {
      for (let j = i + 1; j < level.ropes.length; j++) {
        const r1 = level.ropes[i];
        const r2 = level.ropes[j];
        
        // Skip shared endpoints
        if (r1.fromPinId === r2.fromPinId || r1.fromPinId === r2.toPinId || 
            r1.toPinId === r2.fromPinId || r1.toPinId === r2.toPinId) {
          continue;
        }

        const p1 = scrambledPins.find(p => p.id === r1.fromPinId)!;
        const p2 = scrambledPins.find(p => p.id === r1.toPinId)!;
        const p3 = scrambledPins.find(p => p.id === r2.fromPinId)!;
        const p4 = scrambledPins.find(p => p.id === r2.toPinId)!;

        if (checkIntersection(p1, p2, p3, p4)) {
          intersectionsCount++;
        }
      }
    }

    if (intersectionsCount > 0) {
      break;
    }
    attempts++;
  }

  return {
    ...level,
    scrambledPins,
  };
}

// Helper to check intersection of two segments
export function checkIntersection(p1: Point, p2: Point, p3: Point, p4: Point): boolean {
  const s1_x = p2.x - p1.x;
  const s1_y = p2.y - p1.y;
  const s2_x = p4.x - p3.x;
  const s2_y = p4.y - p3.y;

  const denominator = (-s2_x * s1_y + s1_x * s2_y);
  if (Math.abs(denominator) < 0.0001) {
    return false; // Parallel or collinear
  }

  const s = (-s1_y * (p1.x - p3.x) + s1_x * (p1.y - p3.y)) / denominator;
  const t = ( s2_x * (p1.y - p3.y) - s2_y * (p1.x - p3.x)) / denominator;

  // We check strictly matching intersection in the middle of segments
  // Touch at endpoints is handled outside (since they share pins, they are excluded)
  const epsilon = 0.001;
  return (s >= epsilon && s <= 1 - epsilon && t >= epsilon && t <= 1 - epsilon);
}

// Solid coordinates of intersection
export function getIntersectionPoint(p1: Point, p2: Point, p3: Point, p4: Point): Point | null {
  const s1_x = p2.x - p1.x;
  const s1_y = p2.y - p1.y;
  const s2_x = p4.x - p3.x;
  const s2_y = p4.y - p3.y;

  const denominator = (-s2_x * s1_y + s1_x * s2_y);
  if (Math.abs(denominator) < 0.0001) return null;

  const s = (-s1_y * (p1.x - p3.x) + s1_x * (p1.y - p3.y)) / denominator;
  const t = ( s2_x * (p1.y - p3.y) - s2_y * (p1.x - p3.x)) / denominator;

  const epsilon = 0.001;
  if (s >= epsilon && s <= 1 - epsilon && t >= epsilon && t <= 1 - epsilon) {
    return {
      x: p1.x + (t * s1_x),
      y: p1.y + (t * s1_y),
    };
  }
  return null;
}

// 12 Handcrafted Campaign Levels
export const CAMPAIGN_LEVELS_RAW: Omit<Level, 'scrambledPins'>[] = [
  {
    id: 1,
    name: "Neon Core",
    description: "Welcome to Neon Knots. Place the center pin to resolve the crossover.",
    difficulty: "Easy",
    parMoves: 2,
    pins: [
      { id: "A", x: 2, y: 2 },
      { id: "B", x: 7, y: 2 },
      { id: "C", x: 7, y: 7 },
      { id: "D", x: 2, y: 7 },
      { id: "E", x: 5, y: 5 }, // Middle solved
    ],
    ropes: [
      { id: "R1", fromPinId: "A", toPinId: "B" },
      { id: "R2", fromPinId: "B", toPinId: "C" },
      { id: "R3", fromPinId: "C", toPinId: "D" },
      { id: "R4", fromPinId: "D", toPinId: "A" },
      { id: "R5", fromPinId: "E", toPinId: "A" },
      { id: "R6", fromPinId: "E", toPinId: "B" },
      { id: "R7", fromPinId: "E", toPinId: "C" },
      { id: "R8", fromPinId: "E", toPinId: "D" },
    ],
  },
  {
    id: 2,
    name: "The Hex-Loop",
    description: "A ring of six components. Untie the perimeter.",
    difficulty: "Easy",
    parMoves: 4,
    pins: [
      { id: "A", x: 5, y: 1 },
      { id: "B", x: 8, y: 3 },
      { id: "C", x: 8, y: 7 },
      { id: "D", x: 5, y: 9 },
      { id: "E", x: 2, y: 7 },
      { id: "F", x: 2, y: 3 },
    ],
    ropes: [
      { id: "R1", fromPinId: "A", toPinId: "B" },
      { id: "R2", fromPinId: "B", toPinId: "C" },
      { id: "R3", fromPinId: "C", toPinId: "D" },
      { id: "R4", fromPinId: "D", toPinId: "E" },
      { id: "R5", fromPinId: "E", toPinId: "F" },
      { id: "R6", fromPinId: "F", toPinId: "A" },
      { id: "R7", fromPinId: "A", toPinId: "D" }, // Splitting diagonal line
    ],
  },
  {
    id: 3,
    name: "Trilogy",
    description: "Three connected triangles. Space out the middle components.",
    difficulty: "Medium",
    parMoves: 6,
    pins: [
      { id: "A", x: 1, y: 5 },
      { id: "B", x: 4, y: 2 },
      { id: "C", x: 4, y: 8 },
      { id: "D", x: 7, y: 5 },
      { id: "E", x: 9, y: 2 },
      { id: "F", x: 9, y: 8 },
    ],
    ropes: [
      { id: "R1", fromPinId: "A", toPinId: "B" },
      { id: "R2", fromPinId: "B", toPinId: "C" },
      { id: "R3", fromPinId: "C", toPinId: "A" },
      { id: "R4", fromPinId: "B", toPinId: "D" },
      { id: "R5", fromPinId: "C", toPinId: "D" },
      { id: "R6", fromPinId: "D", toPinId: "E" },
      { id: "R7", fromPinId: "E", toPinId: "F" },
      { id: "R8", fromPinId: "F", toPinId: "D" },
    ],
  },
  {
    id: 4,
    name: "Star Gate",
    description: "A glowing 3D star prism. Move the core nodes outward.",
    difficulty: "Medium",
    parMoves: 8,
    pins: [
      { id: "A", x: 4, y: 1 },
      { id: "B", x: 8, y: 3 },
      { id: "C", x: 7, y: 8 },
      { id: "D", x: 2, y: 8 },
      { id: "E", x: 1, y: 3 },
      { id: "F", x: 5, y: 5 }, // Center node
    ],
    ropes: [
      { id: "R1", fromPinId: "A", toPinId: "B" },
      { id: "R2", fromPinId: "B", toPinId: "C" },
      { id: "R3", fromPinId: "C", toPinId: "D" },
      { id: "R4", fromPinId: "D", toPinId: "E" },
      { id: "R5", fromPinId: "E", toPinId: "A" },
      { id: "R6", fromPinId: "F", toPinId: "A" },
      { id: "R7", fromPinId: "F", toPinId: "B" },
      { id: "R8", fromPinId: "F", toPinId: "C" },
      { id: "R9", fromPinId: "F", toPinId: "D" },
      { id: "R10", fromPinId: "F", toPinId: "E" },
    ],
  },
  {
    id: 5,
    name: "Double Crown",
    description: "Two interlocking loops. Make sure they expand like a crown.",
    difficulty: "Medium",
    parMoves: 8,
    pins: [
      { id: "A", x: 2, y: 2 },
      { id: "B", x: 5, y: 1 },
      { id: "C", x: 8, y: 2 },
      { id: "D", x: 8, y: 6 },
      { id: "E", x: 5, y: 8 },
      { id: "F", x: 2, y: 6 },
      { id: "G", x: 5, y: 4 }, // Inner high center
    ],
    ropes: [
      { id: "R1", fromPinId: "A", toPinId: "B" },
      { id: "R2", fromPinId: "B", toPinId: "C" },
      { id: "R3", fromPinId: "C", toPinId: "D" },
      { id: "R4", fromPinId: "D", toPinId: "E" },
      { id: "R5", fromPinId: "E", toPinId: "F" },
      { id: "R6", fromPinId: "F", toPinId: "A" },
      { id: "R7", fromPinId: "G", toPinId: "A" },
      { id: "R8", fromPinId: "G", toPinId: "B" },
      { id: "R9", fromPinId: "G", toPinId: "C" },
      { id: "R10", fromPinId: "G", toPinId: "D" },
      { id: "R11", fromPinId: "G", toPinId: "F" },
    ],
  },
  {
    id: 6,
    name: "Helix Bridge",
    description: "Multi-layered nodes block each other. Slide the bridge anchors outward.",
    difficulty: "Hard",
    parMoves: 10,
    pins: [
      { id: "A", x: 2, y: 1 },
      { id: "B", x: 7, y: 1 },
      { id: "C", x: 2, y: 4 },
      { id: "D", x: 7, y: 4 },
      { id: "E", x: 2, y: 7 },
      { id: "F", x: 7, y: 7 },
      { id: "G", x: 4, y: 9 },
    ],
    ropes: [
      { id: "R1", fromPinId: "A", toPinId: "B" },
      { id: "R2", fromPinId: "A", toPinId: "C" },
      { id: "R3", fromPinId: "B", toPinId: "D" },
      { id: "R4", fromPinId: "C", toPinId: "D" },
      { id: "R5", fromPinId: "C", toPinId: "E" },
      { id: "R6", fromPinId: "D", toPinId: "F" },
      { id: "R7", fromPinId: "E", toPinId: "F" },
      { id: "R8", fromPinId: "E", toPinId: "G" },
      { id: "R9", fromPinId: "F", toPinId: "G" },
      { id: "R10", fromPinId: "A", toPinId: "D" }, // Interlocking diagonals
      { id: "R11", fromPinId: "C", toPinId: "F" },
    ],
  },
  {
    id: 7,
    name: "Web Lattice",
    description: "An elegant spiderweb network. Perfect alignment is key.",
    difficulty: "Hard",
    parMoves: 12,
    pins: [
      { id: "A", x: 5, y: 0 },
      { id: "B", x: 9, y: 3 },
      { id: "C", x: 7, y: 8 },
      { id: "D", x: 2, y: 8 },
      { id: "E", x: 0, y: 3 },
      // Inner ring
      { id: "F", x: 5, y: 2 },
      { id: "G", x: 7, y: 4 },
      { id: "H", x: 6, y: 6 },
      { id: "I", x: 4, y: 6 },
      { id: "J", x: 3, y: 4 },
    ],
    ropes: [
      // Outer
      { id: "O1", fromPinId: "A", toPinId: "B" },
      { id: "O2", fromPinId: "B", toPinId: "C" },
      { id: "O3", fromPinId: "C", toPinId: "D" },
      { id: "O4", fromPinId: "D", toPinId: "E" },
      { id: "O5", fromPinId: "E", toPinId: "A" },
      // Inner
      { id: "I1", fromPinId: "F", toPinId: "G" },
      { id: "I2", fromPinId: "G", toPinId: "H" },
      { id: "I3", fromPinId: "H", toPinId: "I" },
      { id: "I4", fromPinId: "I", toPinId: "J" },
      { id: "I5", fromPinId: "J", toPinId: "F" },
      // Connectors
      { id: "C1", fromPinId: "A", toPinId: "F" },
      { id: "C2", fromPinId: "B", toPinId: "G" },
      { id: "C3", fromPinId: "C", toPinId: "H" },
      { id: "C4", fromPinId: "D", toPinId: "I" },
      { id: "C5", fromPinId: "E", toPinId: "J" },
    ],
  },
  {
    id: 8,
    name: "Quantum Cube",
    description: "Two concentric squares bound by diagonal channels.",
    difficulty: "Hard",
    parMoves: 14,
    pins: [
      { id: "A", x: 1, y: 1 },
      { id: "B", x: 8, y: 1 },
      { id: "C", x: 8, y: 8 },
      { id: "D", x: 1, y: 8 },
      { id: "E", x: 3, y: 3 },
      { id: "F", x: 6, y: 3 },
      { id: "G", x: 6, y: 6 },
      { id: "H", x: 3, y: 6 },
    ],
    ropes: [
      { id: "R1", fromPinId: "A", toPinId: "B" },
      { id: "R2", fromPinId: "B", toPinId: "C" },
      { id: "R3", fromPinId: "C", toPinId: "D" },
      { id: "R4", fromPinId: "D", toPinId: "A" },
      { id: "R5", fromPinId: "E", toPinId: "F" },
      { id: "R6", fromPinId: "F", toPinId: "G" },
      { id: "R7", fromPinId: "G", toPinId: "H" },
      { id: "R8", fromPinId: "H", toPinId: "E" },
      { id: "R9", fromPinId: "A", toPinId: "E" },
      { id: "R10", fromPinId: "B", toPinId: "F" },
      { id: "R11", fromPinId: "C", toPinId: "G" },
      { id: "R12", fromPinId: "D", toPinId: "H" },
      // Diagonal web lines
      { id: "R13", fromPinId: "E", toPinId: "G" },
    ],
  },
  {
    id: 9,
    name: "Tetrahedron Grid",
    description: "A three-dimensional structure ironed flat. Pull the faces apart.",
    difficulty: "Specialist",
    parMoves: 15,
    pins: [
      { id: "A", x: 4, y: 1 },
      { id: "B", x: 8, y: 8 },
      { id: "C", x: 1, y: 8 },
      // Inner vertices
      { id: "D", x: 4, y: 4 },
      { id: "E", x: 5, y: 6 },
      { id: "F", x: 3, y: 6 },
      { id: "G", x: 4, y: 8 },
    ],
    ropes: [
      { id: "R1", fromPinId: "A", toPinId: "B" },
      { id: "R2", fromPinId: "B", toPinId: "C" },
      { id: "R3", fromPinId: "C", toPinId: "A" },
      { id: "R4", fromPinId: "A", toPinId: "D" },
      { id: "R5", fromPinId: "B", toPinId: "E" },
      { id: "R6", fromPinId: "C", toPinId: "F" },
      { id: "R7", fromPinId: "D", toPinId: "E" },
      { id: "R8", fromPinId: "E", toPinId: "G" },
      { id: "R9", fromPinId: "G", toPinId: "F" },
      { id: "R10", fromPinId: "F", toPinId: "D" },
      { id: "R11", fromPinId: "D", toPinId: "G" },
    ],
  },
  {
    id: 10,
    name: "Octa-Node Matrix",
    description: "Symmetrical network of overlapping paths.",
    difficulty: "Specialist",
    parMoves: 18,
    pins: [
      { id: "A", x: 4, y: 1 },
      { id: "B", x: 7, y: 3 },
      { id: "C", x: 7, y: 6 },
      { id: "D", x: 4, y: 8 },
      { id: "E", x: 1, y: 6 },
      { id: "F", x: 1, y: 3 },
      { id: "G", x: 3, y: 4 },
      { id: "H", x: 5, y: 4 },
    ],
    ropes: [
      { id: "R1", fromPinId: "A", toPinId: "B" },
      { id: "R2", fromPinId: "B", toPinId: "C" },
      { id: "R3", fromPinId: "C", toPinId: "D" },
      { id: "R4", fromPinId: "D", toPinId: "E" },
      { id: "R5", fromPinId: "E", toPinId: "F" },
      { id: "R6", fromPinId: "F", toPinId: "A" },
      { id: "R7", fromPinId: "G", toPinId: "H" },
      { id: "R8", fromPinId: "G", toPinId: "A" },
      { id: "R9", fromPinId: "G", toPinId: "F" },
      { id: "R10", fromPinId: "G", toPinId: "E" },
      { id: "R11", fromPinId: "H", toPinId: "A" },
      { id: "R12", fromPinId: "H", toPinId: "B" },
      { id: "R13", fromPinId: "H", toPinId: "C" },
      { id: "R14", fromPinId: "H", toPinId: "D" },
      { id: "R15", fromPinId: "G", toPinId: "D" },
    ],
  },
  {
    id: 11,
    name: "Omega Loop",
    description: "An outer circular belt with a nested, connected grid inside.",
    difficulty: "Specialist",
    parMoves: 22,
    pins: [
      { id: "A", x: 4, y: 0 },
      { id: "B", x: 8, y: 2 },
      { id: "C", x: 8, y: 7 },
      { id: "D", x: 4, y: 9 },
      { id: "E", x: 1, y: 7 },
      { id: "F", x: 1, y: 2 },
      { id: "G", x: 3, y: 3 },
      { id: "H", x: 6, y: 3 },
      { id: "I", x: 6, y: 6 },
      { id: "J", x: 3, y: 6 },
    ],
    ropes: [
      { id: "R1", fromPinId: "A", toPinId: "B" },
      { id: "R2", fromPinId: "B", toPinId: "C" },
      { id: "R3", fromPinId: "C", toPinId: "D" },
      { id: "R4", fromPinId: "D", toPinId: "E" },
      { id: "R5", fromPinId: "E", toPinId: "F" },
      { id: "R6", fromPinId: "F", toPinId: "A" },
      { id: "R7", fromPinId: "G", toPinId: "H" },
      { id: "R8", fromPinId: "H", toPinId: "I" },
      { id: "R9", fromPinId: "I", toPinId: "J" },
      { id: "R10", fromPinId: "J", toPinId: "G" },
      { id: "R11", fromPinId: "A", toPinId: "G" },
      { id: "R12", fromPinId: "B", toPinId: "H" },
      { id: "R13", fromPinId: "C", toPinId: "I" },
      { id: "R14", fromPinId: "D", toPinId: "J" },
      { id: "R15", fromPinId: "E", toPinId: "J" },
      { id: "R16", fromPinId: "F", toPinId: "G" },
    ],
  },
  {
    id: 12,
    name: "The Neon Crown",
    description: "The ultimate knot. A beautiful high-density geometric crown. Clear it with precision.",
    difficulty: "Specialist",
    parMoves: 26,
    pins: [
      { id: "A", x: 1, y: 3 },
      { id: "B", x: 3, y: 1 },
      { id: "C", x: 6, y: 1 },
      { id: "D", x: 8, y: 3 },
      { id: "E", x: 8, y: 6 },
      { id: "F", x: 6, y: 8 },
      { id: "G", x: 3, y: 8 },
      { id: "H", x: 1, y: 6 },
      { id: "I", x: 3, y: 3 },
      { id: "J", x: 6, y: 3 },
      { id: "K", x: 6, y: 6 },
      { id: "L", x: 3, y: 6 },
    ],
    ropes: [
      { id: "R1", fromPinId: "A", toPinId: "B" },
      { id: "R2", fromPinId: "B", toPinId: "C" },
      { id: "R3", fromPinId: "C", toPinId: "D" },
      { id: "R4", fromPinId: "D", toPinId: "E" },
      { id: "R5", fromPinId: "E", toPinId: "F" },
      { id: "R6", fromPinId: "F", toPinId: "G" },
      { id: "R7", fromPinId: "G", toPinId: "H" },
      { id: "R8", fromPinId: "H", toPinId: "A" },
      { id: "R9", fromPinId: "I", toPinId: "J" },
      { id: "R10", fromPinId: "J", toPinId: "K" },
      { id: "R11", fromPinId: "K", toPinId: "L" },
      { id: "R12", fromPinId: "L", toPinId: "I" },
      { id: "R13", fromPinId: "A", toPinId: "I" },
      { id: "R14", fromPinId: "B", toPinId: "I" },
      { id: "R15", fromPinId: "C", toPinId: "J" },
      { id: "R16", fromPinId: "D", toPinId: "J" },
      { id: "R17", fromPinId: "E", toPinId: "K" },
      { id: "R18", fromPinId: "F", toPinId: "K" },
      { id: "R19", fromPinId: "G", toPinId: "L" },
      { id: "R20", fromPinId: "H", toPinId: "L" },
    ],
  },
];

// Return precompiled Campaign levels with scrambled starting states
export function getCampaignLevels(): Level[] {
  return CAMPAIGN_LEVELS_RAW.map(level => scrambleLevel(level));
}

/**
 * Generates a completely procedural planar graph level!
 * This operates by putting nodes on visual circles or clean zones, creating planar ropes, and then scrambling.
 */
export function generateProceduralLevel(id: number, difficulty: 'Easy' | 'Medium' | 'Hard'): Level {
  let pinCount = 5;
  if (difficulty === 'Medium') pinCount = 7;
  if (difficulty === 'Hard') pinCount = 9;

  // Let's generate pins on a polygon perimeter and some inside
  const pins: Pin[] = [];
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  // Solved layout: clean circle structure
  const centerX = 4.5;
  const centerY = 4.5;
  const radius = 3.5;

  for (let i = 0; i < pinCount; i++) {
    const angle = (2 * Math.PI * i) / pinCount;
    // Map to 10x10 coordinates rounded
    const x = Math.max(1, Math.min(8, Math.round(centerX + radius * Math.cos(angle))));
    const y = Math.max(1, Math.min(8, Math.round(centerY + radius * Math.sin(angle))));
    
    // Ensure uniqueness
    let finalX = x;
    let finalY = y;
    let isUnique = false;
    let fallbackOffset = 1;
    while (!isUnique) {
      isUnique = true;
      for (const p of pins) {
        if (p.x === finalX && p.y === finalY) {
          isUnique = false;
          break;
        }
      }
      if (!isUnique) {
        finalX = Math.max(1, Math.min(8, x + (fallbackOffset % 2 === 0 ? 1 : -1)));
        finalY = Math.max(1, Math.min(8, y + (fallbackOffset > 1 ? 1 : -1)));
        fallbackOffset++;
      }
    }

    pins.push({
      id: chars[i],
      x: finalX,
      y: finalY,
    });
  }

  // Create ropes: connect around loop, and some inner non-crossing lines
  const ropes: Rope[] = [];
  let ropeIdx = 1;

  for (let i = 0; i < pinCount; i++) {
    const nextIdx = (i + 1) % pinCount;
    ropes.push({
      id: `R${ropeIdx++}`,
      fromPinId: pins[i].id,
      toPinId: pins[nextIdx].id,
    });
  }

  // Add inner planar connections greedily (non-crossing in solved state)
  const maxExtraRopes = difficulty === 'Easy' ? 1 : difficulty === 'Medium' ? 3 : 5;
  let addedExtra = 0;

  for (let i = 0; i < pinCount; i++) {
    for (let j = i + 2; j < pinCount; j++) {
      if (addedExtra >= maxExtraRopes) break;
      // Skip if closed loop connector
      if (i === 0 && j === pinCount - 1) continue;

      const p1 = pins[i];
      const p2 = pins[j];

      // Check if this new edge crosses any existing edge in the solved coordinate layout
      let crosses = false;
      for (const existingRope of ropes) {
        const ep1 = pins.find(p => p.id === existingRope.fromPinId)!;
        const ep2 = pins.find(p => p.id === existingRope.toPinId)!;

        // Skip shared endpoints
        if (ep1.id === p1.id || ep1.id === p2.id || ep2.id === p1.id || ep2.id === p2.id) {
          continue;
        }

        if (checkIntersection(p1, p2, ep1, ep2)) {
          crosses = true;
          break;
        }
      }

      if (!crosses) {
        ropes.push({
          id: `R${ropeIdx++}`,
          fromPinId: p1.id,
          toPinId: p2.id,
        });
        addedExtra++;
      }
    }
  }

  const levelRaw: Omit<Level, 'scrambledPins'> = {
    id,
    name: `Knot ${difficulty}-${id}`,
    description: `A procedurally generated ${difficulty} knot. Untangle the neural filaments.`,
    difficulty: difficulty === 'Hard' ? 'Hard' : (difficulty === 'Medium' ? 'Medium' : 'Easy'),
    parMoves: pinCount + addedExtra,
    pins,
    ropes,
  };

  return scrambleLevel(levelRaw);
}
