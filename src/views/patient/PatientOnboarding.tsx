import React, { useState } from 'react';
import { useZyrlo } from '../../store/ZyrloContext';
import { ArrowLeft, ArrowRight, Smartphone, ShieldCheck, User } from 'lucide-react';

type Step = 'MOBILE' | 'OTP' | 'PROFILE';

const PatientOnboarding: React.FC = () => {
  const { loginPatient, mockPatients, setRole } = useZyrlo();
  const [step, setStep] = useState<Step>('MOBILE');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');

  const isExisting = Object.values(mockPatients).some(p => p.mobile === mobile);

  const handleMobileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mobile.length >= 10) setStep('OTP');
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length === 6) {
      if (isExisting) {
        const existingPatient = Object.values(mockPatients).find(p => p.mobile === mobile);
        if (existingPatient) {
          loginPatient(mobile, existingPatient.name, existingPatient.age);
        }
      } else {
        setStep('PROFILE');
      }
    }
  };

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const parsedAge = parseInt(age, 10);
    if (trimmedName && Number.isInteger(parsedAge) && parsedAge >= 0 && parsedAge <= 120) {
      loginPatient(mobile, trimmedName, parsedAge);
    } else {
      alert('Please enter a valid age between 0 and 120.');
    }
  };

  return (
    <div className="min-h-screen bg-background text-white flex flex-col p-6 font-body">
      <button onClick={() => {
          if (step === 'MOBILE') setRole('NONE');
          else if (step === 'OTP') setStep('MOBILE');
          else if (step === 'PROFILE') setStep('OTP');
        }} 
        className="w-10 h-10 rounded-full bg-surface border border-card-border flex items-center justify-center text-white/50 hover:text-white transition-colors mb-8"
      >
        <ArrowLeft size={20} />
      </button>

      <div className="flex-1 max-w-md w-full mx-auto animate-fade-in-up">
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
                onChange={e => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="bg-transparent flex-1 text-lg outline-none p-2 placeholder-white/20"
                placeholder="10-digit number"
                autoFocus
              />
            </div>
            <button 
              disabled={mobile.length < 10}
              className="w-full bg-primary text-white py-4 rounded-xl font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary/90 transition-colors flex justify-center items-center gap-2"
            >
              Get OTP <ArrowRight size={18} />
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
              <p className="text-white/50">Enter the 6-digit OTP sent to <br/><span className="text-white">...{mobile.slice(-4)}</span></p>
            </div>
            <input 
              type="text"
              value={otp}
              onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="w-full bg-surface border border-card-border rounded-xl p-4 text-center text-3xl font-display tracking-widest outline-none focus:border-active/50 transition-colors placeholder-white/10"
              placeholder="000000"
              autoFocus
            />
            <button 
              disabled={otp.length < 6}
              className="w-full bg-active text-white py-4 rounded-xl font-medium disabled:opacity-50 hover:bg-active/90 transition-colors flex justify-center items-center gap-2"
            >
              Verify & Proceed <ArrowRight size={18} />
            </button>
          </form>
        )}

        {step === 'PROFILE' && (
          <form onSubmit={handleProfileSubmit} className="space-y-6">
             <div className="w-14 h-14 rounded-2xl bg-health/10 flex items-center justify-center text-health mb-6">
              <User size={28} />
            </div>
            <div>
              <h2 className="text-3xl font-display font-medium mb-2">Create Profile</h2>
              <p className="text-white/50">Looks like you're new here!</p>
            </div>
            <div className="space-y-4">
              <div className="bg-surface border border-card-border rounded-xl p-2 focus-within:border-primary/50 transition-colors">
                <input 
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full bg-transparent text-lg outline-none p-2 placeholder-white/20"
                  placeholder="Full Name"
                  autoFocus
                />
              </div>
              <div className="bg-surface border border-card-border rounded-xl p-2 focus-within:border-primary/50 transition-colors">
                <input 
                  type="number"
                  value={age}
                  onChange={e => setAge(e.target.value)}
                  className="w-full bg-transparent text-lg outline-none p-2 placeholder-white/20"
                  placeholder="Age (Years)"
                  min="0"
                  max="120"
                />
              </div>
            </div>
            <button 
              disabled={!name.trim() || !age}
              className="w-full bg-primary text-white py-4 rounded-xl font-medium disabled:opacity-50 hover:bg-primary/90 transition-colors flex justify-center items-center gap-2"
            >
              Complete Setup <ArrowRight size={18} />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default PatientOnboarding;
