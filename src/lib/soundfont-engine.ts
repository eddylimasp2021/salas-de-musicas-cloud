export class SoundfontEngine {
  audioCtx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  buffers: Map<string, AudioBuffer> = new Map();
  activeSources: Map<string, { source: AudioBufferSourceNode; gain: GainNode }> = new Map();
  volume: number = 0.5;
  instrumentName: string = '';

  // Maps of available notes in the tonejs-instruments library for each type
  availableNotes: Record<string, string[]> = {
    'guitar-acoustic': ['F4', 'F3', 'F2', 'E4', 'E3', 'E2', 'D5', 'D4', 'D3', 'D2', 'C5', 'C4', 'C3', 'B4', 'B3', 'B2', 'A4', 'A3', 'A2', 'G4', 'G3', 'G2'],
    'guitar-nylon': ['Fs4', 'Fs3', 'Fs2', 'E4', 'E3', 'E2', 'Ds4', 'Ds3', 'D5', 'D4', 'D3', 'D2', 'Cs5', 'Cs4', 'Cs3', 'C5', 'C4', 'C3', 'B4', 'B3', 'B2', 'A4', 'A3', 'A2', 'Gs4', 'Gs3', 'Gs2', 'G4', 'G3', 'G2'],
    'bass-electric': ['As2', 'As1', 'As0', 'A2', 'A1', 'A0', 'Gs2', 'Gs1', 'Gs0', 'G2', 'G1', 'G0', 'Fs2', 'Fs1', 'Fs0', 'F2', 'F1', 'F0', 'E2', 'E1', 'E0', 'Ds2', 'Ds1', 'Ds0', 'D2', 'D1', 'D0', 'Cs2', 'Cs1', 'Cs0', 'C2', 'C1', 'C0', 'B2', 'B1', 'B0'],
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
    // We don't need to preload everything, we will lazy-load the notes
  }

  getSampleBaseUrl() {
    return `https://nbrosowsky.github.io/tonejs-instruments/samples/${this.instrumentName}/`;
  }

  async getBuffer(note: string) {
    if (this.buffers.has(note)) return this.buffers.get(note);
    if (!this.audioCtx) return null;

    try {
      // replace s with sharp for filename, since tonejs-instruments uses 's' for sharps
      const url = `${this.getSampleBaseUrl()}${note}.mp3`;
      const res = await fetch(url);
      const arrayBuffer = await res.arrayBuffer();
      const audioBuffer = await this.audioCtx.decodeAudioData(arrayBuffer);
      this.buffers.set(note, audioBuffer);
      return audioBuffer;
    } catch (e) {
      console.error('Failed to decode buffer for', note, e);
      return null;
    }
  }

  noteNameToMidi(noteName: string) {
    const notes: Record<string, number> = { 'C':0, 'Cs':1, 'D':2, 'Ds':3, 'E':4, 'F':5, 'Fs':6, 'G':7, 'Gs':8, 'A':9, 'As':10, 'B':11 };
    const note = noteName.match(/^[A-G]s?/)?.[0];
    const octave = parseInt(noteName.replace(/^[A-G]s?/, ''));
    if (!note || isNaN(octave)) return 60;
    return (octave + 1) * 12 + notes[note];
  }

  findBestSample(midiNote: number) {
    const notes = this.availableNotes[this.instrumentName] || this.availableNotes['guitar-acoustic'];
    let bestNote = notes[0];
    let bestMidi = this.noteNameToMidi(bestNote);
    let minDiff = Math.abs(midiNote - bestMidi);

    for (const note of notes) {
      const midi = this.noteNameToMidi(note);
      const diff = Math.abs(midiNote - midi);
      if (diff < minDiff) {
        minDiff = diff;
        bestNote = note;
        bestMidi = midi;
      }
    }
    return { note: bestNote, offset: midiNote - bestMidi };
  }

  async playNote(midiNote: number, id: string = midiNote.toString()) {
    this.init();
    if (!this.audioCtx || !this.masterGain) return;

    if (this.activeSources.has(id)) {
      this.stopNote(id, 0.1); 
    }

    const { note: targetNote, offset } = this.findBestSample(midiNote);
    const buffer = await this.getBuffer(targetNote);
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
