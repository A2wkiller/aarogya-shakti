import React, { useState } from 'react';
import { useAarogya } from '../../store/AarogyaContext';
import { ArrowLeft, ArrowRight, Smartphone, ShieldCheck, User } from 'lucide-react';

type Step = 'MOBILE' | 'OTP' | 'PROFILE';

const PatientOnboarding: React.FC = () => {
  const { requestPatientCode, loginPatient, setRole, demoCode, lastError } = useAarogya();
  const [step, setStep] = useState<Step>('MOBILE');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [busy, setBusy] = useState(false);

  const handleMobileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mobile.length < 10 || busy) return;
    setBusy(true);
    const code = await requestPatientCode(mobile);
    setBusy(false);
    if (code !== null) setStep('OTP');
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length === 6) setStep('PROFILE');
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const parsedAge = parseInt(age, 10);
    if (!trimmedName || !Number.isInteger(parsedAge) || parsedAge < 0 || parsedAge > 120) {
      alert('Enter a name and an age between 0 and 120.');
      return;
    }
    setBusy(true);
    try {
      await loginPatient(mobile, trimmedName, parsedAge, otp);
    } catch {
      setStep('MOBILE');
      setOtp('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-white flex flex-col p-6 font-body">
      <button
        onClick={() => {
          if (step === 'MOBILE') setRole('NONE');
          else if (step === 'OTP') setStep('MOBILE');
          else setStep('OTP');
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

        {step === 'MOBILE' && (
          <form onSubmit={handleMobileSubmit} className="space-y-6">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-6">
              <Smartphone size={28} />
            </div>
            <div>
              <h2 className="text-3xl font-display font-medium mb-2">Welcome</h2>
              <p className="text-white/50">Enter your mobile number to get started.</p>
            </div>
            <div className="bg-surface border border-card-border rounded-xl p-2 flex items-center focus-within:border-primary/50 transition-colors">
              <span className="text-white/50 px-3">+91</span>
              <div className="w-px h-6 bg-card-border mx-2"></div>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="bg-transparent flex-1 text-lg outline-none p-2 placeholder-white/20"
                placeholder="10-digit number"
                autoFocus
              />
            </div>
            <button
              disabled={mobile.length < 10 || busy}
              className="w-full bg-primary text-white py-4 rounded-xl font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary/90 transition-colors flex justify-center items-center gap-2"
            >
              {busy ? 'Sending...' : 'Get code'} <ArrowRight size={18} />
            </button>
          </form>
        )}

        {step === 'OTP' && (
          <form onSubmit={handleOtpSubmit} className="space-y-6">
            <div className="w-14 h-14 rounded-2xl bg-active/10 flex items-center justify-center text-active mb-6">
              <ShieldCheck size={28} />
            </div>
            <div>
              <h2 className="text-3xl font-display font-medium mb-2">Verification</h2>
              <p className="text-white/50">
                Enter the 6-digit code for <span className="text-white">...{mobile.slice(-4)}</span>
              </p>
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
              className="w-full bg-surface border border-card-border rounded-xl p-4 text-center text-3xl font-display tracking-widest outline-none focus:border-active/50 transition-colors placeholder-white/10"
              placeholder="000000"
              autoFocus
            />
            <button
              disabled={otp.length < 6}
              className="w-full bg-active text-white py-4 rounded-xl font-medium disabled:opacity-50 hover:bg-active/90 transition-colors flex justify-center items-center gap-2"
            >
              Continue <ArrowRight size={18} />
            </button>
          </form>
        )}

        {step === 'PROFILE' && (
          <form onSubmit={handleProfileSubmit} className="space-y-6">
            <div className="w-14 h-14 rounded-2xl bg-health/10 flex items-center justify-center text-health mb-6">
              <User size={28} />
            </div>
            <div>
              <h2 className="text-3xl font-display font-medium mb-2">Your details</h2>
              <p className="text-white/50">These appear on your token and health card.</p>
            </div>
            <div className="space-y-4">
              <div className="bg-surface border border-card-border rounded-xl p-2 focus-within:border-primary/50 transition-colors">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-transparent text-lg outline-none p-2 placeholder-white/20"
                  placeholder="Full name"
                  autoFocus
                />
              </div>
              <div className="bg-surface border border-card-border rounded-xl p-2 focus-within:border-primary/50 transition-colors">
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full bg-transparent text-lg outline-none p-2 placeholder-white/20"
                  placeholder="Age (years)"
                  min="0"
                  max="120"
                />
              </div>
            </div>
            <button
              disabled={!name.trim() || !age || busy}
              className="w-full bg-primary text-white py-4 rounded-xl font-medium disabled:opacity-50 hover:bg-primary/90 transition-colors flex justify-center items-center gap-2"
            >
              {busy ? 'Signing in...' : 'Finish'} <ArrowRight size={18} />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default PatientOnboarding;
