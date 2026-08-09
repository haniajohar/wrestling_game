import './style.css';
import { GameManager } from './game/GameManager.js';

// Boot the game manager when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
  window.gameInstance = new GameManager();
});
