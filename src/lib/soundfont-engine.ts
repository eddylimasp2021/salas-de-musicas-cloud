export class SoundfontEngine {
  audioCtx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  reverbNode: ConvolverNode | null = null;
  reverbGain: GainNode | null = null;
  buffers: Map<string, AudioBuffer> = new Map();
  activeSources: Set<{ id: string; source: AudioBufferSourceNode; gain: GainNode }> = new Set();
  volume: number = 0.5;
  instrumentName: string = "";

  constructor(instrumentName: string = "piano") {
    this.instrumentName = instrumentName;
  }

  // Generate a synthetic impulse response for the reverb (white noise + exponential decay)
  createImpulseResponse(duration: number, decay: number) {
    if (!this.audioCtx) return null;
    const length = this.audioCtx.sampleRate * duration;
    const impulse = this.audioCtx.createBuffer(2, length, this.audioCtx.sampleRate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);
    for (let i = 0; i < length; i++) {
      const n = i / length;
      const d = Math.pow(1 - n, decay);
      left[i] = (Math.random() * 2 - 1) * d;
      right[i] = (Math.random() * 2 - 1) * d;
    }
    return impulse;
  }

  init() {
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.audioCtx.destination);

      // Create Reverb
      this.reverbNode = this.audioCtx.createConvolver();
      const impulse = this.createImpulseResponse(2.0, 4.0);
      if (impulse) this.reverbNode.buffer = impulse;

      this.reverbGain = this.audioCtx.createGain();
      this.reverbGain.gain.value = 0.2; // 20% wet mix for a natural room sound

      this.reverbNode.connect(this.reverbGain);
      this.reverbGain.connect(this.masterGain);
    }
    if (this.audioCtx.state === "suspended") {
      this.audioCtx.resume();
    }
  }

  setVolume(vol: number) {
    this.volume = vol;
    if (this.masterGain) {
      this.masterGain.gain.value = vol;
    }
  }

  async loadSoundfont() {
    // Lazy loaded on play
  }

  getFolder() {
    if (this.instrumentName === "guitar-acoustic") return "guitar-acoustic";
    if (this.instrumentName === "guitar-electric") return "guitar-electric";
    if (this.instrumentName === "bass-electric") return "bass-electric";
    if (this.instrumentName === "drums") return "drums";
    if (this.instrumentName === "xylophone") return "xylophone";
    if (this.instrumentName === "glockenspiel") return "glockenspiel";
    return "ukulele"; // for guitar-nylon which is our uke
  }

  async getBuffer(folder: string, noteName: string) {
    const url = `/samples/${folder}/${noteName}.mp3`;
    if (this.buffers.has(url)) return this.buffers.get(url);
    if (!this.audioCtx) return null;

    try {
      const res = await fetch(url);
      const arrayBuffer = await res.arrayBuffer();
      const audioBuffer = await this.audioCtx.decodeAudioData(arrayBuffer);
      this.buffers.set(url, audioBuffer);
      return audioBuffer;
    } catch (e) {
      console.error("Failed to decode buffer for", url, e);
      return null;
    }
  }

  async playNote(midiNote: number, id: string = midiNote.toString(), time?: number) {
    this.init();
    if (!this.audioCtx || !this.masterGain) return;

    // Chimbau Mute Group
    if (id === "hihat" || id === "hihat-foot") {
      this.stopNote("hihat-open", 0.05);
    }

    let noteName = id;
    let offset = 0;

    if (this.instrumentName === "drums") {
      noteName = id;
    } else {
      const folder = this.getFolder();
      // If we try to play bass notes on a guitar soundfont, pitch shift the lowest E string (40) down
      if ((folder.startsWith("guitar") || folder === "ukulele") && midiNote < 40) {
        noteName = "40";
        offset = midiNote - 40;
      } else {
        noteName = midiNote.toString();
      }
      this.stopNote(id, 0.1);
    }

    const buffer = await this.getBuffer(this.getFolder(), noteName);
    if (!buffer) return;

    const source = this.audioCtx.createBufferSource();
    source.buffer = buffer;
    if (offset !== 0) {
      source.playbackRate.value = Math.pow(2, offset / 12);
    }

    const gain = this.audioCtx.createGain();
    const playTime = time !== undefined ? time : this.audioCtx.currentTime;
    
    // Humanize velocity: slight randomization in attack gain
    const velocity = 0.8 + Math.random() * 0.2;
    gain.gain.setValueAtTime(0.001, playTime);
    gain.gain.exponentialRampToValueAtTime(velocity, playTime + 0.005); // 5ms attack to avoid digital clicks

    // Connect to both direct out and reverb
    source.connect(gain);
    gain.connect(this.masterGain);
    if (this.reverbNode) {
      gain.connect(this.reverbNode);
    }

    source.start(playTime);
    
    const activeObj = { id, source, gain };
    this.activeSources.add(activeObj);
    
    source.onended = () => {
      this.activeSources.delete(activeObj);
    };
  }

  stopNote(id: string, fadeTime: number = 0.3) {
    if (!this.audioCtx) return;
    for (const active of this.activeSources) {
      if (active.id === id) {
        active.gain.gain.cancelScheduledValues(this.audioCtx.currentTime);
        active.gain.gain.setValueAtTime(active.gain.gain.value, this.audioCtx.currentTime);
        active.gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + fadeTime);
        active.source.stop(this.audioCtx.currentTime + fadeTime);
        this.activeSources.delete(active);
      }
    }
  }

  stopAll(fadeTime: number = 0.3) {
    if (!this.audioCtx) return;
    const uniqueIds = Array.from(new Set(Array.from(this.activeSources).map(a => a.id)));
    uniqueIds.forEach(id => {
      this.stopNote(id, fadeTime);
    });
  }

  switchInstrument(instrumentName: string) {
    this.instrumentName = instrumentName;
  }
}

