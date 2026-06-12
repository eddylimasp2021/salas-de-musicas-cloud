import React, { useState } from "react";
import { toast } from "sonner";
import { Music, AlertCircle, ArrowLeft } from "lucide-react";
import { VirtualPiano } from "./virtual-piano";
import { VirtualStrings, Groove } from "./virtual-strings";
import { VirtualDrums } from "./virtual-drums";
import { VirtualXylophone } from "./virtual-xylophone";
import { VirtualGlockenspiel } from "./virtual-glockenspiel";
import { VirtualDrumMachine } from "./virtual-drum-machine";

const bassGrooves: Groove[] = [
  {
    name: "Rock / Pop (Colcheias)",
    tempo: 200,
    sequence: ["3-0", "3-0", "3-0", "3-0", "3-3", "3-3", "3-5", "3-5"],
  },
  {
    name: "Bossa Nova",
    tempo: 400,
    sequence: ["3-0", null, "2-2", null, "3-0", null, "2-2", null],
  },
  {
    name: "Samba / Pagode",
    tempo: 150,
    sequence: ["3-0", null, null, "3-0", "2-2", null, null, "2-2"], // Syncopated 16ths
  },
  {
    name: "Sertanejo / Forró",
    tempo: 250,
    sequence: ["3-0", null, "2-2", null, "3-0", null, "2-2", null], // Classic Dum-Pum-Dum-Pum marching feel
  },
  {
    name: "Reggae",
    tempo: 350,
    sequence: ["3-5", null, "3-5", null, "2-5", "2-5", "2-7", null], // Classic Stir It Up feel (A - D - E)
  },
  {
    name: "Funk / Disco (Oitavado)",
    tempo: 150,
    sequence: ["3-0", null, "1-2", null, "3-0", "3-0", "1-2", "1-0"],
  },
  {
    name: "Heavy Metal (Galope)",
    tempo: 120,
    sequence: ["3-0", null, "3-0", "3-0", "3-0", null, "3-0", "3-0", "3-3", null, "3-3", "3-3", "3-0", null, "3-0", "3-0"], // Real gallop: Dum _ da da
  },
  {
    name: "Walking Bass (Jazz)",
    tempo: 250,
    sequence: ["3-5", "2-4", "2-5", "2-6", "2-7", "1-4", "1-5", "1-6"], // A -> C# -> D -> D# -> E -> F# -> G -> G#
  },
];

const instruments = [
  {
    id: "piano",
    title: "Piano",
    description: "Toca o piano virtual e visualiza notas, acordes e escalas. Piano.",
    image: "https://www.musicca.com/images/piano.jpg",
  },
  {
    id: "guitarra",
    title: "Guitarra",
    description: "Toca a guitarra virtual e visualiza notas, acordes e escalas. Guitarra.",
    image: "https://www.musicca.com/images/guitar.jpg",
  },
  {
    id: "baixo",
    title: "Baixo",
    description: "Toca o baixo virtual e visualiza notas, acordes e escalas. Baixo.",
    image: "https://www.musicca.com/images/bass-guitar.jpg",
  },
  {
    id: "uquelele",
    title: "Uquelele",
    description: "Toca o uquelele virtual e visualiza notas, acordes, e escalas. Uquelele.",
    image: "https://www.musicca.com/files/images/main/ukulele.jpg",
  },
  {
    id: "bateria",
    title: "Bateria",
    description: "Toca a bateria virtual e pratica as tuas batidas e ritmos. Bateria.",
    image: "https://www.musicca.com/images/drums.jpg",
  },
  {
    id: "caixa-de-ritmos",
    title: "Caixa de ritmos",
    description: "Cria os teus próprios ritmos de bateria e ouve-os. Caixa de ritmos.",
    image: "https://www.musicca.com/images/drum-machine.jpg",
  },
  {
    id: "jogo-de-sinos",
    title: "Jogo de sinos",
    description: "Toca o jogo de sinos virtual e visualiza notas e escalas. Jogo de sinos.",
    image: "https://www.musicca.com/files/images/main/glockenspiel.jpg",
  },
  {
    id: "xilofone",
    title: "Xilofone",
    description: "Toca o xilofone virtual e visualiza notas e escalas. Xilofone.",
    image: "https://www.musicca.com/files/images/main/xylophone.jpg",
  },
];

const categories = [
  {
    title: "Teclas",
    items: ["Piano"],
  },
  {
    title: "Cordas",
    items: ["Guitarra", "Baixo", "Uquelele"],
  },
  {
    title: "Bateria",
    items: ["Bateria", "Caixa de ritmos"],
  },
  {
    title: "Percussão",
    items: ["Jogo de sinos", "Xilofone"],
  },
];

import { useLocation } from "@tanstack/react-router";

const melodicGrooves: Groove[] = [
  {
    name: "Rock / Pop (Colcheias)",
    tempo: 200,
    sequence: ["C4", "C4", "C4", "C4", "G3", "G3", "A3", "A3"],
  },
  {
    name: "Bossa Nova",
    tempo: 400,
    sequence: ["C4", null, "G3", null, "C4", null, "G3", null],
  },
  {
    name: "Samba / Pagode",
    tempo: 150,
    sequence: ["C4", null, null, "C4", "G3", null, null, "G3"],
  },
  {
    name: "Sertanejo / Forró",
    tempo: 250,
    sequence: ["C4", null, "G3", null, "C4", null, "G3", null],
  },
  {
    name: "Reggae",
    tempo: 350,
    sequence: ["C4", null, "C4", null, "G3", "G3", "G3", null],
  },
  {
    name: "Funk / Disco (Oitavado)",
    tempo: 150,
    sequence: ["C3", null, "C4", null, "C3", "C3", "C4", "B3"],
  },
  {
    name: "Walking Bass (Jazz)",
    tempo: 250,
    sequence: ["C4", "E4", "F4", "F#4", "G4", "E4", "C4", "G3"],
  },
  {
    name: "Arpejo Clássico",
    tempo: 200,
    sequence: ["C4", "E4", "G4", "C5", "G4", "E4", "C4", null],
  }
];

export function VirtualInstruments() {
  const location = useLocation();
  // In TanStack Router, location.search is an object, not a string
  const searchObj = location.search as any;
  const dataParam = searchObj?.data;

  const [activeInstrument, setActiveInstrument] = useState<string | null>(
    dataParam ? "Caixa de ritmos" : null
  );

  const handleInstrumentClick = (instrumentName: string) => {
    if (
      [
        "Piano",
        "Guitarra",
        "Baixo",
        "Uquelele",
        "Bateria",
        "Xilofone",
        "Caixa de ritmos",
        "Jogo de sinos",
      ].includes(instrumentName)
    ) {
      setActiveInstrument(instrumentName);
    } else {
      toast(`O instrumento ${instrumentName} está em desenvolvimento!`, {
        icon: <AlertCircle className="h-5 w-5 text-amber-500" />,
        description: "Em breve você poderá tocá-lo diretamente aqui.",
      });
    }
  };

  const renderActiveInstrument = () => {
    switch (activeInstrument) {
      case "Piano":
        return (
          <>
            <h1 className="text-3xl font-light text-white mb-10 border-b border-zinc-800 pb-4">
              Piano virtual
            </h1>
            <VirtualPiano grooves={melodicGrooves} />
          </>
        );
      case "Guitarra":
        return (
          <VirtualStrings
            title="Guitarra virtual"
            instrumentName="guitar-electric"
            openStrings={[64, 59, 55, 50, 45, 40]} // E4, B3, G3, D3, A2, E2
            fretsCount={22}
            description={
              <>
                <p className="text-sm leading-relaxed">
                  Usa o teclado do teu computador ou clica nas cordas da guitarra para a tocares. As
                  quatro filas de teclas com letras e números correspondem às quatro cordas
                  inferiores da guitarra.
                </p>
                <br />
                <p className="text-sm leading-relaxed">
                  Clica em "Marcar" para marcares notas no braço da guitarra quando clicares nelas.
                  Toca as notas marcadas clicando em "Tocar".
                </p>
              </>
            }
          />
        );
      case "Baixo":
        return (
          <VirtualStrings
            title="Baixo virtual"
            instrumentName="bass-electric"
            openStrings={[43, 38, 33, 28]} // G2, D2, A1, E1
            fretsCount={22}
            grooves={bassGrooves}
            description={
              <>
                <p className="text-sm leading-relaxed">
                  Usa o teclado do teu computador ou clica nas cordas do baixo para o tocares.
                </p>
                <br />
                <p className="text-sm leading-relaxed">
                  Clica em "Marcar" para marcares notas no braço do baixo quando clicares nelas.
                  Toca as notas marcadas clicando em "Tocar".
                </p>
              </>
            }
          />
        );
      case "Uquelele":
        return (
          <VirtualStrings
            title="Uquelele virtual"
            instrumentName="guitar-nylon" // Close enough to uke
            openStrings={[69, 64, 60, 67]} // A4, E4, C4, G4
            fretsCount={15}
            description={
              <>
                <p className="text-sm leading-relaxed">
                  Usa o teclado do teu computador ou clica nas cordas do uquelele para o tocares.
                </p>
                <br />
                <p className="text-sm leading-relaxed">
                  Clica em "Marcar" para marcares notas no braço do uquelele quando clicares nelas.
                  Toca as notas marcadas clicando em "Tocar".
                </p>
              </>
            }
          />
        );
      case "Bateria":
        return (
          <VirtualDrums
            title="Bateria virtual"
            description={
              <>
                <p className="text-sm leading-relaxed">
                  Toca a bateria virtual usando o teu rato ou o teclado do teu computador.
                </p>
                <br />
                <p className="text-sm leading-relaxed">
                  Podes usar as teclas indicadas abaixo para tocar cada elemento da bateria.
                </p>
              </>
            }
          />
        );
      case "Caixa de ritmos":
        return (
          <VirtualDrumMachine
            title="Caixa de ritmos"
            description={
              <>
                <p className="text-sm leading-relaxed">
                  Cria os teus próprios ritmos de bateria e ouve-os.
                </p>
              </>
            }
          />
        );
      case "Xilofone":
        return (
          <VirtualXylophone
            title="Xilofone virtual"
            description={
              <>
                <p className="mb-2">
                  O xilofone é um instrumento de percussão musical que consiste em barras de madeira
                  tocadas por baquetas.
                </p>
                <p>
                  Clique nas barras coloridas para tocar. As barras mais curtas produzem tons mais
                  agudos, enquanto as barras mais longas produzem tons mais graves.
                </p>
              </>
            }
          />
        );
      case "Jogo de sinos":
        return (
          <VirtualGlockenspiel
            title="Jogo de sinos virtual"
            description={
              <>
                <p className="mb-2">
                  O jogo de sinos (glockenspiel) é um instrumento de percussão semelhante ao
                  xilofone, mas com placas de metal ao invés de madeira.
                </p>
                <p>Seu som é mais brilhante e agudo. Clique nas placas metálicas para tocar.</p>
              </>
            }
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col md:flex-row gap-8 bg-[#eeeeee] p-4 md:p-8 min-h-screen -mx-4 md:-mx-8">
      {/* Sidebar */}
      <aside className="w-full md:w-64 flex-shrink-0">
        <div className="bg-white shadow-sm overflow-hidden border border-gray-200">
          <div className="bg-[#78b350] text-white p-4 font-medium text-lg">Instrumentos</div>
          <div className="flex flex-col">
            {categories.map((category, idx) => (
              <div
                key={idx}
                className={`p-5 ${idx !== categories.length - 1 ? "border-b border-gray-100" : ""}`}
              >
                <h3 className="font-semibold text-gray-800 text-base mb-2">{category.title}</h3>
                <ul className="flex flex-col gap-1">
                  {category.items.map((item, itemIdx) => (
                    <li
                      key={itemIdx}
                      className="text-gray-500 hover:text-gray-900 cursor-pointer text-sm"
                      onClick={() => handleInstrumentClick(item)}
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </aside>

      <main className="flex-1 max-w-5xl">
        {activeInstrument &&
        [
          "Piano",
          "Guitarra",
          "Baixo",
          "Uquelele",
          "Bateria",
          "Xilofone",
          "Caixa de ritmos",
          "Jogo de sinos",
        ].includes(activeInstrument) ? (
          <div
            className={`p-6 shadow-sm min-h-[calc(100vh-6rem)] ${
              activeInstrument === "Caixa de ritmos"
                ? "" // Deixa sem fundo escuro para ficar melhor
                : "bg-[#111] border border-[#222]"
            }`}
          >
            <button
              onClick={() => setActiveInstrument(null)}
              className={`flex items-center text-sm mb-6 transition-colors ${
                activeInstrument === "Caixa de ritmos"
                  ? "text-zinc-600 hover:text-zinc-900"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <ArrowLeft className="w-4 h-4 mr-1" />
              Voltar aos instrumentos
            </button>
            {renderActiveInstrument()}
          </div>
        ) : (
          <>
            <h1 className="text-3xl font-light text-gray-800 mb-6">Instrumentos virtuais</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {instruments.map((instrument) => (
                <div
                  key={instrument.id}
                  className="bg-white flex flex-col cursor-pointer transition-transform hover:-translate-y-1 shadow-sm border border-gray-200 overflow-hidden group"
                  onClick={() => handleInstrumentClick(instrument.title)}
                >
                  <div className="p-6 flex-1">
                    <h2 className="text-xl font-semibold text-gray-800 mb-2 group-hover:text-[#78b350] transition-colors">
                      {instrument.title}
                    </h2>
                    <p className="text-gray-600 text-sm leading-relaxed">
                      {instrument.description}
                    </p>
                  </div>
                  <div className="h-48 overflow-hidden bg-gray-100">
                    <img
                      src={instrument.image}
                      alt={instrument.title}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-500"
                    />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
