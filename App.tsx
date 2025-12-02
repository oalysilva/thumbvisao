import React, { useState, useRef } from 'react';
import { generateMagneticTitle, enhanceImageWithAI } from './services/gemini';
import ThumbnailCanvas from './components/ThumbnailCanvas';

export default function App() {
  const [script, setScript] = useState('');
  const [imageFile, setImageFile] = useState<string | null>(null);
  const [generatedTitle, setGeneratedTitle] = useState('Seu título *aparecerá* aqui...');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageFile(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (!imageFile || !script) {
      setError("Por favor, faça upload de uma imagem e digite o roteiro.");
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      // Execute both tasks in parallel:
      // 1. Generate Title (Gemini 3)
      // 2. Enhance Image (Nano Banana)
      const [title, enhancedImage] = await Promise.all([
        generateMagneticTitle(script, imageFile),
        enhanceImageWithAI(imageFile)
      ]);

      setGeneratedTitle(title);
      setImageFile(enhancedImage); // Update with the optimized image

    } catch (err) {
      setError("Ocorreu um erro durante o processamento. Verifique sua chave API ou tente novamente.");
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-extrabold text-[#9F1218] tracking-tight sm:text-5xl mb-2">
            Visão Creator
          </h1>
          <p className="text-lg text-gray-600">
            Gerador de Thumbnails Inteligente com <span className="font-semibold text-[#9F1218]">Gemini 3 + Nano Banana Pro</span>
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          
          {/* Left Column: Inputs */}
          <div className="bg-white rounded-2xl shadow-xl p-8 space-y-6 h-fit border border-gray-100">
            <h2 className="text-2xl font-bold text-gray-800 border-b pb-4">Dados do Reel</h2>
            
            {/* Image Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                1. Frame do Vídeo (Foto)
              </label>
              <div 
                className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-xl hover:border-[#9F1218] transition-colors cursor-pointer bg-gray-50"
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="space-y-1 text-center">
                    {imageFile ? (
                        <div className="relative">
                            <img src={imageFile} alt="Preview" className="h-32 object-contain mx-auto rounded-lg shadow-sm" />
                            <div className="mt-2 text-xs text-green-600 font-semibold">Imagem Carregada</div>
                        </div>
                    ) : (
                        <>
                            <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                                <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            <div className="flex text-sm text-gray-600 justify-center">
                                <span className="relative cursor-pointer bg-white rounded-md font-medium text-[#9F1218] hover:text-[#7A0E13] focus-within:outline-none">
                                Upload do arquivo
                                </span>
                            </div>
                        </>
                    )}
                  <p className="text-xs text-gray-500 mt-1">PNG, JPG até 10MB</p>
                </div>
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                onChange={handleImageUpload} 
              />
            </div>

            {/* Script Input */}
            <div>
              <label htmlFor="script" className="block text-sm font-medium text-gray-700 mb-2">
                2. Roteiro do Vídeo (Script)
              </label>
              <div className="mt-1">
                <textarea
                  id="script"
                  rows={6}
                  className="shadow-sm focus:ring-[#9F1218] focus:border-[#9F1218] mt-1 block w-full sm:text-sm border border-gray-300 rounded-xl p-4 resize-none"
                  placeholder="Cole aqui o roteiro do seu vídeo. O Gemini usará isso para criar um título magnético..."
                  value={script}
                  onChange={(e) => setScript(e.target.value)}
                />
              </div>
            </div>

             {/* Manual Title Override (Optional) */}
             <div>
               <label className="block text-sm font-medium text-gray-700 mb-2">
                 Título (Use *asteriscos* para destaque)
               </label>
               <input 
                type="text" 
                value={generatedTitle} 
                onChange={(e) => setGeneratedTitle(e.target.value)}
                className="shadow-sm focus:ring-[#9F1218] focus:border-[#9F1218] block w-full sm:text-sm border border-gray-300 rounded-lg p-3"
                placeholder="Ex: Infecção *Urinária*"
               />
               <p className="mt-1 text-xs text-gray-500">Palavras entre *asteriscos* ficam em negrito (Medium).</p>
             </div>

            {/* Action Button */}
            <div className="pt-4">
              <button
                onClick={handleGenerate}
                disabled={isProcessing || !imageFile || !script}
                className={`w-full flex justify-center py-4 px-4 border border-transparent rounded-xl shadow-sm text-lg font-bold text-white transition-all
                  ${isProcessing || !imageFile || !script
                    ? 'bg-gray-400 cursor-not-allowed' 
                    : 'bg-[#9F1218] hover:bg-[#7A0E13] hover:shadow-lg transform hover:-translate-y-0.5'
                  }`}
              >
                {isProcessing ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Otimizando Foto & Criando Título...
                  </span>
                ) : 'Gerar Thumbnail Visão'}
              </button>
            </div>

            {error && (
              <div className="rounded-md bg-red-50 p-4 border border-red-200">
                <div className="flex">
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">Erro</h3>
                    <div className="mt-2 text-sm text-red-700">
                      <p>{error}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Preview */}
          <div className="flex flex-col items-center">
             <div className="sticky top-8 w-full flex flex-col items-center">
                <h2 className="text-2xl font-bold text-gray-800 mb-6">Preview Resultado</h2>
                <div className="p-4 bg-white rounded-2xl shadow-xl border border-gray-100 flex flex-col items-center">
                  <ThumbnailCanvas 
                    imageSrc={imageFile} 
                    title={generatedTitle}
                    onImageUpdate={(newImg) => setImageFile(newImg)}
                  />
                </div>
                <p className="mt-4 text-sm text-gray-500 text-center max-w-xs">
                  Clique no texto para editar, ou na imagem para zoom e ajustes (Curvas).
                </p>
             </div>
          </div>

        </div>
      </div>
    </div>
  );
}