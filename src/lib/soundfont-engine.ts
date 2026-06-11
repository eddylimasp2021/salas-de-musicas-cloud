export class SoundfontEngine {
  audioCtx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  buffers: Map<string, AudioBuffer> = new Map();
  activeSources: Map<string, { source: AudioBufferSourceNode; gain: GainNode }> = new Map();
  volume: number = 0.5;
  loading: boolean = false;
  instrumentName: string = '';
  base64Cache: Map<string, string> = new Map();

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
    if (this.audioCtx.state === 'suspended') {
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
    if (this.base64Cache.size > 0 || this.loading) return;
    this.loading = true;
    try {
      const url = `https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/${this.instrumentName}-mp3.js`;
      const res = await fetch(url);
      const text = await res.text();
      
      const matches = [...text.matchAll(/"([A-Gb#]+\d)":\s*"([^"]+)"/g)];
      for (const match of matches) {
        let note = match[1];
        // handle flats, gleitz uses 'b' (e.g. Bb3), replace with sharp if necessary or just keep it
        this.base64Cache.set(note, match[2]);
      }
    } catch (e) {
      console.error('Failed to load soundfont', e);
    } finally {
      this.loading = false;
    }
  }

  async getBuffer(note: string) {
    if (this.buffers.has(note)) return this.buffers.get(note);
    if (!this.audioCtx) return null;

    if (this.base64Cache.size === 0 && !this.loading) {
      await this.loadSoundfont();
    }
    // wait if loading
    while (this.loading) {
      await new Promise(r => setTimeout(r, 100));
    }

    const base64URI = this.base64Cache.get(note);
    if (!base64URI) return null;

    try {
      const base64Data = base64URI.split(',')[1];
      const binaryStr = window.atob(base64Data);
      const len = binaryStr.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }
      const audioBuffer = await this.audioCtx.decodeAudioData(bytes.buffer);
      this.buffers.set(note, audioBuffer);
      return audioBuffer;
    } catch (e) {
      console.error('Failed to decode buffer for', note, e);
      return null;
    }
  }

  // MIDI to note name helper
  midiToNoteName(midi: number) {
    const notes = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
    const octave = Math.floor(midi / 12) - 1;
    const note = notes[midi % 12];
    return `${note}${octave}`;
  }

  async playNote(midiNote: number, id: string = midiNote.toString()) {
    this.init();
    if (!this.audioCtx || !this.masterGain) return;

    if (this.activeSources.has(id)) {
      this.stopNote(id, 0.1); // Quick fade out for same note
    }

    const noteName = this.midiToNoteName(midiNote);
    
    // Nearest note logic if exact note not found (some soundfonts skip notes)
    let targetNote = noteName;
    let offset = 0;
    
    // Ensure cache is loaded
    if (this.base64Cache.size === 0) {
       await this.loadSoundfont();
    }

    if (!this.base64Cache.has(noteName)) {
      // Find nearest
      let minDist = 100;
      let bestMidi = midiNote;
      for (const key of this.base64Cache.keys()) {
        const keyMidi = this.noteNameToMidi(key);
        const dist = Math.abs(keyMidi - midiNote);
        if (dist < minDist) {
          minDist = dist;
          bestMidi = keyMidi;
          targetNote = key;
        }
      }
      offset = midiNote - bestMidi;
    }

    let buffer = await this.getBuffer(targetNote);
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
    gain.gain.setValueAtTime(1, this.audioCtx.currentTime);
    
    source.connect(gain);
    gain.connect(this.masterGain);

    source.start();
    this.activeSources.set(id, { source, gain });
  }

  noteNameToMidi(noteName: string) {
    const notes = { 'C':0, 'Db':1, 'C#':1, 'D':2, 'Eb':3, 'D#':3, 'E':4, 'F':5, 'Gb':6, 'F#':6, 'G':7, 'Ab':8, 'G#':8, 'A':9, 'Bb':10, 'A#':10, 'B':11 };
    const note = noteName.match(/^[A-G][b#]?/)?.[0];
    const octave = parseInt(noteName.replace(/^[A-G][b#]?/, ''));
    if (!note || isNaN(octave)) return 60;
    return (octave + 1) * 12 + notes[note as keyof typeof notes];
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
}
