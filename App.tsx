
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { calculateSubnet, isValidIp, getSubnetBlocks } from './services/subnetUtils';
import { getSubnetExplanation } from './services/geminiService';
import { SubnetResult, CalculationHistory, SubnetBlock } from './types';

const App: React.FC = () => {
  const [ip, setIp] = useState('192.168.1.1');
  const [prefix, setPrefix] = useState(24);
  const [parentPrefix, setParentPrefix] = useState(24);
  const [result, setResult] = useState<SubnetResult | null>(null);
  const [blocks, setBlocks] = useState<SubnetBlock[]>([]);
  const [history, setHistory] = useState<CalculationHistory[]>([]);
  const [loadingExplanation, setLoadingExplanation] = useState(false);
  const [explanation, setExplanation] = useState('');
  const [showExplanation, setShowExplanation] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  
  const terminalEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const updateTable = useCallback((currentIp: string, currentPrefix: number, currentParent: number) => {
    const blockList = getSubnetBlocks(currentIp, currentPrefix, currentParent);
    setBlocks(blockList);
  }, []);

  const handleCalculate = useCallback(() => {
    if (!isValidIp(ip)) {
      alert("Invalid IP Address. Format must be X.X.X.X");
      return;
    }
    
    // Auto-adjust parent prefix if it's larger than current prefix
    let initialParent = parentPrefix;
    if (prefix < 8) initialParent = 0;
    else if (prefix < 16) initialParent = 8;
    else if (prefix < 24) initialParent = 16;
    else initialParent = 24;
    
    if (parentPrefix > prefix) {
      setParentPrefix(initialParent);
    }

    const res = calculateSubnet(ip, prefix);
    setResult(res);
    updateTable(ip, prefix, parentPrefix > prefix ? initialParent : parentPrefix);
    
    setExplanation('');
    setShowExplanation(false);
    
    const newEntry: CalculationHistory = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      result: res
    };
    setHistory(prev => [newEntry, ...prev].slice(0, 5));
    setTimeout(scrollToBottom, 100);
  }, [ip, prefix, parentPrefix, updateTable]);

  const handleParentPrefixChange = (val: number) => {
    const newVal = Math.max(0, Math.min(val, prefix));
    setParentPrefix(newVal);
    if (result) {
      updateTable(ip, prefix, newVal);
    }
  };

  const handleExplain = async () => {
    if (!result) return;
    setLoadingExplanation(true);
    setShowExplanation(true);
    const text = await getSubnetExplanation(ip, prefix, result);
    setExplanation(text);
    setLoadingExplanation(false);
    setTimeout(scrollToBottom, 100);
  };

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Calculate increment/block size for the last octet (if /24 or more)
  const getIncrement = () => {
    if (prefix >= 24) return Math.pow(2, 32 - prefix);
    if (prefix >= 16) return Math.pow(2, 24 - prefix);
    if (prefix >= 8) return Math.pow(2, 16 - prefix);
    return Math.pow(2, 8 - prefix);
  };

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 min-h-screen flex flex-col">
      {/* Header */}
      <header className="mb-8 text-center border-b border-green-500 pb-4">
        <div className="flex justify-between items-end mb-2">
          <div className="text-left">
             <p className="text-[10px] text-green-700 font-bold uppercase tracking-tighter">Academic Terminal v1.1.0</p>
             <h1 className="text-2xl md:text-3xl font-bold terminal-glow uppercase tracking-widest">
               &gt; TJKT_NET_TOOL
             </h1>
          </div>
          <p className="text-[10px] opacity-70 hidden md:block">PORT_8080: LISTENING | ENCRYPTION: AES-256</p>
        </div>
      </header>

      {/* Main UI */}
      <main className="flex-1 space-y-8">
        {/* Input Section */}
        <div className="bg-black border border-green-500 p-6 rounded shadow-[0_0_20px_rgba(0,255,65,0.1)]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="col-span-2">
              <label className="block text-xs uppercase mb-2 text-green-700 font-bold tracking-widest">Target IP Address</label>
              <input
                type="text"
                value={ip}
                onChange={(e) => setIp(e.target.value)}
                placeholder="e.g. 192.168.1.1"
                className="w-full bg-black border-b-2 border-green-500 text-green-500 p-2 focus:outline-none focus:bg-green-900/10 font-mono text-xl transition-all"
              />
            </div>
            <div>
              <label className="block text-xs uppercase mb-2 text-green-700 font-bold tracking-widest">Prefix / CIDR</label>
              <input
                type="number"
                min="0"
                max="32"
                value={prefix}
                onChange={(e) => setPrefix(parseInt(e.target.value) || 0)}
                className="w-full bg-black border-b-2 border-green-500 text-green-500 p-2 focus:outline-none focus:bg-green-900/10 font-mono text-xl transition-all"
              />
            </div>
          </div>
          <button
            onClick={handleCalculate}
            className="mt-8 w-full bg-green-500 text-black font-bold py-4 uppercase tracking-widest hover:bg-green-400 transition-all active:scale-95 shadow-[0_5px_0_rgb(21,128,61)] active:translate-y-1 active:shadow-none"
          >
            EXECUTE CALCULATION
          </button>
        </div>

        {/* Results Section */}
        {result && (
          <div className="space-y-10 animate-in fade-in slide-in-from-top-4 duration-500">
            {/* Primary Metrics */}
            <section>
              <h2 className="text-xs font-bold text-green-700 uppercase tracking-widest mb-4 flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                Primary_Network_Metrics
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <ResultCard 
                  label="Network ID" 
                  value={result.networkId} 
                  onCopy={() => copyToClipboard(result.networkId, 'networkId')} 
                  isCopied={copiedField === 'networkId'}
                />
                <ResultCard 
                  label="Broadcast IP" 
                  value={result.broadcast} 
                  onCopy={() => copyToClipboard(result.broadcast, 'broadcast')} 
                  isCopied={copiedField === 'broadcast'}
                />
                <ResultCard 
                  label="Subnet Mask" 
                  value={result.subnetMask} 
                  onCopy={() => copyToClipboard(result.subnetMask, 'subnetMask')} 
                  isCopied={copiedField === 'subnetMask'}
                />
                <ResultCard 
                  label="Wildcard Mask" 
                  value={result.wildcardMask} 
                  onCopy={() => copyToClipboard(result.wildcardMask, 'wildcardMask')} 
                  isCopied={copiedField === 'wildcardMask'}
                />
                <ResultCard 
                  label="Usable Range" 
                  value={`${result.firstHost} - ${result.lastHost}`} 
                  onCopy={() => copyToClipboard(`${result.firstHost} - ${result.lastHost}`, 'range')} 
                  isCopied={copiedField === 'range'}
                />
                <ResultCard 
                  label="Block Size (Inc)" 
                  value={`${getIncrement()}`} 
                  onCopy={() => copyToClipboard(getIncrement().toString(), 'increment')} 
                  isCopied={copiedField === 'increment'}
                />
              </div>
            </section>

            {/* Binary Inspection */}
            <section className="bg-black border border-green-500/30 p-4 rounded text-xs opacity-90 overflow-x-auto space-y-4 shadow-inner">
               <h3 className="uppercase font-bold text-green-600 mb-2 border-b border-green-900 pb-1 flex justify-between items-center">
                 <span>Binary_Header_Inspection</span>
                 <span className="text-[9px] text-green-800">CLASS {prefix <= 12 ? 'A' : prefix <= 20 ? 'B' : 'C'} / {prefix}</span>
               </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <p className="mb-1 uppercase text-[10px] text-green-800">Subnet Mask Bits</p>
                  <p className="font-mono text-green-400 text-sm tracking-widest">{result.binaryMask}</p>
                </div>
                <div>
                  <p className="mb-1 uppercase text-[10px] text-green-800">Wildcard Bits</p>
                  <p className="font-mono text-green-400 text-sm tracking-widest">{result.binaryWildcard}</p>
                </div>
              </div>
            </section>

            {/* Subnet Block Table */}
            <section>
              <div className="flex flex-col md:flex-row md:items-end justify-between mb-4 gap-4">
                <h2 className="text-xs font-bold text-green-700 uppercase tracking-widest flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  Subnet_Block_Table
                </h2>
                <div className="flex items-center gap-3 bg-green-950/20 p-2 rounded border border-green-900/30">
                  <label className="text-[10px] uppercase font-bold text-green-600">Parent CIDR Block:</label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-green-500">/</span>
                    <input 
                      type="number" 
                      min="0" 
                      max={prefix} 
                      value={parentPrefix} 
                      onChange={(e) => handleParentPrefixChange(parseInt(e.target.value) || 0)}
                      className="w-12 bg-black border border-green-500 text-green-500 text-center text-xs p-1 focus:outline-none focus:border-green-400"
                    />
                  </div>
                  <span className="text-[9px] text-green-700 italic hidden sm:block">(Showing {blocks.length} subnets in /{parentPrefix} block)</span>
                </div>
              </div>

              <div className="bg-black border border-green-500/20 rounded overflow-hidden shadow-2xl">
                <div className="overflow-x-auto max-h-[400px] overflow-y-auto custom-scrollbar">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-green-500/10 text-green-500 uppercase sticky top-0 z-10">
                      <tr>
                        <th className="p-3 border-b border-green-900 bg-black">#</th>
                        <th className="p-3 border-b border-green-900 bg-black">Network ID</th>
                        <th className="p-3 border-b border-green-900 bg-black">Usable Range</th>
                        <th className="p-3 border-b border-green-900 bg-black">Broadcast</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-green-900/30">
                      {blocks.map((block) => (
                        <tr 
                          key={block.index} 
                          className={`hover:bg-green-500/10 transition-colors ${block.isCurrent ? 'bg-green-500/20 text-green-300 font-bold border-l-4 border-l-green-500' : 'text-green-600/70'}`}
                        >
                          <td className="p-3 whitespace-nowrap">{block.index} {block.isCurrent && " ►"}</td>
                          <td className="p-3 whitespace-nowrap font-bold tracking-tight">{block.networkId}</td>
                          <td className="p-3 whitespace-nowrap">{block.range}</td>
                          <td className="p-3 whitespace-nowrap">{block.broadcast}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {blocks.length >= 512 && (
                  <div className="p-2 text-[10px] text-center bg-green-900/10 text-green-800 uppercase italic border-t border-green-900">
                    Display limit reached (512 blocks shown)
                  </div>
                )}
              </div>
            </section>

            <div className="flex gap-4">
               <button
                onClick={handleExplain}
                className="flex-1 bg-transparent border border-green-500 text-green-500 py-4 hover:bg-green-500 hover:text-black transition-all font-bold uppercase text-sm tracking-widest shadow-[0_0_15px_rgba(0,255,65,0.1)] active:scale-95"
              >
                {loadingExplanation ? "PARSING LOGIC..." : "GENERATE AI LEARNING MODULE"}
              </button>
            </div>
          </div>
        )}

        {/* AI Explanation Area */}
        {showExplanation && (
          <div className="bg-green-900/5 border border-green-500 p-6 rounded relative overflow-hidden animate-in zoom-in-95 duration-500 shadow-[inset_0_0_50px_rgba(0,255,65,0.05)]">
             <div className="absolute top-0 right-0 p-3 text-[10px] opacity-30 uppercase font-mono">Source: Gemini Node</div>
             <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
               <span className="animate-pulse text-green-500">_</span> EXPLANATION_LOG
             </h3>
             {loadingExplanation ? (
               <div className="animate-pulse space-y-3">
                 <div className="h-4 bg-green-500/10 w-3/4 rounded"></div>
                 <div className="h-4 bg-green-500/10 w-1/2 rounded"></div>
                 <div className="h-4 bg-green-500/10 w-5/6 rounded"></div>
                 <div className="h-4 bg-green-500/10 w-2/3 rounded"></div>
               </div>
             ) : (
               <div className="prose prose-invert max-w-none text-green-400/90 text-sm leading-relaxed font-sans whitespace-pre-wrap border-l border-green-900 pl-4">
                 {explanation}
               </div>
             )}
          </div>
        )}

        {/* History Section */}
        {history.length > 0 && (
          <div className="border-t border-green-900 pt-8 opacity-40 hover:opacity-100 transition-opacity">
            <h4 className="text-[10px] uppercase font-bold mb-4 tracking-widest text-green-800">Historical_Data_Buffer</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {history.map(item => (
                <div 
                  key={item.id} 
                  className="text-[10px] flex justify-between items-center border border-green-900/50 px-3 py-2 group cursor-pointer hover:bg-green-500/5 hover:border-green-500/50 transition-all rounded"
                  onClick={() => {setIp(item.result.ipAddress); setPrefix(item.result.prefix); handleCalculate();}}
                >
                  <span className="font-mono">{item.result.ipAddress}/{item.result.prefix}</span>
                  <span className="opacity-30 group-hover:opacity-100 transition-opacity uppercase">{new Date(item.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        <div ref={terminalEndRef} />
      </main>

      <footer className="mt-12 py-8 text-center text-[10px] opacity-30 uppercase tracking-[0.3em] border-t border-green-900/50">
        &copy; 2025 TJKT NETWORK ACADEMY | CORE_KERNEL: 6.12.0-X | SECURED_BY_HACKER_CORE
      </footer>
    </div>
  );
};

interface ResultCardProps {
  label: string;
  value: string;
  onCopy: () => void;
  isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ label, value, onCopy, isCopied }) => {
  return (
    <div className="bg-black border border-green-500/30 p-4 rounded group hover:border-green-500 transition-all flex justify-between items-center shadow-lg relative overflow-hidden">
      <div className="absolute top-0 left-0 w-1 h-full bg-green-900/50 group-hover:bg-green-500 transition-colors"></div>
      <div className="pl-2">
        <p className="text-[10px] uppercase opacity-50 mb-1 text-green-700 font-bold tracking-tighter">{label}</p>
        <p className="font-mono text-base md:text-lg text-green-400 truncate max-w-[180px] md:max-w-none">{value}</p>
      </div>
      <button 
        onClick={onCopy}
        className={`text-[9px] border px-2 py-1 transition-all font-bold rounded-sm ml-2 shrink-0 ${isCopied ? 'bg-green-500 text-black border-green-500' : 'border-green-500/20 text-green-500/40 hover:text-green-500 hover:border-green-500 hover:bg-green-500/5'}`}
      >
        {isCopied ? 'COPIED' : 'COPY'}
      </button>
    </div>
  );
};

export default App;
