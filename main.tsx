import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './app/globals.css';
import FightingGame from './app/game/FightingGame';

const root = document.getElementById('root');

if (!root) {
  throw new Error('缺少游戏挂载节点');
}

createRoot(root).render(
  <StrictMode>
    <FightingGame />
  </StrictMode>,
);
