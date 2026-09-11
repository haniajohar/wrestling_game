import * as THREE from 'three';
import { soundManagerInstance } from './SoundManager.js';

export class UIManager {
  constructor(gameManager) {
    this.game = gameManager;
    
    // Screens
    this.screens = {
      menu: document.getElementById('main-menu'),
      select: document.getElementById('character-select'),
      hud: document.getElementById('game-hud'),
      refCount: document.getElementById('ref-count-screen'),
      results: document.getElementById('match-results')
    };

    // Dialogs
    this.controlsDialog = document.getElementById('controls-modal-dialog');

    // HUD Elements
    this.hud = {
      playerHealth: document.getElementById('player-health'),
      playerHealthDelay: document.getElementById('player-health-delay'),
      oppHealth: document.getElementById('opp-health'),
      oppHealthDelay: document.getElementById('opp-health-delay'),
      playerLabel: document.getElementById('player-hud-name'),
      oppLabel: document.getElementById('opp-hud-name'),
      timer: document.getElementById('game-timer'),
      levelText: document.getElementById('hud-level-text'),
      matchScore: document.getElementById('match-score'),
      comboBadge: document.getElementById('combo-badge'),
      comboMultiplier: document.getElementById('combo-multiplier'),
      pinPrompt: document.getElementById('pin-prompt'),
      pinMessage: document.getElementById('pin-message'),
      mashFill: document.getElementById('mash-fill'),
      popupContainer: document.getElementById('points-popup-container'),
      controlsHelper: document.querySelector('.hud-controls-helper'),
      trainerPopup: document.getElementById('trainer-popup'),
      trainerText: document.getElementById('trainer-text'),
      focusVignette: document.getElementById('focus-vignette'),
      roundBanner: document.getElementById('round-banner'),
      roundBannerTitle: document.getElementById('round-banner-title'),
      roundBannerAction: document.getElementById('round-banner-action')
    };

    // Results Screen Elements
    this.results = {
      title: document.getElementById('result-title'),
      matchPoints: document.getElementById('result-match-points'),
      totalPoints: document.getElementById('result-total-points'),
      unlockAlert: document.getElementById('level-unlock-alert'),
      unlockText: document.getElementById('unlock-level-name')
    };

    // Buttons
    this.buttons = {
      enterRing: document.getElementById('btn-show-char-select'),
      showControls: document.getElementById('btn-show-controls'),
      closeControls: document.getElementById('btn-close-controls'),
      backToMenu: document.getElementById('btn-back-to-menu'),
      launchMatch: document.getElementById('btn-launch-match'),
      rematch: document.getElementById('btn-rematch'),
      returnMenu: document.getElementById('btn-return-menu'),
      fightSomeone: document.getElementById('btn-fight-someone')
    };

    // Selection properties
    this.selectedWrestler = 'muhammad_ali';
    this.selectedDifficulty = 1;
    this.isTwoPlayer = false;

    this.setupEventListeners();
    this.updateCareerProgress();
  }

  showScreen(screenKey) {
    // Hide all
    for (let key in this.screens) {
      this.screens[key].classList.add('hidden');
    }
    // Show active
    this.screens[screenKey].classList.remove('hidden');
  }

  updateCareerProgress() {
    const totalPoints = this.game.careerPoints;
    document.getElementById('career-points-display').textContent = totalPoints.toLocaleString('en-US', { minimumIntegerDigits: 6 });

    // Lock/Unlock Mike Tyson (Requires 10,000 Points)
    const tysonCard = document.getElementById('card-mike_tyson');
    const tysonBadge = document.getElementById('tyson-lock-badge');
    
    if (tysonCard) {
      if (totalPoints < 10000) {
        tysonCard.classList.add('locked');
        if (!tysonBadge) {
          const badge = document.createElement('div');
          badge.id = 'tyson-lock-badge';
          badge.className = 'card-lock-badge';
          badge.textContent = '🔒 UNLOCK: 10,000 PTS';
          tysonCard.appendChild(badge);
        }
        
        // If Tyson was active/selected, shift active selection to Ali
        if (tysonCard.classList.contains('active')) {
          tysonCard.classList.remove('active');
          const aliCard = document.getElementById('card-muhammad_ali');
          if (aliCard) {
            aliCard.classList.add('active');
            this.selectedWrestler = 'muhammad_ali';
          }
        }
      } else {
        tysonCard.classList.remove('locked');
        if (tysonBadge) {
          tysonBadge.remove();
        }
      }
    }

    // Lock/Unlock Difficulty levels
    const btnLvl2 = document.getElementById('diff-2');
    const btnLvl3 = document.getElementById('diff-3');

    if (totalPoints >= 5000) {
      btnLvl2.classList.remove('locked');
      const icon = btnLvl2.querySelector('.lock-icon');
      if (icon) icon.remove();
    }
    if (totalPoints >= 15000) {
      btnLvl3.classList.remove('locked');
      const icon = btnLvl3.querySelector('.lock-icon');
      if (icon) icon.remove();
    }
  }

  setupEventListeners() {
    // Menu navigation
    this.buttons.enterRing.addEventListener('click', () => {
      soundManagerInstance.playClick(330, 0.1);
      this.updateCareerProgress();
      this.showScreen('select');
    });

    this.buttons.backToMenu.addEventListener('click', () => {
      soundManagerInstance.playClick(220, 0.1);
      this.showScreen('menu');
    });

    this.buttons.showControls.addEventListener('click', () => {
      soundManagerInstance.playClick(294, 0.1);
      this.controlsDialog.showModal();
    });

    this.buttons.closeControls.addEventListener('click', () => {
      soundManagerInstance.playClick(220, 0.1);
      this.controlsDialog.close();
    });

    // Character Card Selection
    const cards = document.querySelectorAll('.char-card');
    cards.forEach((card) => {
      card.addEventListener('click', () => {
        if (card.classList.contains('locked')) {
          soundManagerInstance.playClick(150, 0.15); // buzzer error click
          this.triggerButtonShake(card);
          return;
        }
        soundManagerInstance.playClick(440, 0.08);
        cards.forEach((c) => c.classList.remove('active'));
        card.classList.add('active');
        this.selectedWrestler = card.dataset.wrestler;

        // Visual UX Upgrade: Animate stat bar fills
        const fills = card.querySelectorAll('.stat-bar .fill');
        fills.forEach((fill) => {
          const targetWidth = fill.style.width || '0%';
          fill.style.transition = 'none';
          fill.style.width = '0%';
          void fill.offsetWidth; // trigger reflow
          fill.style.transition = 'width 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
          fill.style.width = targetWidth;
        });
      });
    });

    // Difficulty selection clicks
    const diffButtons = document.querySelectorAll('.diff-btn');
    diffButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.classList.contains('locked')) {
          soundManagerInstance.playClick(150, 0.15); // buzzer click
          this.triggerButtonShake(btn);
          return;
        }
        
        soundManagerInstance.playClick(349, 0.08);
        diffButtons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.selectedDifficulty = parseInt(btn.dataset.level);
      });
    });

    // 1-Player vs 2-Player Local Mode Selection
    const mode1p = document.getElementById('btn-mode-1p');
    const mode2p = document.getElementById('btn-mode-2p');
    const p2Info = document.getElementById('p2-instructions');

    if (mode1p && mode2p) {
      mode1p.addEventListener('click', () => {
        soundManagerInstance.playClick(349, 0.08);
        this.isTwoPlayer = false;
        mode1p.classList.add('active');
        mode2p.classList.remove('active');
        if (p2Info) p2Info.classList.add('hidden');
      });

      mode2p.addEventListener('click', () => {
        soundManagerInstance.playClick(440, 0.08);
        this.isTwoPlayer = true;
        mode2p.classList.add('active');
        mode1p.classList.remove('active');
        if (p2Info) p2Info.classList.remove('hidden');
      });
    }

    // Start match
    this.buttons.launchMatch.addEventListener('click', () => {
      soundManagerInstance.playClick(587, 0.12);
      this.game.startNewMatch(this.selectedWrestler, this.selectedDifficulty, this.isTwoPlayer);
    });

    // Rematch / Return to menu
    this.buttons.rematch.addEventListener('click', () => {
      soundManagerInstance.playClick(587, 0.12);
      this.game.startNewMatch(this.selectedWrestler, this.selectedDifficulty, this.isTwoPlayer);
    });

    this.buttons.returnMenu.addEventListener('click', () => {
      soundManagerInstance.playClick(220, 0.1);
      this.updateCareerProgress();
      this.showScreen('menu');
      soundManagerInstance.stopAmbientNoise();
    });

    this.buttons.fightSomeone.addEventListener('click', () => {
      soundManagerInstance.playClick(440, 0.08);
      this.updateCareerProgress();
      this.showScreen('select');
      soundManagerInstance.stopAmbientNoise();
    });

    // Camera toggle click
    const camBtn = document.getElementById('toggle-camera-btn');
    if (camBtn) {
      camBtn.addEventListener('click', () => {
        soundManagerInstance.playClick(440, 0.08);
        this.game.cameraSystem.toggleMode();
        camBtn.textContent = this.game.cameraSystem.mode === 'tracking' ? '📷 VIEW: CLASSIC' : '📷 VIEW: WRESTLER POV';
      });
    }
  }

  triggerButtonShake(element) {
    element.classList.add('shake-anim');
    setTimeout(() => element.classList.remove('shake-anim'), 300);
    
    // Add temporary inline shake animation style dynamically if needed
    if (!document.getElementById('shake-style')) {
      const style = document.createElement('style');
      style.id = 'shake-style';
      style.innerHTML = `
        @keyframes inline-shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-6px); }
          75% { transform: translateX(6px); }
        }
        .shake-anim { animation: inline-shake 0.15s ease-in-out 2; }
      `;
      document.head.appendChild(style);
    }
  }

  showTrainerSpeech(text, avatar = "🎙️") {
    if (!this.hud.trainerPopup) return;
    
    if (this.trainerTimer) clearTimeout(this.trainerTimer);

    const avatarEl = this.hud.trainerPopup.querySelector('.trainer-avatar');
    if (avatarEl) avatarEl.textContent = avatar;
    this.hud.trainerText.textContent = text;

    this.hud.trainerPopup.classList.remove('hidden');

    this.trainerTimer = setTimeout(() => {
      this.hud.trainerPopup.classList.add('hidden');
    }, 3500);
  }

  setFocusVignette(active) {
    if (!this.hud.focusVignette) return;
    if (active) {
      this.hud.focusVignette.classList.remove('hidden');
    } else {
      this.hud.focusVignette.classList.add('hidden');
    }
  }

  // HUD and Match Updates
  setupMatchHUD(pName, oppName, levelText) {
    this.hud.playerLabel.textContent = pName;
    this.hud.oppLabel.textContent = oppName;
    this.hud.levelText.textContent = levelText;
    
    this.updateScore(0);
    this.updateCombo(0);
    this.updateHealthBars(100, 100);
    this.hidePinPrompt();
    this.hideRefCountScreen();
    this.hud.popupContainer.innerHTML = '';
    
    if (this.hud.trainerPopup) this.hud.trainerPopup.classList.add('hidden');
    this.setFocusVignette(false);

    // Show dramatic boxing round introduction banner
    this.showRoundBanner("ROUND 1", "FIGHT!", 1800, () => {
      this.showTrainerSpeech("LADIES AND GENTLEMEN! THE BELL HAS RUNG FOR THIS TITLE FIGHT!", "🎙️");
    });
  }

  showRoundBanner(title = "ROUND 1", action = "FIGHT!", duration = 1800, callback = null) {
    if (!this.hud.roundBanner) return;
    this.hud.roundBannerTitle.textContent = title;
    this.hud.roundBannerAction.textContent = action;
    this.hud.roundBanner.classList.remove('hidden');

    soundManagerInstance.playFightBell();

    setTimeout(() => {
      if (this.hud.roundBanner) this.hud.roundBanner.classList.add('hidden');
      if (callback) callback();
    }, duration);
  }

  updateHealthBars(pHealthPercent, oppHealthPercent) {
    // If player health drops, trigger a brief pulse on damage-vignette
    const prevWidth = parseFloat(this.hud.playerHealth.style.width) || 100;
    if (pHealthPercent < prevWidth) {
      const dv = document.getElementById('damage-vignette');
      if (dv) {
        dv.classList.add('pulse');
        setTimeout(() => dv.classList.remove('pulse'), 400);
      }
    }

    this.hud.playerHealth.style.width = `${pHealthPercent}%`;
    this.hud.playerHealthDelay.style.width = `${pHealthPercent}%`;
    
    this.hud.oppHealth.style.width = `${oppHealthPercent}%`;
    this.hud.oppHealthDelay.style.width = `${oppHealthPercent}%`;

    // Visual indicators when health is low
    if (pHealthPercent < 25) {
      document.getElementById('damage-vignette').classList.add('active');
    } else {
      document.getElementById('damage-vignette').classList.remove('active');
    }
  }

  updateScore(score) {
    this.hud.matchScore.textContent = score.toLocaleString('en-US', { minimumIntegerDigits: 5 });
  }

  updateCombo(count) {
    if (count >= 3) {
      this.hud.comboBadge.classList.remove('hidden');
      const mult = Math.min(5, Math.floor(count / 3) + 1);
      this.hud.comboMultiplier.textContent = `x${mult}`;
    } else {
      this.hud.comboBadge.classList.add('hidden');
    }
  }

  updateTimer(minutes, seconds) {
    const minStr = minutes.toString().padStart(2, '0');
    const secStr = seconds.toString().padStart(2, '0');
    this.hud.timer.textContent = `${minStr}:${secStr}`;
  }

  triggerScreenFlash() {
    const flash = document.getElementById('screen-flash');
    flash.classList.remove('hidden');
    flash.classList.remove('flash');
    // Force reflow
    void flash.offsetWidth;
    flash.classList.add('flash');
  }

  // Floating Popups Projecting 3D to 2D
  createPointsPopup(text, position3D, isCombo = false) {
    const camera = this.game.camera;
    if (!camera) return;

    const vector = position3D.clone();
    vector.project(camera);

    const x = (vector.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-(vector.y * 0.5) + 0.5) * window.innerHeight;

    const popup = document.createElement('div');
    popup.className = `points-popup ${isCombo ? 'combo-popup' : ''}`;
    popup.textContent = text;
    popup.style.left = `${x}px`;
    popup.style.top = `${y}px`;

    this.hud.popupContainer.appendChild(popup);

    // Remove element after CSS animation ends
    setTimeout(() => {
      popup.remove();
    }, 1000);
  }

  // Pinning indicators
  showPinPrompt(msg) {
    this.hud.pinPrompt.classList.remove('hidden');
    this.hud.pinMessage.textContent = msg;
    this.hud.mashFill.style.width = '0%';
  }

  updateMashMeter(percent) {
    this.hud.mashFill.style.width = `${percent}%`;
  }

  hidePinPrompt() {
    this.hud.pinPrompt.classList.add('hidden');
  }

  showRefCountScreen() {
    this.screens.refCount.classList.remove('hidden');
  }

  updateRefCount(count) {
    const numEl = document.getElementById('ref-number');
    numEl.textContent = count;
    // Trigger animation
    numEl.classList.remove('strike-count');
    void numEl.offsetWidth;
    numEl.classList.add('strike-count');
  }

  hideRefCountScreen() {
    this.screens.refCount.classList.add('hidden');
  }

  // End game summary
  showResultsScreen(playerWon, matchPoints, totalPoints, unlockedLevelKey = null) {
    this.showScreen('results');
    
    // Play bell to signal match end
    soundManagerInstance.playBell();
    setTimeout(() => soundManagerInstance.playBell(), 300);

    if (this.isTwoPlayer) {
      this.results.title.textContent = playerWon ? 'PLAYER 1 WINS (KO)!' : 'PLAYER 2 WINS (KO)!';
      this.results.title.className = 'result-banner victory';
    } else {
      if (playerWon) {
        this.results.title.textContent = 'VICTORY (KO)!';
        this.results.title.className = 'result-banner victory';
      } else {
        this.results.title.textContent = 'DEFEAT (KO)';
        this.results.title.className = 'result-banner defeat';
      }
    }

    this.results.matchPoints.textContent = `+${matchPoints.toLocaleString()}`;
    this.results.totalPoints.textContent = totalPoints.toLocaleString();

    if (unlockedLevelKey) {
      this.results.unlockAlert.classList.remove('hidden');
      this.results.unlockText.textContent = `Level ${unlockedLevelKey} (Medium/Hard) is now available in the difficulty selection panel.`;
    } else {
      this.results.unlockAlert.classList.add('hidden');
    }
  }

  // Visual feedback: Highlight active keys in the HUD keyboard helper
  setKeyActive(keyChar, isActive) {
    if (!this.hud.controlsHelper) return;
    const kbds = this.hud.controlsHelper.querySelectorAll('kbd');
    kbds.forEach((kbd) => {
      let checkText = kbd.textContent.trim().toLowerCase();
      let matchChar = keyChar.toLowerCase();
      if (matchChar === ' ') matchChar = 'space';
      
      if (checkText === matchChar) {
        if (isActive) {
          kbd.classList.add('key-active');
        } else {
          kbd.classList.remove('key-active');
        }
      }
    });
  }
}
