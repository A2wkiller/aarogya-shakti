import React from 'react';
import { useAarogya } from '../store/AarogyaContext';
import { Stethoscope, UserRound } from 'lucide-react';

const SplashScreen: React.FC = () => {
  const { setRole } = useAarogya();

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-white font-body selection:bg-primary/30">
      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-md animate-fade-in-up">
        {/* Logo Section */}
        <div className="flex items-center justify-center w-24 h-24 rounded-3xl bg-surface border border-card-border mb-8 shadow-2xl relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-active/20 group-hover:opacity-100 transition-opacity duration-500"></div>
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-primary to-active flex items-center justify-center text-white shadow-lg z-10">
            <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
            </svg>
          </div>
        </div>

        <h1 className="text-5xl font-display font-medium mb-3 tracking-tight bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent">
          AAROGYA SHAKTI
        </h1>
        <p className="text-lg text-white/50 mb-16 font-body tracking-wide">
          Your turn, in order.
        </p>

        {/* Buttons */}
        <div className="w-full space-y-4">
          <button
            onClick={() => setRole('PATIENT')}
            className="w-full flex items-center justify-between p-5 rounded-2xl bg-surface border border-card-border hover:border-primary/50 hover:bg-surface/80 transition-all duration-300 group"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform duration-300">
                <UserRound size={20} />
              </div>
              <div className="text-left">
                <div className="font-display font-medium text-lg text-white">I am a Patient</div>
                <div className="text-sm text-white/50">Book & track appointments</div>
              </div>
            </div>
            <div className="w-8 h-8 rounded-full border border-card-border flex items-center justify-center text-white/30 group-hover:text-primary group-hover:border-primary/30 transition-all">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
            </div>
          </button>

          <button
            onClick={() => setRole('CLERK')} // Will route to hospital onboarding
            className="w-full flex items-center justify-between p-5 rounded-2xl bg-surface border border-card-border hover:border-active/50 hover:bg-surface/80 transition-all duration-300 group"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-active/10 flex items-center justify-center text-active group-hover:scale-110 transition-transform duration-300">
                <Stethoscope size={20} />
              </div>
              <div className="text-left">
                <div className="font-display font-medium text-lg text-white">Hospital Staff</div>
                <div className="text-sm text-white/50">Doctor & Operator login</div>
              </div>
            </div>
            <div className="w-8 h-8 rounded-full border border-card-border flex items-center justify-center text-white/30 group-hover:text-active group-hover:border-active/30 transition-all">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
            </div>
          </button>
        </div>
      </div>
      
      <div className="mt-8 text-white/30 text-sm flex items-center gap-2">
        <span>Demo build: codes are shown on screen</span>
        <div className="w-1.5 h-1.5 rounded-full bg-active animate-pulse"></div>
      </div>
    </div>
  );
};

export default SplashScreen;
