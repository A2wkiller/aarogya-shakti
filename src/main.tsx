import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { AarogyaProvider } from './store/AarogyaContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <AarogyaProvider>
      <App />
    </AarogyaProvider>
  </React.StrictMode>
);
