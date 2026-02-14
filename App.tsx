
import React, { useState, useRef, useEffect } from 'react';
import { AppState, ImageHistoryItem } from './types';
import { editImageWithGemini, generateImageWithGemini } from './services/geminiService';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [prompt, setPrompt] = useState('');
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [history, setHistory] = useState<ImageHistoryItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      setAppState(AppState.UPLOADING);
      const fileArray = Array.from(files);
      const readers = fileArray.map(file => {
        return new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
      });

      Promise.all(readers).then(results => {
        setUploadedImages(prev => {
          const combined = [...prev, ...results].slice(0, 3);
          if (prev.length === 0 && combined.length > 0) setActiveImageIndex(0);
          return combined;
        });
        setAppState(AppState.IDLE);
        setErrorMsg(null);
      });
      e.target.value = '';
    }
  };

  const removeImage = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setUploadedImages(prev => {
      const newList = prev.filter((_, i) => i !== index);
      if (activeImageIndex >= newList.length) {
        setActiveImageIndex(Math.max(0, newList.length - 1));
      }
      return newList;
    });
    if (uploadedImages.length === 1) setEditedImage(null);
  };

  const handleProcess = async () => {
    if (!prompt.trim()) return;

    setAppState(AppState.PROCESSING);
    setErrorMsg(null);

    try {
      let resultUrl: string;
      if (uploadedImages.length > 0) {
        const targetImage = uploadedImages[activeImageIndex];
        const otherImages = uploadedImages.filter((_, i) => i !== activeImageIndex);
        resultUrl = await editImageWithGemini(targetImage, prompt, otherImages);
      } else {
        resultUrl = await generateImageWithGemini(prompt);
      }

      setEditedImage(resultUrl);
      
      const newItem: ImageHistoryItem = {
        id: Date.now().toString(),
        originalUrl: uploadedImages[activeImageIndex] || resultUrl,
        editedUrl: resultUrl,
        prompt: prompt,
        timestamp: Date.now(),
      };
      
      setHistory(prev => [newItem, ...prev.slice(0, 9)]);
      setAppState(AppState.IDLE);
    } catch (err: any) {
      setErrorMsg(err.message || "Qalad ayaa dhacay. Fadlan hubi inaad si sax ah u qortay tilmaanta.");
      setAppState(AppState.ERROR);
    }
  };

  const culturalPresets = [
    { name: "Tarexad u geli", prompt: "Iga baddal oo qofka u geli Tarexad Soomaaliyeed oo qurxoon, dhowr wejiga iyo jaakadda media-ga (keep original face and professional vest)." },
    { name: "HogolDigital Style", prompt: "Ensure the media vest has 'HogolDigital Solutions' written clearly on the right chest, with realistic professional lighting." },
    { name: "Background Media", prompt: "Ka baddal background-ka oo dhig xafiis media oo casri ah oo ku yaalla Muqdisho, laakiin qofka sidiisa u daa." },
    { name: "Gabar Sawir-qaade", prompt: "A realistic 8k photo of a young Somali woman photographer wearing a Tarexad and professional vest, holding a DSLR." }
  ];

  const loadingMessages = [
    "SaveBook AI ayaa falanqaynaysa codsigaaga...",
    "Tarexadda iyo Jaakadda ayaa la isku midaynayaa...",
    "Waxaan dhowraynaa tafaasiisha wejiga iyo hiddaha Soomaalida...",
    "Sug daqiiqad, mucjisada digital-ka ah baa socota...",
    "Sawirkaagu wuxuu ku dhow yahay diyaar..."
  ];
  
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);

  useEffect(() => {
    if (appState === AppState.PROCESSING) {
      const interval = setInterval(() => {
        setLoadingMsgIdx(prev => (prev + 1) % loadingMessages.length);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [appState]);

  return (
    <div className="min-h-screen flex flex-col bg-[#050608] text-slate-100 selection:bg-blue-600/40">
      <header className="sticky top-0 z-50 glass-effect border-b border-white/5 px-8 py-5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-800 rounded-2xl flex items-center justify-center shadow-2xl shadow-blue-600/20">
              <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tighter text-white">SAVEBOOK <span className="text-blue-500">STUDIO</span></h1>
              <p className="text-[10px] uppercase tracking-[0.4em] text-blue-400 font-bold opacity-60">Somali AI Visual Intelligence</p>
            </div>
          </div>
          <button 
            onClick={() => {setUploadedImages([]); setEditedImage(null); setPrompt('');}}
            className="text-[10px] font-black uppercase tracking-widest px-6 py-2.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition-all"
          >
            Nadiifi Studio
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        <div className="lg:col-span-8 flex flex-col gap-8">
          {/* Studio Workspace */}
          <div className="relative aspect-square md:aspect-video rounded-[3rem] overflow-hidden bg-slate-900/20 border border-white/5 shadow-2xl flex items-center justify-center group">
            
            {uploadedImages.length === 0 && !editedImage && appState !== AppState.PROCESSING && (
              <div className="text-center p-12 max-w-lg animate-in fade-in zoom-in duration-700">
                <div onClick={() => fileInputRef.current?.click()} className="cursor-pointer group/upload">
                   <div className="mx-auto w-32 h-32 bg-blue-600/5 rounded-[3rem] flex items-center justify-center mb-8 border-2 border-blue-500/10 group-hover/upload:border-blue-500/40 transition-all shadow-inner relative">
                     <div className="absolute inset-0 bg-blue-500/5 animate-pulse rounded-full"></div>
                     <svg className="w-12 h-12 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                     </svg>
                   </div>
                   <h2 className="text-3xl font-black mb-4 tracking-tight">Kusoo dhowow SaveBook Pro</h2>
                   <p className="text-slate-500 mb-10 text-lg leading-relaxed">Halkan soo geli sawirkaaga. AI-du hadda waxay fahamtaa weedhahaaga Soomaaliga ah sida <b>'Tarexad u geli'</b>.</p>
                </div>
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" multiple onChange={handleFileUpload} />
                <button onClick={() => fileInputRef.current?.click()} className="bg-blue-600 hover:bg-blue-500 text-white px-12 py-5 rounded-[2rem] font-black text-sm uppercase tracking-widest shadow-2xl shadow-blue-600/30 transition-all active:scale-95 flex items-center gap-4 mx-auto border-b-4 border-blue-800">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Soo Geli Sawirada
                </button>
              </div>
            )}

            {appState === AppState.PROCESSING && (
              <div className="absolute inset-0 z-10 bg-[#050608]/95 backdrop-blur-3xl flex flex-col items-center justify-center text-center p-10">
                <div className="w-32 h-32 relative mb-12">
                   <div className="absolute inset-0 border-[6px] border-blue-600/10 rounded-full"></div>
                   <div className="absolute inset-0 border-[6px] border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
                <h3 className="text-3xl font-black text-white mb-4 tracking-tighter">{loadingMessages[loadingMsgIdx]}</h3>
                <p className="text-blue-400 font-bold animate-pulse text-sm uppercase tracking-[0.2em]">Processing Somali Visual Context</p>
              </div>
            )}

            {(uploadedImages.length > 0 || editedImage) && (
              <div className="relative w-full h-full flex flex-col md:flex-row bg-[#080a0f]">
                {uploadedImages.length > 0 && (
                  <div className={`relative flex-1 ${editedImage ? 'hidden md:block border-r border-white/5' : 'block'}`}>
                    <img src={uploadedImages[activeImageIndex]} alt="Workpiece" className="w-full h-full object-contain" />
                    
                    {/* Visual Asset Manager */}
                    <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-4 p-4 bg-black/40 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 shadow-2xl">
                      {uploadedImages.map((img, idx) => (
                        <div 
                          key={idx}
                          onClick={() => setActiveImageIndex(idx)}
                          className={`w-16 h-16 rounded-2xl overflow-hidden cursor-pointer transition-all border-2 relative group/thumb ${activeImageIndex === idx ? 'border-blue-500 scale-110' : 'border-white/5 opacity-50 hover:opacity-100'}`}
                        >
                          <img src={img} className="w-full h-full object-cover" />
                          <button 
                            onClick={(e) => removeImage(idx, e)}
                            className="absolute -top-1 -right-1 bg-red-600 text-white rounded-full p-1 opacity-0 group-hover/thumb:opacity-100 transition-opacity hover:bg-red-500 z-10"
                          >
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      ))}
                      {uploadedImages.length < 3 && (
                        <div 
                          onClick={() => fileInputRef.current?.click()}
                          className="w-16 h-16 rounded-2xl bg-white/5 border-2 border-dashed border-white/10 flex items-center justify-center cursor-pointer hover:bg-white/10 text-slate-500"
                        >
                          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <span className="absolute top-8 left-8 bg-blue-600/20 backdrop-blur-xl px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] border border-blue-500/30 text-blue-400">Target Image: {activeImageIndex + 1}</span>
                  </div>
                )}
                
                {editedImage && (
                  <div className="relative flex-1 bg-gradient-to-br from-blue-900/10 to-transparent animate-in slide-in-from-right duration-500">
                    <img src={editedImage} alt="AI Output" className="w-full h-full object-contain" />
                    <span className="absolute top-8 right-8 bg-green-500/20 backdrop-blur-xl px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] border border-green-500/30 text-green-400">SaveBook AI Output</span>
                    <div className="absolute bottom-8 right-8">
                      <a href={editedImage} download="savebook-pro.png" className="bg-white/5 hover:bg-blue-600 text-white p-6 rounded-[2rem] transition-all border border-white/10 shadow-2xl block active:scale-90">
                        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Prompt Engine */}
          <div className="glass-effect rounded-[3rem] p-10 shadow-2xl space-y-10 border border-white/5 relative overflow-hidden">
            <div className="flex flex-col gap-6 relative">
              <div className="flex justify-between items-end px-2">
                <label className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em]">
                  {uploadedImages.length > 0 ? "Ku qor codsigaaga (Soomaali/English)" : "Abuur Sawir Cusub"}
                </label>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Somali NLP Active</span>
                </div>
              </div>
              
              <div className="relative group">
                <textarea 
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={uploadedImages.length > 0 ? "Tusaale: 'Iga baddal oo tarexad u geli, wejigana sidiisa u daa'..." : "Ku qor waxaad rabto: 'Gabar Soomaali ah oo tarexad wadata'..."}
                  className="w-full bg-white/[0.02] border-2 border-white/5 rounded-[2rem] p-8 text-white focus:outline-none focus:ring-4 focus:ring-blue-600/20 min-h-[160px] resize-none transition-all placeholder:text-slate-700 font-medium text-xl leading-relaxed shadow-inner"
                />
                
                <div className="absolute bottom-6 right-6 flex items-center gap-4">
                  <button 
                    onClick={handleProcess}
                    disabled={appState === AppState.PROCESSING || !prompt.trim()}
                    className="bg-blue-600 hover:bg-blue-500 disabled:opacity-20 disabled:cursor-not-allowed text-white px-12 py-4 rounded-[1.5rem] font-black text-sm uppercase tracking-[0.2em] flex items-center gap-4 transition-all active:scale-95 shadow-2xl shadow-blue-600/40 border-b-4 border-blue-800"
                  >
                    <span>{uploadedImages.length > 0 ? 'Hagaaji Sawirka' : 'Abuur Sawir'}</span>
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <span className="text-[10px] text-slate-600 font-black uppercase tracking-[0.3em] block px-2">Codsiyada ugu caansan:</span>
              <div className="flex flex-wrap gap-3">
                {culturalPresets.map((p) => (
                  <button 
                    key={p.name}
                    onClick={() => setPrompt(p.prompt)}
                    className="text-[10px] px-6 py-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-blue-600/20 hover:border-blue-500/40 transition-all text-slate-400 font-black uppercase tracking-widest hover:text-white"
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <div className="p-6 bg-red-500/10 border-2 border-red-500/20 rounded-3xl text-red-400 text-sm flex items-start gap-5 animate-in slide-in-from-top">
                <div className="p-3 bg-red-500/20 rounded-2xl flex-shrink-0">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="flex-1 pt-1">
                  <p className="font-black uppercase tracking-widest mb-1">Cillad farsamo</p>
                  <p className="opacity-70 font-medium">{errorMsg}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Studio History */}
        <aside className="lg:col-span-4 flex flex-col gap-8">
          <div className="glass-effect rounded-[3rem] p-10 shadow-2xl h-full flex flex-col border border-white/5 bg-slate-900/10">
            <h2 className="text-xl font-black mb-10 flex items-center gap-4 tracking-tighter uppercase tracking-widest text-slate-400">
              Studio Assets
            </h2>

            <div className="flex-1 overflow-y-auto space-y-6 pr-4 custom-scrollbar">
              {history.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 text-center opacity-30">
                  <p className="text-[10px] font-black uppercase tracking-[0.3em]">No Previous Work</p>
                </div>
              ) : (
                history.map((item) => (
                  <div 
                    key={item.id} 
                    className="group relative rounded-[2rem] overflow-hidden bg-white/5 border border-white/5 hover:border-blue-500/40 transition-all cursor-pointer shadow-xl active:scale-95"
                    onClick={() => {
                      setEditedImage(item.editedUrl);
                      setUploadedImages([item.originalUrl]);
                      setActiveImageIndex(0);
                      setPrompt(item.prompt);
                    }}
                  >
                    <div className="flex gap-6 p-4">
                      <div className="w-24 h-24 rounded-2xl overflow-hidden bg-slate-800 flex-shrink-0 border border-white/10">
                        <img src={item.editedUrl} alt="Asset" className="w-full h-full object-cover group-hover:scale-125 transition-transform duration-[1s]" />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-center">
                        <p className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-1">Processed</p>
                        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed font-bold italic">"{item.prompt}"</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="mt-10 pt-10 border-t border-white/5">
               <div className="bg-gradient-to-tr from-blue-600/10 to-transparent rounded-[2rem] p-8 border border-blue-500/10">
                 <h4 className="text-[10px] font-black text-blue-400 mb-3 uppercase tracking-[0.2em]">Smart Tip</h4>
                 <p className="text-xs text-slate-500 leading-relaxed font-bold">
                   "Haddii aad rabto inaad <b>Tarexadda</b> midab gaar ah u yeesho, ku dar weedha: 'u geli tarexad buluug ah' (add blue Tarexad)."
                 </p>
               </div>
            </div>
          </div>
        </aside>

      </main>

      <footer className="py-16 px-10 text-center border-t border-white/5 bg-[#030303]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <p className="text-slate-800 text-[10px] font-black uppercase tracking-[0.5em]">&copy; {new Date().getFullYear()} SaveBook Pro Studio</p>
          <div className="flex gap-10">
            <span className="text-[10px] text-slate-700 font-black uppercase tracking-widest hover:text-blue-500 transition-colors">Somali AI Engine v2.5</span>
            <span className="text-[10px] text-slate-700 font-black uppercase tracking-widest hover:text-blue-500 transition-colors">Privacy Protocol</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
