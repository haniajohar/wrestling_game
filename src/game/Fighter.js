import * as THREE from 'three';
import { gsap } from 'gsap';

function loadTransparentTexture(path) {
  const texture = new THREE.Texture();
  const loader = new THREE.ImageLoader();
  loader.load(path, (image) => {
    const canvas = document.createElement('canvas');
    const width = image.width;
    const height = image.height;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;
    
    const visited = new Uint8Array(width * height);
    const queue = [];
    const threshold = 45; // threshold for dark background pixels
    
    // Add 4 corners as seeds
    const seeds = [
      [0, 0],
      [width - 1, 0],
      [0, height - 1],
      [width - 1, height - 1]
    ];
    
    seeds.forEach(([sx, sy]) => {
      const idx = sy * width + sx;
      if (!visited[idx]) {
        visited[idx] = 1;
        queue.push(sx, sy);
      }
    });
    
    while (queue.length > 0) {
      const cy = queue.pop();
      const cx = queue.pop();
      
      const idx = cy * width + cx;
      const dataIdx = idx * 4;
      
      data[dataIdx + 3] = 0; // set transparent
      
      const neighbors = [
        [cx + 1, cy],
        [cx - 1, cy],
        [cx, cy + 1],
        [cx, cy - 1]
      ];
      
      for (let i = 0; i < 4; i++) {
        const nx = neighbors[i][0];
        const ny = neighbors[i][1];
        
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          const nIdx = ny * width + nx;
          if (!visited[nIdx]) {
            const nDataIdx = nIdx * 4;
            const nr = data[nDataIdx];
            const ng = data[nDataIdx + 1];
            const nb = data[nDataIdx + 2];
            
            if (nr < threshold && ng < threshold && nb < threshold) {
              visited[nIdx] = 1;
              queue.push(nx, ny);
            }
          }
        }
      }
    }
    
    ctx.putImageData(imgData, 0, 0);
    
    texture.image = canvas;
    texture.format = THREE.RGBAFormat;
    texture.needsUpdate = true;
  }, undefined, (err) => {
    console.error("Failed to load transparent texture: " + path, err);
  });
  
  return texture;
}

export class Fighter {
  constructor(scene, wrestlerDef, isPlayer, startX = 0) {
    this.scene = scene;
    this.def = wrestlerDef;
    this.isPlayer = isPlayer;
    
    // Position and Physics
    this.position = new THREE.Vector3(startX, 0, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.direction = isPlayer ? 1 : -1; // Player faces right (+X), AI faces left (-X)
    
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
    this.joints = {};
    
    this.createModel();
    this.scene.add(this.modelGroup);
    
    // Setup initial pose
    this.resetJoints();
  }

  createModel() {
    const visuals = this.def.visuals;
    
    // Load sweaty skin and glove textures
    const textureLoader = new THREE.TextureLoader();
    
    const skinTex = textureLoader.load('/skin_texture.jpg');
    skinTex.wrapS = THREE.RepeatWrapping;
    skinTex.wrapT = THREE.RepeatWrapping;
    skinTex.repeat.set(1.2, 2.5);

    const gloveTex = textureLoader.load('/glove_leather.jpg');
    gloveTex.wrapS = THREE.RepeatWrapping;
    gloveTex.wrapT = THREE.RepeatWrapping;

    // Materials
    const skinMat = new THREE.MeshPhysicalMaterial({
      map: skinTex,
      color: new THREE.Color(visuals.skinColor),
      roughness: visuals.skinRoughness,
      metalness: visuals.skinMetalness,
      clearcoat: 0.8,
      clearcoatRoughness: 0.2, // Sweaty specular highlights
    });

    const tightsMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(visuals.tightsColor),
      roughness: 0.35,
      metalness: 0.3,
    });

    const bootsMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(visuals.bootsColor),
      roughness: 0.15,
      metalness: visuals.armorMetalness || 0.6,
      clearcoat: 0.5,
    });

    const armorMat = new THREE.MeshPhysicalMaterial({
      map: gloveTex,
      color: new THREE.Color(visuals.armorColor),
      roughness: visuals.armorRoughness || 0.2,
      metalness: visuals.armorMetalness || 0.05,
      clearcoat: 0.4,
    });

    const hairMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(visuals.hairColor),
      roughness: 0.8,
      metalness: 0.1,
    });

    let emissiveMat = null;
    if (visuals.emissiveAccent !== '#000000') {
      emissiveMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(visuals.emissiveAccent),
        emissive: new THREE.Color(visuals.emissiveAccent),
        emissiveIntensity: 2.0,
      });
    }

    // Geometries
    const headGeom = new THREE.SphereGeometry(0.3, 16, 16);
    const neckGeom = new THREE.CylinderGeometry(0.12, 0.15, 0.25, 12);
    const chestGeom = new THREE.CylinderGeometry(0.45, 0.35, 0.8, 16);
    const abdomenGeom = new THREE.CylinderGeometry(0.35, 0.32, 0.4, 16);
    const pelvisGeom = new THREE.SphereGeometry(0.34, 16, 12);
    const shoulderGeom = new THREE.SphereGeometry(0.16, 12, 12);
    const upperArmGeom = new THREE.CylinderGeometry(0.13, 0.11, 0.55, 12);
    const elbowJointGeom = new THREE.SphereGeometry(0.11, 10, 10);
    const forearmGeom = new THREE.CylinderGeometry(0.11, 0.09, 0.5, 12);
    const handGeom = new THREE.SphereGeometry(0.18, 16, 16); // Larger Boxing Gloves
    const hipJointGeom = new THREE.SphereGeometry(0.15, 12, 12);
    const thighGeom = new THREE.CylinderGeometry(0.20, 0.16, 0.75, 12);
    const kneeJointGeom = new THREE.SphereGeometry(0.14, 10, 10);
    const shinGeom = new THREE.CylinderGeometry(0.16, 0.13, 0.7, 12);
    const footGeom = new THREE.BoxGeometry(0.22, 0.14, 0.45);

    // Apply scales based on wrestler definition
    const hScale = visuals.heightScale || 1.0;
    const wScale = visuals.widthScale || 1.0;
    this.modelGroup.scale.set(wScale, hScale, wScale);

    // HIERARCHY SETUP
    // Pelvis is the ROOT bone
    const pelvisMesh = new THREE.Mesh(pelvisGeom, tightsMat);
    pelvisMesh.position.y = 1.35; // base height above canvas
    pelvisMesh.castShadow = true;
    pelvisMesh.receiveShadow = true;
    this.modelGroup.add(pelvisMesh);
    this.joints.pelvis = pelvisMesh;

    // Abdomen
    const abdomenMesh = new THREE.Mesh(abdomenGeom, skinMat);
    abdomenMesh.position.y = 0.35;
    abdomenMesh.castShadow = true;
    abdomenMesh.receiveShadow = true;
    pelvisMesh.add(abdomenMesh);
    this.joints.abdomen = abdomenMesh;

    // Chest
    const chestMesh = new THREE.Mesh(chestGeom, skinMat);
    chestMesh.position.y = 0.55;
    chestMesh.castShadow = true;
    chestMesh.receiveShadow = true;
    abdomenMesh.add(chestMesh);
    this.joints.chest = chestMesh;

    // Torso Plane
    this.torsoMesh = null;
    if (visuals.bodyTexturePath) {
      const bodyTex = loadTransparentTexture(visuals.bodyTexturePath);
      const torsoGeom = new THREE.PlaneGeometry(1.05, 1.35);
      const torsoMat = new THREE.MeshPhysicalMaterial({
        map: bodyTex,
        transparent: true,
        roughness: 0.22,
        metalness: 0.05,
        clearcoat: 0.4,
        side: THREE.DoubleSide
      });
      this.torsoMesh = new THREE.Mesh(torsoGeom, torsoMat);
      chestMesh.add(this.torsoMesh);
    }

    // Neck
    const neckMesh = new THREE.Mesh(neckGeom, skinMat);
    neckMesh.position.y = 0.5;
    chestMesh.add(neckMesh);
    this.joints.neck = neckMesh;

    // Head
    const headMesh = new THREE.Mesh(headGeom, skinMat);
    headMesh.position.y = 0.35;
    headMesh.castShadow = true;
    neckMesh.add(headMesh);
    this.joints.head = headMesh;

    // Face Plane
    this.faceMesh = null;
    if (visuals.faceTexturePath) {
      const faceTex = loadTransparentTexture(visuals.faceTexturePath);
      const faceGeom = new THREE.PlaneGeometry(0.52, 0.52);
      const faceMat = new THREE.MeshPhysicalMaterial({
        map: faceTex,
        transparent: true,
        roughness: 0.15,
        metalness: 0.05,
        clearcoat: 0.3,
        side: THREE.DoubleSide
      });
      this.faceMesh = new THREE.Mesh(faceGeom, faceMat);
      headMesh.add(this.faceMesh);
    }

    // Chest/Abdomen Accessories
    if (this.def.id === 'mike_tyson') {
      const waistband = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 12), armorMat);
      this.joints.pelvis.add(waistband);
    } else if (this.def.id === 'muhammad_ali') {
      const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.4, 0.36), bootsMat); 
      stripeL.position.set(0.32, -0.1, 0);
      this.joints.pelvis.add(stripeL);
      const stripeR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.4, 0.36), bootsMat);
      stripeR.position.set(-0.32, -0.1, 0);
      this.joints.pelvis.add(stripeR);
    } else if (this.def.id === 'rocky_balboa') {
      const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.38), armorMat); // red stripes
      stripeL.position.set(0.3, -0.1, 0);
      this.joints.pelvis.add(stripeL);
      const stripeR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.38), armorMat);
      stripeR.position.set(-0.3, -0.1, 0);
      this.joints.pelvis.add(stripeR);
    }

    // ARMS & SHOULDERS (Hierarchical)
    const createArm = (isLeft) => {
      const side = isLeft ? 1 : -1;
      
      const shoulderJoint = new THREE.Group();
      shoulderJoint.position.set(side * 0.6, 0.35, 0);
      chestMesh.add(shoulderJoint);

      const shoulderMesh = new THREE.Mesh(shoulderGeom, skinMat);
      shoulderMesh.castShadow = true;
      shoulderJoint.add(shoulderMesh);

      const upperArm = new THREE.Mesh(upperArmGeom, skinMat);
      upperArm.position.y = -0.25;
      upperArm.castShadow = true;
      upperArm.receiveShadow = true;
      shoulderJoint.add(upperArm);

      // Elbow joint
      const elbowJoint = new THREE.Group();
      elbowJoint.position.y = -0.25;
      upperArm.add(elbowJoint);

      const elbowMesh = new THREE.Mesh(elbowJointGeom, skinMat);
      elbowJoint.add(elbowMesh);

      const forearm = new THREE.Mesh(forearmGeom, skinMat);
      forearm.position.y = -0.25;
      forearm.castShadow = true;
      forearm.receiveShadow = true;
      elbowJoint.add(forearm);

      // Wrist joint / Hand
      const handGroup = new THREE.Group();
      handGroup.position.y = -0.25;
      forearm.add(handGroup);

      const handMesh = new THREE.Mesh(handGeom, armorMat); // Glove/Fist
      handMesh.castShadow = true;
      handGroup.add(handMesh);

      // Boxer tape wraps around wrists
      let tapeMat = bootsMat; 
      if (this.def.id === 'rocky_balboa') tapeMat = armorMat; // Red tape for Rocky!

      const tape = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.15, 10), tapeMat);
      tape.position.y = 0.05;
      handGroup.add(tape);

      return { shoulderJoint, elbowJoint, handGroup };
    };

    const leftArm = createArm(true);
    this.joints.leftShoulder = leftArm.shoulderJoint;
    this.joints.leftElbow = leftArm.elbowJoint;
    this.joints.leftHand = leftArm.handGroup;

    const rightArm = createArm(false);
    this.joints.rightShoulder = rightArm.shoulderJoint;
    this.joints.rightElbow = rightArm.elbowJoint;
    this.joints.rightHand = rightArm.handGroup;

    // LEGS (Hierarchical)
    const createLeg = (isLeft) => {
      const side = isLeft ? 1 : -1;

      const hipJoint = new THREE.Group();
      hipJoint.position.set(side * 0.28, -0.15, 0);
      pelvisMesh.add(hipJoint);

      const hipMesh = new THREE.Mesh(hipJointGeom, tightsMat);
      hipJoint.add(hipMesh);

      const thigh = new THREE.Mesh(thighGeom, tightsMat);
      thigh.position.y = -0.32;
      thigh.castShadow = true;
      thigh.receiveShadow = true;
      hipJoint.add(thigh);

      // Knee joint
      const kneeJoint = new THREE.Group();
      kneeJoint.position.y = -0.35;
      thigh.add(kneeJoint);

      const kneeMesh = new THREE.Mesh(kneeJointGeom, bootsMat); // Knee pad
      kneeJoint.add(kneeMesh);

      const shin = new THREE.Mesh(shinGeom, skinMat);
      shin.position.y = -0.3;
      shin.castShadow = true;
      shin.receiveShadow = true;
      kneeJoint.add(shin);

      // Boot mesh wrapping lower shin
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.5, 12), bootsMat);
      boot.position.y = -0.1;
      shin.add(boot);

      // Ankle joint / Foot
      const footGroup = new THREE.Group();
      footGroup.position.y = -0.35;
      shin.add(footGroup);

      const footMesh = new THREE.Mesh(footGeom, bootsMat);
      footMesh.position.z = 0.08; // Foot points slightly forward
      footMesh.castShadow = true;
      footGroup.add(footMesh);

      return { hipJoint, kneeJoint, footGroup };
    };

    const leftLeg = createLeg(true);
    this.joints.leftHip = leftLeg.hipJoint;
    this.joints.leftKnee = leftLeg.kneeJoint;
    this.joints.leftFoot = leftLeg.footGroup;

    const rightLeg = createLeg(false);
    this.joints.rightHip = rightLeg.hipJoint;
    this.joints.rightKnee = rightLeg.kneeJoint;
    this.joints.rightFoot = rightLeg.footGroup;

    // Apply shadow options globally to children
    this.modelGroup.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });

    this.armorMat = armorMat;
  }

  setGloveGlow(active) {
    if (this.armorMat) {
      if (active) {
        this.armorMat.emissive = new THREE.Color('#00f0ff');
        this.armorMat.emissiveIntensity = 3.5;
      } else {
        this.armorMat.emissive = new THREE.Color('#000000');
        this.armorMat.emissiveIntensity = 0;
      }
    }
  }

  resetJoints() {
    const side = this.direction; // 1 facing right, -1 facing left
    
    // Twist pelvis and chest slightly to present a shoulder-forward target
    this.joints.pelvis.rotation.set(0, -side * 0.35, 0);
    this.joints.abdomen.rotation.set(0, 0, 0);
    this.joints.chest.rotation.set(0.15, -side * 0.15, 0); // lean forward
    this.joints.neck.rotation.set(0, 0, 0);
    
    // Look forward at opponent, chin tucked
    this.joints.head.rotation.set(-0.06, side * 0.35, 0);
    
    // Dynamically align the 2D photo plates to face the screen/camera
    if (this.faceMesh) {
      this.faceMesh.position.set(-side * 0.08, 0.02, 0.26);
      this.faceMesh.rotation.y = side * 0.6;
    }
    if (this.torsoMesh) {
      this.torsoMesh.position.set(-side * 0.12, -0.32, 0.38);
      this.torsoMesh.rotation.y = side * 0.6;
    }
    
    // Guard Hands (Lead hand is forward, Rear hand tucked guarding chin)
    const isLeadLeft = (side === 1); 
    if (isLeadLeft) {
      // Left arm lead (orthodox)
      this.joints.leftShoulder.rotation.set(0.9, 0.2, 0.2);
      this.joints.leftElbow.rotation.set(-1.1, 0.2, 0);
      this.joints.leftHand.rotation.set(0, 0, 0);
      
      // Right arm rear guard chin
      this.joints.rightShoulder.rotation.set(0.7, -0.3, -0.15);
      this.joints.rightElbow.rotation.set(-1.8, 0, 0);
      this.joints.rightHand.rotation.set(0, 0, 0);
    } else {
      // Right arm lead (southpaw)
      this.joints.rightShoulder.rotation.set(0.9, -0.2, -0.2);
      this.joints.rightElbow.rotation.set(-1.1, -0.2, 0);
      this.joints.rightHand.rotation.set(0, 0, 0);
      
      // Left arm rear guard chin
      this.joints.leftShoulder.rotation.set(0.7, 0.3, 0.15);
      this.joints.leftElbow.rotation.set(-1.8, 0, 0);
      this.joints.leftHand.rotation.set(0, 0, 0);
    }

    // Legs bent slightly in athletic stance
    this.joints.leftHip.rotation.set(-0.15, 0, 0.05);
    this.joints.leftKnee.rotation.set(0.25, 0, 0);
    this.joints.leftFoot.rotation.set(-0.1, 0, 0);

    this.joints.rightHip.rotation.set(-0.15, 0, -0.05);
    this.joints.rightKnee.rotation.set(0.25, 0, 0);
    this.joints.rightFoot.rotation.set(-0.1, 0, 0);

    this.modelGroup.rotation.y = this.direction * (Math.PI / 2);
  }

  update(deltaTime, boundsX = 6) {
    // Apply position
    this.modelGroup.position.copy(this.position);
    
    // Keep facing the right direction
    const targetYRot = this.direction * (Math.PI / 2);
    this.modelGroup.rotation.y = THREE.MathUtils.lerp(this.modelGroup.rotation.y, targetYRot, 0.15);
    
    // Tick cooldowns
    for (let key in this.cooldowns) {
      if (this.cooldowns[key] > 0) {
        this.cooldowns[key] -= deltaTime * 1000;
      }
    }
    
    // Limit bounds inside ring
    if (this.position.x > boundsX) this.position.x = boundsX;
    if (this.position.x < -boundsX) this.position.x = -boundsX;

    // Apply basic physics if fall velocity is active
    if (this.velocity.y !== 0 || this.position.y > 0) {
      this.velocity.y -= 9.8 * deltaTime; // gravity
      this.position.y += this.velocity.y * deltaTime;
      if (this.position.y <= 0) {
        this.position.y = 0;
        this.velocity.y = 0;
      }
    }
    
    this.position.x += this.velocity.x * deltaTime;
    // Friction
    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, 0, 0.15);
    
    // Procedural Idle/Walk animation bobbing (if not playing actions)
    if (this.state === 'idle') {
      const speed = this.def.combat.speedMultiplier;
      const time = Date.now() * 0.005 * speed;
      
      // Boxer rhythmic bounce
      this.joints.pelvis.position.y = 1.35 + Math.sin(time * 2) * 0.03;
      this.joints.pelvis.position.x = Math.sin(time) * 0.04; // slight sway
      
      // Head and chest bob and weave
      this.joints.chest.rotation.z = Math.sin(time) * 0.06; // sway side
      this.joints.chest.rotation.x = 0.15 + Math.abs(Math.sin(time * 2)) * 0.04; // deep head bob
      
      // Hands bounce slightly guarding
      const side = this.direction;
      if (side === 1) {
        this.joints.leftShoulder.rotation.x = 0.9 + Math.sin(time * 2) * 0.05;
        this.joints.rightShoulder.rotation.x = 0.7 + Math.cos(time * 2) * 0.04;
      } else {
        this.joints.rightShoulder.rotation.x = 0.9 + Math.sin(time * 2) * 0.05;
        this.joints.leftShoulder.rotation.x = 0.7 + Math.cos(time * 2) * 0.04;
      }
    } else if (this.state === 'walking') {
      const speed = this.def.combat.speedMultiplier;
      const time = Date.now() * 0.012 * speed;
      
      // Boxer step-shuffle
      this.joints.pelvis.position.y = 1.35 + Math.abs(Math.sin(time * 2)) * 0.03;
      this.joints.pelvis.position.x = Math.sin(time) * 0.05;
      
      this.joints.leftHip.rotation.x = -0.15 + Math.sin(time) * 0.35;
      this.joints.rightHip.rotation.x = -0.15 - Math.sin(time) * 0.35;
      this.joints.leftKnee.rotation.x = 0.25 + Math.abs(Math.sin(time)) * 0.25;
      this.joints.rightKnee.rotation.x = 0.25 + Math.abs(Math.cos(time)) * 0.25;
      
      // Hands stay UP in guard while walking
      const side = this.direction;
      if (side === 1) {
        this.joints.leftShoulder.rotation.set(0.9 + Math.sin(time * 2) * 0.08, 0.2, 0.2);
        this.joints.rightShoulder.rotation.set(0.7 + Math.cos(time * 2) * 0.06, -0.3, -0.15);
      } else {
        this.joints.rightShoulder.rotation.set(0.9 + Math.sin(time * 2) * 0.08, -0.2, -0.2);
        this.joints.leftShoulder.rotation.set(0.7 + Math.cos(time * 2) * 0.06, 0.3, 0.15);
      }
    }
  }

  // Animation Actions
  playPunch(onContact) {
    if (this.state !== 'idle' && this.state !== 'walking') return;
    this.state = 'striking';
    
    const side = this.direction;
    const isOrthodox = (side === 1);
    const t = 0.12 / this.def.combat.speedMultiplier;
    
    const tl = gsap.timeline({
      onComplete: () => {
        this.state = 'idle';
        this.resetJoints();
      }
    });

    // Torso rotations on straight punch
    tl.to(this.joints.pelvis.rotation, { y: -side * 0.1, duration: t }, 0);
    tl.to(this.joints.chest.rotation, { y: side * 0.2, duration: t }, 0);
    
    // Lead arm extends out straight (Jab!)
    const leadShoulder = isOrthodox ? this.joints.leftShoulder : this.joints.rightShoulder;
    const leadElbow = isOrthodox ? this.joints.leftElbow : this.joints.rightElbow;
    const leadYRot = isOrthodox ? 0.6 : -0.6;
    
    tl.to(leadShoulder.rotation, { x: 1.25, y: leadYRot, z: 0.1, duration: t }, 0);
    tl.to(leadElbow.rotation, { x: -0.15, duration: t }, 0);
    
    // Rear hand guards cheeks tightly
    const rearShoulder = isOrthodox ? this.joints.rightShoulder : this.joints.leftShoulder;
    const rearElbow = isOrthodox ? this.joints.rightElbow : this.joints.leftElbow;
    tl.to(rearShoulder.rotation, { x: 0.8, y: -side * 0.4, z: -side * 0.1, duration: t }, 0);
    tl.to(rearElbow.rotation, { x: -1.9, duration: t }, 0);

    tl.call(() => { if (onContact) onContact(); }, null, t * 0.8);

    // Retract
    tl.to(leadShoulder.rotation, { x: 0.9, y: isOrthodox ? 0.2 : -0.2, duration: t }, t);
    tl.to(leadElbow.rotation, { x: -1.1, duration: t }, t);
  }

  playDropkick(onContact) {
    if (this.state !== 'idle' && this.state !== 'walking') return;
    this.state = 'kicking'; // keep state key to map heavy strike
    
    const side = this.direction;
    const isOrthodox = (side === 1);
    const t = 0.18 / this.def.combat.speedMultiplier;
    
    const tl = gsap.timeline({
      onComplete: () => {
        this.state = 'idle';
        this.resetJoints();
      }
    });

    // Pivot hips and chest deeply forward (torso weight transfer)
    tl.to(this.joints.pelvis.rotation, { y: side * 0.5, duration: t }, 0);
    tl.to(this.joints.chest.rotation, { y: side * 0.4, x: 0.2, duration: t }, 0);
    
    // Rear arm drives straight out (Right hand Cross punch)
    const rearShoulder = isOrthodox ? this.joints.rightShoulder : this.joints.leftShoulder;
    const rearElbow = isOrthodox ? this.joints.rightElbow : this.joints.leftElbow;
    const rearYRot = isOrthodox ? -0.5 : 0.5;
    
    tl.to(rearShoulder.rotation, { x: 1.35, y: rearYRot, z: 0.2, duration: t }, 0);
    tl.to(rearElbow.rotation, { x: -0.1, duration: t }, 0);
    
    // Lead arm drops slightly to brace and cover chest/ribs
    const leadShoulder = isOrthodox ? this.joints.leftShoulder : this.joints.rightShoulder;
    const leadElbow = isOrthodox ? this.joints.leftElbow : this.joints.rightElbow;
    tl.to(leadShoulder.rotation, { x: 0.6, y: side * 0.4, duration: t }, 0);
    tl.to(leadElbow.rotation, { x: -1.7, duration: t }, 0);

    tl.call(() => { if (onContact) onContact(); }, null, t * 0.82);

    // Retract
    tl.to(this.joints.pelvis.rotation, { y: -side * 0.35, duration: t }, t);
    tl.to(this.joints.chest.rotation, { y: -side * 0.15, x: 0.15, duration: t }, t);
    tl.to(rearShoulder.rotation, { x: 0.7, y: isOrthodox ? -0.3 : 0.3, duration: t }, t);
    tl.to(rearElbow.rotation, { x: -1.8, duration: t }, t);
  }

  playBlock(active) {
    if (active) {
      if (this.state !== 'idle' && this.state !== 'walking') return;
      this.state = 'blocking';
      
      // Raise arms to cross guard
      gsap.to(this.joints.leftShoulder.rotation, { x: 1.0, y: 0.4, z: 0.2, duration: 0.15 });
      gsap.to(this.joints.leftElbow.rotation, { x: -1.8, duration: 0.15 });
      
      gsap.to(this.joints.rightShoulder.rotation, { x: 1.0, y: -0.4, z: -0.2, duration: 0.15 });
      gsap.to(this.joints.rightElbow.rotation, { x: -1.8, duration: 0.15 });
    } else {
      if (this.state !== 'blocking') return;
      this.state = 'idle';
      this.resetJoints();
    }
  }

  playGrapple(onGrappleLanded) {
    if (this.state !== 'idle' && this.state !== 'walking') return;
    this.state = 'grappling';

    const t = 0.2;
    const tl = gsap.timeline({
      onComplete: () => {
        if (this.state === 'grappling') {
          this.state = 'idle';
          this.resetJoints();
        }
      }
    });

    // Step forward and reach out both arms
    tl.to(this.joints.leftShoulder.rotation, { x: 1.2, y: 0.1, z: 0, duration: t }, 0);
    tl.to(this.joints.leftElbow.rotation, { x: -0.2, duration: t }, 0);
    tl.to(this.joints.rightShoulder.rotation, { x: 1.2, y: -0.1, z: 0, duration: t }, 0);
    tl.to(this.joints.rightElbow.rotation, { x: -0.2, duration: t }, 0);
    tl.to(this.joints.chest.rotation, { x: 0.25, duration: t }, 0);

    tl.call(() => {
      if (onGrappleLanded) onGrappleLanded();
    }, null, t * 0.9);
  }

  // Uppercut Slam Animation (Replaces body slam with a launching uppercut)
  playSlammer(targetFighter, moveName, onImpact) {
    this.state = 'slamming';
    targetFighter.state = 'slammed';
    
    // Invulnerability
    this.isInvulnerable = true;
    targetFighter.isInvulnerable = true;

    const t = 0.45; // Charge/uppercut lift duration
    const slamTimeline = gsap.timeline({
      onComplete: () => {
        this.state = 'idle';
        this.isInvulnerable = false;
        targetFighter.isInvulnerable = false;
        this.resetJoints();
        targetFighter.playKnockdown();
      }
    });

    // 1. Position them close
    const side = this.direction;
    const midX = (this.position.x + targetFighter.position.x) / 2;
    slamTimeline.to(this.position, { x: midX - side * 0.1, duration: 0.1 }, 0);
    slamTimeline.to(targetFighter.position, { x: midX + side * 0.4, y: 0, duration: 0.1 }, 0);
    slamTimeline.to(targetFighter.modelGroup.rotation, { y: -side * (Math.PI / 2), duration: 0.1 }, 0);

    // 2. WIND UP (Attacker ducks low, charging the rear punch)
    slamTimeline.to(this.joints.leftHip.rotation, { x: 0.5, duration: 0.15 }, 0.1);
    slamTimeline.to(this.joints.rightHip.rotation, { x: 0.5, duration: 0.15 }, 0.1);
    slamTimeline.to(this.position, { y: -0.22, duration: 0.15 }, 0.1); // deep duck
    
    const isOrthodox = (side === 1);
    const rearShoulder = isOrthodox ? this.joints.rightShoulder : this.joints.leftShoulder;
    const rearElbow = isOrthodox ? this.joints.rightElbow : this.joints.leftElbow;
    slamTimeline.to(rearShoulder.rotation, { x: 0.2, y: isOrthodox ? -0.2 : 0.2, z: 0, duration: 0.15 }, 0.1);
    slamTimeline.to(rearElbow.rotation, { x: -2.0, duration: 0.15 }, 0.1);

    // 3. EXPLOSIVE UPPERCUT (Attacker springs up, rear hand punches vertically straight up)
    slamTimeline.to(this.joints.leftHip.rotation, { x: -0.05, duration: 0.25 }, 0.25);
    slamTimeline.to(this.joints.rightHip.rotation, { x: -0.05, duration: 0.25 }, 0.25);
    slamTimeline.to(this.position, { y: 0.2, duration: 0.25 }, 0.25); // jump slightly on launch
    
    // Drive arm straight up
    slamTimeline.to(rearShoulder.rotation, { x: 1.8, y: isOrthodox ? -0.1 : 0.1, z: 0.4, duration: 0.2 }, 0.25);
    slamTimeline.to(rearElbow.rotation, { x: -0.15, duration: 0.2 }, 0.25);
    
    // Defender gets launched vertically and flies backward in slow-motion
    slamTimeline.to(targetFighter.position, { 
      x: this.position.x + side * 1.5, // fly backward
      y: 1.8, // peak of launch
      duration: t, 
      ease: "power1.out" 
    }, 0.25);
    
    // Spin defender backward from head impact
    slamTimeline.to(targetFighter.modelGroup.rotation, { 
      x: -Math.PI * 0.4, // backward tilt
      z: -side * Math.PI * 0.2, // spiral spin
      duration: t, 
      ease: "power2.out" 
    }, 0.25);

    // 4. CRASH & LANDING (Attacker returns to ground, defender slams flat on canvas)
    const slamT = 0.22;
    slamTimeline.to(this.position, { y: 0, duration: slamT }, 0.25 + t);
    
    slamTimeline.to(targetFighter.position, { 
      y: 0.1, 
      duration: slamT, 
      ease: "power2.in" 
    }, 0.25 + t);
    
    slamTimeline.to(targetFighter.modelGroup.rotation, { 
      x: 0, 
      z: -side * Math.PI * 0.5, // Lying flat sideways/backwards
      duration: slamT 
    }, 0.25 + t);

    // Impact event
    slamTimeline.call(() => {
      if (onImpact) onImpact();
    }, null, 0.25 + t + slamT);
  }

  playStunned() {
    this.state = 'stunned';
    
    // Wobble head and torso
    const tl = gsap.timeline({
      onComplete: () => {
        if (this.state === 'stunned') {
          this.state = 'idle';
          this.resetJoints();
        }
      }
    });

    tl.to(this.joints.head.rotation, { z: 0.25, y: 0.15, duration: 0.15 }, 0);
    tl.to(this.joints.chest.rotation, { z: -0.1, duration: 0.15 }, 0);
    
    // Arms dangle loosely
    tl.to(this.joints.leftShoulder.rotation, { x: -0.2, z: 0.1, duration: 0.15 }, 0);
    tl.to(this.joints.rightShoulder.rotation, { x: -0.2, z: -0.1, duration: 0.15 }, 0);

    // Repeat wobble
    tl.to(this.joints.head.rotation, { z: -0.25, y: -0.15, duration: 0.3, repeat: 3, yoyo: true }, 0.15);
  }

  playHitReaction() {
    if (this.state === 'blocking' || this.state === 'slamming' || this.state === 'slammed' || this.state === 'down' || this.state === 'pinning' || this.state === 'pinned') return;
    this.state = 'stunned';
    
    // Swift head snap back
    const snapT = 0.08;
    const recoveryT = 0.25;
    
    const tl = gsap.timeline({
      onComplete: () => {
        if (this.state === 'stunned') {
          this.state = 'idle';
          this.resetJoints();
        }
      }
    });
    
    // Slide back slightly
    tl.to(this.position, { x: this.position.x - this.direction * 0.25, duration: snapT + recoveryT }, 0);

    tl.to(this.joints.head.rotation, { x: -0.4, duration: snapT }, 0);
    tl.to(this.joints.chest.rotation, { x: -0.15, duration: snapT }, 0);
    tl.to(this.joints.leftShoulder.rotation, { x: 0.8, duration: snapT }, 0);
    tl.to(this.joints.rightShoulder.rotation, { x: 0.8, duration: snapT }, 0);
    
    tl.to(this.joints.head.rotation, { x: -0.05, duration: recoveryT, ease: "power1.out" }, snapT);
    tl.to(this.joints.chest.rotation, { x: 0.08, duration: recoveryT, ease: "power1.out" }, snapT);
  }

  playKnockdown() {
    this.state = 'down';
    
    const fallT = 0.3;
    const tl = gsap.timeline();
    
    // Face plant / back drop
    tl.to(this.position, { y: 0, duration: fallT }, 0);
    // Lay flat on back (rotated on z or x depending on direction)
    tl.to(this.joints.pelvis.rotation, { x: 0, y: 0, z: -this.direction * (Math.PI / 2), duration: fallT }, 0);
    tl.to(this.joints.chest.rotation, { x: 0, y: 0, z: 0, duration: fallT }, 0);
    
    // Arms sprawl out
    tl.to(this.joints.leftShoulder.rotation, { x: 0, y: 0, z: Math.PI / 2, duration: fallT }, 0);
    tl.to(this.joints.rightShoulder.rotation, { x: 0, y: 0, z: -Math.PI / 2, duration: fallT }, 0);
    
    // Legs stretch out
    tl.to(this.joints.leftHip.rotation, { x: 0, z: 0, duration: fallT }, 0);
    tl.to(this.joints.rightHip.rotation, { x: 0, z: 0, duration: fallT }, 0);
  }

  playStandUp() {
    this.state = 'stunned'; // vulnerable while standing up
    
    const standT = 0.5;
    const tl = gsap.timeline({
      onComplete: () => {
        this.state = 'idle';
        this.resetJoints();
      }
    });

    // Reset pelvis rotation to upright
    tl.to(this.joints.pelvis.rotation, { x: 0, y: 0, z: 0, duration: standT }, 0);
    tl.to(this.position, { y: 0, duration: standT }, 0);
    
    // Slowly place feet and lift chest
    tl.to(this.joints.leftHip.rotation, { x: -0.1, duration: standT }, 0);
    tl.to(this.joints.rightHip.rotation, { x: -0.1, duration: standT }, 0);
    tl.to(this.joints.chest.rotation, { x: 0.08, duration: standT }, 0);
  }

  // Pinning animations
  playPinningPose(targetFighter) {
    this.state = 'pinning';
    
    // Move to lying over target
    gsap.to(this.position, { 
      x: targetFighter.position.x - this.direction * 0.4, 
      y: 0.2, 
      duration: 0.3 
    });
    
    // Squat flat down
    gsap.to(this.joints.leftHip.rotation, { x: 1.0, duration: 0.3 });
    gsap.to(this.joints.rightHip.rotation, { x: 1.0, duration: 0.3 });
    
    // Lean torso forward/down over opponent
    gsap.to(this.joints.chest.rotation, { x: 0.8, duration: 0.3 });
    
    // Reach arms down to hold target
    gsap.to(this.joints.leftShoulder.rotation, { x: 0.8, z: 0.4, duration: 0.3 });
    gsap.to(this.joints.rightShoulder.rotation, { x: 0.8, z: -0.4, duration: 0.3 });
  }

  playPinnedPose() {
    this.state = 'pinned';
    // Opponent lays flat pinned (already flat on canvas from playKnockdown)
  }

  playKickout() {
    this.state = 'down';
    
    const kickoutT = 0.2;
    const tl = gsap.timeline({
      onComplete: () => {
        this.playStandUp();
      }
    });

    // Explosive push up (chest arches up, arms push)
    tl.to(this.joints.chest.rotation, { x: -0.4, duration: kickoutT }, 0);
    tl.to(this.joints.leftShoulder.rotation, { x: 1.2, duration: kickoutT }, 0);
    tl.to(this.joints.rightShoulder.rotation, { x: 1.2, duration: kickoutT }, 0);
    
    // Fall back to laying down flat briefly
    tl.to(this.joints.chest.rotation, { x: 0, duration: 0.15 }, kickoutT);
  }

  takeDamage(amount) {
    this.health = Math.max(0, this.health - amount);
    return this.health;
  }
}
