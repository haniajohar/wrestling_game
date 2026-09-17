import * as THREE from 'three';
import { gsap } from 'gsap';

export class CameraSystem {
  constructor(camera) {
    this.camera = camera;
    
    // Default Camera offsets
    this.targetLookAt = new THREE.Vector3(0, 1.35, 0);
    this.currentLookAt = new THREE.Vector3(0, 1.35, 0);
    
    // States: 'tracking', 'cinematic'
    this.mode = 'tracking';
    
    // Camera shake
    this.shakeIntensity = 0;
    this.shakeOffset = new THREE.Vector3(0, 0, 0);
  }

  shake(intensity = 0.25) {
    this.shakeIntensity = intensity;
  }

  triggerCinematicSlam(midpoint, attackerDir, callbackOnImpact) {
    this.mode = 'cinematic';
    
    // Disable standard tracking, perform cinematic zoom sequence
    const tl = gsap.timeline({
      onComplete: () => {
        // Return back to standard tracking mode slowly
        gsap.to(this.camera.position, {
          duration: 0.8,
          ease: "power2.out",
          onComplete: () => {
            this.mode = 'tracking';
          }
        });
      }
    });

    // 1. Zoom in close & low-angle
    // Position camera dynamically in front of the action
    const zoomX = midpoint.x + attackerDir * 2.2;
    const zoomY = 0.6; // low angle looking up
    const zoomZ = 2.4; // very close

    tl.to(this.camera.position, {
      x: zoomX,
      y: zoomY,
      z: zoomZ,
      duration: 0.35,
      ease: "power2.out"
    }, 0);

    tl.to(this.targetLookAt, {
      x: midpoint.x,
      y: 1.1, // looking slightly up
      z: midpoint.y || 0,
      duration: 0.35,
      ease: "power2.out"
    }, 0);

    // 2. Hold momentarily and let slam connect
    tl.to(this.camera.position, {
      x: zoomX - attackerDir * 0.3, // slow drift
      duration: 0.45
    }, 0.35);

    // 3. Impact!
    tl.call(() => {
      if (callbackOnImpact) callbackOnImpact();
      // Heavy camera shake
      this.shake(0.35);
    }, null, 0.7);

    // 4. Reset target lookAt
    tl.to(this.targetLookAt, {
      x: midpoint.x,
      y: 1.35,
      z: 0,
      duration: 0.4
    }, 0.7);
  }

  toggleMode() {
    if (this.mode === 'tracking') {
      this.mode = 'boxerpov';
    } else if (this.mode === 'boxerpov') {
      this.mode = 'tracking';
    }
  }

  update(player, opponent, deltaTime) {
    // 1. Calculate base targets if in normal tracking mode
    if (this.mode === 'tracking') {
      const p1 = player.position;
      const p2 = opponent.position;
      
      const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
      
      // Calculate distance between players
      const distance = Math.abs(p1.x - p2.x);
      
      // Dynamic camera offsets: broadcast elevated ringside view
      const targetZ = Math.max(4.8, Math.min(8.0, distance * 0.72 + 3.2));
      const targetY = 1.68 + targetZ * 0.05; // clear broadcast elevation looking over front ropes
      const targetX = mid.x;

      // Lerp camera position
      this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, targetX, 0.08);
      this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, targetY, 0.08);
      this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, targetZ, 0.08);
      
      // Lerp lookAt target at fighter chest level
      this.targetLookAt.set(mid.x, 1.30, 0);
    } else if (this.mode === 'boxerpov') {
      const p = player.position;
      const o = opponent.position;
      const side = player.direction;
      
      // Position camera over the shoulder of the player, shifted towards the screen (global +Z)
      const targetX = p.x - side * 1.5;
      const targetY = 2.05;
      const targetZ = 1.55;

      this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, targetX, 0.12);
      this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, targetY, 0.12);
      this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, targetZ, 0.12);
      
      // Focus lookAt directly on the opponent's face
      this.targetLookAt.set(o.x, 1.85, 0);
    }
    
    // 2. Smoothly update lookAt orientation
    this.currentLookAt.lerp(this.targetLookAt, 0.1);
    
    // 3. Process Camera Shake
    if (this.shakeIntensity > 0.01) {
      // Bouncing offset
      this.shakeOffset.set(
        (Math.random() - 0.5) * this.shakeIntensity,
        (Math.random() - 0.5) * this.shakeIntensity,
        (Math.random() - 0.5) * this.shakeIntensity
      );
      // Exponential decay
      this.shakeIntensity *= 0.88;
    } else {
      this.shakeOffset.set(0, 0, 0);
      this.shakeIntensity = 0;
    }
    
    // Apply temporary shake offset to position
    this.camera.position.add(this.shakeOffset);
    this.camera.lookAt(this.currentLookAt);
    // Subtract shake offset so it doesn't drift permanently
    this.camera.position.sub(this.shakeOffset);
  }
}
