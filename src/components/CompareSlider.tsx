import React, { useState, useRef } from "react";

interface CompareSliderProps {
  originalImage: string;
  renderedImage: string;
}

export default function CompareSlider({ originalImage, renderedImage }: CompareSliderProps) {
  const [sliderPosition, setSliderPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    if (event.buttons !== 1) return; // Only process while left button is pressed
    
    updateSliderPosition(event.clientX);
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    updateSliderPosition(event.touches[0].clientX);
  };

  const updateSliderPosition = (clientX: number) => {
    const rect = containerRef.current!.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percent = Math.max(0, Math.min((x / rect.width) * 100, 100));
    setSliderPosition(percent);
  };

  return (
    <div 
      className="relative w-full aspect-[4/3] sm:aspect-video rounded-lg overflow-hidden cursor-ew-resize select-none touch-none bg-[#1A1816] border border-[#2D2A26] group"
      ref={containerRef}
      onPointerDown={(e) => updateSliderPosition(e.clientX)}
      onPointerMove={handlePointerMove}
      onTouchMove={handleTouchMove}
    >
      {/* Background (Original Image) */}
      <img 
        src={originalImage} 
        alt="Original Room" 
        className="absolute inset-0 w-full h-full object-cover pointer-events-none grayscale-[0.3]"
      />
      <span className="absolute top-4 left-4 bg-black/50 backdrop-blur-md px-3 py-1 text-[10px] uppercase tracking-wider text-white z-10 pointer-events-none">Original</span>

      {/* Foreground (Rendered Image) */}
      <img 
        src={renderedImage} 
        alt="Rendered Room" 
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        style={{ clipPath: `inset(0 0 0 ${sliderPosition}%)` }}
      />

      <span className="absolute top-4 right-4 bg-[#C19A6B] text-[#0F0E0D] px-3 py-1 text-[10px] font-bold uppercase tracking-wider z-10 pointer-events-none">AI Rendered</span>

      {/* Slider Line & Handle */}
      <div 
        className="absolute top-0 bottom-0 w-0.5 bg-[#C19A6B] cursor-ew-resize z-20 flex items-center justify-center pointer-events-none"
        style={{ left: `calc(${sliderPosition}% - 1px)` }}
      >
        <div className="absolute w-10 h-10 bg-[#C19A6B] rounded-full flex items-center justify-center shadow-xl">
          <div className="flex gap-1">
            <div className="w-0.5 h-3 bg-black/50"></div>
            <div className="w-0.5 h-3 bg-black/50"></div>
          </div>
        </div>
      </div>
    </div>
  );
}
