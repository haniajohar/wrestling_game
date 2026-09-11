// Procedural Audio Engine using Web Audio API (Zero external assets needed)
export class SoundManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isEnabled = true;
  }

  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.4, this.ctx.currentTime); // default comfortable volume
      this.masterGain.connect(this.ctx.destination);
    } catch (e) {
      console.warn("Web Audio API not supported in this browser.", e);
    }
  }

  // Play a simple button click/hover sound
  playClick(pitch = 220, duration = 0.08) {
    this.init();
    if (!this.ctx || !this.isEnabled) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.5, this.ctx.currentTime + duration);

    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  // Play authentic boxing jab / straight punch (leather snap + sub-bass punch thump + filtered air)
  playPunch() {
    this.init();
    if (!this.ctx || !this.isEnabled) return;

    const time = this.ctx.currentTime;

    // 1. Low-end punch body thump (sine drop 140Hz -> 45Hz)
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(140, time);
    subOsc.frequency.exponentialRampToValueAtTime(45, time + 0.12);
    subGain.gain.setValueAtTime(0.9, time);
    subGain.gain.exponentialRampToValueAtTime(0.01, time + 0.12);
    subOsc.connect(subGain);
    subGain.connect(this.masterGain);
    subOsc.start();
    subOsc.stop(time + 0.12);

    // 2. Leather glove crack (bandpass noise burst)
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.08);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, time);
    filter.Q.setValueAtTime(1.5, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.7, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + 0.08);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start();
  }

  // Play a heavy power hook / overhand punch (massive sub-bass impact + crunch)
  playKick() {
    this.init();
    if (!this.ctx || !this.isEnabled) return;

    const time = this.ctx.currentTime;
    
    // Heavy sub-bass earthquake boom (triangle wave drop 160Hz -> 28Hz)
    const osc = this.ctx.createOscillator();
    const gainOsc = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, time);
    osc.frequency.exponentialRampToValueAtTime(28, time + 0.28);
    gainOsc.gain.setValueAtTime(1.3, time);
    gainOsc.gain.exponentialRampToValueAtTime(0.01, time + 0.28);
    osc.connect(gainOsc);
    gainOsc.connect(this.masterGain);
    osc.start();
    osc.stop(time + 0.28);

    // Explosive glove crunch noise overlay
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.18);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, time);
    filter.frequency.exponentialRampToValueAtTime(90, time + 0.18);
    
    const gainNoise = this.ctx.createGain();
    gainNoise.gain.setValueAtTime(0.9, time);
    gainNoise.gain.exponentialRampToValueAtTime(0.01, time + 0.18);
    
    noise.connect(filter);
    filter.connect(gainNoise);
    gainNoise.connect(this.masterGain);
    noise.start();
  }

  // Play triple boxing ring bell (Ding! Ding! Ding!)
  playFightBell() {
    this.playBell();
    setTimeout(() => this.playBell(), 240);
    setTimeout(() => this.playBell(), 480);
  }

  // Play block clang sound (metallic high frequencies)
  playBlock() {
    this.init();
    if (!this.ctx || !this.isEnabled) return;

    const time = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(440, time);
    
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(659, time);

    gain.gain.setValueAtTime(0.4, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + 0.12);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.masterGain);

    osc1.start();
    osc2.start();
    osc1.stop(time + 0.12);
    osc2.stop(time + 0.12);
  }

  // Play counter electro-clash sound (pitch slide up)
  playCounter() {
    this.init();
    if (!this.ctx || !this.isEnabled) return;

    const time = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, time);
    osc.frequency.exponentialRampToValueAtTime(880, time + 0.25);

    gain.gain.setValueAtTime(0.5, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + 0.25);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start();
    osc.stop(time + 0.25);
  }

  // Play giant slam crash (explosive bass drop + long noise decay)
  playSlam() {
    this.init();
    if (!this.ctx || !this.isEnabled) return;

    const time = this.ctx.currentTime;

    // Bass drop
    const osc = this.ctx.createOscillator();
    const gainOsc = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(100, time);
    osc.frequency.exponentialRampToValueAtTime(20, time + 0.45);
    gainOsc.gain.setValueAtTime(1.2, time);
    gainOsc.gain.exponentialRampToValueAtTime(0.01, time + 0.45);
    osc.connect(gainOsc);
    gainOsc.connect(this.masterGain);
    osc.start();
    osc.stop(time + 0.45);

    // Long noise crash
    const bufferSize = this.ctx.sampleRate * 0.5;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, time);
    filter.frequency.exponentialRampToValueAtTime(50, time + 0.5);

    const gainNoise = this.ctx.createGain();
    gainNoise.gain.setValueAtTime(0.9, time);
    gainNoise.gain.exponentialRampToValueAtTime(0.01, time + 0.5);

    noise.connect(filter);
    filter.connect(gainNoise);
    gainNoise.connect(this.masterGain);
    noise.start();
  }

  // Play referee bell ringing (harmonic bell sound)
  playBell() {
    this.init();
    if (!this.ctx || !this.isEnabled) return;

    const time = this.ctx.currentTime;
    const frequencies = [880, 1200, 1500];
    
    frequencies.forEach((freq) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      
      gain.gain.setValueAtTime(0.25, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.8);
      
      osc.connect(gain);
      gain.connect(this.masterGain);
      
      osc.start();
      osc.stop(time + 0.8);
    });
  }

  // Play short counting beep
  playCountBeep(count = 1) {
    this.init();
    if (!this.ctx || !this.isEnabled) return;

    const time = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    const pitch = count === 3 ? 880 : 440; // high pitch for final count
    osc.frequency.setValueAtTime(pitch, time);

    gain.gain.setValueAtTime(0.5, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + 0.2);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start();
    osc.stop(time + 0.2);
  }

  startAmbientNoise() {
    this.init();
    if (!this.ctx || !this.isEnabled) return;
    if (this.ambientSource) return; // already running

    const bufferSize = this.ctx.sampleRate * 2.0;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.ambientSource = this.ctx.createBufferSource();
    this.ambientSource.buffer = buffer;
    this.ambientSource.loop = true;

    this.ambientFilter = this.ctx.createBiquadFilter();
    this.ambientFilter.type = 'lowpass';
    this.ambientFilter.frequency.setValueAtTime(320, this.ctx.currentTime);

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.setValueAtTime(0.04, this.ctx.currentTime); // quiet background murmur

    this.ambientSource.connect(this.ambientFilter);
    this.ambientFilter.connect(this.ambientGain);
    this.ambientGain.connect(this.masterGain);

    this.ambientSource.start();
  }

  stopAmbientNoise() {
    if (this.ambientSource) {
      try {
        this.ambientSource.stop();
      } catch (e) {}
      this.ambientSource = null;
      this.ambientFilter = null;
      this.ambientGain = null;
    }
  }

  playCrowdRoar(intensity = 1.0) {
    this.init();
    if (!this.ctx || !this.isEnabled) return;

    const time = this.ctx.currentTime;
    const duration = 1.5 + intensity * 1.5;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(250, time);
    filter.frequency.exponentialRampToValueAtTime(600 + intensity * 250, time + 0.35);
    filter.frequency.exponentialRampToValueAtTime(280, time + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, time);
    gain.gain.linearRampToValueAtTime(0.24 * intensity, time + 0.28);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    noise.start();
  }
}
export const soundManagerInstance = new SoundManager();
