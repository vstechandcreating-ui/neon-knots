/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class AudioSynthManager {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;

  constructor() {
    // AudioContext will be lazily initialized on first user interaction
  }

  private initContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public toggleMute() {
    this.isMuted = !this.isMuted;
    return this.isMuted;
  }

  public getMutedState(): boolean {
    return this.isMuted;
  }

  private createOscillator(
    type: OscillatorType,
    freq: number,
    duration: number,
    gainStart: number,
    gainEnd: number = 0.001
  ) {
    if (this.isMuted) return null;
    this.initContext();
    if (!this.ctx) return null;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

    gainNode.gain.setValueAtTime(gainStart, this.ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(gainEnd, this.ctx.currentTime + duration);

    osc.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    return { osc, gainNode };
  }

  public playClick() {
    const sound = this.createOscillator('sine', 1200, 0.04, 0.08);
    if (sound) {
      sound.osc.start();
      sound.osc.stop(this.ctx!.currentTime + 0.04);
    }
  }

  public playTick() {
    const sound = this.createOscillator('triangle', 600, 0.02, 0.04);
    if (sound) {
      sound.osc.start();
      sound.osc.stop(this.ctx!.currentTime + 0.02);
    }
  }

  public playSnap() {
    const sound = this.createOscillator('sine', 150, 0.1, 0.15);
    if (sound) {
      sound.osc.start();
      sound.osc.stop(this.ctx!.currentTime + 0.1);
    }
  }

  public playResolved() {
    // Beautiful brief dual-tone arpeggio
    const now = this.ctx ? this.ctx.currentTime : 0;
    
    // Note 1
    const sound1 = this.createOscillator('sine', 523.25, 0.15, 0.08); // C5
    if (sound1) {
      sound1.osc.start(now);
      sound1.osc.stop(now + 0.15);
    }
    
    // Note 2 slightly delayed
    setTimeout(() => {
      const sound2 = this.createOscillator('sine', 659.25, 0.2, 0.08); // E5
      if (sound2) {
        sound2.osc.start();
        sound2.osc.stop(this.ctx!.currentTime + 0.2);
      }
    }, 60);
  }

  public playTangled() {
    const sound = this.createOscillator('triangle', 180, 0.15, 0.1); // Low dissonant note
    if (sound) {
      // Small pitch ramp down
      sound.osc.frequency.exponentialRampToValueAtTime(120, this.ctx!.currentTime + 0.15);
      sound.osc.start();
      sound.osc.stop(this.ctx!.currentTime + 0.15);
    }
  }

  public playLevelComplete() {
    this.initContext();
    if (!this.ctx || this.isMuted) return;

    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C Major scale arpeggio
    const now = this.ctx.currentTime;

    notes.forEach((freq, idx) => {
      const delay = idx * 0.12;
      const duration = 0.6;
      
      const sound = this.createOscillator('sine', freq, duration, 0.06);
      if (sound) {
        // Soft reverb-like release
        sound.osc.frequency.setValueAtTime(freq, now + delay);
        sound.osc.start(now + delay);
        sound.osc.stop(now + delay + duration);
      }
    });

    // Warm bass chord supporting the arpeggio
    const bassNotes = [130.81, 164.81]; // C3, E3
    bassNotes.forEach((freq) => {
      const sound = this.createOscillator('triangle', freq, 1.2, 0.08);
      if (sound) {
        sound.osc.start(now + 0.1);
        sound.osc.stop(now + 1.3);
      }
    });
  }
}

export const neonAudio = new AudioSynthManager();
