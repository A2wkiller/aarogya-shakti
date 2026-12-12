import React, { useState } from 'react';
import { useAarogya } from '../../store/AarogyaContext';
import { Building2, Stethoscope, ShieldCheck, ArrowRight, ArrowLeft } from 'lucide-react';

type Step = 'CODE' | 'ID' | 'OTP';

const HospitalOnboarding: React.FC = () => {
  const { requestStaffCode, loginStaff, setRole, demoCode, lastError } = useAarogya();
  const [step, setStep] = useState<Step>('CODE');
  const [code, setCode] = useState('');
  const [staffId, setStaffId] = useState('');
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);

  const submitCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (code) setStep('ID');
  };

  const submitId = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffId || busy) return;
    setBusy(true);
    const issued = await requestStaffCode(code, staffId);
    setBusy(false);
    if (issued !== null) setStep('OTP');
  };

  const submitOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6 || busy) return;
    setBusy(true);
    try {
      await loginStaff(code, staffId, otp);
    } catch {
      setOtp('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-white flex flex-col p-6 font-body">
      <button
        onClick={() => {
          if (step === 'CODE') setRole('NONE');
          else if (step === 'ID') setStep('CODE');
          else setStep('ID');
        }}
        className="w-10 h-10 rounded-full bg-surface border border-card-border flex items-center justify-center text-white/50 hover:text-white transition-colors mb-8"
      >
        <ArrowLeft size={20} />
      </button>

      <div className="flex-1 max-w-md w-full mx-auto animate-fade-in-up">
        {lastError && (
          <div className="mb-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            {lastError}
          </div>
        )}

        {step === 'CODE' && (
          <form onSubmit={submitCode} className="space-y-6">
            <div className="w-14 h-14 rounded-2xl bg-health/10 flex items-center justify-center text-health mb-6">
              <Building2 size={28} />
            </div>
            <div>
              <h2 className="text-3xl font-display font-medium mb-2">Hospital login</h2>
              <p className="text-white/50">Enter your hospital code.</p>
            </div>
            <div className="bg-surface border border-card-border rounded-xl p-2 focus-within:border-health/50 transition-colors">
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full bg-transparent text-lg outline-none p-3 placeholder-white/20 uppercase"
                placeholder="e.g. HOSP-001"
                autoFocus
              />
            </div>
            <button
              disabled={!code}
              className="w-full bg-surface border flex gap-2 border-health/30 text-health py-4 rounded-xl font-medium disabled:opacity-50 hover:bg-health/10 justify-center items-center h-14"
            >
              Next <ArrowRight size={18} />
            </button>
          </form>
        )}

        {step === 'ID' && (
          <form onSubmit={submitId} className="space-y-6">
            <div className="w-14 h-14 rounded-2xl bg-active/10 flex items-center justify-center text-active mb-6">
              <Stethoscope size={28} />
            </div>
            <div>
              <h2 className="text-3xl font-display font-medium mb-2">Staff identity</h2>
              <p className="text-white/50">Your assigned staff ID. Demo: DOC-0042 or OPR-0003.</p>
            </div>
            <div className="bg-surface border border-card-border rounded-xl p-2 focus-within:border-active/50 transition-colors">
              <input
                type="text"
                value={staffId}
                onChange={(e) => setStaffId(e.target.value.toUpperCase())}
                className="w-full bg-transparent text-lg outline-none p-3 placeholder-white/20 uppercase"
                placeholder="DOC-0042 or OPR-0003"
                autoFocus
              />
            </div>
            <button
              disabled={!staffId || busy}
              className="w-full bg-active text-white py-4 flex gap-2 rounded-xl font-medium disabled:opacity-50 hover:bg-active/90 justify-center items-center"
            >
              {busy ? 'Sending...' : 'Send code'} <ArrowRight size={18} />
            </button>
          </form>
        )}

        {step === 'OTP' && (
          <form onSubmit={submitOtp} className="space-y-6">
            <div className="w-14 h-14 rounded-2xl bg-active/10 flex items-center justify-center text-active mb-6">
              <ShieldCheck size={28} />
            </div>
            <div>
              <h2 className="text-3xl font-display font-medium mb-2">Verification</h2>
              <p className="text-white/50">Enter the 6-digit code for {staffId}.</p>
            </div>
            {demoCode && (
              <div className="rounded-xl border border-active/30 bg-active/10 px-4 py-3 text-sm text-active">
                Demo build: no SMS is sent. Your code is <span className="font-mono font-semibold">{demoCode}</span>
              </div>
            )}
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="w-full bg-surface border border-card-border rounded-xl p-4 text-center text-3xl font-display tracking-widest outline-none focus:border-primary/50 transition-colors placeholder-white/10"
              placeholder="000000"
              autoFocus
            />
            <button
              disabled={otp.length !== 6 || busy}
              className="w-full flex gap-2 bg-primary text-white py-4 rounded-xl font-medium disabled:opacity-50 hover:bg-primary/90 justify-center items-center"
            >
              {busy ? 'Signing in...' : 'Sign in'} <ArrowRight size={18} />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default HospitalOnboarding;
