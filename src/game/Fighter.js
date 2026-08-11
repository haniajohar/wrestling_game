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
    
    // Materials
    const skinMat = new THREE.MeshPhysicalMaterial({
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
      color: new THREE.Color(visuals.armorColor),
      roughness: visuals.armorRoughness || 0.1,
      metalness: visuals.armorMetalness || 0.9,
      clearcoat: visuals.clearcoat || 0,
      clearcoatRoughness: visuals.clearcoatRoughness || 0,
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
    const handGeom = new THREE.SphereGeometry(0.10, 10, 10);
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

    // Chest/Abdomen Accessories
    if (this.def.id === 'john_cena') {
      const dogTagStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 10), armorMat);
      dogTagStrap.position.set(0, 0, 0);
      neckMesh.add(dogTagStrap);
      
      const dogTag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.02), armorMat);
      dogTag.position.set(0, -0.15, 0.16);
      neckMesh.add(dogTag);
    } else if (this.def.id === 'the_rock') {
      const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.02), armorMat);
      emblem.position.set(0.15, 0.2, 0.35);
      chestMesh.add(emblem);
    } else if (this.def.id === 'undertaker') {
      const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 0.08), tightsMat); // black
      strapL.position.set(0.28, 0.05, 0.36);
      chestMesh.add(strapL);
      
      const strapR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 0.08), tightsMat);
      strapR.position.set(-0.28, 0.05, 0.36);
      chestMesh.add(strapR);
    }

    // Neck
    const neckMesh = new THREE.Mesh(neckGeom, skinMat);
    neckMesh.position.y = 0.5;
    chestMesh.add(neckMesh);
    this.joints.neck = neckMesh;

    // Head
    let headColorMat = skinMat;
    if (this.def.id === 'viper') headColorMat = tightsMat; // Viper mask color
    const headMesh = new THREE.Mesh(headGeom, headColorMat);
    headMesh.position.y = 0.35;
    headMesh.castShadow = true;
    neckMesh.add(headMesh);
    this.joints.head = headMesh;

    // Head Decor (John Cena Cap, The Rock eyebrow, Undertaker long hair/hat)
    if (this.def.id === 'john_cena') {
      const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.24), armorMat);
      capBrim.position.set(0, 0.22, -0.22); // pointing backward
      capBrim.rotation.x = -Math.PI / 10;
      headMesh.add(capBrim);

      const capDome = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 12), armorMat);
      capDome.position.set(0, 0.26, -0.05);
      capDome.rotation.x = Math.PI / 10;
      headMesh.add(capDome);
    } else if (this.def.id === 'the_rock') {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.04, 0.02), hairMat);
      brow.position.set(0.08, 0.12, 0.26);
      brow.rotation.z = 0.15; // cocked eyebrow
      headMesh.add(brow);
    } else if (this.def.id === 'undertaker') {
      const hairL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.22), hairMat);
      hairL.position.set(0.26, -0.25, 0.05);
      headMesh.add(hairL);

      const hairR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.22), hairMat);
      hairR.position.set(-0.26, -0.25, 0.05);
      headMesh.add(hairR);

      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.02, 16), tightsMat); // black
      brim.position.set(0, 0.32, 0);
      headMesh.add(brim);

      const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.25, 12), tightsMat);
      hatCrown.position.set(0, 0.44, 0);
      headMesh.add(hatCrown);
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

      // Wrestler-specific wristbands/elbow pads/tattoos
      let wristBandMat = bootsMat; 
      if (this.def.id === 'john_cena') wristBandMat = armorMat; // Green Cena bands
      else if (this.def.id === 'undertaker' && emissiveMat) wristBandMat = emissiveMat; // Purple glowing bands

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.15, 10), wristBandMat);
      band.position.y = 0.05;
      handGroup.add(band);

      // Add elbow pads for The Rock
      if (this.def.id === 'the_rock') {
        const elbowPad = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.24, 12), bootsMat); 
        elbowJoint.add(elbowPad);
      }
      
      // Add tribal shoulder tattoo for The Rock
      if (this.def.id === 'the_rock' && !isLeft) {
        const tattoo = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.22, 12), bootsMat);
        tattoo.position.set(0, -0.06, 0);
        shoulderJoint.add(tattoo);
      }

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
  }

  resetJoints() {
    // Default Fighting Stance angles
    const sideFactor = 1; // standard orientations
    
    // Reset rotations
    this.joints.pelvis.rotation.set(0, 0, 0);
    this.joints.abdomen.rotation.set(0, 0, 0);
    this.joints.chest.rotation.set(0.08, 0, 0); // slightly hunched forward
    this.joints.neck.rotation.set(0, 0, 0);
    this.joints.head.rotation.set(-0.05, 0, 0);
    
    // Arms slightly raised in blocking/guard pose
    this.joints.leftShoulder.rotation.set(0.3, 0, 0.4);
    this.joints.leftElbow.rotation.set(-1.2, 0, 0);
    this.joints.leftHand.rotation.set(0, 0, 0);

    this.joints.rightShoulder.rotation.set(0.3, 0, -0.4);
    this.joints.rightElbow.rotation.set(-1.2, 0, 0);
    this.joints.rightHand.rotation.set(0, 0, 0);

    // Legs standing, feet flat
    this.joints.leftHip.rotation.set(-0.1, 0, 0.05);
    this.joints.leftKnee.rotation.set(0.2, 0, 0);
    this.joints.leftFoot.rotation.set(-0.1, 0, 0);

    this.joints.rightHip.rotation.set(-0.1, 0, -0.05);
    this.joints.rightKnee.rotation.set(0.2, 0, 0);
    this.joints.rightFoot.rotation.set(-0.1, 0, 0);

    // Look in combat direction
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
      const time = Date.now() * 0.003 * this.def.combat.speedMultiplier;
      this.joints.pelvis.position.y = 1.35 + Math.sin(time) * 0.02;
      this.joints.leftShoulder.rotation.z = 0.4 + Math.sin(time * 0.5) * 0.05;
      this.joints.rightShoulder.rotation.z = -0.4 - Math.sin(time * 0.5) * 0.05;
      this.joints.chest.rotation.x = 0.08 + Math.sin(time) * 0.015;
    } else if (this.state === 'walking') {
      const time = Date.now() * 0.01 * this.def.combat.speedMultiplier;
      this.joints.pelvis.position.y = 1.35 + Math.abs(Math.sin(time * 2)) * 0.04;
      
      // Swing hips
      this.joints.leftHip.rotation.x = -0.1 + Math.sin(time) * 0.45;
      this.joints.rightHip.rotation.x = -0.1 - Math.sin(time) * 0.45;
      
      // Knee bend relative to thigh
      this.joints.leftKnee.rotation.x = 0.2 + (Math.sin(time + Math.PI/2) > 0 ? Math.sin(time + Math.PI/2) * 0.4 : 0);
      this.joints.rightKnee.rotation.x = 0.2 + (Math.sin(time - Math.PI/2) > 0 ? Math.sin(time - Math.PI/2) * 0.4 : 0);
      
      // Swing arms
      this.joints.leftShoulder.rotation.x = 0.3 - Math.sin(time) * 0.3;
      this.joints.rightShoulder.rotation.x = 0.3 + Math.sin(time) * 0.3;
    }
  }

  // Animation Actions
  playPunch(onContact) {
    if (this.state !== 'idle' && this.state !== 'walking') return;
    this.state = 'striking';
    
    // Quick punch animation using GSAP
    const t = 0.15 / this.def.combat.speedMultiplier;
    const tl = gsap.timeline({
      onComplete: () => {
        this.state = 'idle';
        this.resetJoints();
      }
    });

    // Twist body
    tl.to(this.joints.abdomen.rotation, { y: -this.direction * 0.4, duration: t }, 0);
    tl.to(this.joints.chest.rotation, { x: 0.15, y: -this.direction * 0.2, duration: t }, 0);
    
    // Punching arm extends (Right arm punches)
    const armShoulder = this.isPlayer ? this.joints.rightShoulder : this.joints.leftShoulder;
    const armElbow = this.isPlayer ? this.joints.rightElbow : this.joints.leftElbow;
    
    tl.to(armShoulder.rotation, { x: 1.4, z: -this.direction * 0.1, duration: t }, 0);
    tl.to(armElbow.rotation, { x: -0.1, duration: t }, 0);
    
    // Opposite arm guards
    const guardShoulder = this.isPlayer ? this.joints.leftShoulder : this.joints.rightShoulder;
    tl.to(guardShoulder.rotation, { x: 0.5, z: this.direction * 0.5, duration: t }, 0);

    // Call contact function midway
    tl.call(() => { if (onContact) onContact(); }, null, t * 0.8);
    
    // Return to stance
    tl.to(this.joints.abdomen.rotation, { y: 0, duration: t }, t);
    tl.to(this.joints.chest.rotation, { x: 0.08, y: 0, duration: t }, t);
    tl.to(armShoulder.rotation, { x: 0.3, z: -this.direction * 0.4, duration: t }, t);
    tl.to(armElbow.rotation, { x: -1.2, duration: t }, t);
  }

  playDropkick(onContact) {
    if (this.state !== 'idle' && this.state !== 'walking') return;
    this.state = 'kicking';
    
    const t = 0.25 / this.def.combat.speedMultiplier;
    const tl = gsap.timeline({
      onComplete: () => {
        this.state = 'idle';
        this.resetJoints();
      }
    });

    // Jump up
    tl.to(this.position, { y: 0.6, duration: t, ease: "power1.out" }, 0);
    
    // Lean torso back
    tl.to(this.joints.pelvis.rotation, { z: -this.direction * 0.5, duration: t }, 0);
    tl.to(this.joints.chest.rotation, { x: -0.2, duration: t }, 0);
    
    // Extend legs (Right leg kicks)
    const kickLeg = this.isPlayer ? this.joints.rightHip : this.joints.leftHip;
    const kickKnee = this.isPlayer ? this.joints.rightKnee : this.joints.leftKnee;
    
    tl.to(kickLeg.rotation, { x: 1.2, duration: t }, 0);
    tl.to(kickKnee.rotation, { x: 0, duration: t }, 0);
    
    // Other leg folds slightly
    const folLeg = this.isPlayer ? this.joints.leftHip : this.joints.rightHip;
    const folKnee = this.isPlayer ? this.joints.leftKnee : this.joints.rightKnee;
    tl.to(folLeg.rotation, { x: 0.5, duration: t }, 0);
    tl.to(folKnee.rotation, { x: 1.0, duration: t }, 0);

    tl.call(() => { if (onContact) onContact(); }, null, t * 0.8);

    // Retract and Fall back
    tl.to(this.position, { y: 0, duration: t, ease: "power1.in" }, t);
    tl.to(this.joints.pelvis.rotation, { z: 0, duration: t }, t);
    tl.to(kickLeg.rotation, { x: -0.1, duration: t }, t);
    tl.to(kickKnee.rotation, { x: 0.2, duration: t }, t);
    tl.to(folLeg.rotation, { x: -0.1, duration: t }, t);
    tl.to(folKnee.rotation, { x: 0.2, duration: t }, t);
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

  // Slam Animation (Performs lifting/slamming of target)
  playSlammer(targetFighter, moveName, onImpact) {
    this.state = 'slamming';
    targetFighter.state = 'slammed';
    
    // Invulnerability
    this.isInvulnerable = true;
    targetFighter.isInvulnerable = true;

    const t = 0.5; // Lift duration
    const slamTimeline = gsap.timeline({
      onComplete: () => {
        this.state = 'idle';
        this.isInvulnerable = false;
        targetFighter.isInvulnerable = false;
        this.resetJoints();
        targetFighter.playKnockdown();
      }
    });

    // 1. Position them together
    const midX = (this.position.x + targetFighter.position.x) / 2;
    slamTimeline.to(this.position, { x: midX, duration: 0.1 }, 0);
    // Opponent stands in front
    slamTimeline.to(targetFighter.position, { x: midX + this.direction * 0.5, y: 0, duration: 0.1 }, 0);
    slamTimeline.to(targetFighter.modelGroup.rotation, { y: -this.direction * (Math.PI / 2), duration: 0.1 }, 0);

    // 2. LIFT PHASE (Attacker lifts defender above head)
    // Attacker squats and lifts
    slamTimeline.to(this.joints.leftHip.rotation, { x: 0.4, duration: 0.2 }, 0.1);
    slamTimeline.to(this.joints.rightHip.rotation, { x: 0.4, duration: 0.2 }, 0.1);
    slamTimeline.to(this.position, { y: -0.15, duration: 0.2 }, 0.1); // squat down

    // Arms up to lift
    slamTimeline.to(this.joints.leftShoulder.rotation, { x: 1.8, y: 0.1, duration: t }, 0.3);
    slamTimeline.to(this.joints.rightShoulder.rotation, { x: 1.8, y: -0.1, duration: t }, 0.3);
    slamTimeline.to(this.joints.leftElbow.rotation, { x: -0.1, duration: t }, 0.3);
    slamTimeline.to(this.joints.rightElbow.rotation, { x: -0.1, duration: t }, 0.3);
    
    // Attacker stands up high
    slamTimeline.to(this.joints.leftHip.rotation, { x: -0.05, duration: t }, 0.3);
    slamTimeline.to(this.joints.rightHip.rotation, { x: -0.05, duration: t }, 0.3);
    slamTimeline.to(this.position, { y: 0.1, duration: t }, 0.3);
    
    // Defender gets lifted high and inverted
    slamTimeline.to(targetFighter.position, { 
      x: this.position.x + this.direction * 0.2, 
      y: 1.8, 
      duration: t, 
      ease: "power2.out" 
    }, 0.3);
    
    // Rotate defender upside down
    slamTimeline.to(targetFighter.modelGroup.rotation, { 
      x: Math.PI * 0.9, 
      duration: t, 
      ease: "power1.inOut" 
    }, 0.3);

    // 3. SLAM DOWN PHASE (Fast descent)
    const slamT = 0.2;
    // Attacker pulls arms down
    slamTimeline.to(this.joints.leftShoulder.rotation, { x: 0.5, duration: slamT }, 0.3 + t);
    slamTimeline.to(this.joints.rightShoulder.rotation, { x: 0.5, duration: slamT }, 0.3 + t);
    slamTimeline.to(this.joints.chest.rotation, { x: 0.4, duration: slamT }, 0.3 + t);
    slamTimeline.to(this.position, { y: 0, duration: slamT }, 0.3 + t);

    // Defender gets slammed onto the canvas hard
    slamTimeline.to(targetFighter.position, { 
      x: this.position.x + this.direction * 1.5, 
      y: 0.1, 
      duration: slamT, 
      ease: "power2.in" 
    }, 0.3 + t);
    
    slamTimeline.to(targetFighter.modelGroup.rotation, { 
      x: 0, 
      z: -this.direction * Math.PI * 0.5, // Lying flat sideways/backwards
      duration: slamT 
    }, 0.3 + t);

    // 4. IMPACT
    slamTimeline.call(() => {
      if (onImpact) onImpact();
    }, null, 0.3 + t + slamT);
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
