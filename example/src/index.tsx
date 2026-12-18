import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App, { type Lang } from './App';

const lang: Lang = document.documentElement.lang === 'ar' ? 'ar' : 'en';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App lang={lang} />
  </React.StrictMode>
);
