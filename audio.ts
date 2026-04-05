
class AudioManager {
  private ctx: AudioContext | null = null;

  private getContext() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return this.ctx;
  }

  private playTone(freq: number, type: OscillatorType, duration: number, volume: number = 0.1) {
    const ctx = this.getContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  playClick() {
    this.playTone(800, 'sine', 0.1, 0.05);
  }

  playFlip() {
    this.playTone(400, 'sine', 0.2, 0.05);
    setTimeout(() => this.playTone(600, 'sine', 0.2, 0.05), 50);
  }

  playSuccess() {
    const ctx = this.getContext();
    this.playTone(523.25, 'sine', 0.3, 0.1); // C5
    setTimeout(() => this.playTone(659.25, 'sine', 0.3, 0.1), 100); // E5
    setTimeout(() => this.playTone(783.99, 'sine', 0.4, 0.1), 200); // G5
  }

  playError() {
    this.playTone(150, 'sawtooth', 0.3, 0.05);
  }

  playNavigation() {
    this.playTone(300, 'sine', 0.1, 0.03);
  }
}

export const audioManager = new AudioManager();
