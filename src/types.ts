/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Point {
  x: number;
  y: number;
}

export interface Pin {
  id: string;
  x: number; // Grid X (0 to 9)
  y: number; // Grid Y (0 to 9)
  label?: string;
}

export interface Rope {
  id: string;
  fromPinId: string;
  toPinId: string;
}

export interface Intersection {
  id: string;
  x: number; // Visual X coordinate (0-9 decimal range)
  y: number; // Visual Y coordinate (0-9 decimal range)
  rope1Id: string;
  rope2Id: string;
}

export interface Level {
  id: number;
  name: string;
  description: string;
  pins: Pin[]; // In their solved positions
  ropes: Rope[];
  scrambledPins: Pin[]; // Scrambled starting positions
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Specialist';
  parMoves: number;
}

export interface UserProgress {
  levelId: number;
  completed: boolean;
  bestMoves: number;
  bestTime: number; // in seconds
}
