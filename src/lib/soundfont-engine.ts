export class SoundfontEngine {
  audioCtx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  buffers: Map<string, AudioBuffer> = new Map();
  activeSources: Map<string, { source: AudioBufferSourceNode; gain: GainNode }> = new Map();
  volume: number = 0.5;
  instrumentName: string = "";

  constructor(instrumentName: string) {
    this.instrumentName = instrumentName;
  }

  init() {
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.audioCtx.destination);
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

    if (this.activeSources.has(id)) {
      this.stopNote(id, 0.1);
    }

    let noteName = id;
    const offset = 0;

    if (this.instrumentName === "drums") {
      noteName = id; // id is "kick", "snare", etc.
    } else {
      noteName = midiNote.toString(); // We download exact notes
    }

    const buffer = await this.getBuffer(this.getFolder(), noteName);
    if (!buffer) return;

    if (this.activeSources.has(id) && this.activeSources.get(id)?.source.buffer) {
      this.stopNote(id, 0.05);
    }

    const source = this.audioCtx.createBufferSource();
    source.buffer = buffer;
    if (offset !== 0) {
      source.playbackRate.value = Math.pow(2, offset / 12);
    }

    const gain = this.audioCtx.createGain();
    const playTime = time !== undefined ? time : this.audioCtx.currentTime;
    
    gain.gain.setValueAtTime(1, playTime);

    source.connect(gain);
    gain.connect(this.masterGain);

    source.start(playTime);
    this.activeSources.set(id, { source, gain });
  }

  stopNote(id: string, fadeTime: number = 0.3) {
    if (!this.audioCtx) return;
    const active = this.activeSources.get(id);
    if (active) {
      active.gain.gain.cancelScheduledValues(this.audioCtx.currentTime);
      active.gain.gain.setValueAtTime(active.gain.gain.value, this.audioCtx.currentTime);
      active.gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + fadeTime);
      active.source.stop(this.audioCtx.currentTime + fadeTime);
      this.activeSources.delete(id);
    }
  }

  stopAll(fadeTime: number = 0.3) {
    if (!this.audioCtx) return;
    this.activeSources.forEach((_, id) => {
      this.stopNote(id, fadeTime);
    });
  }

  switchInstrument(instrumentName: string) {
    this.instrumentName = instrumentName;
  }
}
