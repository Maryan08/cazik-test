import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import DiceGame from './games/DiceGame';
import CoinFlipGame from './games/CoinFlipGame';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/dice" element={<DiceGame />} />
        <Route path="/coinflip" element={<CoinFlipGame />} />
        <Route path="/" element={<DiceGame />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
