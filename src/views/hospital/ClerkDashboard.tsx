import React, { useState } from 'react';
import { useZyrlo } from '../../store/ZyrloContext';
import { LogOut, ShieldAlert, FastForward, SkipForward } from 'lucide-react';

type Tab = 'QUEUE' | 'WALKIN' | 'ANALYTICS';

const ClerkDashboard: React.FC = () => {
  const { queue, mockPatients, updateTokenStatus, flagEmergency, issueWalkInToken, logout } = useZyrlo();
  const [activeTab, setActiveTab] = useState<Tab>('QUEUE');
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [emergencyTokenId, setEmergencyTokenId] = useState<string | null>(null);
  const [emergencyReason, setEmergencyReason] = useState('Cardiac');
  const [operatorPin, setOperatorPin] = useState('');

  // Walkin Form
  const [mobile, setMobile] = useState('');
  const [name, setName] = useState('');
  const [slot, setSlot] = useState('Next available');

  const emergencyReasons = ['Cardiac', 'Respiratory', 'Trauma', 'Neurological', 'Obstetric', 'Other'];

  const stats = {
    total: queue.tokens.length,
    waiting: queue.tokens.filter(t => t.status === 'waiting').length,
    done: queue.tokens.filter(t => t.status === 'done').length,
    skipped: queue.tokens.filter(t => t.status === 'skipped').length,
  };

  const insideToken = queue.tokens.find(t => t.status === 'inside');
  const calledToken = queue.tokens.find(t => t.status === 'called');

  const handleNext = () => {
    // Logic: move "called" to "inside", next "waiting" to "called"
    if (calledToken) {
      if (insideToken) updateTokenStatus(insideToken.id, 'done');
      updateTokenStatus(calledToken.id, 'inside');
    } else {
      // no called token, find next waiting
      const sortedWaiting = [...queue.tokens]
          .filter(t => t.status === 'waiting')
          .sort((a,b) => Number(b.isEmergency) - Number(a.isEmergency) || parseInt(a.id) - parseInt(b.id)); // emergencies first
      if (sortedWaiting.length > 0) {
        if (insideToken) updateTokenStatus(insideToken.id, 'done');
        updateTokenStatus(sortedWaiting[0].id, 'called');
      }
    }
  };

  const handleSkip = () => {
    if (calledToken) {
      updateTokenStatus(calledToken.id, 'skipped');
    }
  };

  const handleEmergencyConfirm = async () => {
    if (operatorPin && emergencyTokenId) {
      const success = await flagEmergency(emergencyTokenId, emergencyReason, operatorPin);
      if (success) {
        setShowEmergencyModal(false);
        setOperatorPin('');
        setEmergencyTokenId(null);
      } else {
        alert("Invalid Operator PIN. Verification Failed.");
        setOperatorPin('');
      }
    }
  };

  const openEmergencyFlow = (tokenId: string) => {
    setEmergencyTokenId(tokenId);
    setEmergencyReason('Cardiac');
    setShowEmergencyModal(true);
  };

  const handleWalkIn = () => {
    const trimmedName = name.trim();
    if (mobile.length === 10 && trimmedName && slot) {
      issueWalkInToken(mobile, trimmedName, slot);
      setMobile(''); setName('');
      setActiveTab('QUEUE');
    }
  };

  const sortedTokensList = [...queue.tokens].sort((a,b) => parseInt(a.id) - parseInt(b.id)); // Original physical order
  const anyEmergencies = queue.tokens.some(t => t.isEmergency && t.status === 'waiting');

  return (
    <div className="min-h-screen bg-background text-white flex flex-col font-body pb-24">
       {/* Header */}
       <header className="px-6 py-4 flex items-center justify-between sticky top-0 bg-background/90 backdrop-blur-md z-10 border-b border-card-border">
        <div>
          <h1 className="text-xl font-display font-medium text-white flex items-center gap-2">Operator Panel</h1>
          <p className="text-sm text-white/50">HOSP-001 • OPD General</p>
        </div>
        <button onClick={logout} className="w-10 h-10 rounded-full border border-card-border flex items-center justify-center text-white/50 hover:bg-danger/10 hover:text-danger hover:border-danger/30 transition-colors">
          <LogOut size={16} />
        </button>
      </header>

      {/* Tabs */}
      <div className="flex border-b border-card-border sticky top-[72px] z-10 bg-background/90 backdrop-blur-md px-6">
        {(['QUEUE', 'WALKIN', 'ANALYTICS'] as Tab[]).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`flex-1 py-4 text-sm font-medium border-b-2 transition-colors ${activeTab === tab ? 'border-primary text-primary' : 'border-transparent text-white/50 hover:text-white'}`}>
            {tab.charAt(0) + tab.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      <main className="flex-1 px-6 py-6 animate-fade-in">
        {activeTab === 'QUEUE' && (
          <div className="space-y-6">
            {/* Stats strip */}
            <div className="flex bg-surface rounded-xl border border-card-border overflow-hidden divide-x divide-white/10">
              <div className="flex-1 p-3 text-center"><p className="text-xs text-white/50 uppercase">Waiting</p><p className="text-xl font-display text-warning">{stats.waiting}</p></div>
              <div className="flex-1 p-3 text-center"><p className="text-xs text-white/50 uppercase">Inside/Done</p><p className="text-xl font-display text-active">{stats.done + (insideToken?1:0)}</p></div>
              <div className="flex-1 p-3 text-center"><p className="text-xs text-white/50 uppercase">Skipped</p><p className="text-xl font-display text-white/70">{stats.skipped}</p></div>
              <div className="flex-1 p-3 text-center"><p className="text-xs text-white/50 uppercase">Total</p><p className="text-xl font-display text-white">{stats.total}</p></div>
            </div>

            {/* Doctor Status */}
            <div className="p-4 rounded-xl border border-card-border bg-surface flex items-center justify-between">
              <div>
                <p className="font-medium text-white flex items-center gap-2">Dr. R. Sharma <span className={`w-2 h-2 rounded-full animate-pulse ${queue.doctorStatus === 'In OPD' ? 'bg-active' : 'bg-warning'}`}></span></p>
                <p className="text-xs text-white/50 mt-1 uppercase tracking-widest">{queue.doctorStatus}</p>
              </div>
              <div className="text-sm border border-card-border px-3 py-1 bg-background rounded-full">Cabin 3</div>
            </div>

            {/* Emergency Banner */}
            {anyEmergencies && (
               <div className="bg-danger/20 border border-danger/50 p-4 rounded-xl text-danger flex items-center gap-3 animate-pulse">
                 <ShieldAlert size={20} /> <span className="font-bold text-sm">EMERGENCY PRIORITY ACTIVE IN QUEUE</span>
               </div>
            )}

            {/* Queue Controls */}
            <div className="p-5 rounded-3xl bg-surface border border-primary/20 shadow-[0_5px_30px_rgba(46,196,182,0.05)] space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-background rounded-2xl p-4 border border-card-border opacity-50 relative overflow-hidden">
                  <span className="text-xs uppercase tracking-widest block mb-2 font-bold text-white/40">Inside Now</span>
                  <div className="text-2xl font-display">{insideToken ? `#${insideToken.id}` : '--'}</div>
                  <div className="text-sm truncate">{insideToken ? insideToken.patientName : 'Empty'}</div>
                  <div className="absolute -bottom-4 -right-4 w-12 h-12 bg-white/5 rounded-full blur"></div>
                </div>
                <div className="bg-active/10 border border-active/30 text-active rounded-2xl p-4 relative overflow-hidden shadow-[inset_0_0_20px_rgba(46,196,182,0.1)]">
                  <span className="text-xs uppercase tracking-widest block mb-2 font-bold text-active/60 animate-pulse">Currently Called</span>
                  <div className="text-2xl font-display font-medium">{calledToken ? `#${calledToken.id}` : '--'}</div>
                  <div className="text-sm truncate font-medium">{calledToken ? calledToken.patientName : 'None'}</div>
                  <div className="absolute -bottom-4 -right-4 w-12 h-12 bg-active/20 rounded-full blur"></div>
                </div>
              </div>

              <div className="flex gap-2">
                 <button onClick={handleSkip} disabled={!calledToken} className="flex-1 bg-warning/10 text-warning border border-warning/30 hover:bg-warning/20 disabled:opacity-30 disabled:hover:bg-warning/10 py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-colors">
                   <SkipForward size={16} /> Skip Called
                 </button>
                 <button onClick={handleNext} disabled={stats.waiting === 0 && !calledToken} className="flex-[2] bg-active hover:bg-active/90 text-background disabled:opacity-50 py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg transition-colors">
                   Send Next In <FastForward size={16} />
                 </button>
              </div>
            </div>

            {/* Full List */}
            <div>
              <h3 className="text-lg font-display font-medium mb-3">Live Token Roster</h3>
              <div className="space-y-2">
                {sortedTokensList.map(t => {
                   const p = mockPatients[t.patientId];
                   return (
                     <div key={t.id} className="p-4 rounded-xl bg-surface border border-card-border flex items-center justify-between group">
                       <div className="flex items-center gap-3">
                         <div className={`w-10 h-10 rounded-full font-display font-medium flex items-center justify-center text-sm ${
                           t.status === 'done' ? 'bg-white/5 text-white/30' :
                           t.status === 'skipped' ? 'bg-warning/10 text-warning/50 border border-warning/20' :
                           t.status === 'inside' ? 'bg-health text-background border border-health' :
                           t.status === 'called' ? 'bg-active text-background border border-active' :
                           t.isEmergency ? 'bg-danger text-white border border-danger shadow-[0_0_10px_rgba(226,75,74,0.3)] animate-pulse' :
                           'bg-white/10 text-white'
                         }`}>
                           {t.id}
                         </div>
                         <div>
                           <div className="font-medium text-sm flex items-center gap-2">
                             {t.patientName} {t.status === 'done' && '✓'}
                           </div>
                           <div className="text-xs text-white/50">{t.slotTime} • {p?.conditions[0] || 'Gen Checkup'}</div>
                         </div>
                       </div>
                       
                       <div className="flex items-center gap-2">
                         <span className="text-xs text-white/30 uppercase tracking-wider">{t.status}</span>
                         {t.status === 'waiting' && !t.isEmergency && (
                           <button onClick={() => openEmergencyFlow(t.id)} className="p-2 ml-2 rounded border border-danger/30 text-danger hover:bg-danger hover:text-white transition-colors bg-danger/10">
                              <ShieldAlert size={14} />
                           </button>
                         )}
                       </div>
                     </div>
                   );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'WALKIN' && (
          <div className="space-y-6 max-w-md mx-auto">
            <div>
              <h2 className="text-2xl font-display font-medium mb-2">New Walk-In Token</h2>
              <div className="bg-warning/20 border border-warning/50 rounded-xl p-4 text-warning text-sm">
                <strong>Notice:</strong> 30% surcharge applied for unbooked walk-ins.
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-surface rounded-xl p-2 border border-card-border focus-within:border-primary/50 transition-colors">
                 <label className="text-xs text-white/50 px-3 uppercase tracking-widest font-bold">Mobile</label>
                 <input value={mobile} onChange={e => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} className="w-full bg-transparent p-3 outline-none text-lg text-white" placeholder="10 Digits" />
              </div>
              <div className="bg-surface rounded-xl p-2 border border-card-border focus-within:border-primary/50 transition-colors">
                 <label className="text-xs text-white/50 px-3 uppercase tracking-widest font-bold">Patient Name</label>
                 <input value={name} onChange={e => setName(e.target.value)} className="w-full bg-transparent p-3 outline-none text-lg text-white" placeholder="Full Name" />
              </div>
              <div className="bg-surface rounded-xl p-2 border border-card-border focus-within:border-primary/50 transition-colors">
                 <label className="text-xs text-white/50 px-3 uppercase tracking-widest font-bold">Slot Time</label>
                 <select value={slot} onChange={e => setSlot(e.target.value)} className="w-full bg-transparent p-3 outline-none text-lg text-white appearance-none">
                    <option value="Next available" className="bg-surface text-white">Next Available (~45m)</option>
                    <option value="12:00 PM" className="bg-surface text-white">12:00 PM (Lvl 2 Premium)</option>
                    <option value="01:00 PM" className="bg-surface text-white">01:00 PM</option>
                 </select>
              </div>

              <button disabled={mobile.length !== 10 || !name.trim()} onClick={handleWalkIn} className="w-full bg-primary py-4 rounded-xl text-white font-medium disabled:opacity-50 mt-4">
                 Issue Digital Token
              </button>
            </div>
          </div>
        )}

        {activeTab === 'ANALYTICS' && (
          <div className="space-y-6">
            <h2 className="text-xl font-display font-medium">Daily Operations Metrics</h2>
            
            <div className="grid grid-cols-2 gap-4">
               {[
                 { l: 'Completed', v: stats.done, c: 'text-white' },
                 { l: 'Waiting', v: stats.waiting, c: 'text-warning' },
                 { l: 'No Shows', v: stats.skipped, c: 'text-white/50' },
                 { l: 'Avg Wait', v: '15m', c: 'text-active' },
                 { l: 'Triage / ER', v: queue.tokens.filter(t => t.isEmergency).length, c: 'text-danger' },
                 { l: 'Total', v: stats.total, c: 'text-primary' }
               ].map(s => (
                 <div key={s.l} className="bg-surface border border-card-border rounded-2xl p-4">
                   <p className="text-xs text-white/50 uppercase tracking-widest mb-1 font-bold">{s.l}</p>
                   <p className={`text-3xl font-display font-medium ${s.c}`}>{s.v}</p>
                 </div>
               ))}
            </div>

            <div>
              <h3 className="text-lg font-display font-medium mb-3 mt-6">System Audit Log</h3>
              <div className="bg-surface border border-card-border rounded-xl overflow-hidden divide-y divide-white/5">
                {queue.operatorLogs.slice(0, 10).map((log, i) => (
                   <div key={i} className={`p-4 text-sm ${log.log.includes('EMERGENCY') ? 'text-danger bg-danger/5' : 'text-white/70'}`}>
                     <div className="flex justify-between">
                       <span>{log.log}</span>
                       <span className="text-xs opacity-50 ml-4 font-mono">{log.time}</span>
                     </div>
                   </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

       {/* Emergency Flag Modal */}
       {showEmergencyModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end justify-center animate-fade-in p-2">
          <div className="bg-surface w-full max-w-md rounded-3xl p-6 border border-card-border animate-slide-up shadow-2xl pb-safe">
            <h3 className="text-xl font-display font-bold text-danger flex items-center gap-2 mb-2"><ShieldAlert size={20} /> Flag Medical Emergency</h3>
            <p className="text-white/50 text-sm mb-6">This will bump Token #{emergencyTokenId} to the front of the queue and notify the physician.</p>
            
            <p className="text-xs text-white/50 uppercase tracking-widest mb-3 font-bold">Step 1: Protocol Category</p>
            <div className="grid grid-cols-2 gap-2 mb-6">
              {emergencyReasons.map(opt => (
                <button key={opt} onClick={() => setEmergencyReason(opt)} className={`p-3 rounded-xl border text-sm transition-colors ${emergencyReason === opt ? 'bg-danger/20 border-danger text-danger font-medium shadow-[inset_0_0_15px_rgba(226,75,74,0.2)]' : 'bg-background border-card-border hover:border-white/20'}`}>
                  {opt}
                </button>
              ))}
            </div>

            <p className="text-xs text-white/50 uppercase tracking-widest mb-3 font-bold">Step 2: Dual Authorization PIN</p>
            <div className="mb-6">
                 <input type="password" value={operatorPin} onChange={e => setOperatorPin(e.target.value.replace(/\D/g, '').slice(0, 4))} className="w-full bg-background border border-card-border p-4 rounded-xl text-center text-3xl font-display tracking-[1em] outline-none focus:border-danger/50 text-danger transition-colors placeholder-white/10" placeholder="••••" />
            </div>

            <div className="flex gap-3 mt-auto">
              <button onClick={() => setShowEmergencyModal(false)} className="flex-1 py-4 text-white/50 border border-transparent hover:border-white/10 rounded-xl transition-colors font-medium">Cancel</button>
              <button 
                disabled={operatorPin.length !== 4}
                onClick={handleEmergencyConfirm} 
                className="flex-[2] bg-danger text-white py-4 rounded-xl hover:bg-danger/90 transition-colors font-bold shadow-[0_0_20px_rgba(226,75,74,0.3)] disabled:opacity-50"
              >
                Engage Emergency 
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClerkDashboard;
