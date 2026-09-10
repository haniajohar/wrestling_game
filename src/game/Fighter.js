import * as THREE from 'three';
import { gsap } from 'gsap';

export class Fighter {
  constructor(scene, wrestlerDef, isPlayer, startX = 0) {
    this.scene = scene;
    this.def = wrestlerDef;
    this.isPlayer = isPlayer;
    
    // Position and Physics
    this.position = new THREE.Vector3(startX, 0, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.direction = isPlayer ? 1 : -1; // 1 = player facing right, -1 = AI facing left
    
    // Combat Stats
    this.maxHealth = 100;
    this.health = 100;
    this.comboCount = 0;
    this.comboTimer = null;
    
    // State machine
    this.state = 'idle'; // idle, walking, striking, kicking, blocking, grappling, slamming, slammed, down, pinning, pinned, stunned
    this.isInvulnerable = false;
    
    // Timers
    this.cooldowns = {
      punch: 0,
      kick: 0,
      grapple: 0
    };
    
    this.modelGroup = new THREE.Group();
    this.fighterGroup = new THREE.Group();
    this.modelGroup.add(this.fighterGroup);
    
    this.createModel();
    this.scene.add(this.modelGroup);
  }

  createModel() {
    const visuals = this.def.visuals;
    const textureLoader = new THREE.TextureLoader();

    // 1. Load Photorealistic Full-Body Boxer Texture
    const fullbodyTex = textureLoader.load(visuals.fullbodyPath || '/tyson_fighter.png');
    fullbodyTex.colorSpace = THREE.SRGBColorSpace;
    fullbodyTex.generateMipmaps = true;
    fullbodyTex.minFilter = THREE.LinearMipmapLinearFilter;
    fullbodyTex.magFilter = THREE.LinearFilter;

    // Dimensions: Height 2.85m, Width 1.62m life-scale boxer
    const hScale = visuals.heightScale || 1.0;
    const wScale = visuals.widthScale || 1.0;
    const planeGeo = new THREE.PlaneGeometry(1.62 * wScale, 2.85 * hScale);

    this.fighterMat = new THREE.MeshStandardMaterial({
      map: fullbodyTex,
      transparent: true,
      alphaTest: 0.02,
      roughness: 0.35,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });

    this.fighterMesh = new THREE.Mesh(planeGeo, this.fighterMat);
    this.fighterMesh.position.y = (2.85 * hScale) / 2 - 0.22; // Offset image padding so boxing boot soles rest directly on canvas floor
    this.fighterMesh.castShadow = true;
    this.fighterMesh.receiveShadow = false;
    this.fighterGroup.add(this.fighterMesh);

    // 2. Realistic Dynamic Ring Floor Drop Shadow
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d');
    const grad = sctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.7)');
    grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.4)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 128, 128);

    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(1.5 * wScale, 0.85);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.75,
      depthWrite: false
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.position.y = 0.02; // just above ring mat
    this.modelGroup.add(this.shadowMesh);

    // 3. Defensive Guard Shield Mesh (used during blocking)
    const shieldGeo = new THREE.RingGeometry(0.7, 0.95, 32);
    const shieldMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(visuals.emissiveAccent || '#38bdf8'),
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide
    });
    this.shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    this.shieldMesh.position.set(0, 1.5, 0.15);
    this.shieldMesh.visible = false;
    this.fighterGroup.add(this.shieldMesh);

    // 4. Set Initial Orientation
    // The fighters face each other while angled toward the camera so their front faces & muscular torsos are highlighted
    this.alignFighterOrientation();
  }

  alignFighterOrientation() {
    // Direction: 1 = facing right, -1 = facing left
    if (this.direction === 1) {
      this.fighterGroup.scale.x = 1;
      // Slight inward angle facing ring center / camera
      this.fighterGroup.rotation.y = -0.15;
    } else {
      // Opponent faces left toward player
      this.fighterGroup.scale.x = -1;
      this.fighterGroup.rotation.y = 0.15;
    }
  }

  setGloveGlow(active) {
    if (!this.fighterMat) return;
    if (active) {
      this.fighterMat.emissive = new THREE.Color('#00f0ff');
      this.fighterMat.emissiveIntensity = 0.8;
    } else {
      this.fighterMat.emissive = new THREE.Color('#000000');
      this.fighterMat.emissiveIntensity = 0;
    }
  }

  resetJoints() {
    // Reset fighter group transforms
    this.alignFighterOrientation();
    gsap.to(this.fighterGroup.position, { x: 0, y: 0, z: 0, duration: 0.15 });
    gsap.to(this.fighterGroup.rotation, { z: 0, x: 0, duration: 0.15 });
    gsap.to(this.fighterMesh.scale, { x: 1, y: 1, duration: 0.15 });
  }

  update(deltaTime, boundsX = 6.2) {
    // Position model
    this.modelGroup.position.copy(this.position);

    // Tick cooldowns
    for (let key in this.cooldowns) {
      if (this.cooldowns[key] > 0) {
        this.cooldowns[key] -= deltaTime * 1000;
      }
    }

    // Limit bounds inside the ring ropes
    if (this.position.x > boundsX) this.position.x = boundsX;
    if (this.position.x < -boundsX) this.position.x = -boundsX;

    // Apply basic physics (gravity/jump recovery)
    if (this.velocity.y !== 0 || this.position.y > 0) {
      this.velocity.y -= 14.0 * deltaTime;
      this.position.y += this.velocity.y * deltaTime;
      if (this.position.y <= 0) {
        this.position.y = 0;
        this.velocity.y = 0;
      }
    }

    this.position.x += this.velocity.x * deltaTime;
    // Friction
    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, 0, 0.18);

    // Procedural Boxing Bob & Weave / Stalking Footwork
    const speed = this.def.combat.speedMultiplier;
    const now = Date.now();

    if (this.state === 'idle') {
      const time = now * 0.005 * speed;
      // Boxer footwork bounce & breathing
      const bobY = Math.abs(Math.sin(time * 2.2)) * 0.05;
      const swayZ = Math.sin(time * 1.5) * 0.025;
      this.fighterGroup.position.y = bobY;
      this.fighterGroup.position.x = Math.cos(time) * 0.02;
      this.fighterGroup.rotation.z = swayZ;

      // Shadow squashes with footwork bounce
      if (this.shadowMesh) {
        this.shadowMesh.scale.set(1 + bobY * 2, 1 + bobY, 1);
      }
    } else if (this.state === 'walking') {
      const time = now * 0.012 * speed;
      // Fast stalking boxer shuffle
      const bobY = Math.abs(Math.sin(time * 2.5)) * 0.08;
      const leanZ = -this.direction * 0.06;
      this.fighterGroup.position.y = bobY;
      this.fighterGroup.position.x = Math.sin(time) * 0.04;
      this.fighterGroup.rotation.z = leanZ;

      if (this.shadowMesh) {
        this.shadowMesh.scale.set(1.1, 0.9, 1);
      }
    }
  }

  // 1. Fast Jab / Straight Punch (J key)
  playPunch(onContact) {
    if (this.state !== 'idle' && this.state !== 'walking') return;
    this.state = 'striking';

    const side = this.direction;
    const t = 0.12 / this.def.combat.speedMultiplier;

    const tl = gsap.timeline({
      onComplete: () => {
        this.state = 'idle';
        this.resetJoints();
      }
    });

    // Explosive forward jab step
    tl.to(this.fighterGroup.position, { 
      x: side * 0.38, 
      y: 0.06, 
      duration: t, 
      ease: "power2.out" 
    }, 0);

    // Torso punch tilt & extension
    tl.to(this.fighterGroup.rotation, { 
      z: -side * 0.08, 
      y: (side === 1 ? -0.28 : 0.28), 
      duration: t 
    }, 0);

    // Impact punch callback
    tl.call(() => {
      if (onContact) onContact();
    }, null, t * 0.7);

    // Spring back to peek-a-boo boxing stance
    tl.to(this.fighterGroup.position, { 
      x: 0, 
      y: 0, 
      duration: t * 1.2, 
      ease: "power2.inOut" 
    }, t);
    tl.to(this.fighterGroup.rotation, { 
      z: 0, 
      y: (side === 1 ? -0.15 : 0.15), 
      duration: t * 1.2 
    }, t);
  }

  // 2. Heavy Power Cross / Hook (K key)
  playDropkick(onContact) {
    if (this.state !== 'idle' && this.state !== 'walking') return;
    this.state = 'kicking'; // Treated as heavy strike

    const side = this.direction;
    const t = 0.18 / this.def.combat.speedMultiplier;

    const tl = gsap.timeline({
      onComplete: () => {
        this.state = 'idle';
        this.resetJoints();
      }
    });

    // Phase 1: Heavy windup torque
    tl.to(this.fighterGroup.position, { 
      x: -side * 0.18, 
      y: -0.04, 
      duration: t * 0.6, 
      ease: "power1.in" 
    }, 0);
    tl.to(this.fighterGroup.rotation, { 
      z: side * 0.1, 
      duration: t * 0.6 
    }, 0);

    // Phase 2: Massive forward explosive hook / overhand blow!
    tl.to(this.fighterGroup.position, { 
      x: side * 0.65, 
      y: 0.12, 
      duration: t, 
      ease: "power3.out" 
    }, t * 0.6);
    tl.to(this.fighterGroup.rotation, { 
      z: -side * 0.16, 
      y: (side === 1 ? -0.35 : 0.35), 
      duration: t 
    }, t * 0.6);

    // Call impact at apex of hook
    tl.call(() => {
      if (onContact) onContact();
    }, null, t * 1.2);

    // Phase 3: Smooth recovery
    tl.to(this.fighterGroup.position, { 
      x: 0, 
      y: 0, 
      duration: t * 1.4, 
      ease: "power2.out" 
    }, t * 1.6);
    tl.to(this.fighterGroup.rotation, { 
      z: 0, 
      y: (side === 1 ? -0.15 : 0.15), 
      duration: t * 1.4 
    }, t * 1.6);
  }

  // 3. Defensive Guard Block (I key)
  playBlock(active) {
    if (active) {
      if (this.state !== 'idle' && this.state !== 'walking') return;
      this.state = 'blocking';

      // Pull into tight peek-a-boo crouch defense
      const side = this.direction;
      gsap.to(this.fighterGroup.position, { 
        x: -side * 0.12, 
        y: -0.14, 
        duration: 0.12 
      });
      gsap.to(this.fighterGroup.rotation, { 
        z: side * 0.08, 
        y: (side === 1 ? -0.05 : 0.05), 
        duration: 0.12 
      });

      // Show defensive energy barrier
      if (this.shieldMesh) {
        this.shieldMesh.visible = true;
        gsap.to(this.shieldMesh.material, { opacity: 0.7, duration: 0.15 });
        gsap.to(this.shieldMesh.scale, { x: 1.1, y: 1.1, duration: 0.15 });
      }
    } else {
      if (this.state !== 'blocking') return;
      this.state = 'idle';
      this.resetJoints();

      if (this.shieldMesh) {
        gsap.to(this.shieldMesh.material, { 
          opacity: 0, 
          duration: 0.12, 
          onComplete: () => { this.shieldMesh.visible = false; } 
        });
      }
    }
  }

  // 4. Clinch & Grapple Initiation (L key)
  playGrapple(onGrappleLanded) {
    if (this.state !== 'idle' && this.state !== 'walking') return;
    this.state = 'grappling';

    const side = this.direction;
    const t = 0.18;

    const tl = gsap.timeline({
      onComplete: () => {
        if (this.state === 'grappling') {
          this.state = 'idle';
          this.resetJoints();
        }
      }
    });

    // Step forward into clinch range
    tl.to(this.fighterGroup.position, { 
      x: side * 0.45, 
      y: 0.05, 
      duration: t, 
      ease: "power2.out" 
    }, 0);
    tl.to(this.fighterGroup.rotation, { 
      z: -side * 0.06, 
      duration: t 
    }, 0);

    tl.call(() => {
      if (onGrappleLanded) onGrappleLanded();
    }, null, t * 0.85);
  }

  // 5. Signature Knockout Slam / Finisher Combination (Landed Grapple)
  playSlammer(targetFighter, moveName, onImpact) {
    this.state = 'slamming';
    targetFighter.state = 'slammed';

    this.isInvulnerable = true;
    targetFighter.isInvulnerable = true;

    const side = this.direction;
    const midX = (this.position.x + targetFighter.position.x) / 2;

    const slamTl = gsap.timeline({
      onComplete: () => {
        this.state = 'idle';
        this.isInvulnerable = false;
        targetFighter.isInvulnerable = false;
        this.resetJoints();
        targetFighter.playKnockdown();
      }
    });

    // 1. Lock in close range
    slamTl.to(this.position, { x: midX - side * 0.45, duration: 0.15 }, 0);
    slamTl.to(targetFighter.position, { x: midX + side * 0.45, y: 0, duration: 0.15 }, 0);

    // 2. Multi-strike windup & uppercut barrage
    slamTl.to(this.fighterGroup.position, { x: side * 0.35, y: 0.15, duration: 0.18 }, 0.15);
    slamTl.to(targetFighter.fighterGroup.rotation, { z: side * 0.25, duration: 0.18 }, 0.15);

    // 3. Devastating signature knockout blow (Lift and smash to mat!)
    slamTl.to(this.fighterGroup.position, { x: side * 0.6, y: 0.25, duration: 0.25, ease: "power2.out" }, 0.35);
    
    // Opponent flies back and flips horizontally onto the canvas!
    slamTl.to(targetFighter.position, { 
      x: this.position.x + side * 2.2, 
      y: 1.4, 
      duration: 0.35, 
      ease: "power2.out" 
    }, 0.35);
    slamTl.to(targetFighter.fighterGroup.rotation, { 
      z: -side * Math.PI * 0.6, 
      duration: 0.35 
    }, 0.35);

    // Opponent crashes violently onto the ring floor
    slamTl.to(targetFighter.position, { 
      y: 0.1, 
      duration: 0.22, 
      ease: "power3.in" 
    }, 0.7);

    // Impact callback
    slamTl.call(() => {
      if (onImpact) onImpact();
    }, null, 0.92);

    // Attacker resets back
    slamTl.to(this.fighterGroup.position, { x: 0, y: 0, duration: 0.3 }, 0.95);
  }

  // 6. Hit Reaction (Taking Damage)
  playHitReaction() {
    if (this.state === 'blocking' || this.state === 'slamming' || this.state === 'slammed' || 
        this.state === 'down' || this.state === 'pinning' || this.state === 'pinned') return;
    
    this.state = 'stunned';
    const side = this.direction;
    const snapT = 0.08;
    const recoveryT = 0.22;

    const tl = gsap.timeline({
      onComplete: () => {
        if (this.state === 'stunned') {
          this.state = 'idle';
          this.resetJoints();
        }
      }
    });

    // Flash boxer red on impact
    if (this.fighterMat) {
      this.fighterMat.color.set('#ff6666');
      tl.call(() => {
        if (this.fighterMat) this.fighterMat.color.set('#ffffff');
      }, null, snapT * 1.5);
    }

    // Flinch backwards and torso snaps
    tl.to(this.position, { 
      x: this.position.x - side * 0.28, 
      duration: snapT + recoveryT 
    }, 0);
    tl.to(this.fighterGroup.rotation, { 
      z: side * 0.2, 
      x: -0.1, 
      duration: snapT 
    }, 0);
    tl.to(this.fighterGroup.position, { 
      y: 0.08, 
      duration: snapT 
    }, 0);

    // Recover back to upright stance
    tl.to(this.fighterGroup.rotation, { 
      z: 0, 
      x: 0, 
      duration: recoveryT, 
      ease: "power2.out" 
    }, snapT);
    tl.to(this.fighterGroup.position, { 
      y: 0, 
      duration: recoveryT, 
      ease: "power2.out" 
    }, snapT);
  }

  // 7. Knockdown (Collapsing to Ring Mat)
  playKnockdown() {
    this.state = 'down';
    const side = this.direction;
    const fallT = 0.35;

    const tl = gsap.timeline();

    // Collapse flat onto the canvas mat
    tl.to(this.position, { y: 0, duration: fallT }, 0);
    tl.to(this.fighterGroup.position, { y: 0.2, x: -side * 0.3, duration: fallT }, 0);
    
    // Rotate 90 degrees flat on back/side
    tl.to(this.fighterGroup.rotation, { 
      z: -side * (Math.PI / 2), 
      x: 0.3, 
      duration: fallT, 
      ease: "bounce.out" 
    }, 0);

    // Flatten shadow
    if (this.shadowMesh) {
      tl.to(this.shadowMesh.scale, { x: 1.8, y: 0.6, duration: fallT }, 0);
    }
  }

  // 8. Stunned / Dazed Wobble
  playStunned() {
    this.state = 'stunned';
    const side = this.direction;

    const tl = gsap.timeline({
      onComplete: () => {
        if (this.state === 'stunned') {
          this.state = 'idle';
          this.resetJoints();
        }
      }
    });

    // Wobble back and forth
    tl.to(this.fighterGroup.rotation, { z: side * 0.18, duration: 0.12 }, 0);
    tl.to(this.fighterGroup.rotation, { z: -side * 0.18, duration: 0.24, repeat: 3, yoyo: true }, 0.12);
  }

  // 9. Standing Back Up
  playStandUp() {
    this.state = 'stunned'; // Brief vulnerability while rising
    const standT = 0.55;

    const tl = gsap.timeline({
      onComplete: () => {
        this.state = 'idle';
        this.resetJoints();
      }
    });

    // Rise upright
    tl.to(this.fighterGroup.rotation, { z: 0, x: 0, duration: standT, ease: "power2.out" }, 0);
    tl.to(this.fighterGroup.position, { x: 0, y: 0, duration: standT, ease: "power2.out" }, 0);
    tl.to(this.position, { y: 0, duration: standT }, 0);

    if (this.shadowMesh) {
      tl.to(this.shadowMesh.scale, { x: 1, y: 1, duration: standT }, 0);
    }
  }

  // 10. Referee Pinning Pose (Towering over fallen opponent)
  playPinningPose(targetFighter) {
    this.state = 'pinning';
    const side = this.direction;

    // Move close right beside the fallen boxer
    gsap.to(this.position, {
      x: targetFighter.position.x - side * 0.55,
      y: 0,
      duration: 0.25
    });

    // Dominant crouch over opponent
    gsap.to(this.fighterGroup.position, { y: -0.3, x: side * 0.2, duration: 0.25 });
    gsap.to(this.fighterGroup.rotation, { z: -side * 0.15, duration: 0.25 });
  }

  // 11. Pinned Pose (Laying flat on the mat)
  playPinnedPose() {
    this.state = 'pinned';
  }

  // 12. Kickout from Pin
  playKickout() {
    this.state = 'down';
    const kickoutT = 0.18;

    const tl = gsap.timeline({
      onComplete: () => {
        this.playStandUp();
      }
    });

    // Sudden explosive pop off the canvas
    tl.to(this.fighterGroup.position, { y: 0.6, duration: kickoutT, ease: "power2.out" }, 0);
    tl.to(this.fighterGroup.position, { y: 0.2, duration: 0.15 }, kickoutT);
  }

  takeDamage(amount) {
    this.health = Math.max(0, this.health - amount);
    return this.health;
  }
}
