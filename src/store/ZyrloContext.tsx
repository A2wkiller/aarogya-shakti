import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import type { Role, ZyrloContextState, QueueState, TokenStatus, HealthRecord, PatientProfile, Token } from '../types';
import { auth, queueService } from '../lib/api';

const mockPatientsData: Record<string, PatientProfile> = {
  'p1': {
    id: 'p1', mobile: '9876543210', name: 'Rajesh Kumar', age: 45, bloodGroup: 'O+',
    conditions: ['Diabetes', 'Hypertension'], allergies: ['Penicillin'], lastVisit: '2023-11-12',
    healthRecords: [], labReports: []
  },
  'p2': {
    id: 'p2', mobile: '9876543211', name: 'Sunita Sharma', age: 62, bloodGroup: 'A+',
    conditions: ['Thyroid'], allergies: [], lastVisit: '2023-10-05',
    healthRecords: [], labReports: []
  },
  'p3': {
    id: 'p3', mobile: '9876543212', name: 'Amit Singh', age: 29, bloodGroup: 'B-',
    conditions: [], allergies: ['Sulfa'], lastVisit: '2023-12-01',
    healthRecords: [], labReports: []
  },
  'p4': {
    id: 'p4', mobile: '9876543213', name: 'Neha Gupta', age: 34, bloodGroup: 'AB+',
    conditions: ['Asthma'], allergies: [], lastVisit: '2023-09-20',
    healthRecords: [], labReports: []
  },
  'p5': {
    id: 'p5', mobile: '9876543214', name: 'Vikram Patel', age: 72, bloodGroup: 'O-',
    conditions: ['Heart Disease', 'Hypertension'], allergies: ['Aspirin'], lastVisit: '2024-01-10',
    healthRecords: [], labReports: []
  },
  'p6': {
    id: 'p6', mobile: '9876543215', name: 'Anjali Desai', age: 41, bloodGroup: 'A-',
    conditions: ['CKD'], allergies: [], lastVisit: '2023-08-15',
    healthRecords: [], labReports: []
  },
  'p7': {
    id: 'p7', mobile: '9876543216', name: 'Rahul Joshi', age: 55, bloodGroup: 'B+',
    conditions: ['COPD'], allergies: [], lastVisit: '2023-11-28',
    healthRecords: [], labReports: []
  },
  'p8': {
    id: 'p8', mobile: '9876543217', name: 'Pooja Reddy', age: 38, bloodGroup: 'O+',
    conditions: [], allergies: [], lastVisit: '2024-02-05',
    healthRecords: [], labReports: []
  }
};

// initialTokens removed for backend integration

export const ZyrloContext = createContext<ZyrloContextState | undefined>(undefined);

export const ZyrloProvider = ({ children }: { children: ReactNode }) => {
  const [role, setRole] = useState<Role>('NONE');
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [staffName, setStaffName] = useState<string | undefined>(undefined);
  
  const [mockPatients, setMockPatients] = useState(mockPatientsData);
  const [queue, setQueue] = useState<QueueState>({
    tokens: [], // Start with empty, will fetch
    doctorStatus: 'In OPD',
    operatorLogs: [{ log: 'System initialized', time: new Date().toLocaleTimeString() }],
    notificationsSent: []
  });

  const fetchTokens = async () => {
    try {
      // In production, facilityId would be derived from the user's staff/patient profile
      const data = await queueService.getTokens('ZYRLO-IND-01');
      if (data.tokens) {
        setQueue(prev => ({
          ...prev,
          tokens: data.tokens.map((t: any) => ({
            id: t.token_number.toString(),
            patientId: t.patient_id,
            patientName: t.patient_name,
            slotTime: new Date(t.slot_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            status: t.status as TokenStatus,
            checkInStatus: t.checked_in,
            isEmergency: t.is_emergency
          }))
        }));
      }
    } catch (err) {
      console.error('Failed to fetch tokens', err);
    }
  };

  useEffect(() => {
    if (role !== 'NONE') {
      fetchTokens();
      const interval = setInterval(fetchTokens, 30000); // Poll every 30s
      return () => clearInterval(interval);
    }
  }, [role]);

  const addLog = (log: string) => {
    setQueue(prev => ({
      ...prev,
      operatorLogs: [{ log, time: new Date().toLocaleTimeString() }, ...prev.operatorLogs].slice(0, 50)
    }));
  };

  const setRoleHandler = (newRole: Role) => setRole(newRole);

  const loginPatient = async (mobile: string, name: string, age: number | null) => {
    try {
      // Simulate verification - in real app would take OTP from UI
      const data = await auth.verifyOtp({ mobile, otp: '000000', name, age: age || undefined });
      const { token, profile } = data;
      
      localStorage.setItem('zyrlo_token', token);
      setRole('PATIENT');
      setCurrentUser(profile.mobile);
      
      // Update local profile if needed or fetch from DB
      setMockPatients(prev => ({
        ...prev,
        [profile.mobile]: {
          id: profile.mobile, mobile: profile.mobile, name: profile.name, age: profile.age, bloodGroup: 'Unknown',
          conditions: [], allergies: [], lastVisit: 'First Visit',
          healthRecords: [], labReports: []
        }
      }));
      addLog(`Patient ${profile.name} logged in via API`);
    } catch (err: any) {
      alert(`Patient login failed: ${err.message}`);
    }
  };

  const loginStaff = async (hospitalCode: string, staffId: string, otp?: string) => {
    try {
      const data = await auth.loginStaff({ hospitalCode, staffId, otp: otp || '000000' });
      const { token, staff } = data;
      localStorage.setItem('zyrlo_token', token);
      setCurrentUser(staff.staffId);
      setRole(staff.role);
      setStaffName(staff.staffId); // In real app, name would come from DB
      addLog(`${staff.role} ${staff.staffId} logged in via API`);
    } catch (err: any) {
      alert(`Login failed: ${err.message}`);
    }
  };

  const logout = () => {
    localStorage.removeItem('zyrlo_token');
    setRole('NONE');
    setCurrentUser(null);
    setStaffName(undefined);
    addLog('User logged out');
  };

  const updateTokenStatus = (tokenId: string, status: TokenStatus) => {
    setQueue(prev => ({
      ...prev,
      tokens: prev.tokens.map(t => t.id === tokenId ? { ...t, status } : t)
    }));
    addLog(`Token ${tokenId} status updated to ${status}`);
  };

  const updateDoctorStatus = (status: QueueState['doctorStatus'], returnTime?: string) => {
    setQueue(prev => ({ ...prev, doctorStatus: status, emergencyReturnTime: returnTime }));
    addLog(`Doctor status changed to ${status}${returnTime ? ` (Return: ${returnTime})` : ''}`);
  };

  const flagEmergency = async (tokenId: string, reason: string, operatorPin: string) => {
    return new Promise<boolean>((resolve) => {
      setTimeout(() => {
        if (operatorPin !== '1234') {
          resolve(false);
          return;
        }
        setQueue(prev => ({
          ...prev,
          tokens: prev.tokens.map(t => t.id === tokenId ? { ...t, isEmergency: true, emergencyReason: reason } : t),
          notificationsSent: [`Emergency flagged for Token ${tokenId}: ${reason}`, ...prev.notificationsSent]
        }));
        addLog(`EMERGENCY: Token ${tokenId} flagged - ${reason}`);
        resolve(true);
      }, 500);
    });
  };

  const issueWalkInToken = async (mobile: string, name: string, _slotTime: string) => {
    try {
      // Use real facility/doctor IDs linked to current staff session
      const { token } = await queueService.issueToken({
        patientId: mobile,
        patientName: name,
        facilityId: 'ZYRLO-IND-01',
        doctorId: 'DOC-SHARMA-01',
        isEmergency: false
      });

      setQueue(prev => {
        const newToken: Token = {
          id: token.token_number.toString(),
          patientId: token.patient_id,
          patientName: token.patient_name,
          slotTime: new Date(token.slot_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: token.status as TokenStatus,
          checkInStatus: token.checked_in,
          isEmergency: token.is_emergency
        };
        
        return {
          ...prev,
          tokens: [...prev.tokens, newToken],
          operatorLogs: [{ log: `Walk-in Token ${newToken.id} issued to ${name}`, time: new Date().toLocaleTimeString() }, ...prev.operatorLogs].slice(0, 50)
        };
      });
      addLog(`Walk-in ticket #${token.token_number} issued for ${name}`);
    } catch (err: any) {
      alert(`Failed to issue token: ${err.message}`);
    }
  };

  const addPrescription = (patientId: string, prescription: HealthRecord) => {
    setMockPatients(prev => {
      const p = prev[patientId];
      if (!p) {
        addLog(`Error: Patient ${patientId} not found for prescription`);
        return prev;
      }
      return {
        ...prev,
        [patientId]: {
          ...p,
          healthRecords: [prescription, ...p.healthRecords]
        }
      };
    });
    addLog(`Prescription added for patient ${patientId}`);
  };

  return (
    <ZyrloContext.Provider value={{
      role, currentUser, staffName, queue, mockPatients,
      setRole: setRoleHandler, loginPatient, loginStaff, logout,
      updateTokenStatus, updateDoctorStatus, flagEmergency, issueWalkInToken, addPrescription
    }}>
      {children}
    </ZyrloContext.Provider>
  );
};

export const useZyrlo = () => {
  const ctx = useContext(ZyrloContext);
  if (!ctx) throw new Error('useZyrlo must be used within ZyrloProvider');
  return ctx;
};
