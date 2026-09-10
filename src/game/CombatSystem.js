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
    
    // Interactive Focus Mode & Trainer speech state flags
    this.focusModeActive = false;
    this.lowHealthWarned = false;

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
          camBtn.textContent = this.cameraSystem.mode === 'tracking' ? '📷 VIEW: CLASSIC' : '📷 VIEW: WRESTLER POV';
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
          
          // Trainer feedback on blocking
          if (defender.isPlayer && Math.random() < 0.25) {
            this.ui.showTrainerSpeech("Great defense! Catch him on the counter!", "👴");
          }
        }
        return;
      }

      // 2. Hit Connected!
      const baseDmg = attacker.def.combat[`${attackType}Damage`];
      
      // Multipliers
      attacker.comboCount++;
      const multiplier = Math.min(5, Math.floor(attacker.comboCount / 3) + 1);
      if (attacker.isPlayer) this.ui.updateCombo(attacker.comboCount);

      let finalDmg = baseDmg * (1 + (multiplier - 1) * 0.15);
      if (attacker === this.opponent) {
        const diff = this.game.activeDifficulty;
        const diffDmgMult = diff === 3 ? 1.6 : (diff === 2 ? 1.25 : 1.0);
        finalDmg *= diffDmgMult;
      }
      
      // Focus Mode damage multiplier (1.8x damage!)
      if (attacker.isPlayer && this.focusModeActive) {
        finalDmg *= 1.8;
      }
      
      const remainingHealth = defender.takeDamage(Math.round(finalDmg));
      this.ui.updateHealthBars(this.player.health, this.opponent.health);

      // Low health coach warning
      if (defender.isPlayer) {
        const healthPercent = defender.health;
        if (healthPercent < 35 && !this.lowHealthWarned) {
          this.lowHealthWarned = true;
          this.ui.showTrainerSpeech("You're taking a beating, kid! Keep your Block (I) up!", "👴");
        }
      }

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
        let ptValue = Math.round(baseDmg * 15 * multiplier);
        if (this.focusModeActive) ptValue *= 2;
        this.game.awardMatchPoints(ptValue);
        
        let popupText = `${attackType.toUpperCase()} +${ptValue}`;
        if (this.focusModeActive) popupText = `🔥 FOCUS ${attackType.toUpperCase()} +${ptValue}`;
        
        const popupPos = defender.position.clone().add(new THREE.Vector3(0, 1.2, 0));
        this.spawnPointPopup(popupText, popupPos, multiplier > 1 || this.focusModeActive);

        // Announcer combo milestones
        if (attacker.comboCount === 3) {
          this.ui.showTrainerSpeech("WHAT AN ONSLAUGHT! THE CROWD IS ON THEIR FEET!", "🎙️");
        } else if (attacker.comboCount === 6) {
          this.triggerFocusMode();
        }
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
        let finalDmg = attacker.def.combat.specialDamage;
        if (attacker === this.opponent) {
          const diff = this.game.activeDifficulty;
          const diffDmgMult = diff === 3 ? 1.65 : (diff === 2 ? 1.3 : 1.0);
          finalDmg *= diffDmgMult;
        }
        defender.takeDamage(Math.round(finalDmg));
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
    
    // Ringside commentary
    this.ui.showTrainerSpeech("REVERSAL! WHAT A COUNTER-SLAM OPPORTUNITY!", "🎙️");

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

    if (def.isPlayer) {
      this.ui.showTrainerSpeech("HE KICKED OUT AT TWO AND A HALF! UNBELIEVABLE HEART!", "🎙️");
    } else {
      this.ui.showTrainerSpeech("THE CONTENDER KICKS OUT! THE MATCH CONTINUES!", "🎙️");
    }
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
      this.ui.showTrainerSpeech("HE'S HOOKING THE LEG! MASH SPACEBAR QUICK!", "🎙️");
    } else {
      // Player pins AI: show prompt warning player to watch the count
      this.ui.showPinPrompt("PINNING CONTENDER...");
      this.ui.updateMashMeter(100); // hide the bar, just show text
      this.ui.showTrainerSpeech("ONE! TWO! HOLD HIM DOWN FOR THE THREE COUNT!", "🎙️");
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
    const difficulty = this.game.activeDifficulty;

    // 1. AI Reaction auto-block when player starts punch/kick
    const isPlayerAttacking = this.player.state === 'striking' || this.player.state === 'kicking';
    if (isPlayerAttacking && dist < 1.65 && this.opponent.state !== 'blocking') {
      const blockProb = difficulty === 1 ? 0.08 : (difficulty === 2 ? 0.45 : 0.85);
      if (Math.random() < blockProb && !this.aiIsTargetingBlock) {
        this.aiIsTargetingBlock = true;
        
        // Human reaction delay (100ms - 250ms depending on level)
        const delay = difficulty === 3 ? 100 : (difficulty === 2 ? 160 : 250);
        setTimeout(() => {
          if (this.opponent.state === 'idle' || this.opponent.state === 'walking') {
            this.opponent.playBlock(true);
            
            // Slip or step back while blocking
            if (difficulty >= 2 && Math.random() < 0.6) {
              this.opponent.state = 'walking';
              this.opponent.velocity.x = -this.opponent.direction * 1.6;
            }
          }
        }, delay);
      }
    }

    if (!isPlayerAttacking && this.opponent.state === 'blocking' && this.aiIsTargetingBlock) {
      this.aiIsTargetingBlock = false;
      this.opponent.playBlock(false);
    }

    // 2. Main Boxer AI decision loop (Faster decisions for harder levels)
    const interval = difficulty === 3 ? 0.45 : (difficulty === 2 ? 0.6 : 0.8);
    if (this.aiTimer >= interval) {
      this.aiTimer = 0;
      
      const rand = Math.random();
      
      // A. Out of strike range: move tactically
      if (dist > this.ranges.kick) {
        if (difficulty >= 2 && rand < 0.25) {
          // Circle/Drift back and forth (bob and weave idle)
          this.opponent.state = 'idle';
        } else {
          // Walk forward to close distance
          this.opponent.state = 'walking';
          this.opponent.velocity.x = this.opponent.direction * 1.8 * this.opponent.def.combat.speedMultiplier;
        }
      } 
      // B. Inside strike range: Boxer attack/defense choices
      else {
        // Harder AI reacts to player blocks
        if (difficulty === 3 && this.player.state === 'blocking') {
          if (rand < 0.8) {
            // Grapple to break guard!
            this.opponent.playGrapple(() => this.resolveGrapple(this.opponent, this.player));
          } else {
            // Tactical step-back
            this.opponent.state = 'walking';
            this.opponent.velocity.x = -this.opponent.direction * 1.8;
          }
          return;
        }

        // Standard strike selection
        if (difficulty === 1) {
          // Easy: slow punches, random walks
          if (rand < 0.35) {
            this.opponent.playPunch(() => this.resolveHit(this.opponent, this.player, 'punch'));
          } else if (rand < 0.5) {
            this.opponent.playDropkick(() => this.resolveHit(this.opponent, this.player, 'kick'));
          } else {
            this.opponent.state = 'idle';
          }
        } else if (difficulty === 2) {
          // Medium: Tactical jabs, crosses, blocks, and step-backs
          if (rand < 0.38) {
            // Fast jab
            this.opponent.playPunch(() => this.resolveHit(this.opponent, this.player, 'punch'));
          } else if (rand < 0.62) {
            // Heavy cross/kick
            this.opponent.playDropkick(() => this.resolveHit(this.opponent, this.player, 'kick'));
          } else if (rand < 0.72) {
            // Grapple uppercut slam
            this.opponent.playGrapple(() => this.resolveGrapple(this.opponent, this.player));
          } else if (rand < 0.88) {
            // Step back defensively to bait player
            this.opponent.state = 'walking';
            this.opponent.velocity.x = -this.opponent.direction * 1.8;
          } else {
            this.opponent.state = 'idle';
          }
        } else {
          // Hard: Hyper-realistic aggressive combinations and counter-punching
          if (rand < 0.42) {
            // Snapping jab combo
            this.opponent.playPunch(() => {
              this.resolveHit(this.opponent, this.player, 'punch');
              // Immediate double-jab follow up (55% chance)
              if (Math.random() < 0.55 && this.opponent.state !== 'stunned') {
                setTimeout(() => {
                  if (this.opponent.state === 'idle' || this.opponent.state === 'walking') {
                    this.opponent.playPunch(() => this.resolveHit(this.opponent, this.player, 'punch'));
                  }
                }, 200);
              }
            });
          } else if (rand < 0.75) {
            // Heavy cross strike
            this.opponent.playDropkick(() => this.resolveHit(this.opponent, this.player, 'kick'));
          } else if (rand < 0.9) {
            // Grapple
            this.opponent.playGrapple(() => this.resolveGrapple(this.opponent, this.player));
          } else {
            // Counter-punch bait: step-back, block
            this.opponent.state = 'walking';
            this.opponent.velocity.x = -this.opponent.direction * 2.0;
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
    let chants = ["LET'S GO CHAMP!", "THIS IS AWESOME!", "HOLY SMOKES!", "FIGHT FOREVER!"];
    if (pId === 'muhammad_ali') {
      chants = ["ALI! ALI!", "FLOAT LIKE A BUTTERFLY!", "THE GREATEST!", "RUMBLE IN THE JUNGLE!"];
    } else if (pId === 'rocky_balboa') {
      chants = ["ROCKY! ROCKY!", "GO THE DISTANCE!", "ITALIAN STALLION!", "NO PAIN! NO PAIN!"];
    } else if (pId === 'mike_tyson') {
      chants = ["TYSON! TYSON!", "IRON MIKE!", "KNOCKOUT!", "BADDEST MAN ON THE PLANET!"];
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

  triggerFocusMode() {
    this.focusModeActive = true;
    this.ui.setFocusVignette(true);
    
    // Announcer speech shoutout!
    this.ui.showTrainerSpeech("🔥 SIGNATURE ADRENALINE SURGE! HIT THE FINISHER!", "🎙️");
    
    // Make player's gloves glow cyan!
    this.player.setGloveGlow(true);

    // Slow down timescale (bullet-time focus!)
    this.game.setTimeScale(0.45);
    
    // Play counter charging hum sound
    soundManagerInstance.playCounter();
    if (this.game.arena) this.game.arena.triggerCheer(1.4);
    soundManagerInstance.playCrowdRoar(1.3);
    
    // End Focus Mode after 2.0 seconds
    setTimeout(() => {
      this.focusModeActive = false;
      this.ui.setFocusVignette(false);
      this.player.setGloveGlow(false);
      
      // Restore timescale if not currently in a cinematic slam
      if (this.player.state !== 'slamming' && this.opponent.state !== 'slamming') {
        this.game.setTimeScale(1.0);
      }
    }, 2000);
  }
}
