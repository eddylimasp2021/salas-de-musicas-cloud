import React, { useState, useEffect } from "react";
import { SoundfontEngine } from "@/lib/soundfont-engine";
import { Button } from "@/components/ui/button";

const CIRCLE_DATA = [
  {
    index: 0,
    major: "C",
    minor: "Am",
    signature: 0,
    type: "natural",
    accidentals: [],
    chords: ["C", "Dm", "Em", "F", "G", "Am", "Bdim"],
  },
  {
    index: 1,
    major: "G",
    minor: "Em",
    signature: 1,
    type: "#",
    accidentals: ["F#"],
    chords: ["G", "Am", "Bm", "C", "D", "Em", "F#dim"],
  },
  {
    index: 2,
    major: "D",
    minor: "Bm",
    signature: 2,
    type: "#",
    accidentals: ["F#", "C#"],
    chords: ["D", "Em", "F#m", "G", "A", "Bm", "C#dim"],
  },
  {
    index: 3,
    major: "A",
    minor: "F#m",
    signature: 3,
    type: "#",
    accidentals: ["F#", "C#", "G#"],
    chords: ["A", "Bm", "C#m", "D", "E", "F#m", "G#dim"],
  },
  {
    index: 4,
    major: "E",
    minor: "C#m",
    signature: 4,
    type: "#",
    accidentals: ["F#", "C#", "G#", "D#"],
    chords: ["E", "F#m", "G#m", "A", "B", "C#m", "D#dim"],
  },
  {
    index: 5,
    major: "B",
    minor: "G#m",
    signature: 5,
    type: "#",
    accidentals: ["F#", "C#", "G#", "D#", "A#"],
    chords: ["B", "C#m", "D#m", "E", "F#", "G#m", "A#dim"],
  },
  {
    index: 6,
    major: "F#",
    minor: "D#m",
    signature: 6,
    type: "#",
    accidentals: ["F#", "C#", "G#", "D#", "A#", "E#"],
    chords: ["F#", "G#m", "A#m", "B", "C#", "D#m", "E#dim"],
    majorAlt: "Gb",
    minorAlt: "Ebm",
  },
  {
    index: 7,
    major: "Db",
    minor: "Bbm",
    signature: 5,
    type: "b",
    accidentals: ["Bb", "Eb", "Ab", "Db", "Gb"],
    chords: ["Db", "Ebm", "Fm", "Gb", "Ab", "Bbm", "Cdim"],
  },
  {
    index: 8,
    major: "Ab",
    minor: "Fm",
    signature: 4,
    type: "b",
    accidentals: ["Bb", "Eb", "Ab", "Db"],
    chords: ["Ab", "Bbm", "Cm", "Db", "Eb", "Fm", "Gdim"],
  },
  {
    index: 9,
    major: "Eb",
    minor: "Cm",
    signature: 3,
    type: "b",
    accidentals: ["Bb", "Eb", "Ab"],
    chords: ["Eb", "Fm", "Gm", "Ab", "Bb", "Cm", "Ddim"],
  },
  {
    index: 10,
    major: "Bb",
    minor: "Gm",
    signature: 2,
    type: "b",
    accidentals: ["Bb", "Eb"],
    chords: ["Bb", "Cm", "Dm", "Eb", "F", "Gm", "Adim"],
  },
  {
    index: 11,
    major: "F",
    minor: "Dm",
    signature: 1,
    type: "b",
    accidentals: ["Bb"],
    chords: ["F", "Gm", "Am", "Bb", "C", "Dm", "Edim"],
  },
];

const noteToMidi: Record<string, number> = {
  C: 60,
  "C#": 61,
  Db: 61,
  D: 62,
  "D#": 63,
  Eb: 63,
  E: 64,
  F: 65,
  "F#": 66,
  Gb: 66,
  G: 67,
  "G#": 68,
  Ab: 68,
  A: 69,
  "A#": 70,
  Bb: 70,
  B: 71,
  Cb: 71,
  "E#": 65,
};

// Arredonda para 3 casas: evita divergência de ponto flutuante entre SSR e cliente
const r3 = (n: number) => Math.round(n * 1000) / 1000;

function getWedgePath(rIn: number, rOut: number, startAngle: number, endAngle: number) {
  const start = ((startAngle - 90) * Math.PI) / 180;
  const end = ((endAngle - 90) * Math.PI) / 180;

  const x1In = r3(rIn * Math.cos(start));
  const y1In = r3(rIn * Math.sin(start));
  const x1Out = r3(rOut * Math.cos(start));
  const y1Out = r3(rOut * Math.sin(start));

  const x2Out = r3(rOut * Math.cos(end));
  const y2Out = r3(rOut * Math.sin(end));
  const x2In = r3(rIn * Math.cos(end));
  const y2In = r3(rIn * Math.sin(end));

  const largeArcFlag = endAngle - startAngle <= 180 ? 0 : 1;

  return `M ${x1In} ${y1In} L ${x1Out} ${y1Out} A ${rOut} ${rOut} 0 ${largeArcFlag} 1 ${x2Out} ${y2Out} L ${x2In} ${y2In} A ${rIn} ${rIn} 0 ${largeArcFlag} 0 ${x1In} ${y1In} Z`;
}

export function CircleOfFifths() {
  const [selected, setSelected] = useState(0);
  const [engine, setEngine] = useState<SoundfontEngine | null>(null);
  const [activeChord, setActiveChord] = useState<string | null>(null);

  useEffect(() => {
    // Usamos violão/guitar-acoustic pois soa maravilhoso para acordes, já que o SoundfontEngine ainda não mapeia piano.
    const newEngine = new SoundfontEngine("guitar-acoustic");
    setEngine(newEngine);
  }, []);

  const playChord = (chordName: string) => {
    if (!engine) return;

    // Regex para extrair a Tônica e o Tipo (menor, diminuto, etc)
    const match = chordName.match(/^([A-G][#b]?)(m|dim)?$/);
    if (!match) return;
    const root = match[1];
    const type = match[2] || "M";

    let rootMidi = noteToMidi[root];
    if (!rootMidi) return;

    // Ajustar oitava (Dó central = 60, mas queremos o acorde em C3/C4 dependendo da nota)
    if (rootMidi > 67) rootMidi -= 12;

    let intervals: number[] = [];
    if (type === "M")
      intervals = [0, 4, 7]; // Acorde Maior
    else if (type === "m")
      intervals = [0, 3, 7]; // Acorde menor
    else if (type === "dim") intervals = [0, 3, 6]; // Acorde diminuto

    setActiveChord(chordName);

    intervals.forEach((i) => {
      engine.playNote(rootMidi + i, `chord-${rootMidi + i}`);
    });

    setTimeout(() => {
      setActiveChord(null);
      intervals.forEach((i) => {
        engine.stopNote(`chord-${rootMidi + i}`, 1.5);
      });
    }, 1200);
  };

  const selectedData = CIRCLE_DATA.find((d) => d.index === selected)!;

  return (
    <div className="flex flex-col xl:flex-row gap-8 items-start w-full max-w-6xl mx-auto p-4">
      {/* Gráfico da Roda */}
      <div className="w-full xl:w-2/3 bg-white p-8 rounded-xl shadow-sm border border-zinc-200 flex justify-center items-center overflow-hidden">
        <svg viewBox="-260 -260 520 520" className="w-full max-w-[600px] h-auto drop-shadow-md">
          {/* Fatias e Textos */}
          {CIRCLE_DATA.map((item) => {
            const angle = item.index * 30;
            const theta = (angle * Math.PI) / 180;
            const start = angle - 15;
            const end = angle + 15;

            const isSelected = selected === item.index;

            const outerWedge = getWedgePath(140, 240, start, end);
            const innerWedge = getWedgePath(70, 140, start, end);

            const ox = r3(190 * Math.sin(theta));
            const oy = r3(-190 * Math.cos(theta));

            const ix = r3(105 * Math.sin(theta));
            const iy = r3(-105 * Math.cos(theta));

            // Armadura de clave no anel externo? Não, podemos pôr fora do círculo (raio 250)
            const sx = r3(250 * Math.sin(theta));
            const sy = r3(-250 * Math.cos(theta));

            return (
              <g key={item.major}>
                {/* Fatia Maior (Externa) */}
                <path
                  d={outerWedge}
                  fill={isSelected ? "#3b82f6" : "#ffffff"}
                  stroke="#e4e4e7"
                  strokeWidth="2"
                  className="cursor-pointer transition-colors duration-300 hover:fill-blue-100"
                  onClick={() => setSelected(item.index)}
                />
                <text
                  x={ox}
                  y={oy}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className={`text-2xl font-bold pointer-events-none transition-colors duration-300 ${isSelected ? "fill-white" : "fill-zinc-800"}`}
                >
                  {item.major}
                  {item.majorAlt ? (
                    <tspan x={ox} y={oy + 20} className="text-sm">
                      /{item.majorAlt}
                    </tspan>
                  ) : null}
                </text>

                {/* Fatia Menor (Interna) */}
                <path
                  d={innerWedge}
                  fill={isSelected ? "#60a5fa" : "#f4f4f5"}
                  stroke="#e4e4e7"
                  strokeWidth="2"
                  className="cursor-pointer transition-colors duration-300 hover:fill-blue-200"
                  onClick={() => setSelected(item.index)}
                />
                <text
                  x={ix}
                  y={iy}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className={`text-lg font-semibold pointer-events-none transition-colors duration-300 ${isSelected ? "fill-white" : "fill-zinc-600"}`}
                >
                  {item.minor}
                  {item.minorAlt ? (
                    <tspan x={ix} y={iy + 15} className="text-xs">
                      /{item.minorAlt}
                    </tspan>
                  ) : null}
                </text>

                {/* Info da Armadura ao redor do círculo */}
                <text
                  x={sx}
                  y={sy}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className={`text-sm font-medium pointer-events-none ${isSelected ? "fill-blue-600" : "fill-zinc-400"}`}
                >
                  {item.signature > 0 ? `${item.signature}${item.type}` : ""}
                </text>
              </g>
            );
          })}

          {/* Círculo Central Vazado */}
          <circle cx="0" cy="0" r="70" fill="#ffffff" stroke="#e4e4e7" strokeWidth="2" />
          <text x="0" y="-10" textAnchor="middle" className="fill-zinc-400 text-sm font-medium">
            Armadura
          </text>
          <text x="0" y="15" textAnchor="middle" className="fill-zinc-800 text-3xl font-bold">
            {selectedData.signature === 0 ? "C" : `${selectedData.signature}${selectedData.type}`}
          </text>
        </svg>
      </div>

      {/* Painel Lateral - Informações da Tonalidade */}
      <div className="w-full xl:w-1/3 flex flex-col gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-zinc-200">
          <h2 className="text-2xl font-bold text-zinc-900 mb-1">
            Tonalidade: {selectedData.major} Maior
          </h2>
          <p className="text-zinc-500 mb-6">Relativa Menor: {selectedData.minor} Menor</p>

          <div className="mb-6">
            <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-3">
              Armadura de Clave
            </h3>
            <div className="flex gap-2 flex-wrap">
              {selectedData.accidentals.length === 0 ? (
                <span className="px-3 py-1 bg-zinc-100 text-zinc-600 rounded-md font-medium">
                  Sem acidentes (Naturais)
                </span>
              ) : (
                selectedData.accidentals.map((acc) => (
                  <span
                    key={acc}
                    className="px-3 py-1 bg-blue-50 text-blue-700 rounded-md font-bold border border-blue-100 shadow-sm"
                  >
                    {acc}
                  </span>
                ))
              )}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-3">
              Campo Harmônico
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {selectedData.chords.map((chord, index) => {
                const degrees = ["I", "ii", "iii", "IV", "V", "vi", "vii°"];
                return (
                  <button
                    key={chord}
                    onClick={() => playChord(chord)}
                    className={`flex flex-col items-center justify-center p-3 rounded-lg border transition-all ${activeChord === chord ? "bg-blue-600 text-white border-blue-600 scale-95" : "bg-white text-zinc-800 border-zinc-200 hover:border-blue-300 hover:bg-blue-50"}`}
                  >
                    <span className="text-xs opacity-70 mb-1">{degrees[index]}</span>
                    <span className="text-lg font-bold">{chord}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-zinc-400 mt-4 text-center italic">
              Clique nos acordes para ouvir!
            </p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-100">
          <h3 className="text-blue-800 font-semibold mb-2">Dica de Teoria</h3>
          <p className="text-blue-600/80 text-sm leading-relaxed">
            A Roda das Quintas ajuda a entender a relação entre os tons. Movendo-se no sentido
            horário, cada tom está um intervalo de <strong>Quinta Justa</strong> acima e adiciona um
            Sustenido (#) à armadura. No sentido anti-horário, desce uma Quinta e adiciona um Bemol
            (b).
          </p>
        </div>
      </div>
    </div>
  );
}
