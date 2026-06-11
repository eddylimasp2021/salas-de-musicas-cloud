export class SoundfontEngine {
  audioCtx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  buffers: Map<string, AudioBuffer> = new Map();
  activeSources: Map<string, { source: AudioBufferSourceNode; gain: GainNode }> = new Map();
  volume: number = 0.5;
  instrumentName: string = '';

  // Maps of available notes in the local samples
  availableNotes: Record<string, Record<string, number[]>> = {
    'guitar-acoustic': {
      'f': [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
      'h': [0, 1, 2, 3, 4, 5, 9],
      'g': [0, 1, 2, 3, 4],
      'd': [0, 1, 2, 3, 4, 5],
      'a': [0, 1, 2, 3, 4, 5],
      'e': [0, 1, 2, 3, 4, 5]
    },
    'bass-electric': {
      'g': [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
      'd': [0, 1, 2, 3, 4, 5],
      'a': [0, 1, 2, 3, 4, 5],
      'e': [0, 1, 2, 3, 4, 5]
    },
    'guitar-nylon': { // Used for Ukulele
      'a': [0, 1, 2, 3, 4, 5, 6, 7],
      'e': [0, 1, 2, 3, 4, 5, 6, 7],
      'c': [0, 1, 2, 3, 4, 5, 6, 7],
      'g': [0, 1, 2, 3, 4, 5, 6, 7]
    }
  };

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
    // Lazy loaded on play
  }

  getStringLetter(stringIdx: number): string {
    if (this.instrumentName === 'guitar-acoustic') {
      return ['f', 'h', 'g', 'd', 'a', 'e'][stringIdx] || 'e';
    } else if (this.instrumentName === 'bass-electric') {
      return ['g', 'd', 'a', 'e'][stringIdx] || 'e';
    } else if (this.instrumentName === 'guitar-nylon') {
      return ['a', 'e', 'c', 'g'][stringIdx] || 'a';
    }
    return 'e';
  }

  getFolder() {
    if (this.instrumentName === 'guitar-acoustic') return 'guitar';
    if (this.instrumentName === 'bass-electric') return 'bass';
    if (this.instrumentName === 'drums') return 'drums';
    if (this.instrumentName === 'xylophone') return 'xylophone';
    return 'ukulele'; // for guitar-nylon which is our uke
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
      console.error('Failed to decode buffer for', url, e);
      return null;
    }
  }

  findBestSample(stringIdx: number, requestedFret: number) {
    if (this.instrumentName === 'drums') {
      // For drums, the id is directly the note name
      return { noteName: requestedFret.toString(), offset: 0 };
    }
    if (this.instrumentName === 'xylophone') {
      // For xylophone, id is directly the midi note
      return { noteName: requestedFret.toString(), offset: 0 };
    }

    const letter = this.getStringLetter(stringIdx);
    const available = this.availableNotes[this.instrumentName]?.[letter] || [0];
    
    // find closest fret
    let closestFret = available[0];
    let minDiff = Math.abs(requestedFret - closestFret);
    
    for (const fret of available) {
      const diff = Math.abs(requestedFret - fret);
      if (diff < minDiff) {
        minDiff = diff;
        closestFret = fret;
      }
    }
    
    const offset = requestedFret - closestFret;
    return { noteName: `${letter}${closestFret}`, offset };
  }

  async playNote(midiNote: number, id: string = midiNote.toString()) {
    this.init();
    if (!this.audioCtx || !this.masterGain) return;

    if (this.activeSources.has(id)) {
      this.stopNote(id, 0.1); 
    }

    let noteName = id;
    let offset = 0;

    if (this.instrumentName === 'drums') {
      noteName = id; // id is "kick", "snare", etc.
    } else if (this.instrumentName === 'xylophone') {
      noteName = id; // id is "40", "42", etc.
      // If we don't have the exact xylophone note, we can implement closest-note pitch shifting later if needed.
    } else {
      // String logic: id format is "stringIdx-fretIdx"
      const [strIdxStr, fretIdxStr] = id.split('-');
      const stringIdx = parseInt(strIdxStr);
      const fretIdx = parseInt(fretIdxStr);
      if (isNaN(stringIdx) || isNaN(fretIdx)) return;
      const res = this.findBestSample(stringIdx, fretIdx);
      noteName = res.noteName;
      offset = res.offset;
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
    gain.gain.setValueAtTime(1, this.audioCtx.currentTime);
    
    source.connect(gain);
    gain.connect(this.masterGain);

    source.start();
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
}
