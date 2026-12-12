import React from 'react';
import { useAarogya } from './store/AarogyaContext';
import SplashScreen from './views/SplashScreen';
import PatientOnboarding from './views/patient/PatientOnboarding';
import PatientApp from './views/patient/PatientApp';
import HospitalOnboarding from './views/hospital/HospitalOnboarding';
import DoctorApp from './views/hospital/DoctorApp';
import ClerkDashboard from './views/hospital/ClerkDashboard';

const App: React.FC = () => {
  const { role, currentUser } = useAarogya();

  if (role === 'NONE') return <SplashScreen />;

  if (role === 'PATIENT') {
    if (!currentUser) return <PatientOnboarding />;
    return <PatientApp />;
  }

  // Hospital flow roles: DOCTOR or CLERK (Initially routed here if setRole('CLERK') from Splash without currentUser)
  if ((role === 'DOCTOR' || role === 'CLERK') && !currentUser) {
    return <HospitalOnboarding />;
  }

  if (role === 'DOCTOR') return <DoctorApp />;
  if (role === 'CLERK') return <ClerkDashboard />;

  return <div className="p-4 text-white">Unknown Role</div>;
};

export default App;
