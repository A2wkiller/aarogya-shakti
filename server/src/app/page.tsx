const ENDPOINTS: { method: string; path: string; who: string; what: string }[] = [
  { method: 'GET', path: '/api/health', who: 'anyone', what: 'status, store in use, demo mode' },
  { method: 'POST', path: '/api/auth/otp/request', who: 'anyone', what: 'issue a one-time code for a mobile or a staff ID' },
  { method: 'POST', path: '/api/auth/otp/verify', who: 'anyone', what: 'exchange a patient code for a session cookie' },
  { method: 'POST', path: '/api/auth/staff/login', who: 'anyone', what: 'exchange a staff code for a role-scoped session' },
  { method: 'GET', path: '/api/auth/me', who: 'signed in', what: 'current session' },
  { method: 'POST', path: '/api/auth/logout', who: 'signed in', what: 'clear the session cookie' },
  { method: 'GET', path: '/api/queue/tokens', who: 'clerk, doctor', what: 'live queue for the facility' },
  { method: 'POST', path: '/api/queue/tokens', who: 'clerk', what: 'register a walk-in token' },
  { method: 'PATCH', path: '/api/queue/tokens/:id', who: 'clerk', what: 'change a token status' },
  { method: 'POST', path: '/api/queue/tokens/:id/emergency', who: 'clerk', what: 'promote a token, PIN checked server side' },
  { method: 'PATCH', path: '/api/queue/advance', who: 'clerk', what: 'send the next patient in' },
  { method: 'PATCH', path: '/api/doctors/:id/status', who: 'doctor', what: 'set own OPD status' },
  { method: 'POST', path: '/api/tokens/book', who: 'patient', what: 'book a slot' },
  { method: 'GET', path: '/api/patients/me/records', who: 'patient', what: 'own conditions and prescriptions' },
];

export default function Page() {
  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 820, margin: '0 auto', padding: '48px 20px' }}>
      <h1 style={{ fontSize: 28, marginBottom: 4 }}>Aarogya Shakti API</h1>
      <p style={{ color: '#555', marginTop: 0 }}>
        Queue management API. The patient and hospital apps live in the repository root and call these routes.
      </p>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 24, fontSize: 14 }}>
        <thead>
          <tr style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>
            <th style={{ padding: 8 }}>Method</th>
            <th style={{ padding: 8 }}>Path</th>
            <th style={{ padding: 8 }}>Who</th>
            <th style={{ padding: 8 }}>What</th>
          </tr>
        </thead>
        <tbody>
          {ENDPOINTS.map((e) => (
            <tr key={e.method + e.path} style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: 8, fontFamily: 'monospace' }}>{e.method}</td>
              <td style={{ padding: 8, fontFamily: 'monospace' }}>{e.path}</td>
              <td style={{ padding: 8 }}>{e.who}</td>
              <td style={{ padding: 8 }}>{e.what}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
