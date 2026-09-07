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

    const wristMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(visuals.wristColor || visuals.armorColor || '#111111'),
      roughness: 0.6,
      metalness: 0.05,
      clearcoat: 0.2,
    });

    const elbowPadMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(visuals.elbowColor || '#111111'),
      roughness: 0.5,
      metalness: 0.1,
      clearcoat: 0.3,
    });

    const kneePadMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(visuals.kneeColor || '#111111'),
      roughness: 0.45,
      metalness: 0.1,
      clearcoat: 0.3,
    });

    const hairMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(visuals.hairColor),
      roughness: 0.8,
      metalness: 0.1,
    });

    // Geometries
    const headGeom = new THREE.SphereGeometry(0.3, 16, 16);
    const neckGeom = new THREE.CylinderGeometry(0.12, 0.15, 0.25, 12);
    const chestGeom = new THREE.CylinderGeometry(0.45, 0.35, 0.8, 16);
    const abdomenGeom = new THREE.CylinderGeometry(0.35, 0.32, 0.4, 16);
    const pelvisGeom = new THREE.SphereGeometry(0.34, 16, 12);
    const shoulderGeom = new THREE.SphereGeometry(0.16, 12, 12);
    const upperArmGeom = new THREE.CylinderGeometry(0.13, 0.11, 0.55, 12);
    const elbowJointGeom = new THREE.SphereGeometry(0.11, 10, 10);
    const elbowPadGeom = new THREE.CylinderGeometry(0.145, 0.135, 0.22, 12); // Wrestling Elbow Pad
    const forearmGeom = new THREE.CylinderGeometry(0.11, 0.09, 0.5, 12);
    const handGeom = new THREE.BoxGeometry(0.12, 0.15, 0.12); // Taped wrestling fist
    const wristbandGeom = new THREE.CylinderGeometry(0.125, 0.125, 0.18, 12); // Wrestling Wristband
    const hipJointGeom = new THREE.SphereGeometry(0.15, 12, 12);
    const thighGeom = new THREE.CylinderGeometry(0.20, 0.16, 0.75, 12);
    const kneeJointGeom = new THREE.SphereGeometry(0.14, 10, 10);
    const kneePadGeom = new THREE.CylinderGeometry(0.19, 0.17, 0.26, 12); // Wrestling Knee Pad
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
    chestMesh.position.y = 0.5;
    chestMesh.castShadow = true;
    chestMesh.receiveShadow = true;
    abdomenMesh.add(chestMesh);
    this.joints.chest = chestMesh;

    // Torso Front Photo Plate
    this.torsoMesh = null;
    if (visuals.bodyTexturePath) {
      const bodyTex = loadTransparentTexture(visuals.bodyTexturePath);
      const torsoGeom = new THREE.PlaneGeometry(1.0, 1.25);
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
    if (this.def.id === 'john_cena') {
      const chainGeom = new THREE.TorusGeometry(0.24, 0.012, 8, 24);
      const chainMat = new THREE.MeshStandardMaterial({ color: '#c0c0c0', metalness: 0.9, roughness: 0.2 });
      const chain = new THREE.Mesh(chainGeom, chainMat);
      chain.position.set(0, 0.25, 0.12);
      chain.rotation.x = Math.PI / 3;
      chestMesh.add(chain);

      // Cenation belt buckle
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.06), wristMat);
      buckle.position.set(0, -0.05, 0.36);
      this.joints.pelvis.add(buckle);
    } else if (this.def.id === 'the_rock') {
      const chainGeom = new THREE.TorusGeometry(0.26, 0.014, 8, 24);
      const chainMat = new THREE.MeshStandardMaterial({ color: '#ffd700', metalness: 0.85, roughness: 0.25 });
      const chain = new THREE.Mesh(chainGeom, chainMat);
      chain.position.set(0, 0.26, 0.14);
      chain.rotation.x = Math.PI / 3;
      chestMesh.add(chain);

      const waistband = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 12), tightsMat);
      this.joints.pelvis.add(waistband);
    } else if (this.def.id === 'roman_reigns') {
      const leiGeom = new THREE.TorusGeometry(0.28, 0.025, 8, 24);
      const leiMat = new THREE.MeshStandardMaterial({ color: '#dd1111', roughness: 0.6 });
      const lei = new THREE.Mesh(leiGeom, leiMat);
      lei.position.set(0, 0.22, 0.15);
      lei.rotation.x = Math.PI / 3.2;
      chestMesh.add(lei);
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

      // Wrestling Elbow Pad!
      const elbowPad = new THREE.Mesh(elbowPadGeom, elbowPadMat);
      elbowPad.castShadow = true;
      elbowJoint.add(elbowPad);

      // John Cena bicep armband on left arm
      if (isLeft && this.def.id === 'john_cena') {
        const bicepBand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.135, 0.14, 12), wristMat);
        bicepBand.position.y = -0.12;
        upperArm.add(bicepBand);
      }

      const forearm = new THREE.Mesh(forearmGeom, skinMat);
      forearm.position.y = -0.25;
      forearm.castShadow = true;
      forearm.receiveShadow = true;
      elbowJoint.add(forearm);

      // Wrist joint / Hand
      const handGroup = new THREE.Group();
      handGroup.position.y = -0.25;
      forearm.add(handGroup);

      // Taped wrestling fist / hand
      const handMesh = new THREE.Mesh(handGeom, skinMat);
      handMesh.castShadow = true;
      handGroup.add(handMesh);

      // Prominent wrestling wristband / wrist tape
      const wristband = new THREE.Mesh(wristbandGeom, wristMat);
      wristband.position.y = 0.06;
      wristband.castShadow = true;
      handGroup.add(wristband);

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

      const kneeMesh = new THREE.Mesh(kneeJointGeom, bootsMat);
      kneeJoint.add(kneeMesh);

      // Prominent wrestling knee pad!
      const kneePad = new THREE.Mesh(kneePadGeom, kneePadMat);
      kneePad.castShadow = true;
      kneeJoint.add(kneePad);

      const shin = new THREE.Mesh(shinGeom, skinMat);
      shin.position.y = -0.3;
      shin.castShadow = true;
      shin.receiveShadow = true;
      kneeJoint.add(shin);

      // Wrestling boot wrapping lower shin
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.52, 12), bootsMat);
      boot.position.y = -0.1;
      boot.castShadow = true;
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

    this.armorMat = wristMat;
    this.wristMat = wristMat;
  }

  setGloveGlow(active) {
    if (this.wristMat) {
      if (active) {
        this.wristMat.emissive = new THREE.Color('#00f0ff');
        this.wristMat.emissiveIntensity = 3.5;
      } else {
        this.wristMat.emissive = new THREE.Color('#000000');
        this.wristMat.emissiveIntensity = 0;
      }
    }
  }

  resetJoints() {
    const side = this.direction; // 1 facing right, -1 facing left
    
    // Stalking wrestling posture: chest broad, shoulders forward
    this.joints.pelvis.rotation.set(0, -side * 0.25, 0);
    this.joints.abdomen.rotation.set(0, 0, 0);
    this.joints.chest.rotation.set(0.12, -side * 0.12, 0); // coiled forward
    this.joints.neck.rotation.set(0, 0, 0);
    
    // Look fiercely at opponent
    this.joints.head.rotation.set(-0.04, side * 0.25, 0);
    
    // Dynamically align the 2D photo plates to face the screen/camera
    if (this.faceMesh) {
      this.faceMesh.position.set(-side * 0.08, 0.02, 0.26);
      this.faceMesh.rotation.y = side * 0.6;
    }
    if (this.torsoMesh) {
      this.torsoMesh.position.set(-side * 0.12, -0.32, 0.38);
      this.torsoMesh.rotation.y = side * 0.6;
    }
    
    // Wrestling Grapple-Ready Stance (hands forward, elbows bent, poised to grapple or strike)
    const isLeadLeft = (side === 1); 
    if (isLeadLeft) {
      // Left arm poised forward for collar-tie
      this.joints.leftShoulder.rotation.set(0.65, 0.35, 0.3);
      this.joints.leftElbow.rotation.set(-0.85, 0.15, 0);
      this.joints.leftHand.rotation.set(0.2, 0.1, 0);
      
      // Right arm cocked ready for strike/slam
      this.joints.rightShoulder.rotation.set(0.55, -0.35, -0.25);
      this.joints.rightElbow.rotation.set(-1.15, -0.1, 0);
      this.joints.rightHand.rotation.set(0.1, -0.1, 0);
    } else {
      this.joints.rightShoulder.rotation.set(0.65, -0.35, -0.3);
      this.joints.rightElbow.rotation.set(-0.85, -0.15, 0);
      this.joints.rightHand.rotation.set(0.2, -0.1, 0);
      
      this.joints.leftShoulder.rotation.set(0.55, 0.35, 0.25);
      this.joints.leftElbow.rotation.set(-1.15, 0.1, 0);
      this.joints.leftHand.rotation.set(0.1, 0.1, 0);
    }

    // Wide wrestling stance, knees bent for leverage and takedown defense
    this.joints.leftHip.rotation.set(-0.2, 0, 0.15);
    this.joints.leftKnee.rotation.set(0.35, 0, 0);
    this.joints.leftFoot.rotation.set(-0.15, 0, 0);

    this.joints.rightHip.rotation.set(-0.2, 0, -0.15);
    this.joints.rightKnee.rotation.set(0.35, 0, 0);
    this.joints.rightFoot.rotation.set(-0.15, 0, 0);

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
    
    // Procedural Wrestling Idle & Stalking Movement
    if (this.state === 'idle') {
      const speed = this.def.combat.speedMultiplier;
      const time = Date.now() * 0.004 * speed;
      
      // Wrestler breathing and swaying
      this.joints.pelvis.position.y = 1.35 + Math.sin(time * 2) * 0.02;
      this.joints.pelvis.position.x = Math.sin(time) * 0.03;
      
      // Torso swagger
      this.joints.chest.rotation.z = Math.sin(time) * 0.04;
      this.joints.chest.rotation.x = 0.12 + Math.sin(time * 2) * 0.02;
      
      // Hands poised ready to collar tie or grapple
      const side = this.direction;
      if (side === 1) {
        this.joints.leftShoulder.rotation.x = 0.65 + Math.sin(time * 2) * 0.05;
        this.joints.rightShoulder.rotation.x = 0.55 + Math.cos(time * 2) * 0.04;
      } else {
        this.joints.rightShoulder.rotation.x = 0.65 + Math.sin(time * 2) * 0.05;
        this.joints.leftShoulder.rotation.x = 0.55 + Math.cos(time * 2) * 0.04;
      }
    } else if (this.state === 'walking') {
      const speed = this.def.combat.speedMultiplier;
      const time = Date.now() * 0.01 * speed;
      
      // Powerful wrestling stalking gait
      this.joints.pelvis.position.y = 1.35 + Math.abs(Math.sin(time * 2)) * 0.04;
      this.joints.pelvis.position.x = Math.sin(time) * 0.06;
      
      this.joints.leftHip.rotation.x = -0.2 + Math.sin(time) * 0.4;
      this.joints.rightHip.rotation.x = -0.2 - Math.sin(time) * 0.4;
      this.joints.leftKnee.rotation.x = 0.35 + Math.abs(Math.sin(time)) * 0.3;
      this.joints.rightKnee.rotation.x = 0.35 + Math.abs(Math.cos(time)) * 0.3;
      
      // Arms pumping slightly ready for grapple
      const side = this.direction;
      if (side === 1) {
        this.joints.leftShoulder.rotation.set(0.65 + Math.sin(time * 2) * 0.1, 0.35, 0.3);
        this.joints.rightShoulder.rotation.set(0.55 + Math.cos(time * 2) * 0.08, -0.35, -0.25);
      } else {
        this.joints.rightShoulder.rotation.set(0.65 + Math.sin(time * 2) * 0.1, -0.35, -0.3);
        this.joints.leftShoulder.rotation.set(0.55 + Math.cos(time * 2) * 0.08, 0.35, 0.25);
      }
    }
  }

  // Heavy Wrestling Forearm Strike / Knife-Edge Slap Chop
  playPunch(onContact) {
    if (this.state !== 'idle' && this.state !== 'walking') return;
    this.state = 'striking';
    
    const side = this.direction;
    const isOrthodox = (side === 1);
    const t = 0.14 / this.def.combat.speedMultiplier;
    
    const tl = gsap.timeline({
      onComplete: () => {
        this.state = 'idle';
        this.resetJoints();
      }
    });

    // Torso pivots and coils
    tl.to(this.joints.pelvis.rotation, { y: -side * 0.2, duration: t * 0.5 }, 0);
    tl.to(this.joints.chest.rotation, { y: side * 0.35, x: 0.2, duration: t * 0.5 }, 0);
    
    // Wind up and deliver heavy forearm smash / knife-edge chop
    const leadShoulder = isOrthodox ? this.joints.leftShoulder : this.joints.rightShoulder;
    const leadElbow = isOrthodox ? this.joints.leftElbow : this.joints.rightElbow;
    const leadHand = isOrthodox ? this.joints.leftHand : this.joints.rightHand;
    
    // Swing forward with horizontal forearm chop
    tl.to(leadShoulder.rotation, { x: 1.1, y: isOrthodox ? 0.7 : -0.7, z: 0.2, duration: t }, 0);
    tl.to(leadElbow.rotation, { x: -0.4, duration: t }, 0);
    tl.to(leadHand.rotation, { x: 0.3, z: 0.4, duration: t }, 0);

    tl.call(() => { if (onContact) onContact(); }, null, t * 0.75);

    // Retract back to wrestling stance
    tl.to(leadShoulder.rotation, { x: 0.65, y: isOrthodox ? 0.35 : -0.35, duration: t }, t);
    tl.to(leadElbow.rotation, { x: -0.85, duration: t }, t);
  }

  // Discus Clothesline / Running Lariat
  playDropkick(onContact) {
    if (this.state !== 'idle' && this.state !== 'walking') return;
    this.state = 'kicking'; // maps heavy strike
    
    const side = this.direction;
    const isOrthodox = (side === 1);
    const t = 0.20 / this.def.combat.speedMultiplier;
    
    const tl = gsap.timeline({
      onComplete: () => {
        this.state = 'idle';
        this.resetJoints();
      }
    });

    // Massive windup and 180-degree upper body torque (Clothesline / Lariat)
    tl.to(this.joints.pelvis.rotation, { y: side * 0.6, duration: t }, 0);
    tl.to(this.joints.chest.rotation, { y: side * 0.5, x: 0.25, duration: t }, 0);
    
    // Clothesline arm swings outward like an iron beam!
    const rearShoulder = isOrthodox ? this.joints.rightShoulder : this.joints.leftShoulder;
    const rearElbow = isOrthodox ? this.joints.rightElbow : this.joints.leftElbow;
    
    tl.to(rearShoulder.rotation, { x: 1.3, y: isOrthodox ? -0.7 : 0.7, z: 0.5, duration: t }, 0);
    tl.to(rearElbow.rotation, { x: -0.05, duration: t }, 0); // straight arm clothesline!
    
    tl.call(() => { if (onContact) onContact(); }, null, t * 0.8);

    // Follow through and reset
    tl.to(this.joints.pelvis.rotation, { y: -side * 0.25, duration: t }, t);
    tl.to(this.joints.chest.rotation, { y: -side * 0.12, x: 0.12, duration: t }, t);
    tl.to(rearShoulder.rotation, { x: 0.55, y: isOrthodox ? -0.35 : 0.35, duration: t }, t);
    tl.to(rearElbow.rotation, { x: -1.15, duration: t }, t);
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

  // Pro Wrestling Finisher Slams (Attitude Adjustment, Rock Bottom, Spear)
  playSlammer(targetFighter, moveName, onImpact) {
    this.state = 'slamming';
    targetFighter.state = 'slammed';
    
    // Invulnerability
    this.isInvulnerable = true;
    targetFighter.isInvulnerable = true;

    const side = this.direction;
    const midX = (this.position.x + targetFighter.position.x) / 2;
    const move = (moveName || '').toUpperCase();

    const slamTimeline = gsap.timeline({
      onComplete: () => {
        this.state = 'idle';
        this.isInvulnerable = false;
        targetFighter.isInvulnerable = false;
        this.resetJoints();
        targetFighter.playKnockdown();
      }
    });

    // 1. Initial grapple lock-up
    slamTimeline.to(this.position, { x: midX - side * 0.25, duration: 0.12 }, 0);
    slamTimeline.to(targetFighter.position, { x: midX + side * 0.25, y: 0, duration: 0.12 }, 0);
    slamTimeline.to(targetFighter.modelGroup.rotation, { y: -side * (Math.PI / 2), duration: 0.12 }, 0);

    if (move.includes('ATTITUDE')) {
      // JOHN CENA: ATTITUDE ADJUSTMENT (Fireman's Carry Lift & Slam)
      // Phase 1: Duck and hoist onto shoulders
      slamTimeline.to(this.joints.leftHip.rotation, { x: 0.4, duration: 0.2 }, 0.12);
      slamTimeline.to(this.joints.rightHip.rotation, { x: 0.4, duration: 0.2 }, 0.12);
      slamTimeline.to(this.position, { y: -0.2, duration: 0.2 }, 0.12);
      
      slamTimeline.to(this.joints.leftShoulder.rotation, { x: 1.4, y: 0.3, duration: 0.25 }, 0.2);
      slamTimeline.to(this.joints.rightShoulder.rotation, { x: 1.4, y: -0.3, duration: 0.25 }, 0.2);
      
      // Target is hoisted up horizontally across shoulders
      slamTimeline.to(targetFighter.position, { x: this.position.x, y: 1.5, duration: 0.35, ease: "power2.out" }, 0.2);
      slamTimeline.to(targetFighter.modelGroup.rotation, { z: side * Math.PI * 0.45, x: 0.2, duration: 0.35 }, 0.2);

      // Phase 2: Stand tall and pose briefly
      slamTimeline.to(this.joints.leftHip.rotation, { x: -0.1, duration: 0.15 }, 0.55);
      slamTimeline.to(this.joints.rightHip.rotation, { x: -0.1, duration: 0.15 }, 0.55);
      slamTimeline.to(this.position, { y: 0, duration: 0.15 }, 0.55);

      // Phase 3: Fling target violently off shoulders down to canvas
      slamTimeline.to(this.joints.leftShoulder.rotation, { x: 0.2, y: side * 0.8, duration: 0.2 }, 0.7);
      slamTimeline.to(this.joints.chest.rotation, { y: side * 0.5, x: 0.3, duration: 0.2 }, 0.7);

      slamTimeline.to(targetFighter.position, { x: this.position.x + side * 1.6, y: 0.1, duration: 0.22, ease: "power2.in" }, 0.7);
      slamTimeline.to(targetFighter.modelGroup.rotation, { z: -side * Math.PI * 0.5, x: 0, duration: 0.22 }, 0.7);

      slamTimeline.call(() => { if (onImpact) onImpact(); }, null, 0.92);

    } else if (move.includes('ROCK')) {
      // THE ROCK: ROCK BOTTOM (Lift high and drive down with full body)
      // Phase 1: Hook neck and plant feet
      slamTimeline.to(this.joints.rightShoulder.rotation, { x: 1.2, y: -0.2, z: 0.3, duration: 0.2 }, 0.12);
      slamTimeline.to(this.joints.leftShoulder.rotation, { x: 0.8, y: 0.4, duration: 0.2 }, 0.12);

      // Phase 2: Lift opponent high into the air
      slamTimeline.to(this.position, { y: 0.25, duration: 0.35, ease: "power1.out" }, 0.25);
      slamTimeline.to(targetFighter.position, { x: this.position.x + side * 0.4, y: 1.7, duration: 0.35, ease: "power2.out" }, 0.25);
      slamTimeline.to(targetFighter.modelGroup.rotation, { x: -0.4, z: -side * 0.3, duration: 0.35 }, 0.25);

      // Phase 3: Rock Bottom slam down together!
      slamTimeline.to(this.position, { y: 0, duration: 0.2, ease: "power2.in" }, 0.6);
      slamTimeline.to(this.joints.chest.rotation, { x: 0.4, y: side * 0.2, duration: 0.2 }, 0.6);
      slamTimeline.to(targetFighter.position, { x: this.position.x + side * 1.3, y: 0.1, duration: 0.2, ease: "power2.in" }, 0.6);
      slamTimeline.to(targetFighter.modelGroup.rotation, { x: 0, z: -side * Math.PI * 0.5, duration: 0.2 }, 0.6);

      slamTimeline.call(() => { if (onImpact) onImpact(); }, null, 0.8);

    } else {
      // ROMAN REIGNS: SPEAR (Explosive Tackle Slam)
      // Phase 1: Crouch low and cock arm
      slamTimeline.to(this.position, { y: -0.2, x: this.position.x - side * 0.4, duration: 0.2 }, 0.12);
      slamTimeline.to(this.joints.chest.rotation, { x: 0.3, y: -side * 0.2, duration: 0.2 }, 0.12);

      // Phase 2: Explosive forward leap / Spear tackle!
      slamTimeline.to(this.position, { x: this.position.x + side * 1.2, y: 0.15, duration: 0.25, ease: "power3.in" }, 0.32);
      slamTimeline.to(this.joints.leftShoulder.rotation, { x: 1.3, z: 0.4, duration: 0.2 }, 0.32);
      slamTimeline.to(this.joints.rightShoulder.rotation, { x: 1.3, z: -0.4, duration: 0.2 }, 0.32);

      // Target gets tackled backwards through the air
      slamTimeline.to(targetFighter.position, { x: this.position.x + side * 1.8, y: 0.9, duration: 0.25, ease: "power1.out" }, 0.35);
      slamTimeline.to(targetFighter.modelGroup.rotation, { x: -0.6, z: -side * 0.4, duration: 0.25 }, 0.35);

      // Phase 3: Driven hard into the mat
      slamTimeline.to(this.position, { y: 0, duration: 0.18 }, 0.6);
      slamTimeline.to(targetFighter.position, { y: 0.1, duration: 0.18, ease: "power2.in" }, 0.6);
      slamTimeline.to(targetFighter.modelGroup.rotation, { x: 0, z: -side * Math.PI * 0.5, duration: 0.18 }, 0.6);

      slamTimeline.call(() => { if (onImpact) onImpact(); }, null, 0.78);
    }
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
