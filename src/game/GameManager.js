import * as THREE from 'three';
import { Arena } from './Arena.js';
import { Fighter } from './Fighter.js';
import { CameraSystem } from './CameraSystem.js';
import { CombatSystem } from './CombatSystem.js';
import { UIManager } from './UIManager.js';
import { WRESTLERS } from './WrestlerDefinitions.js';
import { soundManagerInstance } from './SoundManager.js';

export class GameManager {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.timeScale = 1.0;
    this.isGameOver = false;
    this.matchPoints = 0;
    this.matchTimer = 120; // 2 minutes
    this.timerCountdownActive = false;
    this.timerAcc = 0;
    
    // Load career points from storage
    this.careerPoints = parseInt(localStorage.getItem('slamforce_career_points')) || 0;
    
    this.initThree();
    this.ui = new UIManager(this);
    
    // Start game loop
    this.clock = new THREE.Clock();
    this.animate();
  }

  initThree() {
    // 1. Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#060810');
    this.scene.fog = new THREE.FogExp2('#060810', 0.025); // misty stadium atmosphere

    // 2. Camera
    this.camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    // Initial position
    this.camera.position.set(0, 2.5, 7.5);

    // 3. Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; // smooth shadow borders
    
    // PBR Tonemapping
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    // 4. Arena Environment
    this.arena = new Arena(this.scene);
    
    // 5. Camera System
    this.cameraSystem = new CameraSystem(this.camera);

    // 6. Window Resize Listener
    window.addEventListener('resize', () => this.onWindowResize());
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  startNewMatch(wrestlerId, difficulty, isTwoPlayer = false, p2WrestlerId = null) {
    this.isGameOver = false;
    this.matchPoints = 0;
    this.matchTimer = 120;
    this.timerCountdownActive = true;
    this.timerAcc = 0;
    this.timeScale = 1.0;
    this.activeDifficulty = difficulty;
    this.isTwoPlayer = isTwoPlayer;
    
    // Reset camera system view to Classic
    if (this.cameraSystem) {
      this.cameraSystem.mode = 'tracking';
      const camBtn = document.getElementById('toggle-camera-btn');
      if (camBtn) camBtn.textContent = '📷 VIEW: CLASSIC';
    }

    // 1. Clean up existing fighters
    if (this.player) {
      this.scene.remove(this.player.modelGroup);
    }
    if (this.opponent) {
      this.scene.remove(this.opponent.modelGroup);
    }

    // 2. Resolve wrestler choices
    const pDef = WRESTLERS[wrestlerId];
    
    // Select opponent wrestler (Player 2 or random remaining champion)
    const remainingIds = Object.keys(WRESTLERS).filter(id => id !== wrestlerId);
    const oppId = p2WrestlerId || remainingIds[Math.floor(Math.random() * remainingIds.length)];
    const oDef = WRESTLERS[oppId];

    // 3. Instantiate fighters
    // Player 1 starts on the left (-X), Player 2 / AI on the right (+X)
    this.player = new Fighter(this.scene, pDef, true, -2.5);
    this.opponent = new Fighter(this.scene, oDef, false, 2.5);

    // 4. Initialize Combat System
    this.combat = new CombatSystem(
      this.player,
      this.opponent,
      this.cameraSystem,
      this.ui,
      this,
      this.isTwoPlayer
    );

    // 5. Setup HUD display
    let levelText = 'LEVEL 1 - EASY';
    if (isTwoPlayer) {
      levelText = '👥 2-PLAYER LOCAL';
    } else {
      if (difficulty === 2) levelText = 'LEVEL 2 - MEDIUM';
      if (difficulty === 3) levelText = 'LEVEL 3 - HARD';
    }

    this.ui.setupMatchHUD(pDef.name, oDef.name, levelText);
    this.ui.showScreen('hud');

    // Start background crowd murmur sound
    soundManagerInstance.startAmbientNoise();
  }

  awardMatchPoints(points) {
    this.matchPoints += points;
    this.ui.updateScore(this.matchPoints);
  }

  setTimeScale(value) {
    this.timeScale = value;
  }

  endMatch(playerWon) {
    this.isGameOver = true;
    this.timerCountdownActive = false;

    // Check level unlocks
    const previousPoints = this.careerPoints;
    this.careerPoints += this.matchPoints;
    localStorage.setItem('slamforce_career_points', this.careerPoints);

    let levelUnlocked = null;
    if (previousPoints < 5000 && this.careerPoints >= 5000) {
      levelUnlocked = '2';
    } else if (previousPoints < 15000 && this.careerPoints >= 15000) {
      levelUnlocked = '3';
    }

    // Trigger end summary
    this.ui.showResultsScreen(playerWon, this.matchPoints, this.careerPoints, levelUnlocked);

    // Stop background crowd murmur
    soundManagerInstance.stopAmbientNoise();
  }

  updateTimer(deltaTime) {
    if (!this.timerCountdownActive || this.isGameOver) return;

    this.timerAcc += deltaTime;
    if (this.timerAcc >= 1.0) {
      this.timerAcc -= 1.0;
      this.matchTimer--;
      
      const minutes = Math.floor(this.matchTimer / 60);
      const seconds = this.matchTimer % 60;
      this.ui.updateTimer(minutes, seconds);

      if (this.matchTimer <= 0) {
        // Draw match - end match based on health ratio
        this.timerCountdownActive = false;
        const playerWon = this.player.health >= this.opponent.health;
        this.endMatch(playerWon);
      }
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const rawDelta = this.clock.getDelta();
    // Cap delta to prevent massive jumps when tab is inactive
    const cappedDelta = Math.min(0.08, rawDelta);
    
    // Scale delta time for slow motion effects
    const scaledDelta = cappedDelta * this.timeScale;

    // 1. Update wrestlers
    if (this.player) this.player.update(scaledDelta);
    if (this.opponent) this.opponent.update(scaledDelta);

    // 2. Update camera system
    if (this.player && this.opponent) {
      // Camera always moves in standard timescale for visual responsiveness
      this.cameraSystem.update(this.player, this.opponent, cappedDelta);
    }

    // 3. Update combat engine
    if (this.combat) {
      // Combat checks happen in scaled delta time
      this.combat.update(scaledDelta);
    }

    // 4. Update arena camera flashes & vibration
    if (this.arena) {
      this.arena.update(cappedDelta);
    }

    // 5. Update match timer
    this.updateTimer(cappedDelta);

    // 6. Render
    this.renderer.render(this.scene, this.camera);
  }
}
