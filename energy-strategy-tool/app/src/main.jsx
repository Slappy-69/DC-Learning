import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

// Dark throughout (owner, 2026-12-22: "a fully dark mode"), whatever the computer is set to.
document.documentElement.dataset.theme = 'dark';
createRoot(document.getElementById('root')).render(<App />);
