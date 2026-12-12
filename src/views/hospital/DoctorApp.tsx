import React, { useState } from 'react';
import { useAarogya } from '../../store/AarogyaContext';
import { Stethoscope, Clock, ShieldAlert, LogOut, ChevronRight, Check } from 'lucide-react';
import type { PrescriptionItem, QueueState } from '../../types';

const COMMON_DRUGS = [
  'Paracetamol', 'Amoxicillin', 'Azithromycin', 'Metformin', 'Atorvastatin',
  'Omeprazole', 'Cetirizine', 'Ibuprofen', 'Amlodipine', 'Metoprolol',
  'Losartan', 'Glimepiride', 'Pantoprazole', 'Dolo 650mg', 'Ciprofloxacin'
];

type ViewState = 'HOME' | 'HEALTH_CARD' | 'WRITE_RX';

const DoctorApp: React.FC = () => {
  const { queue, mockPatients, updateDoctorStatus, updateTokenStatus, logout, addPrescription, loadPatientRecords, staffName } = useAarogya();
  const [view, setView] = useState<ViewState>('HOME');
  const [activePatientMobile, setActivePatientMobile] = useState<string | null>(null);
  const [showAwayModal, setShowAwayModal] = useState(false);
  const [awayReason, setAwayReason] = useState<QueueState['doctorStatus']>('Break');
  const [awayETA, setAwayETA] = useState('');

  // RX Form State
  const [rxLines, setRxLines] = useState<PrescriptionItem[]>([]);
  const [drug, setDrug] = useState('');
  const [dose, setDose] = useState('');
  const [duration, setDuration] = useState('');

  const currentToken = queue.tokens.find(t => t.status === 'called' || t.status === 'inside');
  const nextTokens = queue.tokens.filter(t => t.status === 'waiting').slice(0, 3);
  const hasEmergency = queue.tokens.some(t => t.isEmergency && t.status === 'waiting');

  const currentPatient = currentToken ? mockPatients[currentToken.patientId] : null;

  const navigateToCard = (patientId: string) => {
    setActivePatientMobile(patientId);
    setView('HEALTH_CARD');
    void loadPatientRecords(patientId);
  };

  const handleAddDrug = () => {
    if (drug && dose && duration) {
      setRxLines([...rxLines, { drug, dose, duration }]);
      setDrug(''); setDose(''); setDuration('');
    }
  };

  const handleSendRx = () => {
    if (activePatientMobile) {
      addPrescription(activePatientMobile, {
        date: new Date().toISOString().split('T')[0],
        doctor: staffName ?? 'Doctor',
        diagnosis: 'General Checkup',
        rxLines,
        pdfAvailable: true
      });
      if (currentToken && currentToken.patientId === activePatientMobile) {
        updateTokenStatus(currentToken.id, 'done');
      }
      setView('HOME');
      setRxLines([]);
    }
  };

  const activeProfile = activePatientMobile ? mockPatients[activePatientMobile] : null;
  const interactionWarning = (activeProfile?.conditions ?? []).includes('Diabetes') && rxLines.some(r => r.drug.includes('Ibuprofen'))
    ? 'Interaction Warning: Patient has Diabetes. NSAIDs (Ibuprofen) should be monitored closely for renal impact.'
    : null;

  return (
    <div className="min-h-screen bg-background text-white flex flex-col font-body selection:bg-active/30">
      
      {/* Header */}
      <header className="px-6 py-4 flex items-center justify-between sticky top-0 bg-background/90 backdrop-blur-md z-10 border-b border-card-border">
        <div>
          <h1 className="text-xl font-display font-medium text-white flex items-center gap-2">
            {staffName ?? 'Doctor'}
            <span className={`w-2.5 h-2.5 rounded-full animate-pulse ${queue.doctorStatus === 'In OPD' ? 'bg-active' : 'bg-warning'}`}></span>
          </h1>
          <button onClick={() => setShowAwayModal(true)} className="text-sm text-white/50 hover:text-white transition-colors relative z-20">
            Status: {queue.doctorStatus} {queue.emergencyReturnTime && `(Back: ${queue.emergencyReturnTime})`}
          </button>
        </div>
        <button onClick={logout} className="p-2 rounded-full border border-card-border text-danger bg-surface/50 hover:bg-danger/10 text-sm">
          <LogOut size={16} />
        </button>
      </header>

      {/* Emergency Banner */}
      {hasEmergency && (
        <div className="bg-danger text-white py-2 px-6 flex justify-between items-center text-sm font-medium animate-pulse">
          <span className="flex items-center gap-2"><ShieldAlert size={16} /> EMERGENCY TOKEN FLAG!</span>
          <button onClick={() => {
            const emergencyToken = queue.tokens.find(t => t.isEmergency && t.status === 'waiting');
            if (emergencyToken) navigateToCard(emergencyToken.patientId);
          }} className="bg-white/20 px-3 py-1 rounded-full text-xs hover:bg-white/30">View</button>
        </div>
      )}

      <main className="flex-1 px-6 py-6 pb-24">
        {view === 'HOME' && (
          <div className="space-y-6 animate-fade-in">
            {/* Current Patient */}
            {currentPatient && currentToken ? (
              <div className="rounded-3xl border border-card-border overflow-hidden shadow-[0_0_30px_rgba(46,196,182,0.1)] relative">
                <div className="bg-gradient-to-br from-active/20 to-surface p-6">
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-xs uppercase tracking-wider text-active font-bold px-2 py-1 bg-active/10 rounded">Now Inside</span>
                    <span className="font-display font-medium text-2xl text-white">#{currentToken.tokenNumber}</span>
                  </div>
                  <h2 className="text-2xl font-display font-bold mb-1">{currentPatient.name}</h2>
                  <p className="text-white/50 text-sm mb-4">{currentPatient.age} Yrs • {currentPatient.bloodGroup}</p>
                  
                  <div className="flex flex-wrap gap-2 mb-6">
                    {currentPatient.conditions.map(c => <span key={c} className="px-3 py-1 bg-health/20 text-health border border-health/30 rounded-full text-xs font-medium">{c}</span>)}
                    {currentPatient.allergies.map(a => <span key={a} className="px-3 py-1 bg-danger/20 text-danger border border-danger/30 rounded-full text-xs font-medium">⚠ {a}</span>)}
                  </div>
                  
                  <div className="flex gap-3">
                    <button onClick={() => navigateToCard(currentPatient.id)} className="flex-1 bg-surface border border-card-border py-4 rounded-xl flex items-center justify-center gap-2 hover:bg-white/5 transition-colors text-sm font-medium">
                      Health Card <ChevronRight size={16} />
                    </button>
                    <button onClick={() => { setActivePatientMobile(currentPatient.id); void loadPatientRecords(currentPatient.id); setView('WRITE_RX'); }} className="flex-1 bg-active text-background py-4 rounded-xl flex items-center justify-center gap-2 hover:bg-active/90 transition-colors text-sm font-bold">
                      Write Rx <Stethoscope size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 rounded-3xl bg-surface border border-dashed border-white/20 text-center text-white/50 flex flex-col items-center justify-center h-48">
                <Clock size={32} className="mb-4 opacity-50" />
                <p>No patient inside right now.</p>
                <p className="text-sm">Wait for Clerk to send next token.</p>
              </div>
            )}

            {/* Next Patients List */}
            <div>
              <h3 className="text-lg font-display font-medium mb-4 flex items-center gap-2">Up Next <span className="bg-surface px-2 py-0.5 rounded-full text-xs text-white/50">{nextTokens.length}</span></h3>
              <div className="space-y-3">
                {nextTokens.map((t) => {
                  const p = mockPatients[t.patientId];
                  return (
                    <div key={t.id} onClick={() => navigateToCard(t.patientId)} className="p-4 rounded-2xl bg-surface border border-card-border flex items-center justify-between cursor-pointer hover:border-active/50 transition-colors group">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center font-display font-medium group-hover:bg-active/10 group-hover:text-active transition-colors">#{t.tokenNumber}</div>
                        <div>
                          <p className="font-medium flex items-center gap-2">
                            {p?.name || t.patientName} 
                            {t.isEmergency && <span className="w-2 h-2 rounded-full bg-danger animate-pulse"></span>}
                          </p>
                          <p className="text-xs text-white/50 truncate max-w-[200px]">
                            {p?.conditions.join(', ') || 'No known conditions'}
                          </p>
                        </div>
                      </div>
                      <ChevronRight size={16} className="text-white/20 group-hover:text-active" />
                    </div>
                  );
                })}
              </div>
            </div>
            
            {/* Audit Log */}
            <div>
              <h3 className="text-lg font-display font-medium mb-4">Recent Audit Log</h3>
              <div className="bg-surface border border-card-border rounded-xl p-4 overflow-hidden">
                {queue.operatorLogs.slice(0, 5).map((log, i) => (
                  <div key={i} className="flex justify-between items-start py-2 border-b border-white/5 last:border-0">
                    <span className="text-sm text-white/70">{log.log}</span>
                    <span className="text-xs text-white/30 whitespace-nowrap ml-4">{log.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* --- View: HEALTH CARD --- */}
        {view === 'HEALTH_CARD' && activeProfile && (
          <div className="space-y-6 animate-slide-in">
            <button onClick={() => setView('HOME')} className="text-primary flex items-center gap-1 text-sm font-medium mb-2 hover:underline">
              ← Back to Queue
            </button>
            <div className="bg-surface rounded-3xl p-6 border border-card-border relative overflow-hidden">
              <div className="w-16 h-16 rounded-full bg-health/20 text-health flex items-center justify-center font-display text-2xl font-bold mb-4">
                {activeProfile.name[0]}
              </div>
              <h2 className="text-3xl font-display font-bold mb-1">{activeProfile.name}</h2>
              <p className="text-white/50 mb-6">{activeProfile.mobile}</p>
              
              <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="bg-background rounded-xl p-3 border border-white/5">
                  <span className="text-xs text-white/30 uppercase tracking-wider block mb-1">Age</span>
                  <span className="font-medium text-lg">{activeProfile.age}</span>
                </div>
                <div className="bg-background rounded-xl p-3 border border-white/5">
                  <span className="text-xs text-white/30 uppercase tracking-wider block mb-1">Blood Gp</span>
                  <span className="font-medium text-lg">{activeProfile.bloodGroup || 'Unknown'}</span>
                </div>
              </div>

              {(activeProfile.allergies ?? []).length > 0 && (
                <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 mb-6">
                  <h4 className="text-danger text-sm font-bold flex items-center gap-2 mb-2">⚠ Allergies</h4>
                  <p className="text-danger/80 text-sm font-medium">{(activeProfile.allergies ?? []).join(', ')}</p>
                </div>
              )}

              <div className="mb-6">
                <h4 className="text-sm font-bold uppercase text-white/50 tracking-wider mb-2">Conditions</h4>
                <div className="flex flex-wrap gap-2">
                  {(activeProfile.conditions ?? []).length > 0 ? (activeProfile.conditions ?? []).map(c => 
                    <span key={c} className="bg-health/20 text-health px-3 py-1 rounded-full text-sm font-medium border border-health/30">{c}</span>
                  ) : <span className="text-white/30 text-sm">None recorded</span>}
                </div>
              </div>

              <div className="mb-6">
                <h4 className="text-sm font-bold uppercase text-white/50 tracking-wider mb-2">Past History</h4>
                {(activeProfile.healthRecords ?? []).length > 0 ? (activeProfile.healthRecords ?? []).map((r, i) => (
                  <div key={i} className="mb-3 bg-background rounded-xl p-3 border border-white/5">
                     <p className="font-medium">{r.diagnosis}</p>
                     <p className="text-xs text-white/50 mb-2">{r.date} • {r.doctor}</p>
                     <div className="text-sm text-white/70 space-y-1">
                       {r.rxLines.map((line, j) => <div key={j}>• {line.drug} ({line.dose})</div>)}
                     </div>
                  </div>
                )) : <p className="text-white/30 text-sm">No past records</p>}
              </div>
              
              <button onClick={() => setView('WRITE_RX')} className="w-full bg-active text-background py-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(46,196,182,0.3)] hover:scale-[1.02] transition-transform">
                Start Prescription <Stethoscope size={18} />
              </button>
            </div>
          </div>
        )}

        {/* --- View: WRITE RX --- */}
        {view === 'WRITE_RX' && activeProfile && (
          <div className="space-y-6 animate-slide-in">
             <button onClick={() => setView('HEALTH_CARD')} className="text-primary flex items-center gap-1 text-sm font-medium mb-2 hover:underline">
              ← Back to Health Card
            </button>
            <h2 className="text-2xl font-display font-medium">New Prescription</h2>
            <div className="text-white/50 text-sm">Patient: {activeProfile.name}</div>

            {interactionWarning && (
              <div className="bg-warning/20 text-warning border border-warning/50 rounded-xl p-4 text-sm font-medium flex gap-3 items-start animate-fade-in">
                <span>⚠</span>
                <p>{interactionWarning}</p>
              </div>
            )}

            <div className="bg-surface rounded-2xl p-5 border border-card-border space-y-4 shadow-lg relative z-20">
              <div>
                <label className="text-xs text-white/50 uppercase tracking-widest block mb-1">Select Drug</label>
                <input list="drugs" value={drug} onChange={e => setDrug(e.target.value)} className="w-full bg-background border border-card-border p-3 rounded-xl focus:border-active outline-none text-white transition-colors" placeholder="e.g. Paracetamol" />
                <datalist id="drugs">{COMMON_DRUGS.map(d => <option key={d} value={d} />)}</datalist>
              </div>
              <div className="grid grid-cols-2 gap-3">
                 <div>
                   <label className="text-xs text-white/50 uppercase tracking-widest block mb-1">Dose</label>
                   <input value={dose} onChange={e => setDose(e.target.value)} className="w-full bg-background border border-card-border p-3 rounded-xl focus:border-active outline-none text-white transition-colors" placeholder="1-0-1" />
                 </div>
                 <div>
                   <label className="text-xs text-white/50 uppercase tracking-widest block mb-1">Duration</label>
                   <input value={duration} onChange={e => setDuration(e.target.value)} className="w-full bg-background border border-card-border p-3 rounded-xl focus:border-active outline-none text-white transition-colors" placeholder="5 Days" />
                 </div>
              </div>
              <button disabled={!drug || !dose || !duration} onClick={handleAddDrug} className="w-full bg-white/5 text-white py-3 rounded-xl hover:bg-white/10 border border-white/10 transition-colors disabled:opacity-50 text-sm font-medium">
                + Add to Rx List
              </button>
            </div>

            {rxLines.length > 0 && (
               <div className="space-y-3">
                 <h3 className="font-display font-medium text-lg">Prescription Items ({rxLines.length})</h3>
                 {rxLines.map((line, i) => (
                   <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-surface border border-card-border">
                     <div>
                       <div className="font-medium">{line.drug}</div>
                       <div className="text-sm text-white/50">{line.dose} • {line.duration}</div>
                     </div>
                     <button onClick={() => setRxLines(rxLines.filter((_, idx) => idx !== i))} className="text-danger p-2 hover:bg-danger/10 rounded-lg">Remove</button>
                   </div>
                 ))}
               </div>
            )}

            <button disabled={rxLines.length === 0} onClick={handleSendRx} className="fixed bottom-6 left-6 right-6 bg-active text-background py-4 rounded-2xl font-bold text-lg shadow-[0_5px_30px_rgba(46,196,182,0.4)] hover:-translate-y-1 transition-transform disabled:opacity-50 disabled:hover:translate-y-0 disabled:shadow-none flex justify-center items-center gap-2">
               Approve & Send Rx <ChevronRight size={20} />
            </button>
          </div>
        )}
      </main>

      {/* Away Modal Bottom Sheet */}
      {showAwayModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end justify-center animate-fade-in">
          <div className="bg-surface w-full max-w-md rounded-t-3xl p-6 border-t border-card-border animate-slide-up shadow-2xl pb-10">
            <h3 className="text-2xl font-display font-medium mb-1">Doctor Status</h3>
            <p className="text-white/50 text-sm mb-6">Queue will automatically pause.</p>
            
            <div className="space-y-2 mb-6">
              {(['In OPD', 'Break', 'Emergency', 'Operation', 'End of Day'] as const).map(opt => (
                <button key={opt} onClick={() => setAwayReason(opt)} className={`w-full text-left p-4 rounded-xl border flex justify-between items-center transition-colors ${awayReason === opt ? 'bg-primary/20 border-primary text-primary' : 'bg-background border-card-border text-white hover:border-white/20'}`}>
                  {opt}
                  {awayReason === opt && <Check size={18} />}
                </button>
              ))}
            </div>

            {(awayReason === 'Operation' || awayReason === 'Emergency') && (
              <div className="mb-6">
                 <label className="text-xs text-white/50 uppercase tracking-widest block mb-2">Estimated Return Time</label>
                 <input type="time" value={awayETA} onChange={e => setAwayETA(e.target.value)} className="w-full bg-background border border-card-border p-4 rounded-xl focus:border-active outline-none text-white placeholder-white/20 text-xl" />
              </div>
            )}

            <div className="flex gap-3 mt-auto">
              <button onClick={() => setShowAwayModal(false)} className="flex-1 py-4 text-white/50 border border-transparent hover:border-white/10 rounded-xl transition-colors font-medium">Cancel</button>
              <button 
                onClick={() => {
                  const safeReturn = (awayReason === 'In OPD' || awayReason === 'End of Day') ? undefined : (awayETA || 'TBD');
                  updateDoctorStatus(awayReason, safeReturn);
                  setShowAwayModal(false);
                }} 
                className="flex-[2] bg-primary text-white py-4 rounded-xl hover:bg-primary/90 transition-colors font-medium shadow-[0_0_20px_rgba(79,142,247,0.3)]"
              >
                Confirm Status
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorApp;
