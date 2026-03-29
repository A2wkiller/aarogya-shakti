import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ZyrloProvider } from './store/ZyrloContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ZyrloProvider>
      <App />
    </ZyrloProvider>
  </React.StrictMode>
);
