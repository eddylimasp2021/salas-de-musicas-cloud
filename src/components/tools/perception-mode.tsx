import React, { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

export function PerceptionMode() {
  const [taps, setTaps] = useState<number[]>([]);
  const [youtubeId, setYoutubeId] = useState("phOW-CZJWT0"); // Default Notorious B.I.G. - Love Is Everlasting
  const [videoInput, setVideoInput] = useState("https://www.youtube.com/watch?v=phOW-CZJWT0");
  const [currentBpm, setCurrentBpm] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);

  // Extract YouTube ID from URL
  const extractYoutubeId = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? match[2] : null;
  };

  const handleUpdateVideo = () => {
    const id = extractYoutubeId(videoInput);
    if (id) {
      setYoutubeId(id);
      resetTaps();
    } else {
      // If it's just the 11 character ID
      if (videoInput.length === 11) {
        setYoutubeId(videoInput);
        resetTaps();
      }
    }
  };

  const resetTaps = useCallback(() => {
    setTaps([]);
    setCurrentBpm(0);
  }, []);

  const handleTap = useCallback((e?: React.MouseEvent | TouchEvent | KeyboardEvent) => {
    // If we click the input or button, don't tap
    if (e && e.target && (((e.target as HTMLElement).tagName === "INPUT") || ((e.target as HTMLElement).tagName === "BUTTON"))) {
      return;
    }

    const now = Date.now();
    setTaps((prev) => {
      // If the last tap was more than 3 seconds ago, reset automatically to start fresh
      if (prev.length > 0 && now - prev[prev.length - 1] > 3000) {
        return [now];
      }
      
      const newTaps = [...prev, now];
      
      // Calculate BPM
      if (newTaps.length > 1) {
        // Average interval method
        // Total duration / number of intervals
        const totalDuration = newTaps[newTaps.length - 1] - newTaps[0];
        const avgInterval = totalDuration / (newTaps.length - 1);
        const bpm = Math.round(60000 / avgInterval);
        setCurrentBpm(bpm);
      }
      
      return newTaps;
    });

    // Visual feedback effect
    if (containerRef.current) {
      containerRef.current.style.transform = "scale(0.98)";
      setTimeout(() => {
        if (containerRef.current) containerRef.current.style.transform = "scale(1)";
      }, 50);
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in input
      if (document.activeElement?.tagName === "INPUT") return;

      if (e.code === "Space") {
        e.preventDefault();
        handleTap(e);
      } else if (e.code === "Enter") {
        e.preventDefault();
        resetTaps();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleTap, resetTaps]);

  return (
    <div className="flex flex-col items-center justify-center py-6 animate-fade-in w-full max-w-4xl mx-auto">
      
      {/* Video URL Input */}
      <div className="w-full max-w-2xl flex gap-2 mb-8 bg-zinc-900/50 p-2 rounded-2xl border border-white/5">
        <Input 
          value={videoInput}
          onChange={(e) => setVideoInput(e.target.value)}
          placeholder="Cole o link do YouTube aqui..."
          className="bg-transparent border-0 focus-visible:ring-0 text-white"
        />
        <Button onClick={handleUpdateVideo} variant="secondary" className="bg-white/10 hover:bg-white/20 text-white rounded-xl">
          <Search className="w-4 h-4 mr-2" />
          Carregar Música
        </Button>
      </div>

      {/* Main Clone Container */}
      <div className="w-full max-w-2xl bg-zinc-900 shadow-2xl overflow-hidden rounded shadow-black/50 select-none">
        
        {/* Header */}
        <div className="flex items-stretch h-14 bg-[#2b2b2b]">
          {/* Taps count (Red) */}
          <div className="w-16 flex items-center justify-center bg-[#8b1a1a] border-r border-[#5c0f0f]">
            <span className="text-red-500 font-bold text-xl drop-shadow-md">{taps.length}</span>
          </div>
          
          {/* Title (Orange) */}
          <div className="flex-1 flex items-center justify-center bg-[#e67e22] border-x border-[#d35400] shadow-[inset_0_1px_3px_rgba(255,255,255,0.3)]">
            <h2 className="text-white font-bold text-xl drop-shadow-md">Teste Seu Ritmo</h2>
          </div>
          
          {/* BPM calculation */}
          <div className="w-16 flex items-center justify-center bg-[#1a1a1a] border-l border-[#000]">
            <span className="text-white font-bold text-xl drop-shadow-md">{currentBpm || 0}</span>
          </div>
        </div>

        {/* Body (Green Box) */}
        <div 
          onClick={(e) => handleTap(e as unknown as React.MouseEvent)}
          ref={containerRef}
          className="bg-[#9ACD32] w-full min-h-[400px] p-2 transition-transform duration-75 cursor-pointer relative"
        >
          {/* Inner Dashed Border */}
          <div className="border border-dashed border-black/20 w-full h-full min-h-[384px] flex flex-col items-center py-10 px-4 rounded-sm">
            
            {/* Text Area */}
            <div className="text-center mb-8 pointer-events-none">
              <h3 className="text-white text-3xl font-medium drop-shadow-md mb-2">
                Toque na barra de espaço ou clique aqui
              </h3>
              <p className="text-white/90 text-sm drop-shadow">
                Aperte "Enter" para reiniciar.
              </p>
            </div>

            {/* YouTube Iframe Wrapper */}
            <div 
              className="mt-auto w-full max-w-md aspect-video shadow-[0_5px_15px_rgba(0,0,0,0.5)] bg-black"
              onClick={(e) => e.stopPropagation()} // Prevent tap when clicking video
            >
              <iframe 
                width="100%" 
                height="100%" 
                src={`https://www.youtube.com/embed/${youtubeId}?autoplay=0&rel=0`} 
                title="YouTube video player" 
                frameBorder="0" 
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                allowFullScreen
              ></iframe>
            </div>

          </div>
        </div>

      </div>

      <div className="mt-8 text-center text-zinc-500 text-sm max-w-lg">
        Dê o play no vídeo e tente bater o ritmo da música de forma contínua para ver o BPM exato sendo calculado em tempo real!
      </div>
    </div>
  );
}
