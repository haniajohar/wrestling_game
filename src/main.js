import './style.css';
import { GameManager } from './game/GameManager.js';

// Boot the game manager when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
  window.gameInstance = new GameManager();

  // Support URL autostart and screen parameters for direct testing
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('autostart')) {
    setTimeout(() => {
      const fighter = urlParams.get('fighter') || 'muhammad_ali';
      window.gameInstance.startNewMatch(fighter, 1);
    }, 600);
  } else if (urlParams.get('screen') === 'select') {
    setTimeout(() => {
      window.gameInstance.ui.showScreen('select');
    }, 300);
  }
});
