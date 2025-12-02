import React, { useEffect, useRef, useState, MouseEvent } from 'react';
import { expandImageBackground } from '../services/gemini';

interface ThumbnailCanvasProps {
  imageSrc: string | null;
  title: string;
  onImageUpdate?: (newImage: string) => void;
}

const CANVAS_WIDTH = 1080;
const CANVAS_HEIGHT = 1920;

// Instagram Feed Safe Zone (4:5 Aspect Ratio centered)
const SAFE_ZONE_TOP = 285;
const SAFE_ZONE_BOTTOM = 1635;

// URL of the provided overlay asset (Includes Red Box, Badge, and Drop)
const OVERLAY_ASSET_URL = "https://i.postimg.cc/g0y1t4Jx/retangulo-visaonasaude.png";

type DragTarget = 'image' | 'text' | null;

const ThumbnailCanvas: React.FC<ThumbnailCanvasProps> = ({ imageSrc, title, onImageUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [userImageObj, setUserImageObj] = useState<HTMLImageElement | null>(null);
  const [overlayImageObj, setOverlayImageObj] = useState<HTMLImageElement | null>(null);

  // Image Transform State
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [brightness, setBrightness] = useState(100); // Percentage
  const [contrast, setContrast] = useState(100); // Percentage
  
  // Text Transform State
  const [textPosition, setTextPosition] = useState({ x: 0, y: 0 }); // Offset from default center
  const [fontSize, setFontSize] = useState(55);
  const [lineHeightMultiplier, setLineHeightMultiplier] = useState(1.2);
  const [activeTab, setActiveTab] = useState<'image' | 'text'>('text'); 

  // Interaction State
  const [isDragging, setIsDragging] = useState(false);
  const [dragTarget, setDragTarget] = useState<DragTarget>(null);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  // UI State
  const [isFilling, setIsFilling] = useState(false);
  const [showCurves, setShowCurves] = useState(false);

  // Load images helper
  const loadImage = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = src;
      img.onload = () => resolve(img);
      img.onerror = (e) => reject(e);
    });
  };

  // Initial Load
  useEffect(() => {
    if (!imageSrc) return;

    Promise.all([
      loadImage(imageSrc),
      loadImage(OVERLAY_ASSET_URL)
    ]).then(([userImg, overlayImg]) => {
      setUserImageObj(userImg);
      setOverlayImageObj(overlayImg);
    }).catch(err => {
      console.error("Error loading assets", err);
    });
  }, [imageSrc]);

  // Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !userImageObj || !overlayImageObj) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = "#F3F4F6"; 
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 1. Draw User Image with Transforms & Filters
    drawUserImage(ctx, userImageObj);

    // 2. Draw Overlay Asset
    drawOverlayAsset(ctx, overlayImageObj);

    // 3. Draw Text Content
    drawTextContent(ctx, title);

    // Update download link
    setDownloadUrl(canvas.toDataURL('image/png'));

  }, [userImageObj, overlayImageObj, title, scale, position, brightness, contrast, textPosition, fontSize, lineHeightMultiplier]);

  const drawUserImage = (ctx: CanvasRenderingContext2D, img: HTMLImageElement) => {
    ctx.save();
    
    // Apply Filters (Curves/Adjustments)
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;

    // Move to center of canvas
    ctx.translate(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
    
    // Apply pan (position)
    ctx.translate(position.x, position.y);
    
    // Apply scale (zoom)
    ctx.scale(scale, scale);

    const imgRatio = img.width / img.height;
    const canvasRatio = CANVAS_WIDTH / CANVAS_HEIGHT;
    let renderWidth, renderHeight;

    if (imgRatio > canvasRatio) {
      renderHeight = CANVAS_HEIGHT;
      renderWidth = img.width * (CANVAS_HEIGHT / img.height);
    } else {
      renderWidth = CANVAS_WIDTH;
      renderHeight = img.height * (CANVAS_WIDTH / img.width);
    }
    
    // Draw centered relative to the transformed origin
    ctx.drawImage(img, -renderWidth / 2, -renderHeight / 2, renderWidth, renderHeight);

    ctx.restore();
  };

  const drawOverlayAsset = (ctx: CanvasRenderingContext2D, overlayImg: HTMLImageElement) => {
    const targetWidth = 1040; 
    const scaleFactor = targetWidth / overlayImg.width;
    const targetHeight = overlayImg.height * scaleFactor;

    const xPos = (CANVAS_WIDTH - targetWidth) / 2;
    const yPos = 1600 - targetHeight;

    ctx.drawImage(overlayImg, xPos, yPos, targetWidth, targetHeight);

    // Store box coordinates for text positioning logic reference
    (ctx as any).overlayMetrics = { x: xPos, y: yPos, w: targetWidth, h: targetHeight };
  };

  const drawTextContent = (ctx: CanvasRenderingContext2D, text: string) => {
    const metrics = (ctx as any).overlayMetrics || { x: 20, y: 1080, w: 1040, h: 580 };
    
    const paddingX = 80;
    const boxX = metrics.x + paddingX;
    const boxWidth = metrics.w - (paddingX * 2);
    const boxCenterY = metrics.y + (metrics.h * 0.55); 

    ctx.fillStyle = "#FFFFFF";
    ctx.textBaseline = "middle";
    
    // Font setup
    const lightFont = `300 ${fontSize}px 'Roboto', sans-serif`;
    const mediumFont = `500 ${fontSize}px 'Roboto', sans-serif`;

    // Process Text logic (Same as before)
    const segments = text.split(/(\*[^*]+\*)/g); 
    const allWords: { text: string, isBold: boolean, width: number }[] = [];

    segments.forEach(segment => {
        if (!segment) return;
        const isBold = segment.startsWith('*') && segment.endsWith('*');
        const cleanSegment = isBold ? segment.slice(1, -1) : segment;
        const words = cleanSegment.split(/\s+/).filter(w => w.length > 0);
        words.forEach(word => {
            ctx.font = isBold ? mediumFont : lightFont;
            const width = ctx.measureText(word).width;
            allWords.push({ text: word, isBold, width });
        });
    });

    const lines: Array<Array<{ text: string, isBold: boolean, width: number }>> = [];
    let currentLine: Array<{ text: string, isBold: boolean, width: number }> = [];
    let currentLineWidth = 0;

    const measureSpace = (isBold: boolean) => {
         ctx.font = isBold ? mediumFont : lightFont;
         return ctx.measureText(" ").width;
    };

    allWords.forEach((wordObj) => {
        const spaceWidth = currentLine.length > 0 ? measureSpace(wordObj.isBold) : 0;
        
        if (currentLineWidth + spaceWidth + wordObj.width < boxWidth) {
            if (currentLine.length > 0) {
                 currentLine.push({ text: " ", isBold: wordObj.isBold, width: spaceWidth });
                 currentLineWidth += spaceWidth;
            }
            currentLine.push(wordObj);
            currentLineWidth += wordObj.width;
        } else {
            lines.push(currentLine);
            currentLine = [wordObj];
            currentLineWidth = wordObj.width;
        }
    });
    if (currentLine.length > 0) lines.push(currentLine);

    const lineHeight = fontSize * lineHeightMultiplier;
    const totalTextBlockHeight = lines.length * lineHeight;
    let startY = boxCenterY - (totalTextBlockHeight / 2) + (lineHeight / 2) + textPosition.y;

    lines.forEach((lineSegments) => {
        const lineWidth = lineSegments.reduce((sum, seg) => sum + seg.width, 0);
        let currentX = (CANVAS_WIDTH / 2) - (lineWidth / 2) + textPosition.x;

        lineSegments.forEach((seg) => {
            ctx.font = seg.isBold ? mediumFont : lightFont;
            ctx.fillText(seg.text, currentX, startY);
            currentX += seg.width;
        });
        startY += lineHeight;
    });

    (ctx as any).textBounds = {
        x: (CANVAS_WIDTH - boxWidth) / 2 + textPosition.x - 20,
        y: boxCenterY - (totalTextBlockHeight / 2) + textPosition.y - 20,
        w: boxWidth + 40,
        h: totalTextBlockHeight + 40
    };
  };

  // --- INTERACTION HANDLERS ---

  const handleMouseDown = (e: MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    const canvasX = clickX * scaleX;
    const canvasY = clickY * scaleY;

    const ctx = canvasRef.current?.getContext('2d');
    const tb = (ctx as any).textBounds;
    
    let hitText = false;
    if (tb && canvasX >= tb.x && canvasX <= tb.x + tb.w && canvasY >= tb.y && canvasY <= tb.y + tb.h) {
        hitText = true;
    }

    if (hitText) {
        setDragTarget('text');
        setActiveTab('text');
    } else {
        setDragTarget('image');
        setActiveTab('image');
    }

    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging || !dragTarget) return;
    
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    const previewWidth = 320; 
    const scaleFactor = CANVAS_WIDTH / previewWidth;

    if (dragTarget === 'image') {
        setPosition(prev => ({
            x: prev.x + (dx * scaleFactor),
            y: prev.y + (dy * scaleFactor)
        }));
    } else if (dragTarget === 'text') {
        setTextPosition(prev => ({
            x: prev.x + (dx * scaleFactor),
            y: prev.y + (dy * scaleFactor)
        }));
    }

    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setDragTarget(null);
  };

  // --- TOOLBAR HANDLERS ---

  const handleGenerativeFill = async () => {
    if (!userImageObj || !onImageUpdate) return;
    setIsFilling(true);

    try {
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = CANVAS_WIDTH;
      tempCanvas.height = CANVAS_HEIGHT;
      const tCtx = tempCanvas.getContext('2d');
      if (tCtx) {
        tCtx.fillStyle = "#FFFFFF";
        tCtx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        // Draw with current filters
        tCtx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
        drawUserImage(tCtx, userImageObj);
        
        const currentCompositionBase64 = tempCanvas.toDataURL('image/png');
        const filledImageBase64 = await expandImageBackground(currentCompositionBase64);
        onImageUpdate(filledImageBase64);
        setScale(1);
        setPosition({ x: 0, y: 0 });
        setBrightness(100);
        setContrast(100);
      }
    } catch (error) {
      console.error("Generative Fill Failed", error);
      alert("Erro ao preencher bordas.");
    } finally {
      setIsFilling(false);
    }
  };

  const handleDownload = () => {
    if (downloadUrl) {
      const link = document.createElement('a');
      link.download = `visao-thumbnail-${Date.now()}.png`;
      link.href = downloadUrl;
      link.click();
    }
  };

  // Text Controls
  const moveText = (dx: number, dy: number) => setTextPosition(p => ({ x: p.x + dx, y: p.y + dy }));

  if (!imageSrc) return <div className="w-full aspect-[9/16] bg-gray-200 rounded-lg flex items-center justify-center text-gray-400 font-roboto">Aguardando Imagem...</div>;

  return (
    <div className="flex flex-col items-center gap-4">
      
      {/* Tab Switcher */}
      <div className="flex bg-gray-100 p-1 rounded-lg w-full max-w-[320px]">
        <button 
            onClick={() => setActiveTab('text')}
            className={`flex-1 py-1 text-xs font-medium rounded-md transition-all ${activeTab === 'text' ? 'bg-white shadow-sm text-[#910609]' : 'text-gray-500 hover:text-gray-700'}`}
        >
            Editar Texto
        </button>
        <button 
            onClick={() => setActiveTab('image')}
            className={`flex-1 py-1 text-xs font-medium rounded-md transition-all ${activeTab === 'image' ? 'bg-white shadow-sm text-[#910609]' : 'text-gray-500 hover:text-gray-700'}`}
        >
            Editar Imagem
        </button>
      </div>

      <div className="relative flex gap-4 items-start">
          {/* Main Canvas Container */}
          <div 
            className={`group relative w-[320px] shadow-2xl rounded-lg overflow-hidden border-2 transition-colors cursor-move select-none ${activeTab === 'text' ? 'border-[#910609]/30' : 'border-blue-500/30'}`}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            <canvas
              ref={canvasRef}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              className="w-full h-auto block pointer-events-none" 
            />
            
            {isFilling && (
               <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white z-20">
                  <svg className="animate-spin h-8 w-8 mb-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span className="text-sm font-medium">Preenchendo...</span>
               </div>
            )}
             {/* Safe Area Guide */}
            <div className="absolute inset-0 pointer-events-none z-50 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <div className="absolute left-0 w-full border-t border-b border-cyan-400 border-dashed opacity-70 text-center" 
                        style={{ top: `${(SAFE_ZONE_TOP/CANVAS_HEIGHT)*100}%`, height: `${((SAFE_ZONE_BOTTOM-SAFE_ZONE_TOP)/CANVAS_HEIGHT)*100}%` }}>
                      <span className="bg-cyan-400/20 text-cyan-200 text-[10px] px-2 py-0.5 rounded mt-1 inline-block">Área de Segurança (Feed 4:5)</span>
                </div>
            </div>
            
             {/* Text Edit Guide */}
            {activeTab === 'text' && (
                <div className="absolute inset-0 pointer-events-none z-40 flex items-end justify-center pb-24 opacity-30">
                     <div className="border-2 border-white border-dashed w-[90%] h-32 rounded"></div>
                </div>
            )}
          </div>

          {/* Fixed Side Toolbar */}
          <div className="flex flex-col gap-2 relative">
            
            {activeTab === 'text' && (
                <div className="bg-white p-2 rounded-lg shadow-lg border border-gray-200 flex flex-col gap-2 w-12 items-center animate-in fade-in slide-in-from-left-2 duration-300">
                    <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Pos</div>
                    <button onClick={() => moveText(0, -10)} className="p-1.5 hover:bg-gray-100 rounded text-gray-600"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m18 15-6-6-6 6"/></svg></button>
                    <button onClick={() => moveText(0, 10)} className="p-1.5 hover:bg-gray-100 rounded text-gray-600"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6"/></svg></button>
                    <button onClick={() => moveText(-10, 0)} className="p-1.5 hover:bg-gray-100 rounded text-gray-600"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m15 18-6-6 6-6"/></svg></button>
                    <button onClick={() => moveText(10, 0)} className="p-1.5 hover:bg-gray-100 rounded text-gray-600"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m9 18 6-6-6-6"/></svg></button>
                    
                    <div className="w-full h-px bg-gray-200 my-1"></div>
                    <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Tam</div>
                    
                    <button onClick={() => setFontSize(p => Math.min(p + 2, 100))} className="p-1 hover:bg-gray-100 rounded text-gray-600 font-bold text-xs">A+</button>
                    <button onClick={() => setFontSize(p => Math.max(p - 2, 20))} className="p-1 hover:bg-gray-100 rounded text-gray-600 font-bold text-xs">A-</button>
                    
                    <div className="w-full h-px bg-gray-200 my-1"></div>
                    
                    <button onClick={() => setLineHeightMultiplier(p => p + 0.1)} className="p-1 hover:bg-gray-100 rounded text-gray-600 text-xs" title="Aumentar entrelinha"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 12h8"/><path d="M12 16V8"/><path d="M3 20h18"/><path d="M3 4h18"/></svg></button>
                    <button onClick={() => setLineHeightMultiplier(p => Math.max(p - 0.1, 0.8))} className="p-1 hover:bg-gray-100 rounded text-gray-600 text-xs" title="Diminuir entrelinha"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 12h8"/><path d="M3 20h18"/><path d="M3 4h18"/></svg></button>
                </div>
            )}

            {activeTab === 'image' && (
                <div className="bg-white p-2 rounded-lg shadow-lg border border-gray-200 flex flex-col gap-2 w-12 items-center animate-in fade-in slide-in-from-left-2 duration-300">
                    <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">Zoom</div>
                    <button onClick={() => setScale(prev => Math.min(prev + 0.1, 3))} className="p-1.5 hover:bg-gray-100 rounded text-gray-600"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg></button>
                    <button onClick={() => setScale(prev => Math.max(prev - 0.1, 0.5))} className="p-1.5 hover:bg-gray-100 rounded text-gray-600"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/></svg></button>
                    <button onClick={() => { setScale(1); setPosition({x:0, y:0}); setBrightness(100); setContrast(100); }} className="p-1.5 hover:bg-gray-100 rounded text-gray-600" title="Reset"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg></button>
                    
                    <div className="w-full h-px bg-gray-200 my-1"></div>
                    
                    {/* CURVES / ADJUSTMENTS BUTTON */}
                    <button 
                        onClick={() => setShowCurves(!showCurves)} 
                        className={`p-1.5 rounded transition-colors ${showCurves ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100 text-gray-600'}`}
                        title="Curvas / Ajustes"
                    >
                         <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M1 14h6"/><path d="M9 8h6"/><path d="M17 16h6"/></svg>
                    </button>

                    <div className="w-full h-px bg-gray-200 my-1"></div>
                    
                    <button onClick={handleGenerativeFill} className="p-1.5 hover:bg-indigo-50 rounded text-indigo-600" title="Preenchimento Generativo"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg></button>
                </div>
            )}
            
            {/* CURVES DIALOG POPOVER */}
            {activeTab === 'image' && showCurves && (
                <div className="absolute left-14 top-20 bg-white p-4 rounded-xl shadow-xl border border-gray-200 w-48 z-50 animate-in fade-in slide-in-from-left-2">
                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3">Curvas / Ajustes</h3>
                    
                    <div className="mb-3">
                        <div className="flex justify-between text-xs mb-1">
                            <span className="text-gray-600">Brilho</span>
                            <span className="text-gray-400">{brightness}%</span>
                        </div>
                        <input 
                            type="range" min="0" max="200" value={brightness} 
                            onChange={(e) => setBrightness(Number(e.target.value))}
                            className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                        />
                    </div>
                    
                    <div>
                        <div className="flex justify-between text-xs mb-1">
                            <span className="text-gray-600">Contraste</span>
                            <span className="text-gray-400">{contrast}%</span>
                        </div>
                        <input 
                            type="range" min="0" max="200" value={contrast} 
                            onChange={(e) => setContrast(Number(e.target.value))}
                            className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                        />
                    </div>
                    <div className="mt-3 text-center">
                        <button onClick={() => { setBrightness(100); setContrast(100); }} className="text-[10px] text-blue-500 hover:text-blue-700">Resetar Ajustes</button>
                    </div>
                </div>
            )}

          </div>
      </div>

      <div className="w-full max-w-[320px]">
        <button
            onClick={handleDownload}
            className="w-full bg-[#910609] hover:bg-[#7a0508] text-white font-medium py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-md font-roboto"
        >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Baixar Thumbnail
        </button>
      </div>
    </div>
  );
};

export default ThumbnailCanvas;