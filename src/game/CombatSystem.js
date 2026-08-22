import * as THREE from 'three';
import { soundManagerInstance } from './SoundManager.js';

export class CombatSystem {
  constructor(player, opponent, cameraSystem, uiManager, gameManager) {
    this.player = player;
    this.opponent = opponent;
    this.camera = cameraSystem;
    this.ui = uiManager;
    this.game = gameManager;

    // Keys State
    this.keys = {
      a: false,
      d: false,
      j: false,
      k: false,
      l: false,
      i: false,
      space: false
    };

    // Combat ranges
    this.ranges = {
      punch: 1.25,
      kick: 1.5,
      grapple: 1.0,
      minSpacing: 0.85
    };

    // Cooldown timers
    this.playerLastAttackTime = 0;
    
    // AI Loop
    this.aiTimer = 0;
    this.aiDecisionInterval = 0.6; // seconds
    this.aiReactionDelay = 0.3; // seconds for blocking
    this.aiIsTargetingBlock = false;

    // Pinning variables
    this.pinCount = 0;
    this.pinTimer = 0;
    this.refCountingActive = false;
    this.mashProgress = 0;
    this.mashDecay = 15; // amount of progress lost per second
    this.crowdChantTimer = 0;

    this.setupInput();
  }

  setupInput() {
    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      
      // Stop defaults for game controls
      if (['a', 'd', 'j', 'k', 'l', 'i', ' '].includes(key)) {
        e.preventDefault();
      }

      if (key === 'a') this.keys.a = true;
      if (key === 'd') this.keys.d = true;
      if (key === 'j') this.handlePlayerPunch();
      if (key === 'k') this.handlePlayerKick();
      if (key === 'i') this.handlePlayerBlock(true);
      if (key === 'l') this.handlePlayerGrapple();
      if (key === ' ') this.handleSpacePress();
      if (key === 'c') {
        this.cameraSystem.toggleMode();
        const camBtn = document.getElementById('toggle-camera-btn');
        if (camBtn) {
          camBtn.textContent = this.cameraSystem.mode === 'tracking' ? '📷 VIEW: CLASSIC' : '📷 VIEW: BOXER POV';
        }
      }
      
      // Visual keyboard feedback
      this.ui.setKeyActive(e.key, true);
    });

    window.addEventListener('keyup', (e) => {
      const key = e.key.toLowerCase();
      if (key === 'a') this.keys.a = false;
      if (key === 'd') this.keys.d = false;
      if (key === 'i') this.handlePlayerBlock(false);
      if (key === ' ') this.keys.space = false;
      
      // Visual keyboard feedback
      this.ui.setKeyActive(e.key, false);
    });
  }

  // Combat Actions
  handlePlayerPunch() {
    if (this.game.isGameOver || this.refCountingActive) return;
    if (this.player.state !== 'idle' && this.player.state !== 'walking') return;
    
    const now = Date.now();
    if (now - this.playerLastAttackTime < this.player.def.combat.punchCooldown) return;
    this.playerLastAttackTime = now;

    this.player.playPunch(() => {
      this.resolveHit(this.player, this.opponent, 'punch');
    });
  }

  handlePlayerKick() {
    if (this.game.isGameOver || this.refCountingActive) return;
    if (this.player.state !== 'idle' && this.player.state !== 'walking') return;

    const now = Date.now();
    if (now - this.playerLastAttackTime < this.player.def.combat.kickCooldown) return;
    this.playerLastAttackTime = now;

    this.player.playDropkick(() => {
      this.resolveHit(this.player, this.opponent, 'kick');
    });
  }

  handlePlayerBlock(isPressed) {
    if (this.game.isGameOver || this.refCountingActive) return;
    
    this.keys.i = isPressed;
    this.player.playBlock(isPressed);
  }

  handlePlayerGrapple() {
    if (this.game.isGameOver || this.refCountingActive) return;
    if (this.player.state !== 'idle' && this.player.state !== 'walking') return;

    const now = Date.now();
    if (now - this.playerLastAttackTime < this.player.def.combat.grappleCooldown) return;
    this.playerLastAttackTime = now;

    this.player.playGrapple(() => {
      this.resolveGrapple(this.player, this.opponent);
    });
  }

  handleSpacePress() {
    this.keys.space = true;
    
    // 1. If opponent is down and health is 0, initiate pin
    if (this.opponent.state === 'down' && this.opponent.health <= 0 && !this.refCountingActive) {
      const dist = Math.abs(this.player.position.x - this.opponent.position.x);
      if (dist < 1.5) {
        this.startPinSequence(this.player, this.opponent);
      }
    }
    
    // 2. If player is pinned, mash space increases progress
    if (this.refCountingActive && this.opponent.state === 'pinning') {
      this.mashProgress = Math.min(100, this.mashProgress + 12);
      this.ui.updateMashMeter(this.mashProgress);
      
      // Kickout check
      if (this.mashProgress >= 100) {
        this.triggerKickout(this.player, this.opponent);
      }
    }
  }

  // Combat Resolutions
  resolveHit(attacker, defender, attackType) {
    if (defender.state === 'slammed' || defender.state === 'down' || defender.isInvulnerable) return;

    const distance = Math.abs(attacker.position.x - defender.position.x);
    const range = attackType === 'punch' ? this.ranges.punch : this.ranges.kick;

    if (distance <= range) {
      // 1. Check if defender is blocking
      if (defender.state === 'blocking') {
        // Blocked!
        attacker.comboCount = 0;
        this.ui.updateCombo(0);
        
          // Block reaction visual (slight spark)
          this.spawnPointPopup("BLOCKED!", defender.position.clone().add(new THREE.Vector3(0, 1.2, 0)), false);
          soundManagerInstance.playBlock();
          
          // Counter check: if player blocks AI within a small window
          if (attacker === this.opponent && this.keys.i && (Date.now() - this.playerLastAttackTime < 250)) {
            // Trigger Counter!
            this.triggerCounter(defender, attacker);
          } else {
            // standard low block damage
            const blockDmg = Math.round(attacker.def.combat[`${attackType}Damage`] * 0.2);
            defender.takeDamage(blockDmg);
            this.ui.updateHealthBars(this.player.health, this.opponent.health);
          }
        return;
      }

      // 2. Hit Connected!
      const baseDmg = attacker.def.combat[`${attackType}Damage`];
      
      // Multipliers
      attacker.comboCount++;
      const multiplier = Math.min(5, Math.floor(attacker.comboCount / 3) + 1);
      if (attacker.isPlayer) this.ui.updateCombo(attacker.comboCount);

      const finalDmg = baseDmg * (1 + (multiplier - 1) * 0.15);
      const remainingHealth = defender.takeDamage(Math.round(finalDmg));
      this.ui.updateHealthBars(this.player.health, this.opponent.health);

      // Sound play and crowd cheer
      if (attackType === 'punch') {
        soundManagerInstance.playPunch();
        if (this.game.arena) this.game.arena.triggerCheer(0.65);
        soundManagerInstance.playCrowdRoar(0.6);
      } else {
        soundManagerInstance.playKick();
        if (this.game.arena) this.game.arena.triggerCheer(1.1);
        soundManagerInstance.playCrowdRoar(0.95);
      }

      // Screen flash and screen vibration on heavy hit
      if (attackType === 'kick') {
        this.camera.shake(0.18);
        if (defender.isPlayer) this.ui.triggerScreenFlash();
      }

      // Hit reactions
      if (remainingHealth <= 0) {
        defender.playKnockdown();
        // Reset combos
        attacker.comboCount = 0;
        this.ui.updateCombo(0);
      } else {
        if (attackType === 'kick') {
          // heavy hit pushes back and stuns
          defender.velocity.x += attacker.direction * 3.5;
          defender.playHitReaction();
        } else {
          // punch reaction
          defender.playHitReaction();
        }
      }

      // Points popup
      if (attacker.isPlayer) {
        const ptValue = Math.round(baseDmg * 15 * multiplier);
        this.game.awardMatchPoints(ptValue);
        
        const popupText = `${attackType.toUpperCase()} +${ptValue}`;
        const popupPos = defender.position.clone().add(new THREE.Vector3(0, 1.2, 0));
        this.spawnPointPopup(popupText, popupPos, multiplier > 1);
      }
    } else {
      // Whiff attack resets combo
      attacker.comboCount = 0;
      if (attacker.isPlayer) this.ui.updateCombo(0);
    }
  }

  resolveGrapple(attacker, defender) {
    if (defender.state === 'blocking' || defender.state === 'slammed' || defender.state === 'down' || defender.isInvulnerable) {
      if (defender.state === 'blocking') {
        this.spawnPointPopup("GRAPPLE FAIL!", defender.position.clone().add(new THREE.Vector3(0, 1.2, 0)), false);
      }
      return;
    }

    const distance = Math.abs(attacker.position.x - defender.position.x);
    if (distance <= this.ranges.grapple) {
      // Successful grapple! Trigger cinematic special slam
      const moveName = attacker.def.specialMove;
      const midpoint = new THREE.Vector3().addVectors(attacker.position, defender.position).multiplyScalar(0.5);
      
      // Decelerate game timescale for cinematic buildup
      this.game.setTimeScale(0.15);
      
      // Camera goes cinematic
      this.camera.triggerCinematicSlam(midpoint, attacker.direction, () => {
        // Callback on IMPACT:
        // Restore time scale
        this.game.setTimeScale(1.0);
        
        // Damage opponent
        const finalDmg = attacker.def.combat.specialDamage;
        defender.takeDamage(finalDmg);
        this.ui.updateHealthBars(this.player.health, this.opponent.health);
        
        // Flash screen
        this.ui.triggerScreenFlash();
        soundManagerInstance.playSlam();
        if (this.game.arena) this.game.arena.triggerCheer(1.5);
        soundManagerInstance.playCrowdRoar(1.4);
        
        // Award points
        if (attacker.isPlayer) {
          const ptValue = Math.round(finalDmg * 30);
          this.game.awardMatchPoints(ptValue);
          this.spawnPointPopup(`${moveName}! +${ptValue}`, defender.position.clone().add(new THREE.Vector3(0, 1.2, 0)), true);
        }
      });

      // Run visual mesh rotations
      attacker.playSlammer(defender, moveName);
    }
  }

  triggerCounter(player, opponentAI) {
    // Player countered the AI!
    opponentAI.playStunned();
    opponentAI.velocity.x -= opponentAI.direction * 2.0;
    
    // Show COUNTER text
    this.spawnPointPopup("COUNTER STUN! +300", opponentAI.position.clone().add(new THREE.Vector3(0, 1.2, 0)), true);
    this.game.awardMatchPoints(300);
    
    // Sound/shake effects
    soundManagerInstance.playCounter();
    if (this.game.arena) this.game.arena.triggerCheer(1.1);
    soundManagerInstance.playCrowdRoar(0.95);
    this.camera.shake(0.2);
  }

  triggerKickout(def, att) {
    this.refCountingActive = false;
    this.ui.hidePinPrompt();
    this.ui.hideRefCountScreen();
    
    // Apply kickout animation
    def.playKickout();
    // Stand up attacker
    att.playStandUp();
    
    this.spawnPointPopup("KICK OUT!", def.position.clone().add(new THREE.Vector3(0, 1.2, 0)), true);
  }

  // Pinning engine
  startPinSequence(attacker, defender) {
    this.refCountingActive = true;
    this.pinCount = 0;
    this.pinTimer = 0;
    this.mashProgress = 0;
    
    // Transition wrestlers to pin poses
    attacker.playPinningPose(defender);
    defender.playPinnedPose();
    
    this.ui.showRefCountScreen();
    this.ui.updateRefCount(0);

    // If AI is pinning player, show mash meter
    if (defender.isPlayer) {
      this.ui.showPinPrompt("MASH SPACE TO KICK OUT!");
      this.ui.updateMashMeter(0);
    } else {
      // Player pins AI: show prompt warning player to watch the count
      this.ui.showPinPrompt("PINNING AI OPPONENT...");
      this.ui.updateMashMeter(100); // hide the bar, just show text
    }
  }

  updatePinning(deltaTime) {
    if (!this.refCountingActive) return;

    this.pinTimer += deltaTime;
    
    // AI Pinning Player: Decay mash progress over time
    if (this.opponent.state === 'pinning') {
      this.mashProgress = Math.max(0, this.mashProgress - this.mashDecay * deltaTime);
      this.ui.updateMashMeter(this.mashProgress);
    }

    // Every 1.2 seconds, increment ref count
    const refInterval = 1.2;
    if (this.pinTimer >= (this.pinCount + 1) * refInterval) {
      this.pinCount++;
      this.ui.updateRefCount(this.pinCount);
      soundManagerInstance.playCountBeep(this.pinCount);
      this.camera.shake(0.08); // small slam on floor count

      if (this.pinCount >= 3) {
        // Three count connected! Game Over.
        this.refCountingActive = false;
        this.ui.hidePinPrompt();
        this.ui.hideRefCountScreen();
        
        // Dynamic crowd roar on victory bell
        if (this.game.arena) this.game.arena.triggerCheer(1.6);
        soundManagerInstance.playCrowdRoar(1.6);
        
        const playerWon = this.player.state === 'pinning';
        this.game.endMatch(playerWon);
      } else {
        // Between counts, check if AI kicks out (if Player is pinning AI)
        if (this.player.state === 'pinning') {
          const kickoutChance = this.calculateAIKickoutChance();
          if (Math.random() < kickoutChance) {
            this.triggerKickout(this.opponent, this.player);
          }
        }
      }
    }
  }

  calculateAIKickoutChance() {
    // AI chance of kicking out depends on:
    // 1. Difficulty: Easy is easy to pin, Hard kicks out more
    // 2. Referee count: higher counts have lower chances
    const diff = this.game.activeDifficulty;
    
    let baseChance = 0;
    if (diff === 1) baseChance = 0.25; // Easy (seldom kicks out)
    else if (diff === 2) baseChance = 0.55; // Medium
    else baseChance = 0.85; // Hard
    
    // Reduce chance at 2 count
    if (this.pinCount === 2) {
      baseChance *= 0.35;
    }
    
    return baseChance;
  }

  // AI State Machine (Tick based)
  updateAI(deltaTime) {
    if (this.game.isGameOver || this.refCountingActive) return;
    if (this.opponent.state === 'stunned' || this.opponent.state === 'slammed' || this.opponent.state === 'down' || this.opponent.isInvulnerable) return;

    this.aiTimer += deltaTime;
    
    // Handle distance boundary blocking/reaction delays
    const dist = Math.abs(this.opponent.position.x - this.player.position.x);

    // AI Reaction auto-block when player starts punch/kick
    const isPlayerAttacking = this.player.state === 'striking' || this.player.state === 'kicking';
    if (isPlayerAttacking && dist < 1.6 && this.opponent.state !== 'blocking') {
      const blockProb = this.game.activeDifficulty === 1 ? 0.05 : (this.game.activeDifficulty === 2 ? 0.35 : 0.75);
      if (Math.random() < blockProb && !this.aiIsTargetingBlock) {
        this.aiIsTargetingBlock = true;
        setTimeout(() => {
          if (this.opponent.state === 'idle' || this.opponent.state === 'walking') {
            this.opponent.playBlock(true);
          }
        }, 100);
      }
    }

    if (!isPlayerAttacking && this.opponent.state === 'blocking' && this.aiIsTargetingBlock) {
      this.aiIsTargetingBlock = false;
      this.opponent.playBlock(false);
    }

    // Main AI decision loop
    if (this.aiTimer >= this.aiDecisionInterval) {
      this.aiTimer = 0;
      
      const difficulty = this.game.activeDifficulty;
      
      // Determine action
      if (dist > this.ranges.kick) {
        // Move towards player
        this.opponent.state = 'walking';
        this.opponent.velocity.x = this.opponent.direction * 1.8 * this.opponent.def.combat.speedMultiplier;
      } else {
        // Close range choices
        const rand = Math.random();
        
        if (difficulty === 1) {
          // Easy AI
          if (rand < 0.3) {
            this.opponent.playPunch(() => this.resolveHit(this.opponent, this.player, 'punch'));
          } else if (rand < 0.45) {
            this.opponent.playDropkick(() => this.resolveHit(this.opponent, this.player, 'kick'));
          } else {
            // Idle / drift
            this.opponent.state = 'idle';
          }
        } else if (difficulty === 2) {
          // Medium AI
          if (rand < 0.4) {
            this.opponent.playPunch(() => this.resolveHit(this.opponent, this.player, 'punch'));
          } else if (rand < 0.65) {
            this.opponent.playDropkick(() => this.resolveHit(this.opponent, this.player, 'kick'));
          } else if (rand < 0.78) {
            // Try grapple
            this.opponent.playGrapple(() => this.resolveGrapple(this.opponent, this.player));
          } else {
            this.opponent.state = 'idle';
          }
        } else {
          // Hard AI
          if (this.player.state === 'blocking') {
            // If player blocks, instantly try to grapple (break block!)
            if (rand < 0.8) {
              this.opponent.playGrapple(() => this.resolveGrapple(this.opponent, this.player));
            } else {
              this.opponent.playPunch(() => this.resolveHit(this.opponent, this.player, 'punch'));
            }
          } else {
            // Highly aggressive combo attacks
            if (rand < 0.45) {
              this.opponent.playPunch(() => this.resolveHit(this.opponent, this.player, 'punch'));
            } else if (rand < 0.8) {
              this.opponent.playDropkick(() => this.resolveHit(this.opponent, this.player, 'kick'));
            } else {
              this.opponent.playGrapple(() => this.resolveGrapple(this.opponent, this.player));
            }
          }
        }
      }
    }
  }

  // 1D spacing and bounds update
  updateSpacing(deltaTime) {
    if (this.refCountingActive) return;

    // Face each other
    if (this.player.position.x < this.opponent.position.x) {
      this.player.direction = 1;
      this.opponent.direction = -1;
    } else {
      this.player.direction = -1;
      this.opponent.direction = 1;
    }

    const dist = Math.abs(this.player.position.x - this.opponent.position.x);
    if (dist < this.ranges.minSpacing && this.player.state !== 'slamming' && this.opponent.state !== 'slamming' && this.player.state !== 'slammed' && this.opponent.state !== 'slammed') {
      // Push back to prevent overlapping
      const overlap = this.ranges.minSpacing - dist;
      const pushDirection = this.player.position.x < this.opponent.position.x ? -1 : 1;
      
      this.player.position.x += pushDirection * (overlap / 2);
      this.opponent.position.x -= pushDirection * (overlap / 2);
    }
    
    // If AI is down, trigger auto-pin by AI if player is down
    if (this.player.state === 'down' && this.player.health <= 0 && !this.refCountingActive && !this.game.isGameOver) {
      const distToPlayer = Math.abs(this.opponent.position.x - this.player.position.x);
      if (distToPlayer < 1.5 && (this.opponent.state === 'idle' || this.opponent.state === 'walking')) {
        this.startPinSequence(this.opponent, this.player);
      } else if (this.opponent.state === 'idle' || this.opponent.state === 'walking') {
        // AI walks toward downed player to pin
        this.opponent.state = 'walking';
        this.opponent.velocity.x = this.opponent.direction * 1.5;
      }
    }

    // AI standing up timer
    if (this.opponent.state === 'down' && this.opponent.health > 0) {
      if (!this.opponent.standUpTimeout) {
        this.opponent.standUpTimeout = setTimeout(() => {
          if (this.opponent.state === 'down') {
            this.opponent.playStandUp();
          }
          this.opponent.standUpTimeout = null;
        }, 1800); // stand up after 1.8s
      }
    }
    
    if (this.player.state === 'down' && this.player.health > 0) {
      if (!this.player.standUpTimeout) {
        this.player.standUpTimeout = setTimeout(() => {
          if (this.player.state === 'down') {
            this.player.playStandUp();
          }
          this.player.standUpTimeout = null;
        }, 1800);
      }
    }
  }

  update(deltaTime) {
    // 1. Process player movement keyboard controls
    if (!this.game.isGameOver && !this.refCountingActive && this.player.state !== 'stunned' && this.player.state !== 'slammed' && this.player.state !== 'down' && this.player.state !== 'blocking') {
      let moved = false;
      const speed = 2.2 * this.player.def.combat.speedMultiplier;
      
      if (this.keys.a) {
        this.player.velocity.x = -speed;
        this.player.state = 'walking';
        moved = true;
      }
      if (this.keys.d) {
        this.player.velocity.x = speed;
        this.player.state = 'walking';
        moved = true;
      }
      
      if (!moved) {
        this.player.state = 'idle';
      }
    }
    
    // 2. spacing/prevent overlap
    this.updateSpacing(deltaTime);
    
    // 3. AI decisions
    this.updateAI(deltaTime);
    
    // 4. Pinning updates
    this.updatePinning(deltaTime);

    // 5. Periodic crowd chanting
    if (this.game.arena && !this.game.isGameOver && !this.refCountingActive) {
      this.crowdChantTimer += deltaTime;
      if (this.crowdChantTimer >= 9.0) {
        this.crowdChantTimer = 0;
        this.triggerCrowdChant();
      }
    }
  }

  // 3D-to-2D Projected points popups
  spawnPointPopup(text, pos3d, isCombo = false) {
    this.ui.createPointsPopup(text, pos3d, isCombo);
  }

  triggerCrowdChant() {
    const pId = this.player.def.id;
    let chants = ["LET'S GO CHAMP!", "YEAH!", "HIT HIM!", "FIGHT! FIGHT!"];
    if (pId === 'mike_tyson') {
      chants = ["TYSON! TYSON!", "IRON MIKE!", "KNOCK HIM OUT MIKE!"];
    } else if (pId === 'muhammad_ali') {
      chants = ["ALI! ALI!", "THE GREATEST!", "FLOAT LIKE A BUTTERFLY!"];
    } else if (pId === 'rocky_balboa') {
      chants = ["ROCKY! ROCKY!", "GO ROCKY!", "STALLION! STALLION!"];
    }

    const chantText = chants[Math.floor(Math.random() * chants.length)];
    
    // Visual Arena jump cheer
    if (this.game.arena) {
      this.game.arena.triggerCheer(1.1);
    }
    // Audio roar
    soundManagerInstance.playCrowdRoar(0.85);

    // Spawn popup floating from random arena spot above crowd seating sides
    const randomOffset = new THREE.Vector3(
      (Math.random() * 2 - 1) * 3.5,
      2.2 + Math.random() * 0.8,
      (Math.random() * 2 - 1) * 3.5
    );
    this.spawnPointPopup(chantText, randomOffset, true);
  }
}
