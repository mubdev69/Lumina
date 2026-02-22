
import React, { useState, useRef, useEffect } from 'react';
import { AppState, Language, Voice, SpeechController } from './types';
import Header from './components/Header';
import FileUploader from './components/FileUploader';
import PdfReader from './components/PdfReader';
import TranslationOverlay from './components/TranslationOverlay';
import { translateText, speakText, summarizePage } from './services/geminiService';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [selectedText, setSelectedText] = useState<string>('');
  const [currentPageText, setCurrentPageText] = useState<string>('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [isSpeakingSelection, setIsSpeakingSelection] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isSpeakingPage, setIsSpeakingPage] = useState(false);
  const [translation, setTranslation] = useState<string | null>(null);
  const [pageSummary, setPageSummary] = useState<string | null>(null);
  const [targetLang, setTargetLang] = useState<Language>(Language.ENGLISH);
  const [selectedVoice, setSelectedVoice] = useState<Voice>(Voice.KORE);
  const [selectionRect, setSelectionRect] = useState<{ x: number, y: number } | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const activeSpeechRef = useRef<SpeechController | null>(null);

  const handleFileUpload = (file: File) => {
    setPdfFile(file);
    setAppState(AppState.READING);
  };

  const stopActiveSpeech = () => {
    if (activeSpeechRef.current) {
      activeSpeechRef.current.stop();
      activeSpeechRef.current = null;
    }
    setIsSpeakingSelection(false);
    setIsSpeakingPage(false);
  };

  const handleTextSelection = (text: string, x: number, y: number) => {
    if (text.trim().length > 0) {
      setSelectedText(text);
      setSelectionRect({ x, y });
    }
  };

  const handleTranslate = async () => {
    if (!selectedText) return;
    setIsTranslating(true);
    try {
      const result = await translateText(selectedText, targetLang);
      setTranslation(result);
    } catch (error) {
      console.error("Translation error:", error);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleSummarize = async () => {
    if (!currentPageText || isSummarizing) return;
    setIsSummarizing(true);
    try {
      const result = await summarizePage(currentPageText);
      setPageSummary(result);
    } catch (error) {
      console.error("Summarization error:", error);
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleSpeakSelection = async () => {
    if (!selectedText) return;
    stopActiveSpeech();
    setIsSpeakingSelection(true);
    try {
      const controller = speakText(selectedText, selectedVoice);
      activeSpeechRef.current = controller;
      await controller.promise;
    } catch (error) {
      console.error("TTS error:", error);
    } finally {
      setIsSpeakingSelection(false);
      activeSpeechRef.current = null;
    }
  };

  const handleSpeakPage = async () => {
    if (!currentPageText) return;
    if (isSpeakingPage) {
      stopActiveSpeech();
      return;
    }

    stopActiveSpeech();
    setIsSpeakingPage(true);
    try {
      const controller = speakText(currentPageText, selectedVoice);
      activeSpeechRef.current = controller;
      await controller.promise;
    } catch (error) {
      console.error("TTS error:", error);
    } finally {
      setIsSpeakingPage(false);
      activeSpeechRef.current = null;
    }
  };

  const handleCloseTranslation = () => {
    stopActiveSpeech();
    setTranslation(null);
    setSelectedText('');
    setSelectionRect(null);
  };

  // Stop speech when changing pages
  useEffect(() => {
    stopActiveSpeech();
  }, [currentPage]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-inter">
      <Header 
        onHome={() => {
          stopActiveSpeech();
          setAppState(AppState.IDLE);
          setPdfFile(null);
          setPageSummary(null);
        }} 
        showHome={appState !== AppState.IDLE}
      />
      
      <main className="flex-grow relative flex flex-col items-center">
        {appState === AppState.IDLE && (
          <div className="p-4 w-full flex justify-center">
            <FileUploader onFileSelect={handleFileUpload} />
          </div>
        )}

        {appState === AppState.READING && pdfFile && (
          <div className="flex w-full h-full relative">
            {/* Left/Main Reader Area */}
            <div className={`transition-all duration-500 ease-in-out p-4 flex flex-col items-center ${pageSummary ? 'w-2/3' : 'w-full'}`}>
              
              {/* Voice and Speech Controls Bar */}
              <div className="w-full max-w-4xl flex justify-between items-center mb-4 px-4">
                <div className="flex items-center gap-4 bg-white px-4 py-2 rounded-2xl shadow-sm border border-gray-100">
                  <div className="flex flex-col">
                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Voice</span>
                    <select 
                      value={selectedVoice}
                      onChange={(e) => {
                        stopActiveSpeech();
                        setSelectedVoice(e.target.value as Voice);
                      }}
                      className="text-xs font-bold text-gray-700 bg-transparent focus:outline-none cursor-pointer pr-4"
                    >
                      {Object.values(Voice).map(v => <option key={v} value={v}>{v}</option>)}
                    </select>
                  </div>
                  <div className="w-px h-6 bg-gray-100"></div>
                  <button 
                    onClick={handleSpeakPage}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all ${isSpeakingPage ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-blue-50 text-blue-600 hover:bg-blue-100'}`}
                  >
                    {isSpeakingPage ? (
                      <>
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M6 6h12v12H6z"/></svg>
                        <span className="text-xs font-bold">Stop Reading</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                        <span className="text-xs font-bold">Read Aloud Page</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex gap-2">
                   {!pageSummary && (
                      <button 
                        onClick={handleSummarize}
                        disabled={isSummarizing}
                        className="bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-2xl shadow-sm hover:bg-gray-50 transition-all flex items-center gap-2 group disabled:opacity-50"
                      >
                        {isSummarizing ? (
                          <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <svg className="w-4 h-4 text-blue-500 group-hover:rotate-12 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                        )}
                        <span className="text-xs font-bold">Summarize</span>
                      </button>
                   )}
                </div>
              </div>

              <div className="w-full max-w-4xl">
                 <PdfReader 
                    file={pdfFile} 
                    onTextSelect={handleTextSelection} 
                    onPageTextExtract={setCurrentPageText}
                    currentPage={currentPage}
                    setCurrentPage={setCurrentPage}
                    numPages={numPages}
                    setNumPages={setNumPages}
                 />
              </div>
            </div>

            {/* Sidebar Summary */}
            { (pageSummary || isSummarizing) && (
              <aside className="fixed right-0 top-[73px] bottom-0 w-1/3 bg-white/70 backdrop-blur-2xl border-l border-gray-200 p-8 overflow-y-auto animate-in slide-in-from-right duration-500 z-30">
                <div className="flex justify-between items-start mb-8">
                  <div>
                    <h3 className="text-2xl font-bold text-gray-900 tracking-tight">AI Insights</h3>
                    <p className="text-sm text-gray-400 mt-1 font-medium">Page {currentPage} Analysis</p>
                  </div>
                  <button 
                    onClick={() => setPageSummary(null)}
                    className="p-2 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-xl transition-all"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>

                {isSummarizing ? (
                  <div className="space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-ping"></div>
                      <span className="text-sm font-bold text-blue-600 tracking-widest uppercase">Analyzing Content...</span>
                    </div>
                    {[1,2,3,4,5].map(i => (
                      <div key={i} className="h-4 bg-gray-100 rounded-lg animate-pulse" style={{ width: `${100 - (i * 10)}%` }}></div>
                    ))}
                  </div>
                ) : (
                  <div className="prose prose-blue max-w-none">
                    <div className="text-gray-700 leading-relaxed whitespace-pre-wrap text-[15px] font-medium selection:bg-blue-100">
                      {pageSummary}
                    </div>
                    {pageSummary && (
                       <button 
                          onClick={() => {
                            stopActiveSpeech();
                            setIsSpeakingPage(true);
                            const controller = speakText(pageSummary!, selectedVoice);
                            activeSpeechRef.current = controller;
                            controller.promise.finally(() => {
                              setIsSpeakingPage(false);
                              activeSpeechRef.current = null;
                            });
                          }}
                          className="mt-6 flex items-center gap-2 text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors"
                       >
                         <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/></svg>
                         Read Summary
                       </button>
                    )}
                  </div>
                )}
              </aside>
            )}
          </div>
        )}

        {selectionRect && selectedText && (
          <TranslationOverlay 
            position={selectionRect}
            text={selectedText}
            translation={translation}
            isTranslating={isTranslating}
            isSpeaking={isSpeakingSelection}
            onTranslate={handleTranslate}
            onSpeak={handleSpeakSelection}
            onClose={handleCloseTranslation}
            targetLang={targetLang}
            setTargetLang={setTargetLang}
          />
        )}
      </main>

      {appState === AppState.READING && (
          <footer className="fixed bottom-0 w-full bg-white/50 backdrop-blur-md border-t border-gray-100 p-3 flex justify-center text-[10px] font-bold text-gray-300 uppercase tracking-[0.2em] pointer-events-none z-20">
            Powered by Gemini 3 Pro
          </footer>
      )}
    </div>
  );
};

export default App;
