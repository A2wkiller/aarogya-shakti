import React, { useEffect, useState } from 'react';
import { useAarogya } from '../../store/AarogyaContext';
import { api } from '../../lib/api';
import { Home, CalendarPlus, Activity, FileText, Bell, LogOut, Download, ArrowRight } from 'lucide-react';

type Tab = 'HOME' | 'BOOK' | 'TRACK' | 'RECORDS';

const PatientApp: React.FC = () => {
  const { currentUser, mockPatients, queue, logout, bookToken, lastError } = useAarogya();
  const [activeTab, setActiveTab] = useState<Tab>('HOME');
  const [bookingStep, setBookingStep] = useState(0); // 0: Select, 1: Confirm, 2: Done
  const [isBooking, setIsBooking] = useState(false);

  const profile = currentUser ? mockPatients[currentUser] : null;
  const myToken = queue.tokens.find(t => t.patientId === currentUser && t.status !== 'done' && t.status !== 'skipped');
  
  const myPosition = myToken 
    ? queue.tokens.filter(t => (t.status === 'waiting' || t.status === 'called') && t.tokenNumber <= myToken.tokenNumber).length
    : 0;

  const [doctors, setDoctors] = useState<{ id: string; name: string; department: string; status: string }[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) return;
    void api.doctors.list().then((res) => setDoctors(res.doctors)).catch(() => setDoctors([]));
  }, [currentUser]);

  const handleBook = async () => {
    if (!selectedDoctorId) return;
    setIsBooking(true);
    const booked = await bookToken(selectedDoctorId);
    setIsBooking(false);
    if (booked) setBookingStep(2);
  };

  if (!profile) return null;

  return (
    <div className="min-h-screen bg-background text-white flex flex-col font-body pb-20">
      {/* Header */}
      <header className="px-6 py-4 flex items-center justify-between sticky top-0 bg-background/80 backdrop-blur-md z-10 border-b border-card-border/50">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-display font-medium">Hello, {profile.name.split(' ')[0]}</h1>
            <div className="w-2 h-2 rounded-full bg-active animate-pulse"></div>
          </div>
          <p className="text-sm text-white/50">Your health, managed intelligently.</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="w-10 h-10 rounded-full bg-surface border border-card-border flex items-center justify-center relative">
            <Bell size={18} />
            <span className="absolute top-2 right-2 w-2 h-2 bg-danger rounded-full"></span>
          </button>
          <button onClick={logout} className="w-10 h-10 rounded-full bg-surface border border-card-border flex items-center justify-center text-danger hover:bg-danger/10">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <main className="flex-1 px-6 py-6 animate-fade-in">
        {lastError && (
          <div className="mb-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            {lastError}
          </div>
        )}
        {activeTab === 'HOME' && (
          <div className="space-y-6">
            {/* Doctor Status */}
            <div className={`p-4 rounded-2xl border ${queue.doctorStatus === 'In OPD' ? 'bg-active/10 border-active/30 text-active' : 'bg-warning/10 border-warning/30 text-warning'} flex items-center justify-between`}>
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${queue.doctorStatus === 'In OPD' ? 'bg-active' : 'bg-warning'} animate-pulse`}></div>
                <span className="font-medium">{doctors[0]?.name ?? "Doctor"} — {queue.doctorStatus}</span>
              </div>
              {queue.emergencyReturnTime && <span className="text-sm opacity-80">Est: {queue.emergencyReturnTime}</span>}
            </div>

            {/* Active Token Card */}
            {myToken ? (
              <div className="p-6 rounded-3xl bg-gradient-to-br from-surface to-background border border-primary/30 relative overflow-hidden shadow-[0_0_30px_rgba(79,142,247,0.1)]">
                <div className="absolute -right-10 -top-10 w-40 h-40 bg-primary/20 blur-3xl rounded-full"></div>
                
                <div className="flex justify-between items-start mb-6 relative z-10">
                  <div>
                    <p className="text-white/50 text-sm mb-1 uppercase tracking-wider font-semibold">Current Token</p>
                    <div className="text-5xl font-display font-bold text-white">#{myToken.tokenNumber}</div>
                  </div>
                  <div className={`px-4 py-2 rounded-full text-sm font-medium ${
                    myToken.status === 'inside' ? 'bg-health/20 text-health border border-health/30' : 
                    myToken.status === 'called' ? 'bg-active/20 text-active border border-active/30 animate-pulse' :
                    'bg-surface border border-card-border'
                  }`}>
                    {myToken.status === 'waiting' ? `Pos: ${myPosition}` : myToken.status.toUpperCase()}
                  </div>
                </div>
                
                <div className="pt-6 border-t border-white/10 flex justify-between items-center relative z-10">
                  <div>
                    <p className="text-white/40 text-xs">Est. Time</p>
                    <p className="font-medium">{myToken.slotTime}</p>
                  </div>
                  <button onClick={() => setActiveTab('TRACK')} className="text-primary text-sm font-medium hover:underline flex items-center gap-1">
                    Live Track <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            ) : (
              <button onClick={() => setActiveTab('BOOK')} className="w-full p-6 rounded-3xl bg-surface border border-dashed border-white/20 hover:border-active/50 transition-colors flex flex-col items-center justify-center text-white/50 hover:text-white gap-3 group">
                <div className="w-12 h-12 rounded-full bg-white/5 group-hover:bg-active/10 group-hover:text-active flex items-center justify-center transition-colors">
                  <CalendarPlus size={24} />
                </div>
                <span className="font-medium">Book an Appointment</span>
              </button>
            )}

            {/* Stats */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-surface border border-card-border">
                <div className="text-white/50 text-sm mb-1">Waiting Inside</div>
                <div className="text-2xl font-display">{queue.tokens.filter(t => t.status === 'waiting').length}</div>
              </div>
              <div className="p-4 rounded-2xl bg-surface border border-card-border">
                <div className="text-white/50 text-sm mb-1">Avg Wait</div>
                <div className="text-2xl font-display">{Math.max(15, queue.tokens.filter(t => t.status === 'waiting').length * 15)} min</div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'BOOK' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-display font-medium">Book Appointment</h2>
            {bookingStep === 0 && (
              <div className="space-y-4">
                {doctors.length === 0 && (
                  <p className="text-sm text-white/50">No doctors are listed at this hospital yet.</p>
                )}
                {doctors.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setSelectedDoctorId(d.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors ${
                      selectedDoctorId === d.id
                        ? 'border-primary/50 bg-primary/10'
                        : 'border-card-border bg-surface hover:border-primary/30'
                    }`}
                  >
                    <h3 className="font-medium">{d.department}</h3>
                    <p className="text-sm text-white/50">{d.name} · {d.status === 'in' ? 'In OPD' : 'Away'}</p>
                  </button>
                ))}
                <button
                  disabled={!selectedDoctorId}
                  onClick={() => setBookingStep(1)}
                  className="w-full bg-primary py-4 rounded-xl font-medium mt-4 disabled:opacity-50"
                >
                  Next Step
                </button>
              </div>
            )}
            {bookingStep === 1 && (
              <div className="space-y-4">
                 <div className="p-6 rounded-xl border border-card-border bg-surface text-center">
                    <p className="text-white/50 mb-2">Booking</p>
                    <p className="text-2xl font-display mb-4">A token, not a payment</p>
                    <div className="text-sm bg-warning/10 text-warning p-3 rounded-lg text-left">
                      <strong>No payment is collected in this build.</strong> Confirming puts you in the live queue
                      and your position updates as the clerk advances it.
                    </div>
                 </div>
                 <button disabled={isBooking} onClick={handleBook} className="w-full bg-active py-4 rounded-xl font-medium text-background disabled:opacity-50 transition-opacity">
                   {isBooking ? 'Booking...' : 'Confirm booking'}
                 </button>
                 <button disabled={isBooking} onClick={() => setBookingStep(0)} className="w-full py-4 text-white/50">Back</button>
              </div>
            )}
            {bookingStep === 2 && (
              <div className="text-center py-10 space-y-4">
                <div className="w-20 h-20 rounded-full bg-active/20 flex items-center justify-center text-active mx-auto mb-6">
                  <Activity size={40} />
                </div>
                <h3 className="text-2xl font-display font-medium">Booking Confirmed</h3>
                <p className="text-white/50">Your token has been generated.</p>
                <button onClick={() => { setBookingStep(0); setActiveTab('HOME'); }} className="w-full bg-surface py-4 rounded-xl font-medium mt-8 border border-card-border">Return Home</button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'TRACK' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-2xl font-display font-medium">Live Queue</h2>
              <div className="flex items-center gap-2 text-sm text-active bg-active/10 px-3 py-1 rounded-full">
                <span className="w-2 h-2 rounded-full bg-active animate-pulse"></span>
                Live
              </div>
            </div>
            
            <div className="space-y-3">
              {queue.tokens.filter(t => t.status !== 'done' && t.status !== 'skipped').map(t => {
                const isMine = t.id === myToken?.id;
                return (
                  <div key={t.tokenNumber} className={`p-4 rounded-xl flex items-center justify-between border transition-all ${
                    isMine ? 'bg-primary/20 border-primary shadow-[0_0_15px_rgba(79,142,247,0.2)]' : 'bg-surface border-card-border'
                  }`}>
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center font-display font-bold text-lg ${
                        t.status === 'inside' ? 'bg-health text-white' :
                        t.status === 'called' ? 'bg-active text-background' :
                        'bg-white/5 text-white/50'
                      }`}>
                        {t.tokenNumber}
                      </div>
                      <div>
                        <div className="font-medium flex items-center gap-2">
                          {isMine ? 'You' : `Patient ${t.id.padStart(2, '0')}`}
                          {t.isEmergency && <span className="bg-danger text-white text-[10px] px-2 py-0.5 rounded-full uppercase">Emergency</span>}
                        </div>
                        <div className="text-sm text-white/50">{t.slotTime}</div>
                      </div>
                    </div>
                    <div className="text-sm text-white/50 capitalize">
                      {t.status === 'inside' ? 'Inside' : t.status === 'called' ? 'Called' : 'Waiting'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'RECORDS' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-display font-medium">Health Profile</h2>
            
            <div className="p-5 rounded-2xl bg-surface border border-card-border">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="font-medium text-lg">{profile.name}</h3>
                  <p className="text-white/50 text-sm">{profile.age} Years • {profile.bloodGroup}</p>
                </div>
              </div>
              <div className="space-y-4">
                {profile.allergies.length > 0 && (
                  <div className="p-3 rounded-xl bg-danger/10 border border-danger/20 flex items-start gap-3">
                    <span className="text-danger">⚠️</span>
                    <div>
                      <p className="text-sm font-medium text-danger">Reported Allergies</p>
                      <p className="text-sm text-danger/80">{profile.allergies.join(', ')}</p>
                    </div>
                  </div>
                )}
                <div>
                  <p className="text-sm text-white/50 mb-2">Medical Conditions</p>
                  <div className="flex flex-wrap gap-2">
                    {profile.conditions.length > 0 ? profile.conditions.map(c => (
                      <span key={c} className="px-3 py-1 rounded-full bg-health/20 text-health border border-health/30 text-sm">
                        {c}
                      </span>
                    )) : <span className="text-sm text-white/30">None recorded</span>}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-medium mb-3 flex items-center justify-between">
                Past Prescriptions
                <button className="p-2 bg-surface rounded-full border border-card-border text-white/50 hover:text-white">
                  <Download size={16} />
                </button>
              </h3>
              <div className="space-y-3">
                {profile.healthRecords.length > 0 ? profile.healthRecords.map((r, i) => (
                  <div key={i} className="p-4 rounded-xl bg-surface border border-card-border flex items-center justify-between">
                    <div>
                      <p className="font-medium">{r.diagnosis}</p>
                      <p className="text-sm text-white/50">{r.date} • {r.doctor}</p>
                    </div>
                    <button className="text-primary bg-primary/10 p-2 rounded-lg"><FileText size={18} /></button>
                  </div>
                )) : (
                  <div className="p-6 text-center text-white/30 bg-surface rounded-xl border border-dashed border-white/10">
                    No past records found
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 w-full bg-surface/90 backdrop-blur-lg border-t border-card-border p-2 px-6 pb-safe">
        <div className="flex items-center justify-between max-w-md mx-auto">
          {[
            { id: 'HOME', icon: Home, label: 'Home' },
            { id: 'BOOK', icon: CalendarPlus, label: 'Book' },
            { id: 'TRACK', icon: Activity, label: 'Track' },
            { id: 'RECORDS', icon: FileText, label: 'Records' },
          ].map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as Tab)}
                className={`flex flex-col items-center justify-center w-16 h-14 rounded-xl transition-all ${isActive ? 'text-primary' : 'text-white/40 hover:text-white/70'}`}
              >
                <div className={`mb-1 transition-transform ${isActive ? 'scale-110' : ''}`}>
                  <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                </div>
                <span className="text-[10px] font-medium tracking-wide">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default PatientApp;
