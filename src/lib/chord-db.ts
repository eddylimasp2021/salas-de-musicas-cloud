// src/lib/chord-db.ts

export type ChordType = "major" | "minor" | "7" | "m7" | "maj7" | "dim" | "aug" | "9";

export const CHORD_INTERVALS: Record<ChordType, number[]> = {
  major: [0, 4, 7],
  minor: [0, 3, 7],
  "7": [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
  "9": [0, 4, 7, 10, 14],
};

// Map of root notes to their index (0 = C, 1 = C#, etc.)
export const ROOT_NOTES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];

export const ROOT_INDEX: Record<string, number> = {
  C: 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
};

// A guitar shape is an array of 6 numbers: [E, A, D, G, B, e].
// -1 means muted, 0 means open, >0 means fret.
// If baseFret is > 1, the shape is drawn starting from that fret.
export interface GuitarChordShape {
  frets: number[];
  baseFret: number;
}

// Helper to generate movable barre chords
function makeBarreE(baseFret: number, type: ChordType): GuitarChordShape {
  // E form barre chord
  switch (type) {
    case "major":
      return {
        frets: [baseFret, baseFret + 2, baseFret + 2, baseFret + 1, baseFret, baseFret],
        baseFret: Math.max(1, baseFret - 1),
      };
    case "minor":
      return {
        frets: [baseFret, baseFret + 2, baseFret + 2, baseFret, baseFret, baseFret],
        baseFret: Math.max(1, baseFret - 1),
      };
    case "7":
      return {
        frets: [baseFret, baseFret + 2, baseFret, baseFret + 1, baseFret, baseFret],
        baseFret: Math.max(1, baseFret - 1),
      };
    case "m7":
      return {
        frets: [baseFret, baseFret + 2, baseFret, baseFret, baseFret, baseFret],
        baseFret: Math.max(1, baseFret - 1),
      };
    case "maj7":
      return {
        frets: [baseFret, -1, baseFret + 1, baseFret + 1, baseFret, baseFret],
        baseFret: Math.max(1, baseFret - 1),
      };
    case "dim":
      return {
        frets: [baseFret, -1, baseFret + 2, baseFret, baseFret + 1, -1],
        baseFret: Math.max(1, baseFret - 1),
      };
    case "aug":
      return {
        frets: [baseFret, baseFret + 3, baseFret + 2, baseFret + 1, baseFret + 1, baseFret],
        baseFret: Math.max(1, baseFret - 1),
      };
    case "9":
      return {
        frets: [baseFret, baseFret + 2, baseFret, baseFret + 1, baseFret + 2, baseFret + 2],
        baseFret: Math.max(1, baseFret - 1),
      };
  }
}

function makeBarreA(baseFret: number, type: ChordType): GuitarChordShape {
  // A form barre chord
  switch (type) {
    case "major":
      return {
        frets: [-1, baseFret, baseFret + 2, baseFret + 2, baseFret + 2, baseFret],
        baseFret: Math.max(1, baseFret - 1),
      };
    case "minor":
      return {
        frets: [-1, baseFret, baseFret + 2, baseFret + 2, baseFret + 1, baseFret],
        baseFret: Math.max(1, baseFret - 1),
      };
    case "7":
      return {
        frets: [-1, baseFret, baseFret + 2, baseFret, baseFret + 2, baseFret],
        baseFret: Math.max(1, baseFret - 1),
      };
    case "m7":
      return {
        frets: [-1, baseFret, baseFret + 2, baseFret, baseFret + 1, baseFret],
        baseFret: Math.max(1, baseFret - 1),
      };
    case "maj7":
      return {
        frets: [-1, baseFret, baseFret + 2, baseFret + 1, baseFret + 2, baseFret],
        baseFret: Math.max(1, baseFret - 1),
      };
    case "dim":
      return {
        frets: [-1, baseFret, baseFret + 1, baseFret + 2, baseFret + 1, -1],
        baseFret: Math.max(1, baseFret - 1),
      };
    case "aug":
      return {
        frets: [-1, baseFret, baseFret + 3, baseFret + 2, baseFret + 2, baseFret],
        baseFret: Math.max(1, baseFret - 1),
      };
    case "9":
      return {
        frets: [-1, baseFret, baseFret + 1, baseFret + 2, baseFret + 2, baseFret + 2],
        baseFret: Math.max(1, baseFret - 1),
      };
  }
}

// Hand-crafted open chords for better accuracy, fall back to CAGED barre shapes for others.
export function getGuitarShape(root: string, type: ChordType): GuitarChordShape {
  const rootStr = `${root}${type === "major" ? "" : type}`;

  // Specific Open Shapes
  const openShapes: Record<string, GuitarChordShape> = {
    C: { frets: [-1, 3, 2, 0, 1, 0], baseFret: 1 },
    Cminor: { frets: [-1, 3, 1, 0, 1, 3], baseFret: 1 }, // Cm open is rare, usually barre
    C7: { frets: [-1, 3, 2, 3, 1, 0], baseFret: 1 },
    Cm7: makeBarreA(3, "m7"),
    Cmaj7: { frets: [-1, 3, 2, 0, 0, 0], baseFret: 1 },

    D: { frets: [-1, -1, 0, 2, 3, 2], baseFret: 1 },
    Dminor: { frets: [-1, -1, 0, 2, 3, 1], baseFret: 1 },
    D7: { frets: [-1, -1, 0, 2, 1, 2], baseFret: 1 },
    Dm7: { frets: [-1, -1, 0, 2, 1, 1], baseFret: 1 },
    Dmaj7: { frets: [-1, -1, 0, 2, 2, 2], baseFret: 1 },

    E: { frets: [0, 2, 2, 1, 0, 0], baseFret: 1 },
    Eminor: { frets: [0, 2, 2, 0, 0, 0], baseFret: 1 },
    E7: { frets: [0, 2, 0, 1, 0, 0], baseFret: 1 },
    Em7: { frets: [0, 2, 0, 0, 0, 0], baseFret: 1 },
    Emaj7: { frets: [0, 2, 1, 1, 0, 0], baseFret: 1 },

    F: { frets: [1, 3, 3, 2, 1, 1], baseFret: 1 }, // Standard barre F
    Fmaj7: { frets: [-1, -1, 3, 2, 1, 0], baseFret: 1 },

    G: { frets: [3, 2, 0, 0, 0, 3], baseFret: 1 },
    G7: { frets: [3, 2, 0, 0, 0, 1], baseFret: 1 },
    Gmaj7: { frets: [3, 2, 0, 0, 0, 2], baseFret: 1 },

    A: { frets: [-1, 0, 2, 2, 2, 0], baseFret: 1 },
    Aminor: { frets: [-1, 0, 2, 2, 1, 0], baseFret: 1 },
    A7: { frets: [-1, 0, 2, 0, 2, 0], baseFret: 1 },
    Am7: { frets: [-1, 0, 2, 0, 1, 0], baseFret: 1 },
    Amaj7: { frets: [-1, 0, 2, 1, 2, 0], baseFret: 1 },

    B: makeBarreA(2, "major"),
    Bminor: makeBarreA(2, "minor"),
    B7: { frets: [-1, 2, 1, 2, 0, 2], baseFret: 1 },
  };

  if (openShapes[rootStr]) {
    return openShapes[rootStr];
  }

  // Fallback to CAGED system
  // We prefer E string root for E, F, F#, G, G#, A (frets 0 to 5)
  // We prefer A string root for Bb, B, C, C#, D, Eb (frets 1 to 6)

  const rootIndex = ROOT_INDEX[root];
  let eStringDist = rootIndex - ROOT_INDEX["E"];
  if (eStringDist < 0) eStringDist += 12;

  let aStringDist = rootIndex - ROOT_INDEX["A"];
  if (aStringDist < 0) aStringDist += 12;

  // Choose the shape that is lower on the neck
  if (eStringDist <= aStringDist && eStringDist !== 0) {
    return makeBarreE(eStringDist, type);
  } else {
    // If aStringDist is 0, it's A open chord which is handled above, but barre works too
    return makeBarreA(aStringDist, type);
  }
}

// Generate piano notes (MIDI numbers, 60 = Middle C)
export function getPianoNotes(root: string, type: ChordType, octave: number = 4): number[] {
  const rootIndex = ROOT_INDEX[root];
  const rootMidi = rootIndex + (octave + 1) * 12; // C4 = 60

  return CHORD_INTERVALS[type].map((interval) => rootMidi + interval);
}
