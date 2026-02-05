
import React, { useState, useEffect, useRef } from 'react';
import { DataRow, ChatMessage } from './types';
import { getAnalysis } from './services/geminiService';
import { HOUSING_CSV_DATA } from './data/housingData';

const App: React.FC = () => {
  const [data, setData] = useState<DataRow[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  useEffect(() => {
    // Automatically load housing data on mount
    loadHousingData();
  }, []);

  const parseCSVLine = (line: string) => {
    const pattern = /,(?=(?:(?:[^"]*"){2})*[^"]*$)/;
    return line.split(pattern).map(val => {
      let cleaned = val.trim();
      if (cleaned.startsWith('"') && cleaned.endsWith('"')) {
        cleaned = cleaned.substring(1, cleaned.length - 1).trim();
      }
      return cleaned;
    });
  };

  const loadHousingData = () => {
    const rows = HOUSING_CSV_DATA.split('\n').filter(row => row.trim() !== '');
    const headers = parseCSVLine(rows[0]).map(h => h.trim());
    const jsonData = rows.slice(1).map(row => {
      const values = parseCSVLine(row);
      const obj: any = {};
      headers.forEach((header, index) => {
        if (!header) return;
        let val = values[index]?.trim() || "";
        const cleanNum = val.replace(/,/g, '');
        const num = Number(cleanNum);
        obj[header] = !isNaN(num) && cleanNum !== '' ? num : val;
      });
      return obj;
    });
    
    setData(jsonData);
    setMessages([
      {
        role: 'assistant',
        content: `Selamat datang! Saya telah memuatkan kesemua ${jsonData.length} baris data Kemampuan Milik Rumah Malaysia. Saya sedia membantu anda menganalisis data ini. Anda boleh bertanya soalan seperti "Negeri mana paling mampu milik?" atau "Bandingkan harga rumah teres antara negeri".`,
        timestamp: new Date()
      }
    ]);
    setIsLoaded(true);
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isTyping || data.length === 0) return;

    const userMessage: ChatMessage = {
      role: 'user',
      content: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      const response = await getAnalysis(input, history, data);
      
      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: response || 'Maaf, saya menghadapi ralat semasa memproses data.',
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Ralat berlaku semasa menganalisis data. Sila cuba lagi.',
        timestamp: new Date()
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  // Advanced Statistics Calculations
  const averageMedianPrice = data.length > 0 
    ? data.reduce((acc, curr) => acc + Number(curr.Median_Harga_Rumah || 0), 0) / data.length 
    : 0;
  
  const mampuMilikCount = data.filter(d => d.Kategori_Kemampuan_Memiliki_Rumah === 'Mampu Milik').length;
  const percentageMampuMilik = data.length > 0 ? (mampuMilikCount / data.length) * 100 : 0;

  if (!isLoaded) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Memuatkan Data Perumahan...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-50 overflow-hidden">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-3 flex justify-between items-center z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-200">
            <i className="fa-solid fa-chart-pie text-white"></i>
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">Dashboard Analitik Kediaman</h1>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Sistem Analisis Data Perumahan Negara</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex flex-col items-end">
             <span className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Status Sistem</span>
             <span className="text-[11px] font-bold text-emerald-600">Sedia & Aktif</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden flex flex-col md:flex-row p-4 gap-4">
        
        {/* Left Panel: Statistics & Data List */}
        <div className="hidden lg:flex flex-col w-[380px] gap-4 overflow-hidden">
          <section className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
            <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Ringkasan Statistik (145 Baris)</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-indigo-50/40 rounded-lg border border-indigo-100">
                <span className="block text-xl font-black text-indigo-700 leading-none">{data.length}</span>
                <span className="text-[9px] text-slate-500 font-bold uppercase">Rekod Data</span>
              </div>
              <div className="p-3 bg-emerald-50/40 rounded-lg border border-emerald-100">
                <span className="block text-xl font-black text-emerald-700 leading-none">{percentageMampuMilik.toFixed(1)}%</span>
                <span className="text-[9px] text-slate-500 font-bold uppercase">Mampu Milik</span>
              </div>
              <div className="p-3 bg-amber-50/40 rounded-lg border border-amber-100 col-span-2">
                <span className="block text-lg font-black text-amber-700 leading-none">RM {averageMedianPrice.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                <span className="text-[9px] text-slate-500 font-bold uppercase">Purata Median Harga Nasional</span>
              </div>
            </div>
          </section>

          <section className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex-1 overflow-hidden flex flex-col">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Senarai Penuh Data</h2>
              <span className="px-2 py-0.5 bg-slate-100 text-[9px] text-slate-500 rounded font-bold">LIVE DATABASE</span>
            </div>
            <div className="flex-1 overflow-auto scrollbar-thin scrollbar-thumb-slate-200 pr-1">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead className="bg-slate-50 sticky top-0 z-10">
                  <tr>
                    <th className="p-2 border-b border-slate-200 font-black text-slate-600">Negeri</th>
                    <th className="p-2 border-b border-slate-200 font-black text-slate-600">Jenis</th>
                    <th className="p-2 border-b border-slate-200 font-black text-slate-600 text-right">Median</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((row, i) => (
                    <tr key={i} className="hover:bg-slate-50 border-b border-slate-50 group transition-colors">
                      <td className="p-2 text-slate-600 font-semibold group-hover:text-indigo-600">{row.Negeri}</td>
                      <td className="p-2 text-slate-400 group-hover:text-slate-600">{row.Jenis_Rumah}</td>
                      <td className="p-2 text-right font-bold text-slate-700 group-hover:text-slate-900">{Number(row.Median_Harga_Rumah).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right Panel: AI Chat */}
        <div className="flex-1 flex flex-col bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          {/* Active Chat Info */}
          <div className="px-6 py-2 bg-slate-50/50 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse [animation-delay:0.2s]"></div>
              </div>
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-tighter">AI sedang menganalisis database perumahan</span>
            </div>
            <div className="flex gap-2">
              <i className="fa-solid fa-microchip text-slate-300 text-xs"></i>
            </div>
          </div>

          {/* Chat Scroll Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-slate-200">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] md:max-w-[80%] rounded-2xl p-4 shadow-sm relative group ${
                  msg.role === 'user' 
                    ? 'bg-indigo-600 text-white rounded-tr-none' 
                    : 'bg-white text-slate-800 rounded-tl-none border border-slate-200'
                }`}>
                  <div className="prose prose-sm max-w-none whitespace-pre-wrap leading-relaxed overflow-x-auto text-[13px]">
                    {msg.content}
                  </div>
                  <div className={`text-[9px] mt-2 font-bold opacity-40 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-none p-4 flex gap-1.5 items-center">
                  <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                  <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                  <span className="text-[10px] font-bold text-slate-400 ml-1 uppercase">Menganalisis...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input Zone */}
          <div className="p-4 border-t border-slate-100 bg-white shadow-[0_-4px_10px_rgba(0,0,0,0.02)]">
            <form onSubmit={handleSendMessage} className="relative">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tanya soalan tentang data perumahan..."
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-5 pr-14 py-4 text-sm focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium"
              />
              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                className="absolute right-2 top-2 w-12 h-12 bg-indigo-600 text-white rounded-xl flex items-center justify-center hover:bg-indigo-700 disabled:opacity-20 disabled:scale-95 transition-all shadow-lg shadow-indigo-200 active:scale-90"
              >
                <i className="fa-solid fa-magnifying-glass-chart"></i>
              </button>
            </form>
            <div className="flex flex-wrap gap-2 mt-4 justify-center">
              {[
                "Negeri paling mampu milik?",
                "Bandingkan Selangor & Johor",
                "Analisis Rumah Teres",
                "3 Insight Utama"
              ].map(btn => (
                <button 
                  key={btn}
                  onClick={() => setInput(btn)}
                  className="px-3 py-1 bg-indigo-50/50 hover:bg-indigo-100 text-[10px] text-indigo-600 rounded-full transition-all border border-indigo-100 font-bold"
                >
                  {btn}
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
      
      {/* Mini Footer */}
      <footer className="py-2 text-center text-[9px] text-slate-400 bg-white border-t border-slate-100 font-bold uppercase tracking-widest">
        Data Perumahan Malaysia &bull; Dikuasakan oleh Gemini AI &bull; {new Date().getFullYear()}
      </footer>
    </div>
  );
};

export default App;
