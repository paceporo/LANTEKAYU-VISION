import React, { useState, useEffect, useRef } from 'react';
import { Settings, Upload, Image as ImageIcon, CheckCircle2, Download, RefreshCw, Wand2 } from 'lucide-react';
import CompareSlider from './components/CompareSlider';
import { FlooringProduct, fetchProductsFromDrive } from './lib/drive';
import { processRoomFloor } from './lib/gemini';
import { fileToBase64, urlToBase64 } from './lib/fileUtils';

export default function App() {
  const [products, setProducts] = useState<FlooringProduct[]>([]);
  const [folderId, setFolderId] = useState('12UEBBY4KT9kAl9YoBc9BhjjLrmtY3mJF'); // Default requested folder
  const [showSettings, setShowSettings] = useState(false);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(false);

  // App State
  const [roomImage, setRoomImage] = useState<{ url: string; file: File } | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<FlooringProduct | null>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [renderedImage, setRenderedImage] = useState<string | null>(null);
  const [errorLine, setErrorLine] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load catalog on mount
  useEffect(() => {
    handleConnectDrive();
  }, []);

  const handleConnectDrive = async () => {
    if (!folderId.trim()) return;
    setIsLoadingCatalog(true);
    setErrorLine('');
    try {
      const prods = await fetchProductsFromDrive(folderId);
      if (prods.length > 0) {
        setProducts(prods);
        setShowSettings(false);
      } else {
        throw new Error('No products found in the Google Drive folder. Make sure it contains images.');
      }
    } catch (err: any) {
      setErrorLine(err.message || 'Failed to load drive folder. Make sure the GOOGLE_DRIVE_API_KEY is set in secrets.');
    } finally {
      setIsLoadingCatalog(false);
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setRoomImage({ url: URL.createObjectURL(file), file });
      setRenderedImage(null); // Reset when a new image is loaded
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('image/')) {
        setRoomImage({ url: URL.createObjectURL(file), file });
        setRenderedImage(null);
      }
    }
  };

  const triggerRender = async (productToRender: FlooringProduct) => {
    if (!roomImage) return;
    
    setIsRendering(true);
    setRenderedImage(null); // Clear previous render to show smooth loading screen
    setErrorLine('');
    try {
      // 1. Process room image
      const { data: roomB64, mimeType: roomMime } = await fileToBase64(roomImage.file);
      
      // 2. Process texture image
      const { data: textureB64, mimeType: textureMime } = await urlToBase64(productToRender.textureUrl);
      
      // 3. Call AI
      const resultDataUrl = await processRoomFloor(roomB64, roomMime, textureB64, textureMime);
      
      setRenderedImage(resultDataUrl);
    } catch (err: any) {
      console.error(err);
      setErrorLine(err.message || 'Rendering failed. Please try again later.');
    } finally {
      setIsRendering(false);
    }
  };

  const handleProductSelect = (product: FlooringProduct) => {
    setSelectedProduct(product);
    if (roomImage) {
      triggerRender(product);
    }
  };

  const handleRenderButtonClick = () => {
    if (selectedProduct) {
      triggerRender(selectedProduct);
    }
  };

  const handleDownload = () => {
    if (!renderedImage) return;
    const a = document.createElement('a');
    a.href = renderedImage;
    a.download = `lantekayu-render-after-${Date.now()}.png`;
    a.click();
  };

  return (
    <div className="min-h-screen bg-[#0F0E0D] text-[#E5E2DD] font-sans flex flex-col">
      {/* Header */}
      <header className="h-16 px-4 sm:px-8 border-b border-[#2D2A26] bg-[#0F0E0D] sticky top-0 z-30 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#C19A6B] rounded-sm flex items-center justify-center text-[#0F0E0D] font-bold">L</div>
          <h1 className="font-serif text-xl tracking-widest text-[#C19A6B]">LANTEKAYU <span className="text-[#E5E2DD] opacity-80 font-light">VISION</span></h1>
        </div>
        <button 
          onClick={() => setShowSettings(!showSettings)}
          className="p-2 text-[#9C9288] hover:text-[#E5E2DD] hover:bg-[#1A1816] rounded transition-colors"
        >
          <Settings className="w-5 h-5" />
        </button>
      </header>

      {/* Settings Modal/Panel */}
      {showSettings && (
        <div className="bg-[#141211] border-b border-[#2D2A26] p-4">
          <div className="max-w-3xl mx-auto bg-[#1A1816] p-6 rounded-lg border border-[#2D2A26]">
            <h3 className="text-sm font-medium mb-2 text-[#E5E2DD]">Google Drive Catalog Integration</h3>
            <p className="text-xs text-[#9C9288] mb-4">
              Enter the Google Drive Folder ID containing your texture images. A valid GOOGLE_DRIVE_API_KEY must be configured in secrets.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <input 
                type="text" 
                placeholder="Folder ID" 
                className="flex-1 px-4 py-2 bg-[#0F0E0D] border border-[#2D2A26] text-[#E5E2DD] rounded focus:border-[#C19A6B] outline-none text-sm transition-colors"
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
              />
              <button 
                onClick={handleConnectDrive}
                disabled={isLoadingCatalog}
                className="bg-[#C19A6B] hover:brightness-110 text-[#0F0E0D] px-6 py-2 rounded font-bold text-xs uppercase tracking-wider transition-all disabled:opacity-50 flex-shrink-0 flex items-center justify-center"
              >
                {isLoadingCatalog ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'Connect Folder'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col lg:flex-row gap-6 lg:gap-8 min-h-0">
        
        {/* Left Column: Input / Result */}
        <div className="flex-[1.4] flex flex-col gap-4">
          {!roomImage ? (
             <section className="space-y-3 h-full min-h-[400px]">
              <h3 className="text-[10px] uppercase tracking-[0.2em] text-[#9C9288] font-semibold">1. Upload Scene</h3>
              <div 
                className="h-[calc(100%-2rem)] border-2 border-dashed border-[#2D2A26] rounded-lg flex flex-col items-center justify-center gap-3 bg-[#141211] hover:border-[#C19A6B] transition-colors cursor-pointer group p-6 text-center"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
              >
                <Upload className="w-8 h-8 text-[#4A443E] group-hover:text-[#C19A6B] transition-colors mb-2" />
                <span className="text-sm font-medium text-[#9C9288] uppercase tracking-[0.1em]">Upload your room photo</span>
                <span className="text-[11px] text-[#4A443E]">Drag and drop an image or click to browse</span>
                <input 
                  type="file" 
                  className="hidden" 
                  ref={fileInputRef} 
                  accept="image/jpeg, image/png, image/webp" 
                  onChange={onFileChange} 
                />
              </div>
            </section>
          ) : (
            <div className="flex flex-col h-full gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[10px] uppercase tracking-[0.2em] text-[#9C9288] font-semibold flex items-center gap-2">
                  <ImageIcon className="w-3.5 h-3.5" /> 1. Your Space
                </h3>
                <button 
                  onClick={() => { setRoomImage(null); setRenderedImage(null); }}
                  className="text-[10px] text-[#C19A6B] hover:text-[#E5E2DD] uppercase tracking-wider transition-colors"
                >
                  Change Photo
                </button>
              </div>

              {renderedImage ? (
                <>
                  <CompareSlider originalImage={roomImage.url} renderedImage={renderedImage} />
                  <div className="flex items-center justify-between bg-[#1A1816] p-4 rounded-lg border border-[#2D2A26]">
                    <div className="flex items-center gap-4">
                      <div className="text-xs text-[#9C9288]">Status: <span className="text-[#E5E2DD]">Render Complete</span></div>
                    </div>
                    <button 
                      onClick={handleDownload}
                      className="flex items-center gap-2 bg-[#2D2A26] hover:bg-[#3E3A36] text-[#E5E2DD] px-5 py-2 rounded text-xs transition-colors font-medium"
                    >
                      <Download className="w-4 h-4" /> Download Result
                    </button>
                  </div>
                </>
              ) : (
                <div className="relative flex-1 min-h-[400px] w-full bg-[#1A1816] rounded-lg border border-[#2D2A26] overflow-hidden group">
                  <img src={roomImage.url} alt="Room" className="absolute inset-0 w-full h-full object-cover" />
                  <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-md px-3 py-1 text-[10px] uppercase tracking-wider text-white z-10 pointer-events-none">Original</div>
                  
                  {isRendering && (
                    <div className="absolute inset-0 bg-[#0F0E0D]/80 backdrop-blur-md flex flex-col items-center justify-center text-[#E5E2DD] z-20 transition-all">
                      <Wand2 className="w-8 h-8 animate-bounce mb-4 text-[#C19A6B]" />
                      <p className="text-sm font-medium uppercase tracking-[0.1em]">Nano Banana AI processing...</p>
                      
                      {/* Loading bar */}
                      <div className="w-48 h-1 bg-[#2D2A26] rounded-full mt-4 overflow-hidden">
                        <div className="h-full bg-[#C19A6B] rounded-full animate-pulse w-full"></div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {errorLine && (
            <div className="p-3 rounded border border-red-900/50 bg-red-900/20 text-[#E5E2DD] text-xs">
              <span className="text-red-400 font-bold uppercase tracking-wider mr-2">Error</span> {errorLine}
            </div>
          )}
        </div>

        {/* Right Column: Catalog Selection */}
        <div className="flex-1 flex flex-col gap-6 lg:w-80 flex-shrink-0 min-h-0">
          <section className="flex-1 flex flex-col gap-3 min-h-0 bg-[#0F0E0D]">
            <div className="flex items-center justify-between pb-2 border-b border-[#2D2A26]">
               <h3 className="text-[10px] uppercase tracking-[0.2em] text-[#9C9288] font-semibold">2. Select Flooring</h3>
               <span className="text-[9px] text-[#C19A6B]">{products.length} Products</span>
            </div>
            
            <div className="flex-1 grid grid-cols-2 gap-3 overflow-y-auto pr-2 custom-scrollbar content-start">
              {products.map(prod => (
                <button
                  key={prod.id}
                  onClick={() => handleProductSelect(prod)}
                  className={`bg-[#1A1816] p-2 rounded flex flex-col gap-2 cursor-pointer transition-all ${
                    selectedProduct?.id === prod.id 
                      ? 'border-2 border-[#C19A6B] shadow-[0_0_15px_rgba(193,154,107,0.1)]' 
                      : 'border border-[#2D2A26] hover:border-[#3E3A36]'
                  }`}
                >
                  <div className={`h-20 bg-cover bg-center rounded-sm shadow-inner transition-opacity relative ${
                    selectedProduct?.id === prod.id ? 'opacity-100' : 'opacity-60 group-hover:opacity-100'
                  }`} style={{ backgroundImage: `url(${prod.textureUrl})` }}>
                    {selectedProduct?.id === prod.id && (
                      <div className="absolute top-1 right-1 bg-[#0F0E0D]/80 rounded p-0.5">
                        <CheckCircle2 className="w-3 h-3 text-[#C19A6B]" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col text-left overflow-hidden">
                    <span className="text-[11px] font-medium text-[#E5E2DD] truncate w-full">{prod.name}</span>
                    <span className="text-[9px] text-[#9C9288] italic truncate w-full">ID: {prod.id}</span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <div className="pt-4 border-t border-[#2D2A26]">
              <button
                onClick={handleRenderButtonClick}
                disabled={!roomImage || !selectedProduct || isRendering || !!renderedImage}
                className="w-full h-14 bg-[#C19A6B] disabled:bg-[#1A1816] disabled:border disabled:border-[#2D2A26] disabled:text-[#4A443E] disabled:shadow-none text-[#0F0E0D] font-bold text-sm uppercase tracking-[0.15em] rounded shadow-lg shadow-[#C19A6B]/10 hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                {isRendering ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Rendering
                  </>
                ) : (
                  'Visualize Floor'
                )}
              </button>
              <p className="text-[10px] text-center text-[#4A443E] uppercase tracking-wider mt-3">
                {!roomImage ? 'Upload photo below' : !selectedProduct ? 'Select texture' : 'Ready to render'}
              </p>
          </div>
        </div>

      </main>
      
      {/* Footer Status */}
      <footer className="h-8 px-4 sm:px-8 bg-[#0F0E0D] border-t border-[#2D2A26] flex items-center justify-between text-[9px] text-[#4A443E] uppercase tracking-widest font-medium mt-auto hidden sm:flex">
        <div className="flex gap-4">
          <span>Catalog: {products.length > 0 ? 'Loaded' : 'Empty'}</span>
          <span>Engine: Nano Banana AI</span>
        </div>
        <div>© {new Date().getFullYear()} LANTEKAYU INT.</div>
      </footer>
    </div>
  );
}
