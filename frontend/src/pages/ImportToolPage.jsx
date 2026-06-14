import React, { useState, useEffect, useRef } from 'react';

const STEPS = [
  { id: 'scraping',   label: 'Launching browser & scraping page...',    icon: '🌐' },
  { id: 'extracting', label: 'Gemini AI is extracting features...',       icon: '🧠' },
  { id: 'enriching',  label: 'Enriching pricing from G2/Capterra...',     icon: '💰' },
  { id: 'saving',     label: 'Saving tool to database...',                icon: '💾' },
  { id: 'done',       label: 'Import complete!',                          icon: '✅' },
];

function ProgressLog({ logs }) {
  const bottomRef = useRef(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="bg-gray-900/80 rounded-lg border border-gray-700 p-4 font-mono text-xs max-h-48 overflow-y-auto">
      {logs.map((log, i) => (
        <div key={i} className={`flex items-start gap-2 mb-1 ${log.type === 'error' ? 'text-red-400' : log.type === 'success' ? 'text-green-400' : 'text-gray-400'}`}>
          <span className="flex-shrink-0 text-gray-600 select-none">[{String(i + 1).padStart(2, '0')}]</span>
          <span>{log.message}</span>
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}

export default function ImportToolPage() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [features, setFeatures] = useState(null);
  const [debug, setDebug] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('ai-extracted');
  const [progressLogs, setProgressLogs] = useState([]);

  useEffect(() => {
    fetch('http://localhost:8000/api/v1/categories/')
      .then(res => res.json())
      .then(data => setCategories(data.results || data))
      .catch(err => console.error("Failed to fetch categories:", err));
  }, []);

  const addLog = (message, type = 'info') => {
    setProgressLogs(prev => [...prev, { message, type }]);
  };

  const handleExtract = async (e) => {
    e.preventDefault();
    if (!url) return;
    
    setLoading(true);
    setError(null);
    setFeatures(null);
    setDebug(null);
    setSaveSuccess(false);
    setProgressLogs([]);

    addLog('Starting extraction pipeline...');
    addLog('🌐 Launching Playwright browser — fetching page...');

    try {
      // Simulate step visibility with a small delay before the actual fetch
      const startTime = Date.now();

      const response = await fetch('http://localhost:8000/api/v1/dev/extract-features/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ url })
      });

      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || JSON.stringify(data) || 'Extraction failed');
      }

      addLog(`✅ Page scraped successfully.`);
      addLog(`🧠 Gemini AI extracted features in ${elapsed}s.`);
      if (data.features?.name) addLog(`📦 Product identified: ${data.features.name}`, 'success');
      if (data.features?.price) addLog(`💰 Pricing: ${data.features.price}`, 'success');
      if (Array.isArray(data.features?.features)) addLog(`🔧 Found ${data.features.features.length} features.`, 'success');

      setFeatures(data.features);
      if (data.debug) {
        setDebug(data.debug);
      }
    } catch (err) {
      addLog(`❌ Error: ${err.message}`, 'error');
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToDb = async () => {
    if (!features || !url) return;
    setSaving(true);
    setError(null);
    
    try {
      const response = await fetch('http://localhost:8000/api/v1/dev/save-extracted-tool/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          url: url,
          name: features.name,
          price: features.price,
          features: features.features,
          category_slug: selectedCategory
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || JSON.stringify(data) || 'Failed to save to database');
      }

      setSaveSuccess(true);
      addLog(`💾 Tool saved to database (category: ${selectedCategory}).`, 'success');
    } catch (err) {
      setError(err.message);
      addLog(`❌ Save failed: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 pt-24 pb-12 font-mono">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <header className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
            <h1 className="text-3xl font-bold tracking-tight text-white">Dynamic AI Extractor</h1>
          </div>
          <p className="text-gray-400">Target any URL. Powered by Gemini Flash. Extract clean feature arrays.</p>
          <div className="mt-2 inline-flex items-center gap-2 bg-blue-900/30 border border-blue-700/50 text-blue-300 text-xs px-3 py-1.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
            Powered by Gemini 2.5 Flash-Lite
          </div>
        </header>

        <div className="bg-gray-800 rounded-xl shadow-2xl border border-gray-700 overflow-hidden mb-8">
          <div className="bg-gray-950 px-4 py-3 border-b border-gray-700 flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span className="ml-4 text-xs text-gray-500 uppercase tracking-widest font-semibold">Terminal // target_url_extraction</span>
          </div>
          
          <form onSubmit={handleExtract} className="p-6 md:p-8 space-y-6">
            <div className="space-y-3">
              <label htmlFor="url" className="block text-sm font-semibold text-green-400 uppercase tracking-wider">
                &gt;_ target_url
              </label>
              <div className="flex shadow-inner">
                <span className="inline-flex items-center px-4 rounded-l-lg border border-r-0 border-gray-700 bg-gray-900 text-gray-500 sm:text-sm">
                  URL
                </span>
                <input
                  type="url"
                  id="url"
                  required
                  placeholder="https://www.example.com"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="flex-1 block w-full min-w-0 rounded-none rounded-r-lg px-4 py-3 bg-gray-900 text-white border-gray-700 focus:ring-green-500 focus:border-green-500 transition-colors sm:text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-4 px-6 rounded-lg text-white font-bold tracking-widest uppercase transition-all flex items-center justify-center ${
                loading ? 'bg-gray-700 cursor-not-allowed border border-gray-600' : 'bg-green-600 hover:bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.3)] hover:shadow-[0_0_25px_rgba(34,197,94,0.5)] border border-green-500'
              }`}
            >
              {loading ? (
                <span className="flex items-center gap-3">
                  <svg className="animate-spin h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  [Executing Gemini Extraction...]
                </span>
              ) : (
                "// INITIATE_EXTRACTION"
              )}
            </button>
          </form>
        </div>

        {/* Live Progress Log */}
        {progressLogs.length > 0 && (
          <div className="mb-8">
            <div className="text-xs text-gray-500 uppercase tracking-widest font-semibold mb-2">&gt;_ pipeline_log</div>
            <ProgressLog logs={progressLogs} />
          </div>
        )}

        {error && (
          <div className="bg-red-900/30 border border-red-500/50 text-red-400 p-5 rounded-xl mb-8 shadow-[0_0_15px_rgba(239,68,68,0.1)]">
            <h3 className="font-bold flex items-center gap-2">
              <span className="text-red-500 animate-pulse">!</span> EXCEPTION_CAUGHT
            </h3>
            <p className="mt-2 ml-4 text-sm">{error}</p>
          </div>
        )}

        {features && (
          <div className="space-y-6 animate-fade-in">
            <div className="bg-gray-800 p-6 rounded-xl shadow-2xl border border-gray-700 overflow-hidden relative">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-500 via-blue-500 to-purple-500"></div>
              
              <h4 className="font-bold text-gray-300 mb-6 flex items-center gap-2 border-b border-gray-700 pb-3">
                <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                EXTRACTION_COMPLETE
              </h4>
              
              <div className="space-y-4">
                {/* Name */}
                <div className="text-gray-300 bg-gray-900/50 p-4 rounded border border-gray-800 hover:border-gray-600 transition-colors">
                  <h5 className="text-green-500 font-bold mb-2 uppercase tracking-wide border-b border-gray-800 pb-1">
                    [NAME]
                  </h5>
                  <p className="text-gray-400 ml-2 font-bold text-lg">{features.name || "N/A"}</p>
                </div>

                {/* Price */}
                <div className="text-gray-300 bg-gray-900/50 p-4 rounded border border-gray-800 hover:border-gray-600 transition-colors">
                  <h5 className="text-green-500 font-bold mb-2 uppercase tracking-wide border-b border-gray-800 pb-1">
                    [PRICE]
                  </h5>
                  <p className="text-gray-400 ml-2">{features.price || "N/A"}</p>
                </div>

                {/* Features */}
                <div className="text-gray-300 bg-gray-900/50 p-4 rounded border border-gray-800 hover:border-gray-600 transition-colors">
                  <h5 className="text-green-500 font-bold mb-2 uppercase tracking-wide border-b border-gray-800 pb-1">
                    [FEATURES] <span className="text-gray-600 font-normal normal-case">({Array.isArray(features.features) ? features.features.length : 0} extracted)</span>
                  </h5>
                  {Array.isArray(features.features) && features.features.length > 0 ? (
                    <ul className="list-disc list-inside space-y-2 ml-2 text-gray-400">
                      {features.features.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-gray-400 ml-2">No features extracted.</p>
                  )}
                </div>
              </div>
              
              {/* Save Button */}
              <div className="mt-6 flex items-center justify-end gap-4">
                {saveSuccess ? (
                  <span className="text-green-400 font-bold flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                    SAVED TO DATABASE
                  </span>
                ) : (
                  <>
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="bg-gray-900 text-white border border-gray-700 py-3 px-4 rounded-lg focus:ring-blue-500 focus:border-blue-500 outline-none"
                    >
                      <option value="ai-extracted">AI Extracted (Default)</option>
                      {categories.map((cat) => (
                        <option key={cat.slug} value={cat.slug}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={handleSaveToDb}
                      disabled={saving}
                      className={`py-3 px-6 rounded-lg text-white font-bold tracking-widest uppercase transition-all flex items-center justify-center ${
                        saving ? 'bg-gray-700 cursor-not-allowed border border-gray-600' : 'bg-blue-600 hover:bg-blue-500 shadow-[0_0_15px_rgba(37,99,235,0.3)] hover:shadow-[0_0_25px_rgba(37,99,235,0.5)] border border-blue-500'
                      }`}
                    >
                      {saving ? "SAVING..." : "ADD TO DATABASE"}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Debugging Section */}
            {debug && (
              <div className="bg-gray-800 p-6 rounded-xl shadow-2xl border border-gray-700 overflow-hidden relative mt-6">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-gray-500 to-gray-700"></div>
                <h4 className="font-bold text-gray-300 mb-6 flex items-center gap-2 border-b border-gray-700 pb-3">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>
                  LLM_DEBUG_DATA
                </h4>
                
                <div className="space-y-4">
                  {/* Prompt */}
                  <div className="text-gray-300 bg-gray-900/50 p-4 rounded border border-gray-800 hover:border-gray-600 transition-colors">
                    <h5 className="text-yellow-500 font-bold mb-2 uppercase tracking-wide border-b border-gray-800 pb-1">
                      [RAW_PROMPT]
                    </h5>
                    <pre className="text-gray-400 ml-2 whitespace-pre-wrap text-xs overflow-x-auto max-h-64 overflow-y-auto custom-scrollbar">
                      {debug.raw_prompt}
                    </pre>
                  </div>

                  {/* Scraped Text */}
                  <div className="text-gray-300 bg-gray-900/50 p-4 rounded border border-gray-800 hover:border-gray-600 transition-colors">
                    <h5 className="text-blue-500 font-bold mb-2 uppercase tracking-wide border-b border-gray-800 pb-1">
                      [SCRAPED_PAGE_TEXT]
                    </h5>
                    <pre className="text-gray-400 ml-2 whitespace-pre-wrap text-xs overflow-x-auto max-h-96 overflow-y-auto custom-scrollbar">
                      {debug.raw_page_text}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
