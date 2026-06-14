import React, { useState, useEffect } from 'react';

export default function DevLogsPage() {
  const [dummyContent, setDummyContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState('');
  const [verificationData, setVerificationData] = useState(null);
  const [oldHash, setOldHash] = useState(null);
  const [newHash, setNewHash] = useState(null);
  const [requiresAuth, setRequiresAuth] = useState(false);

  useEffect(() => {
    fetchDummyContent();
    fetchVerificationLogs();
  }, []);

  const fetchDummyContent = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/v1/dev/dummy-site/update/');
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setDummyContent(data.content);
    } catch (err) {
      console.error('Failed to fetch dummy content', err);
    }
  };

  const fetchVerificationLogs = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/v1/dev/verification-logs/');
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setVerificationData(data);
    } catch (err) {
      console.error('Failed to fetch verification logs', err);
    }
  };

  const handleUpdateDummy = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/api/v1/dev/dummy-site/update/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: dummyContent })
      });
      if (!res.ok) throw new Error('Failed to update');
      alert('Dummy site updated.');
    } catch (err) {
      console.error('Failed to update dummy site', err);
      alert('Failed to update dummy site.');
    } finally {
      setLoading(false);
    }
  };

  const handleForceVerification = async () => {
    setLoading(true);
    setLogs('Running pipeline...');
    try {
      const res = await fetch('http://localhost:8000/api/v1/dev/force-verification/', {
        method: 'POST',
      });
      const data = await res.json();
      setLogs(data.log || 'An error occurred.');
      setOldHash(data.old_hash);
      setNewHash(data.new_hash);
      if (data.verification_status === 'changed') {
        setRequiresAuth(true);
      } else {
        setRequiresAuth(false);
      }
      fetchVerificationLogs();
    } catch (err) {
      console.error('Force verification failed', err);
      setLogs('An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const handleAuthorizeUpdate = async () => {
    setLoading(true);
    setLogs((prev) => prev + '\n\nRequesting AI to merge updates to the live DB...');
    try {
      const res = await fetch('http://localhost:8000/api/v1/dev/authorize-update/', {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok) {
        setLogs((prev) => prev + '\nSuccessfully updated live DB with the authorized changes!');
        setRequiresAuth(false);
        fetchVerificationLogs();
      } else {
        setLogs((prev) => prev + '\nError authorizing update: ' + data.message);
      }
    } catch (err) {
      console.error('Authorize failed', err);
      setLogs((prev) => prev + '\nAn error occurred during authorization.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-mono p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        
        <header className="border-b border-gray-700 pb-4">
          <h1 className="text-2xl font-bold uppercase tracking-widest text-white">Dev Console: Verification Pipeline</h1>
          <p className="text-xs text-gray-500 mt-2">Environment: LOCAL | Module: SOFTWARE_VERIFICATION</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Left Column: Controls */}
          <div className="space-y-6">
            
            <section className="border border-gray-700 bg-gray-800 p-4 rounded-none shadow-none">
              <h2 className="text-lg uppercase font-semibold mb-4 border-b border-gray-700 pb-2">Dummy Site Configuration</h2>
              <p className="text-xs text-gray-400 mb-4">Edit the raw HTML for the dummy endpoint.</p>
              
              <textarea
                value={dummyContent}
                onChange={(e) => setDummyContent(e.target.value)}
                rows={10}
                className="w-full bg-black text-green-400 border border-gray-700 p-3 text-sm focus:outline-none focus:border-gray-500 rounded-none mb-4"
                spellCheck="false"
              />
              
              <button 
                onClick={handleUpdateDummy}
                disabled={loading}
                className="w-full bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 uppercase text-sm disabled:opacity-50 transition-none"
              >
                [ Update Remote Dummy Source ]
              </button>
            </section>

            <section className="border border-gray-700 bg-gray-800 p-4 rounded-none">
              <h2 className="text-lg uppercase font-semibold mb-4 border-b border-gray-700 pb-2">Pipeline Execution</h2>
              <p className="text-xs text-gray-400 mb-4">Trigger synchronous execution of the verification scraper & analyzer.</p>
              
              <button 
                onClick={handleForceVerification}
                disabled={loading}
                className="w-full bg-gray-300 hover:bg-white text-black font-bold py-3 px-4 uppercase text-sm disabled:opacity-50 transition-none"
              >
                {loading ? 'Executing...' : '>>> Force Scrape & Update <<<'}
              </button>
              
              {logs && (
                <div className="mt-4 p-3 bg-black border border-gray-700">
                  <h3 className="text-xs text-gray-500 uppercase mb-2">Execution Log</h3>
                  <pre className="text-xs text-blue-400 whitespace-pre-wrap">{logs}</pre>
                </div>
              )}

              {oldHash && newHash && (
                <div className="mt-4 p-3 bg-black border border-gray-700">
                  <h3 className="text-xs text-gray-500 uppercase mb-2">Hash Comparison</h3>
                  <div className="flex justify-between items-center text-xs">
                    <div>
                      <div className="text-gray-400">Old Hash: <span className="text-red-400">{oldHash || 'None'}</span></div>
                      <div className="text-gray-400">New Hash: <span className="text-green-400">{newHash}</span></div>
                    </div>
                    {oldHash === newHash ? (
                      <div className="bg-green-900 text-green-400 px-2 py-1 font-bold">MATCH</div>
                    ) : (
                      <div className="bg-red-900 text-red-400 px-2 py-1 font-bold">MISMATCH</div>
                    )}
                  </div>
                </div>
              )}

              {requiresAuth && (
                <div className="mt-6 border border-yellow-700 bg-yellow-900/20 p-4">
                  <h3 className="text-sm font-bold text-yellow-500 uppercase mb-2">⚠ Pending Authorization</h3>
                  <p className="text-xs text-yellow-300/80 mb-4">
                    Meaningful changes were detected by Ollama. These changes have been saved to the Verification Snapshot, but the actual LIVE website tool has NOT been updated yet.
                  </p>
                  <button 
                    onClick={handleAuthorizeUpdate}
                    disabled={loading}
                    className="w-full bg-yellow-600 hover:bg-yellow-500 text-black font-bold py-2 px-4 uppercase text-sm disabled:opacity-50 transition-none"
                  >
                    [ Authorize Live Update ]
                  </button>
                </div>
              )}
            </section>
            
          </div>

          {/* Right Column: State & Logs */}
          <div className="space-y-6">
            
            <section className="border border-gray-700 bg-gray-800 p-4 rounded-none h-full">
              <div className="flex justify-between items-center border-b border-gray-700 pb-2 mb-4">
                <h2 className="text-lg uppercase font-semibold">Verification State</h2>
                <button 
                  onClick={fetchVerificationLogs}
                  className="text-xs bg-gray-700 hover:bg-gray-600 px-2 py-1 uppercase"
                >
                  Refresh State
                </button>
              </div>

              {verificationData ? (
                <div className="space-y-6">
                  <div className="bg-black p-3 border border-gray-700">
                    <h3 className="text-xs text-gray-500 uppercase mb-2">Current Verification Record</h3>
                    {verificationData.verification ? (
                      <pre className="text-xs text-yellow-300">
                        {JSON.stringify(verificationData.verification, null, 2)}
                      </pre>
                    ) : (
                      <p className="text-xs text-red-500">NO RECORD FOUND</p>
                    )}
                  </div>

                  <div className="bg-black p-3 border border-gray-700 flex-1 overflow-auto max-h-96">
                    <h3 className="text-xs text-gray-500 uppercase mb-2">Snapshot History ({verificationData.snapshots?.length || 0})</h3>
                    {verificationData.snapshots?.map((snap, idx) => (
                      <div key={snap.id} className="mb-4 border-b border-gray-800 pb-4 last:border-0 last:mb-0">
                        <div className="flex justify-between text-xs text-gray-400 mb-1">
                          <span>ID: {snap.id}</span>
                          <span>{new Date(snap.checked_at).toLocaleString()}</span>
                        </div>
                        <div className="text-xs text-gray-500 mb-2 truncate">HASH: {snap.content_hash}</div>
                        
                        <div className="text-xs text-gray-300">
                          <span className="text-gray-500 uppercase">Analysis Data:</span>
                          <pre className="mt-1 text-purple-400 overflow-x-auto">
                            {JSON.stringify(snap.extracted_data, null, 2)}
                          </pre>
                        </div>
                      </div>
                    ))}
                    
                    {(!verificationData.snapshots || verificationData.snapshots.length === 0) && (
                      <p className="text-xs text-gray-600">No snapshots found in system.</p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-gray-500 animate-pulse">Fetching state from core...</p>
              )}

            </section>

          </div>
        </div>
      </div>
    </div>
  );
}
