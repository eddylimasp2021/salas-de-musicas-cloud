import React, { useState } from "react";
import { toast } from "sonner";
import { Music, AlertCircle, ArrowLeft } from "lucide-react";
import { VirtualPiano } from "./virtual-piano";

const instruments = [
  {
    id: "piano",
    title: "Piano",
    description: "Toca o piano virtual e visualiza notas, acordes e escalas. Piano.",
    image: "https://www.musicca.com/images/piano.jpg"
  },
  {
    id: "guitarra",
    title: "Guitarra",
    description: "Toca a guitarra virtual e visualiza notas, acordes e escalas. Guitarra.",
    image: "https://www.musicca.com/images/guitar.jpg"
  },
  {
    id: "baixo",
    title: "Baixo",
    description: "Toca o baixo virtual e visualiza notas, acordes e escalas. Baixo.",
    image: "https://www.musicca.com/images/bass-guitar.jpg"
  },
  {
    id: "uquelele",
    title: "Uquelele",
    description: "Toca o uquelele virtual e visualiza notas, acordes, e escalas. Uquelele.",
    image: "https://www.musicca.com/files/images/main/ukulele.jpg"
  },
  {
    id: "bateria",
    title: "Bateria",
    description: "Toca a bateria virtual e pratica as tuas batidas e ritmos. Bateria.",
    image: "https://www.musicca.com/images/drums.jpg"
  },
  {
    id: "caixa-de-ritmos",
    title: "Caixa de ritmos",
    description: "Cria os teus próprios ritmos de bateria e ouve-os. Caixa de ritmos.",
    image: "https://www.musicca.com/images/drum-machine.jpg"
  },
  {
    id: "jogo-de-sinos",
    title: "Jogo de sinos",
    description: "Toca o jogo de sinos virtual e visualiza notas e escalas. Jogo de sinos.",
    image: "https://www.musicca.com/files/images/main/glockenspiel.jpg"
  },
  {
    id: "xilofone",
    title: "Xilofone",
    description: "Toca o xilofone virtual e visualiza notas e escalas. Xilofone.",
    image: "https://www.musicca.com/files/images/main/xylophone.jpg"
  }
];

const categories = [
  {
    title: "Teclas",
    items: ["Piano"]
  },
  {
    title: "Cordas",
    items: ["Guitarra", "Baixo", "Uquelele"]
  },
  {
    title: "Bateria",
    items: ["Bateria", "Caixa de ritmos"]
  },
  {
    title: "Percussão",
    items: ["Jogo de sinos", "Xilofone"]
  }
];

export function VirtualInstruments() {
  const [activeInstrument, setActiveInstrument] = useState<string | null>(null);

  const handleInstrumentClick = (instrumentName: string) => {
    if (instrumentName === "Piano") {
      setActiveInstrument("Piano");
    } else {
      toast(`O instrumento ${instrumentName} está em desenvolvimento!`, {
        icon: <AlertCircle className="h-5 w-5 text-amber-500" />,
        description: "Em breve você poderá tocá-lo diretamente aqui."
      });
    }
  };

  return (
    <div className="flex flex-col md:flex-row gap-8 bg-[#eeeeee] p-4 md:p-8 min-h-screen -mx-4 md:-mx-8">
      {/* Sidebar */}
      <aside className="w-full md:w-64 flex-shrink-0">
        <div className="bg-white shadow-sm overflow-hidden border border-gray-200">
          <div className="bg-[#78b350] text-white p-4 font-medium text-lg">
            Instrumentos
          </div>
          <div className="flex flex-col">
            {categories.map((category, idx) => (
              <div 
                key={idx} 
                className={`p-5 ${idx !== categories.length - 1 ? 'border-b border-gray-100' : ''}`}
              >
                <h3 className="font-semibold text-gray-800 text-base mb-2">
                  {category.title}
                </h3>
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

      {/* Main Content */}
      <main className="flex-1 max-w-5xl">
        {activeInstrument === "Piano" ? (
          <div className="bg-white p-6 shadow-sm border border-gray-200 min-h-screen">
            <button 
              onClick={() => setActiveInstrument(null)}
              className="flex items-center text-sm text-gray-500 hover:text-gray-900 mb-6 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-1" />
              Voltar aos instrumentos
            </button>
            <h1 className="text-3xl font-light text-gray-800 mb-10 border-b pb-4">
              Piano virtual
            </h1>
            <VirtualPiano />
          </div>
        ) : (
          <>
            <h1 className="text-3xl font-light text-gray-800 mb-6">
              Instrumentos virtuais
            </h1>
            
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
