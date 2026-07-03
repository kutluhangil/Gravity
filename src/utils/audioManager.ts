/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class AudioManager {
  ctx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  droneGain: GainNode | null = null;
  osc1: OscillatorNode | null = null;
  osc2: OscillatorNode | null = null;
  filter: BiquadFilterNode | null = null;
  analyser: AnalyserNode | null = null;
  dataArray: Uint8Array | null = null;
  initialized = false;
  enabled = false;

  init() {
    if (this.initialized) return;
    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);

      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.value = 0.5;
      this.droneGain.connect(this.masterGain);

      // Create a drone sound
      this.osc1 = this.ctx.createOscillator();
      this.osc1.type = 'sine';
      this.osc1.frequency.value = 65.41; // C2

      this.osc2 = this.ctx.createOscillator();
      this.osc2.type = 'triangle';
      this.osc2.frequency.value = 98.00; // G2

      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 200;
      this.filter.Q.value = 2;

      this.osc1.connect(this.filter);
      this.osc2.connect(this.filter);
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
      this.filter.connect(this.analyser);
      this.analyser.connect(this.droneGain);

      this.osc1.start();
      this.osc2.start();

      this.initialized = true;
    } catch (e) {
      console.error('AudioContext creation failed', e);
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled && !this.initialized) {
      this.init();
    }
    if (this.ctx && this.ctx.state === 'suspended' && this.enabled) {
      this.ctx.resume();
    }
    if (!this.enabled && this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
    }
  }

  getAudioData(): number {
    if (!this.initialized || !this.enabled || !this.analyser || !this.dataArray) return 0;
    this.analyser.getByteFrequencyData(this.dataArray);
    let sum = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      sum += this.dataArray[i];
    }
    return sum / (this.dataArray.length * 255);
  }
  
  update(activeRatio: number, avgVelocity: number) {
    if (!this.initialized || !this.enabled || !this.ctx || !this.masterGain || !this.filter || !this.osc1) return;

    // Smoothly adjust master volume based on active particles
    const targetGain = Math.min(0.4, activeRatio * 1.5);
    this.masterGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.5);

    // Map average velocity to filter frequency (makes it brighter when moving fast)
    const targetFreq = 200 + Math.min(3000, avgVelocity * 100);
    this.filter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.2);

    // Detune slightly based on velocity for a chorus-like intense effect
    const detune = Math.min(50, avgVelocity * 2);
    this.osc1.detune.setTargetAtTime(detune, this.ctx.currentTime, 0.5);
  }
}

export const audioManager = new AudioManager();
