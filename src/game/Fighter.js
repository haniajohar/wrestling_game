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
    this.joints = {};
    
    this.createModel();
    this.scene.add(this.modelGroup);
    this.resetJoints();
  }

  createModel() {
    const visuals = this.def.visuals;
    const hScale = visuals.heightScale || 1.0;
    const wScale = visuals.widthScale || 1.0;
    this.fighterGroup.scale.set(wScale, hScale, wScale);

    // 1. PBR Materials for Authentic 3D Boxers
    const skinMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(visuals.skinColor || '#734c32'),
      roughness: 0.36,
      metalness: 0.05,
    });
    this.skinMat = skinMat;

    const hairMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(visuals.hairColor || '#111111'),
      roughness: 0.88,
      metalness: 0.04,
    });

    const trunksMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(visuals.trunksColor || '#f8fafc'),
      roughness: 0.35,
      metalness: 0.12,
    });

    const waistbandMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(visuals.waistbandColor || '#0f172a'),
      roughness: 0.40,
      metalness: 0.08,
    });

    const trunksTrimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(visuals.trunksTrimColor || '#0f172a'),
      roughness: 0.35,
      metalness: 0.10,
    });

    const gloveMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(visuals.glovesColor || '#dc2626'),
      roughness: 0.22,
      metalness: 0.12,
    });
    this.gloveMat = gloveMat;

    const wrapMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f8fafc'),
      roughness: 0.65,
      metalness: 0.0,
    });

    const bootsMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(visuals.bootsColor || '#f8fafc'),
      roughness: 0.32,
      metalness: 0.08,
    });

    const soleMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#e2e8f0'),
      roughness: 0.85,
      metalness: 0.0,
    });

    const socksMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(visuals.socksColor || '#f8fafc'),
      roughness: 0.72,
      metalness: 0.0,
    });

    const goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#fbbf24'),
      roughness: 0.20,
      metalness: 0.85,
    });

    // 2. Realistic Dynamic Ring Floor Drop Shadow
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d');
    const grad = sctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.7)');
    grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.35)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 128, 128);

    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(1.6 * wScale, 0.95);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.75,
      depthWrite: false
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.position.y = 0.02;
    this.modelGroup.add(this.shadowMesh);

    // 3. HIERARCHICAL 3D SKELETAL RIG
    // A. Root / Pelvis (Center of gravity at y = 1.25)
    const root = new THREE.Group();
    root.position.y = 1.25;
    this.fighterGroup.add(root);
    this.joints.root = root;

    // Elastic Championship Waistband Ring
    const waistGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.14, 16);
    const waistMesh = new THREE.Mesh(waistGeo, waistbandMat);
    waistMesh.position.y = 0.04;
    waistMesh.castShadow = true;
    root.add(waistMesh);

    // Championship Gold Belt Emblem
    const patchGeo = new THREE.BoxGeometry(0.12, 0.07, 0.03);
    const patchMesh = new THREE.Mesh(patchGeo, goldMat);
    patchMesh.position.set(0, 0.04, 0.33);
    root.add(patchMesh);

    // 3D Flared Boxing Shorts (Left & Right Leg Bells)
    const shortLegGeo = new THREE.CylinderGeometry(0.20, 0.25, 0.44, 14);
    const leftShort = new THREE.Mesh(shortLegGeo, trunksMat);
    leftShort.position.set(0.16, -0.22, 0);
    leftShort.castShadow = true;
    root.add(leftShort);

    const rightShort = new THREE.Mesh(shortLegGeo, trunksMat);
    rightShort.position.set(-0.16, -0.22, 0);
    rightShort.castShadow = true;
    root.add(rightShort);

    // Trunks Side Racing Stripes
    const stripeGeo = new THREE.BoxGeometry(0.04, 0.44, 0.02);
    const leftStripe = new THREE.Mesh(stripeGeo, trunksTrimMat);
    leftStripe.position.set(0.25, -0.22, 0);
    leftStripe.rotation.y = Math.PI / 2;
    root.add(leftStripe);

    const rightStripe = new THREE.Mesh(stripeGeo, trunksTrimMat);
    rightStripe.position.set(-0.25, -0.22, 0);
    rightStripe.rotation.y = Math.PI / 2;
    root.add(rightStripe);

    // B. Spine & Torso Core
    const spine = new THREE.Group();
    spine.position.y = 0.18;
    root.add(spine);
    this.joints.spine = spine;

    // Abdomen core cylinder
    const abCoreGeo = new THREE.CylinderGeometry(0.31, 0.28, 0.32, 16);
    const abCoreMesh = new THREE.Mesh(abCoreGeo, skinMat);
    abCoreMesh.position.y = 0.04;
    abCoreMesh.castShadow = true;
    spine.add(abCoreMesh);

    // 3D Sculpted 6-Pack Abdominal Wall (Beveled Organic Tiles)
    const abShape = new THREE.Shape();
    abShape.moveTo(0.01, 0.035);
    abShape.quadraticCurveTo(0.10, 0.035, 0.10, -0.035);
    abShape.quadraticCurveTo(0.01, -0.035, 0.01, -0.035);
    abShape.closePath();
    const abTileGeo = new THREE.ExtrudeGeometry(abShape, {
      depth: 0.02,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.012,
      bevelThickness: 0.012
    });
    abTileGeo.computeVertexNormals();

    for (let row = 0; row < 3; row++) {
      const leftAb = new THREE.Mesh(abTileGeo, skinMat);
      leftAb.position.set(0.015, 0.09 - row * 0.082, 0.25);
      leftAb.castShadow = true;
      spine.add(leftAb);

      const rightAb = new THREE.Mesh(abTileGeo, skinMat);
      rightAb.position.set(-0.015, 0.09 - row * 0.082, 0.25);
      rightAb.scale.x = -1;
      rightAb.castShadow = true;
      spine.add(rightAb);
    }

    // C. Chest / Upper Torso (Muscular Heavyweight V-Taper)
    const chestScale = visuals.chestScale || 1.0;
    const chest = new THREE.Group();
    chest.position.y = 0.32;
    spine.add(chest);
    this.joints.chest = chest;

    const chestCoreGeo = new THREE.CylinderGeometry(0.36 * chestScale, 0.29 * chestScale, 0.46, 20);
    chestCoreGeo.scale(1.06, 1.0, 0.88);
    const chestMesh = new THREE.Mesh(chestCoreGeo, skinMat);
    chestMesh.position.y = 0.12;
    chestMesh.castShadow = true;
    chest.add(chestMesh);

    // Anatomical 3D Beveled Pectoral Major Plates
    const leftPecShape = new THREE.Shape();
    leftPecShape.moveTo(0.01, 0.11);
    leftPecShape.lineTo(0.23 * chestScale, 0.09);
    leftPecShape.quadraticCurveTo(0.26 * chestScale, 0.02, 0.22 * chestScale, -0.08);
    leftPecShape.quadraticCurveTo(0.12 * chestScale, -0.12, 0.01, -0.09);
    leftPecShape.closePath();
    const leftPecGeo = new THREE.ExtrudeGeometry(leftPecShape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.018,
      bevelThickness: 0.02
    });
    leftPecGeo.computeVertexNormals();
    const leftPec = new THREE.Mesh(leftPecGeo, skinMat);
    leftPec.position.set(0.01, 0.10, 0.22);
    leftPec.rotation.set(0.06, -0.12, -0.06);
    leftPec.castShadow = true;
    chest.add(leftPec);

    const rightPecShape = new THREE.Shape();
    rightPecShape.moveTo(-0.01, 0.11);
    rightPecShape.lineTo(-0.23 * chestScale, 0.09);
    rightPecShape.quadraticCurveTo(-0.26 * chestScale, 0.02, -0.22 * chestScale, -0.08);
    rightPecShape.quadraticCurveTo(-0.12 * chestScale, -0.12, -0.01, -0.09);
    rightPecShape.closePath();
    const rightPecGeo = new THREE.ExtrudeGeometry(rightPecShape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.018,
      bevelThickness: 0.02
    });
    rightPecGeo.computeVertexNormals();
    const rightPec = new THREE.Mesh(rightPecGeo, skinMat);
    rightPec.position.set(-0.01, 0.10, 0.22);
    rightPec.rotation.set(0.06, 0.12, 0.06);
    rightPec.castShadow = true;
    chest.add(rightPec);

    // Trapezius & Neck Slope
    const trapGeo = new THREE.CylinderGeometry(0.16, 0.30, 0.15, 16);
    trapGeo.scale(1.35, 1.0, 0.8);
    const trapMesh = new THREE.Mesh(trapGeo, skinMat);
    trapMesh.position.set(0, 0.27, -0.02);
    chest.add(trapMesh);

    // D. Neck & 3D Head
    const neck = new THREE.Group();
    neck.position.y = 0.32;
    chest.add(neck);
    this.joints.neck = neck;

    const neckGeo = new THREE.CylinderGeometry(0.14, 0.17, 0.20, 14);
    const neckMesh = new THREE.Mesh(neckGeo, skinMat);
    neckMesh.position.y = 0.06;
    neckMesh.castShadow = true;
    neck.add(neckMesh);

    const head = this.create3DHead(visuals, skinMat, hairMat);
    head.position.y = 0.24;
    neck.add(head);
    this.joints.head = head;

    // E. Articulated 3D Arms & Volumetric Boxing Gloves
    const shoulderSpread = 0.44 * (visuals.shoulderWidth || 1.0);

    // Left Arm (Orthodox Lead Arm)
    const leftShoulder = new THREE.Group();
    leftShoulder.position.set(shoulderSpread, 0.20, 0);
    chest.add(leftShoulder);
    this.joints.leftShoulder = leftShoulder;

    const deltGeo = new THREE.SphereGeometry(0.16, 14, 14);
    const leftDelt = new THREE.Mesh(deltGeo, skinMat);
    leftDelt.castShadow = true;
    leftShoulder.add(leftDelt);

    const armGeo = new THREE.CylinderGeometry(0.125, 0.108, 0.36, 14);
    const leftUpperArm = new THREE.Mesh(armGeo, skinMat);
    leftUpperArm.position.y = -0.18;
    leftUpperArm.castShadow = true;
    leftShoulder.add(leftUpperArm);

    const leftElbow = new THREE.Group();
    leftElbow.position.y = -0.36;
    leftShoulder.add(leftElbow);
    this.joints.leftElbow = leftElbow;

    const forearmGeo = new THREE.CylinderGeometry(0.115, 0.095, 0.32, 14);
    const leftForearm = new THREE.Mesh(forearmGeo, skinMat);
    leftForearm.position.y = -0.16;
    leftForearm.castShadow = true;
    leftElbow.add(leftForearm);

    const leftWrist = new THREE.Group();
    leftWrist.position.y = -0.32;
    leftElbow.add(leftWrist);
    this.joints.leftWrist = leftWrist;

    const leftGlove = this.createBoxingGlove(true, gloveMat, wrapMat);
    leftWrist.add(leftGlove);
    this.joints.leftGlove = leftGlove;

    // Right Arm (Orthodox Power Arm)
    const rightShoulder = new THREE.Group();
    rightShoulder.position.set(-shoulderSpread, 0.20, 0);
    chest.add(rightShoulder);
    this.joints.rightShoulder = rightShoulder;

    const rightDelt = new THREE.Mesh(deltGeo, skinMat);
    rightDelt.castShadow = true;
    rightShoulder.add(rightDelt);

    const rightUpperArm = new THREE.Mesh(armGeo, skinMat);
    rightUpperArm.position.y = -0.18;
    rightUpperArm.castShadow = true;
    rightShoulder.add(rightUpperArm);

    const rightElbow = new THREE.Group();
    rightElbow.position.y = -0.36;
    rightShoulder.add(rightElbow);
    this.joints.rightElbow = rightElbow;

    const rightForearm = new THREE.Mesh(forearmGeo, skinMat);
    rightForearm.position.y = -0.16;
    rightForearm.castShadow = true;
    rightElbow.add(rightForearm);

    const rightWrist = new THREE.Group();
    rightWrist.position.y = -0.32;
    rightElbow.add(rightWrist);
    this.joints.rightWrist = rightWrist;

    const rightGlove = this.createBoxingGlove(false, gloveMat, wrapMat);
    rightWrist.add(rightGlove);
    this.joints.rightGlove = rightGlove;

    // F. Articulated 3D Legs & High-Top Boxing Boots
    // Left Leg
    const leftHip = new THREE.Group();
    leftHip.position.set(0.18, -0.16, 0);
    root.add(leftHip);
    this.joints.leftHip = leftHip;

    const thighGeo = new THREE.CylinderGeometry(0.165, 0.135, 0.44, 14);
    const leftThigh = new THREE.Mesh(thighGeo, skinMat);
    leftThigh.position.y = -0.22;
    leftThigh.castShadow = true;
    leftHip.add(leftThigh);

    const leftKnee = new THREE.Group();
    leftKnee.position.y = -0.44;
    leftHip.add(leftKnee);
    this.joints.leftKnee = leftKnee;

    const calfGeo = new THREE.CylinderGeometry(0.138, 0.108, 0.40, 14);
    const leftCalf = new THREE.Mesh(calfGeo, skinMat);
    leftCalf.position.y = -0.20;
    leftCalf.castShadow = true;
    leftKnee.add(leftCalf);

    const leftBoot = this.createBoxingBoot(true, bootsMat, soleMat, socksMat, visuals);
    leftBoot.position.y = -0.40;
    leftKnee.add(leftBoot);
    this.joints.leftBoot = leftBoot;

    // Right Leg
    const rightHip = new THREE.Group();
    rightHip.position.set(-0.18, -0.16, 0);
    root.add(rightHip);
    this.joints.rightHip = rightHip;

    const rightThigh = new THREE.Mesh(thighGeo, skinMat);
    rightThigh.position.y = -0.22;
    rightThigh.castShadow = true;
    rightHip.add(rightThigh);

    const rightKnee = new THREE.Group();
    rightKnee.position.y = -0.44;
    rightHip.add(rightKnee);
    this.joints.rightKnee = rightKnee;

    const rightCalf = new THREE.Mesh(calfGeo, skinMat);
    rightCalf.position.y = -0.20;
    rightCalf.castShadow = true;
    rightKnee.add(rightCalf);

    const rightBoot = this.createBoxingBoot(false, bootsMat, soleMat, socksMat, visuals);
    rightBoot.position.y = -0.40;
    rightKnee.add(rightBoot);
    this.joints.rightBoot = rightBoot;

    // Set initial orientation facing opponent
    this.alignFighterOrientation();
  }

  create3DHead(visuals, skinMat, hairMat) {
    const headGroup = new THREE.Group();
    const textureLoader = new THREE.TextureLoader();

    // 1. Cranium Core (Athletic Head Sculpt)
    const headGeo = new THREE.SphereGeometry(0.225, 20, 18);
    headGeo.scale(0.96, 1.15, 1.02);
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    headMesh.castShadow = true;
    headGroup.add(headMesh);

    // 2. Sculpted Boxer Jaw & Chin (Smooth Tapered Mandible)
    const jawGeo = new THREE.CylinderGeometry(0.18, 0.13, 0.16, 16);
    jawGeo.scale(1.0, 1.0, 0.88);
    const jawMesh = new THREE.Mesh(jawGeo, skinMat);
    jawMesh.position.set(0, -0.11, 0.06);
    jawMesh.rotation.x = -0.14;
    jawMesh.castShadow = true;
    headGroup.add(jawMesh);

    // 3. 3D Front Face Plate with High-Definition Likeness (Full Anatomical Coverage)
    if (visuals.faceTexture) {
      const faceTex = textureLoader.load(visuals.faceTexture);
      faceTex.colorSpace = THREE.SRGBColorSpace;
      
      // Curved frontal face mesh that conforms smoothly to the cranium
      const faceGeo = new THREE.PlaneGeometry(0.48, 0.52, 16, 16);
      const posAttr = faceGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const y = posAttr.getY(i);
        const z = -((x * x * 1.5) + (y * y * 0.28));
        posAttr.setZ(i, z);
      }
      faceGeo.computeVertexNormals();

      const faceMat = new THREE.MeshStandardMaterial({
        map: faceTex,
        roughness: 0.36,
        metalness: 0.04,
        transparent: true,
        alphaTest: 0.02,
        depthWrite: true,
      });

      const faceMesh = new THREE.Mesh(faceGeo, faceMat);
      faceMesh.position.set(0, 0.01, 0.222);
      headGroup.add(faceMesh);
    }

    // 4. Sculpted 3D Hair / Crown (Positioned on top & rear skull)
    if (visuals.hairStyle === 'wavy') {
      // Rocky Balboa - Italian Stallion wavy curls on top and back
      const hairCrownGeo = new THREE.SphereGeometry(0.245, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.36);
      hairCrownGeo.scale(1.05, 1.15, 1.1);
      const hairCrown = new THREE.Mesh(hairCrownGeo, hairMat);
      hairCrown.position.set(0, 0.06, -0.04);
      headGroup.add(hairCrown);
    } else if (visuals.hairStyle === 'fade') {
      // Muhammad Ali - Clean rounded afro fade crown
      const afroGeo = new THREE.SphereGeometry(0.242, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.34);
      afroGeo.scale(1.02, 1.12, 1.05);
      const afro = new THREE.Mesh(afroGeo, hairMat);
      afro.position.set(0, 0.05, -0.03);
      headGroup.add(afro);
    } else {
      // Mike Tyson - Close buzzcut skull cap (face tattoo is seamlessly integrated in face texture)
      const buzzGeo = new THREE.SphereGeometry(0.236, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.32);
      buzzGeo.scale(1.01, 1.1, 1.03);
      const buzz = new THREE.Mesh(buzzGeo, hairMat);
      buzz.position.set(0, 0.04, -0.02);
      headGroup.add(buzz);
    }

    return headGroup;
  }

  createBoxingGlove(isLeft, gloveMat, wrapMat) {
    const gloveGroup = new THREE.Group();
    const side = isLeft ? 1 : -1;

    // 1. Athletic wrist wrap tape
    const wrapGeo = new THREE.CylinderGeometry(0.125, 0.125, 0.14, 14);
    const wrapMesh = new THREE.Mesh(wrapGeo, wrapMat);
    wrapMesh.position.y = 0.04;
    wrapMesh.castShadow = true;
    gloveGroup.add(wrapMesh);

    // 2. Glove wrist collar cuff
    const collarGeo = new THREE.CylinderGeometry(0.145, 0.135, 0.10, 14);
    const collarMesh = new THREE.Mesh(collarGeo, gloveMat);
    collarMesh.position.y = -0.06;
    collarMesh.castShadow = true;
    gloveGroup.add(collarMesh);

    // 3. Volumetric Rounded Leather Fist Cushion
    const fistGeo = new THREE.SphereGeometry(0.18, 18, 16);
    fistGeo.scale(1.05, 1.25, 1.25);
    const fistMesh = new THREE.Mesh(fistGeo, gloveMat);
    fistMesh.position.set(0, -0.22, 0.04);
    fistMesh.castShadow = true;
    gloveGroup.add(fistMesh);

    // 4. Contoured Knuckle Peak
    const knuckleGeo = new THREE.BoxGeometry(0.24, 0.14, 0.16);
    const knuckleMesh = new THREE.Mesh(knuckleGeo, gloveMat);
    knuckleMesh.position.set(0, -0.26, 0.14);
    knuckleMesh.rotation.x = 0.2;
    knuckleMesh.castShadow = true;
    gloveGroup.add(knuckleMesh);

    // 5. Thumb Pod
    const thumbGeo = new THREE.CapsuleGeometry(0.065, 0.11, 8, 8);
    const thumbMesh = new THREE.Mesh(thumbGeo, gloveMat);
    thumbMesh.position.set(-side * 0.12, -0.20, 0.08);
    thumbMesh.rotation.z = side * 0.45;
    thumbMesh.rotation.x = 0.3;
    thumbMesh.castShadow = true;
    gloveGroup.add(thumbMesh);

    // 6. Brand Patch on back of glove wrist
    const brandGeo = new THREE.PlaneGeometry(0.09, 0.05);
    const brandMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const brandMesh = new THREE.Mesh(brandGeo, brandMat);
    brandMesh.position.set(0, -0.06, -0.14);
    brandMesh.rotation.y = Math.PI;
    gloveGroup.add(brandMesh);

    return gloveGroup;
  }

  createBoxingBoot(isLeft, bootsMat, soleMat, socksMat, visuals) {
    const bootGroup = new THREE.Group();

    // 1. Ring Sock (above boot)
    const sockGeo = new THREE.CylinderGeometry(0.132, 0.122, 0.22, 14);
    const sockMesh = new THREE.Mesh(sockGeo, socksMat);
    sockMesh.position.y = 0.16;
    sockMesh.castShadow = true;
    bootGroup.add(sockMesh);

    // Rocky Balboa's iconic red & blue sock stripes
    if (visuals.sockStripe1) {
      const s1Mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(visuals.sockStripe1), roughness: 0.5 });
      const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.133, 0.03, 14), s1Mat);
      s1.position.y = 0.23;
      bootGroup.add(s1);
    }
    if (visuals.sockStripe2) {
      const s2Mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(visuals.sockStripe2), roughness: 0.5 });
      const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.134, 0.132, 0.03, 14), s2Mat);
      s2.position.y = 0.19;
      bootGroup.add(s2);
    }

    // 2. High-Top Boot Ankle Shaft
    const shaftGeo = new THREE.CylinderGeometry(0.128, 0.118, 0.22, 14);
    const shaftMesh = new THREE.Mesh(shaftGeo, bootsMat);
    shaftMesh.position.y = 0.02;
    shaftMesh.castShadow = true;
    bootGroup.add(shaftMesh);

    // 3. Boot Foot Upper
    const footGeo = new THREE.BoxGeometry(0.20, 0.14, 0.36);
    const footMesh = new THREE.Mesh(footGeo, bootsMat);
    footMesh.position.set(0, -0.09, 0.08);
    footMesh.castShadow = true;
    bootGroup.add(footMesh);

    // 4. Rounded Toe Cap
    const toeGeo = new THREE.SphereGeometry(0.095, 10, 8);
    toeGeo.scale(1.0, 0.7, 1.0);
    const toeMesh = new THREE.Mesh(toeGeo, bootsMat);
    toeMesh.position.set(0, -0.10, 0.24);
    toeMesh.castShadow = true;
    bootGroup.add(toeMesh);

    // 5. White Rubber Traction Sole (resting directly on canvas floor)
    const soleGeo = new THREE.BoxGeometry(0.22, 0.045, 0.42);
    const soleMesh = new THREE.Mesh(soleGeo, soleMat);
    soleMesh.position.set(0, -0.16, 0.09);
    soleMesh.receiveShadow = true;
    bootGroup.add(soleMesh);

    // 6. Front Lacing Accent
    const laceGeo = new THREE.BoxGeometry(0.06, 0.18, 0.02);
    const laceMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(visuals.bootsTrimColor || '#ffffff'), roughness: 0.4 });
    const laceMesh = new THREE.Mesh(laceGeo, laceMat);
    laceMesh.position.set(0, 0.01, 0.13);
    bootGroup.add(laceMesh);

    return bootGroup;
  }

  alignFighterOrientation() {
    // Both fighters maintain positive scale.x = 1 to preserve normal vectors and lighting
    this.fighterGroup.scale.x = 1;
    // Direction: 1 = facing right (+X, toward opponent), -1 = facing left (-X, toward opponent)
    // Angled 3/4 toward the broadcast camera so facial likeness and muscular anatomy are fully visible
    if (this.direction === 1) {
      this.fighterGroup.rotation.y = 0.35; 
    } else {
      this.fighterGroup.rotation.y = -0.35;
    }
  }

  setGloveGlow(active) {
    if (!this.gloveMat) return;
    if (active) {
      this.gloveMat.emissive = new THREE.Color('#00f0ff');
      this.gloveMat.emissiveIntensity = 2.4;
    } else {
      this.gloveMat.emissive = new THREE.Color('#000000');
      this.gloveMat.emissiveIntensity = 0;
    }
  }

  resetJoints() {
    if (!this.joints.root) return;

    this.alignFighterOrientation();
    const isOrthodox = (this.direction === 1);

    // Root height & stance
    gsap.to(this.joints.root.position, { x: 0, y: 1.25, z: 0, duration: 0.18 });
    gsap.to(this.joints.root.rotation, { x: 0, y: (isOrthodox ? 0.08 : -0.08), z: 0, duration: 0.18 });

    // Torso & Chin
    gsap.to(this.joints.spine.rotation, { x: 0.04, y: 0, z: 0, duration: 0.18 });
    gsap.to(this.joints.chest.rotation, { x: 0.06, y: (isOrthodox ? 0.08 : -0.08), z: 0, duration: 0.18 });
    gsap.to(this.joints.head.rotation, { x: 0.06, y: (isOrthodox ? -0.15 : 0.15), z: 0, duration: 0.18 });

    // Lead Arm (extended forward in active guard)
    const leadShoulder = isOrthodox ? this.joints.leftShoulder : this.joints.rightShoulder;
    const leadElbow = isOrthodox ? this.joints.leftElbow : this.joints.rightElbow;
    const leadWrist = isOrthodox ? this.joints.leftWrist : this.joints.rightWrist;
    gsap.to(leadShoulder.rotation, { x: 0.85, y: 0.25, z: -0.15, duration: 0.18 });
    gsap.to(leadElbow.rotation, { x: -1.75, y: 0, z: 0, duration: 0.18 });
    gsap.to(leadWrist.rotation, { x: 0.25, y: 0, z: 0, duration: 0.18 });

    // Rear Arm (tucked tight to chin and ribs)
    const rearShoulder = isOrthodox ? this.joints.rightShoulder : this.joints.leftShoulder;
    const rearElbow = isOrthodox ? this.joints.rightElbow : this.joints.leftElbow;
    const rearWrist = isOrthodox ? this.joints.rightWrist : this.joints.leftWrist;
    gsap.to(rearShoulder.rotation, { x: 0.65, y: -0.20, z: 0.12, duration: 0.18 });
    gsap.to(rearElbow.rotation, { x: -1.95, y: 0, z: 0, duration: 0.18 });
    gsap.to(rearWrist.rotation, { x: 0.35, y: 0, z: 0, duration: 0.18 });

    // Legs / Knees slightly bent ready to spring
    gsap.to(this.joints.leftHip.rotation, { x: 0.08, y: 0, z: 0, duration: 0.18 });
    gsap.to(this.joints.rightHip.rotation, { x: -0.06, y: 0, z: 0, duration: 0.18 });
    gsap.to(this.joints.leftKnee.rotation, { x: 0.14, duration: 0.18 });
    gsap.to(this.joints.rightKnee.rotation, { x: 0.12, duration: 0.18 });
  }

  update(deltaTime, boundsX = 6.2) {
    this.modelGroup.position.copy(this.position);

    // Tick cooldowns
    for (let key in this.cooldowns) {
      if (this.cooldowns[key] > 0) {
        this.cooldowns[key] -= deltaTime * 1000;
      }
    }

    // Bounds check
    if (this.position.x > boundsX) this.position.x = boundsX;
    if (this.position.x < -boundsX) this.position.x = -boundsX;

    // Physics
    if (this.velocity.y !== 0 || this.position.y > 0) {
      this.velocity.y -= 14.0 * deltaTime;
      this.position.y += this.velocity.y * deltaTime;
      if (this.position.y <= 0) {
        this.position.y = 0;
        this.velocity.y = 0;
      }
    }

    this.position.x += this.velocity.x * deltaTime;
    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, 0, 0.18);

    if (!this.joints.root) return;

    // 60FPS PROCEDURAL BOXING ANIMATIONS
    const speed = this.def.combat.speedMultiplier;
    const time = Date.now() * 0.006 * speed;

    if (this.state === 'idle') {
      // 1. Rhythmic Boxing Bounce (Sinusoidal hip rhythm)
      const bounceY = Math.sin(time * 2.2) * 0.035;
      this.joints.root.position.y = 1.25 + Math.abs(bounceY);
      this.joints.leftKnee.rotation.x = 0.14 + Math.abs(bounceY) * 1.5;
      this.joints.rightKnee.rotation.x = 0.12 + Math.abs(bounceY) * 1.5;

      // 2. Torso Breathing & Bob-and-Weave
      this.joints.spine.rotation.z = Math.sin(time * 1.1) * 0.03;
      this.joints.head.rotation.z = -Math.sin(time * 1.1) * 0.04;
      this.joints.chest.scale.set(1 + Math.sin(time * 1.5) * 0.015, 1, 1 + Math.sin(time * 1.5) * 0.015);

      // 3. Lead Glove Active Weaving / Distance Measuring
      const isOrthodox = (this.direction === 1);
      const leadWrist = isOrthodox ? this.joints.leftWrist : this.joints.rightWrist;
      leadWrist.rotation.x = 0.25 + Math.sin(time * 2.8) * 0.08;

      if (this.shadowMesh) {
        this.shadowMesh.scale.set(1 + Math.abs(bounceY) * 2, 1 + Math.abs(bounceY), 1);
      }
    } else if (this.state === 'walking') {
      // 3D Boxer Stride Cycle
      const stride = Math.sin(time * 2.6);
      this.joints.leftHip.rotation.x = stride * 0.45;
      this.joints.rightHip.rotation.x = -stride * 0.45;
      this.joints.leftKnee.rotation.x = Math.max(0, -stride * 0.5);
      this.joints.rightKnee.rotation.x = Math.max(0, stride * 0.5);

      const bounceY = Math.abs(Math.sin(time * 2.6)) * 0.05;
      this.joints.root.position.y = 1.25 + bounceY;
      this.joints.spine.rotation.x = 0.12;

      if (this.shadowMesh) {
        this.shadowMesh.scale.set(1.1, 0.9, 1);
      }
    }
  }

  // 1. Snapping 3D Jab / Straight Punch (J key)
  playPunch(onContact) {
    if (this.state !== 'idle' && this.state !== 'walking') return;
    this.state = 'striking';

    const side = this.direction;
    const isOrthodox = (side === 1);
    const t = 0.11 / this.def.combat.speedMultiplier;

    const leadShoulder = isOrthodox ? this.joints.leftShoulder : this.joints.rightShoulder;
    const leadElbow = isOrthodox ? this.joints.leftElbow : this.joints.rightElbow;
    const leadWrist = isOrthodox ? this.joints.leftWrist : this.joints.rightWrist;
    const rearShoulder = isOrthodox ? this.joints.rightShoulder : this.joints.leftShoulder;
    const rearElbow = isOrthodox ? this.joints.rightElbow : this.joints.leftElbow;

    const tl = gsap.timeline({
      onComplete: () => {
        this.state = 'idle';
        this.resetJoints();
      }
    });

    // Explosive forward jab step
    tl.to(this.fighterGroup.position, { 
      x: side * 0.35, 
      y: 0.04, 
      duration: t, 
      ease: "power2.out" 
    }, 0);

    // Torso rotation into punch
    tl.to(this.joints.chest.rotation, { 
      y: (isOrthodox ? 0.45 : -0.45), 
      x: 0.04, 
      duration: t, 
      ease: "power2.out" 
    }, 0);

    // Lead arm thrusts straight forward in 3D!
    tl.to(leadShoulder.rotation, { 
      x: 1.55, 
      y: (isOrthodox ? 0.15 : -0.15), 
      z: 0, 
      duration: t, 
      ease: "power3.out" 
    }, 0);
    tl.to(leadElbow.rotation, { 
      x: -0.12, 
      y: 0, 
      z: 0, 
      duration: t, 
      ease: "power3.out" 
    }, 0);
    tl.to(leadWrist.rotation, { 
      x: 0, 
      y: 0, 
      z: (isOrthodox ? -0.2 : 0.2), 
      duration: t 
    }, 0);

    // Rear arm stays pinned to chin in tight defense
    tl.to(rearShoulder.rotation, { 
      x: 0.85, 
      y: (isOrthodox ? -0.35 : 0.35), 
      duration: t 
    }, 0);
    tl.to(rearElbow.rotation, { 
      x: -2.1, 
      duration: t 
    }, 0);

    // Impact callback at peak punch extension
    tl.call(() => {
      if (onContact) onContact();
    }, null, t * 0.75);

    // Snap back cleanly to peek-a-boo guard stance
    tl.to(this.fighterGroup.position, { 
      x: 0, 
      y: 0, 
      duration: t * 1.3, 
      ease: "power2.inOut" 
    }, t);
    tl.to(this.joints.chest.rotation, { 
      y: (isOrthodox ? 0.15 : -0.15), 
      duration: t * 1.3 
    }, t);
    tl.to(leadShoulder.rotation, { 
      x: 0.85, 
      y: 0.25, 
      z: -0.15, 
      duration: t * 1.3 
    }, t);
    tl.to(leadElbow.rotation, { 
      x: -1.75, 
      duration: t * 1.3 
    }, t);
  }

  // 2. Devastating Sweeping 3D Power Hook / Cross (K key)
  playDropkick(onContact) {
    if (this.state !== 'idle' && this.state !== 'walking') return;
    this.state = 'kicking'; // Heavy attack state

    const side = this.direction;
    const isOrthodox = (side === 1);
    const t = 0.16 / this.def.combat.speedMultiplier;

    const rearShoulder = isOrthodox ? this.joints.rightShoulder : this.joints.leftShoulder;
    const rearElbow = isOrthodox ? this.joints.rightElbow : this.joints.leftElbow;
    const rearWrist = isOrthodox ? this.joints.rightWrist : this.joints.leftWrist;
    const leadShoulder = isOrthodox ? this.joints.leftShoulder : this.joints.rightShoulder;
    const leadElbow = isOrthodox ? this.joints.leftElbow : this.joints.rightElbow;

    const tl = gsap.timeline({
      onComplete: () => {
        this.state = 'idle';
        this.resetJoints();
      }
    });

    // Phase 1: Deep Wind-Up Torque
    tl.to(this.fighterGroup.position, { 
      x: -side * 0.15, 
      y: -0.06, 
      duration: t * 0.55, 
      ease: "power1.in" 
    }, 0);
    tl.to(this.joints.root.position, { 
      y: 1.20, 
      duration: t * 0.55 
    }, 0);
    // Torso coils backward
    tl.to(this.joints.chest.rotation, { 
      y: (isOrthodox ? -0.45 : 0.45), 
      x: 0.15, 
      duration: t * 0.55 
    }, 0);
    tl.to(rearShoulder.rotation, { 
      x: 0.4, 
      y: (isOrthodox ? -0.5 : 0.5), 
      z: 0.4, 
      duration: t * 0.55 
    }, 0);
    tl.to(rearElbow.rotation, { 
      x: -2.3, 
      duration: t * 0.55 
    }, 0);

    // Phase 2: Explosive Forward Lunge & Sweeping Horizontal 3D Arc Hook!
    tl.to(this.fighterGroup.position, { 
      x: side * 0.55, 
      y: 0.08, 
      duration: t, 
      ease: "power3.out" 
    }, t * 0.55);
    tl.to(this.joints.root.position, { 
      y: 1.28, 
      duration: t 
    }, t * 0.55);

    // Torso violently whips forward 45 degrees
    tl.to(this.joints.chest.rotation, { 
      y: (isOrthodox ? 0.75 : -0.75), 
      x: -0.1, 
      duration: t, 
      ease: "power3.out" 
    }, t * 0.55);
    tl.to(this.joints.head.rotation, { 
      y: (isOrthodox ? -0.2 : 0.2), 
      duration: t 
    }, t * 0.55);

    // Rear arm swings in wide horizontal 3D arc, elbow at 90° level with jaw!
    tl.to(rearShoulder.rotation, { 
      x: 1.45, 
      y: (isOrthodox ? 0.6 : -0.6), 
      z: (isOrthodox ? -0.4 : 0.4), 
      duration: t, 
      ease: "power3.out" 
    }, t * 0.55);
    tl.to(rearElbow.rotation, { 
      x: -1.35, 
      duration: t, 
      ease: "power3.out" 
    }, t * 0.55);
    tl.to(rearWrist.rotation, { 
      x: 0.1, 
      y: (isOrthodox ? 0.3 : -0.3), 
      duration: t 
    }, t * 0.55);

    // Impact callback at apex of hook impact
    tl.call(() => {
      if (onContact) onContact();
    }, null, t * 1.15);

    // Phase 3: Smooth recovery back to stance
    tl.to(this.fighterGroup.position, { 
      x: 0, 
      y: 0, 
      duration: t * 1.4, 
      ease: "power2.out" 
    }, t * 1.55);
    tl.to(this.joints.chest.rotation, { 
      y: (isOrthodox ? 0.15 : -0.15), 
      x: 0.08, 
      duration: t * 1.4 
    }, t * 1.55);
    tl.to(rearShoulder.rotation, { 
      x: 0.65, 
      y: -0.20, 
      z: 0.12, 
      duration: t * 1.4 
    }, t * 1.55);
    tl.to(rearElbow.rotation, { 
      x: -1.95, 
      duration: t * 1.4 
    }, t * 1.55);
  }

  // 3. Double-Cover / Peek-a-Boo Defensive Guard (I key)
  playBlock(active) {
    if (!this.joints.root) return;

    if (active) {
      if (this.state !== 'idle' && this.state !== 'walking') return;
      this.state = 'blocking';

      // Pull into tight peek-a-boo crouch defense
      const isOrthodox = (this.direction === 1);
      gsap.to(this.fighterGroup.position, { 
        x: -this.direction * 0.10, 
        y: -0.08, 
        duration: 0.12 
      });
      gsap.to(this.joints.root.position, { 
        y: 1.18, 
        duration: 0.12 
      });

      // Torso hunches forward
      gsap.to(this.joints.spine.rotation, { x: 0.22, duration: 0.12 });
      gsap.to(this.joints.chest.rotation, { x: 0.25, duration: 0.12 });
      gsap.to(this.joints.head.rotation, { x: 0.32, duration: 0.12 }); // tuck chin into chest

      // Both shoulders and elbows pull tight together in front of nose and eyes!
      gsap.to(this.joints.leftShoulder.rotation, { x: 1.25, y: -0.35, z: 0.25, duration: 0.12 });
      gsap.to(this.joints.rightShoulder.rotation, { x: 1.25, y: 0.35, z: -0.25, duration: 0.12 });
      gsap.to(this.joints.leftElbow.rotation, { x: -2.25, duration: 0.12 });
      gsap.to(this.joints.rightElbow.rotation, { x: -2.25, duration: 0.12 });

    } else {
      if (this.state !== 'blocking') return;
      this.state = 'idle';
      this.resetJoints();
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

    // Both arms reach forward to lock collar ties
    tl.to(this.joints.leftShoulder.rotation, { x: 1.2, y: 0.3, duration: t }, 0);
    tl.to(this.joints.rightShoulder.rotation, { x: 1.2, y: -0.3, duration: t }, 0);
    tl.to(this.joints.leftElbow.rotation, { x: -1.1, duration: t }, 0);
    tl.to(this.joints.rightElbow.rotation, { x: -1.1, duration: t }, 0);

    tl.call(() => {
      if (onGrappleLanded) onGrappleLanded();
    }, null, t * 0.85);
  }

  // 5. Cinematic Clinch Uppercut Knockout (Landed Grapple)
  playSlammer(targetFighter, moveName, onImpact) {
    this.state = 'slamming';
    targetFighter.state = 'slammed';

    this.isInvulnerable = true;
    targetFighter.isInvulnerable = true;

    const side = this.direction;
    const isOrthodox = (side === 1);
    const midX = (this.position.x + targetFighter.position.x) / 2;

    const rearShoulder = isOrthodox ? this.joints.rightShoulder : this.joints.leftShoulder;
    const rearElbow = isOrthodox ? this.joints.rightElbow : this.joints.leftElbow;

    const slamTl = gsap.timeline({
      onComplete: () => {
        this.state = 'idle';
        this.isInvulnerable = false;
        targetFighter.isInvulnerable = false;
        this.resetJoints();
        targetFighter.playKnockdown();
      }
    });

    // 1. Lock in close range clinch
    slamTl.to(this.position, { x: midX - side * 0.45, duration: 0.15 }, 0);
    slamTl.to(targetFighter.position, { x: midX + side * 0.45, y: 0, duration: 0.15 }, 0);

    // 2. Wind up devastating rising uppercut (deep crouch)
    slamTl.to(this.joints.root.position, { y: 1.05, duration: 0.2 }, 0.15);
    slamTl.to(this.joints.leftKnee.rotation, { x: 0.5, duration: 0.2 }, 0.15);
    slamTl.to(this.joints.rightKnee.rotation, { x: 0.5, duration: 0.2 }, 0.15);
    slamTl.to(rearShoulder.rotation, { x: 0.2, y: (isOrthodox ? -0.3 : 0.3), duration: 0.2 }, 0.15);
    slamTl.to(rearElbow.rotation, { x: -2.3, duration: 0.2 }, 0.15);

    // 3. Explosive vertical rising uppercut!
    slamTl.to(this.joints.root.position, { y: 1.38, duration: 0.25, ease: "power2.out" }, 0.35);
    slamTl.to(rearShoulder.rotation, { x: 2.1, y: 0, z: (isOrthodox ? -0.2 : 0.2), duration: 0.22 }, 0.35);
    slamTl.to(rearElbow.rotation, { x: -0.25, duration: 0.22 }, 0.35);

    // Opponent launched into air and spins onto canvas
    slamTl.to(targetFighter.position, { 
      x: this.position.x + side * 2.2, 
      y: 1.5, 
      duration: 0.35, 
      ease: "power2.out" 
    }, 0.35);
    slamTl.to(targetFighter.joints.head.rotation, { x: -0.6, duration: 0.2 }, 0.35);
    slamTl.to(targetFighter.joints.root.rotation, { x: -Math.PI * 0.45, duration: 0.35 }, 0.35);

    // Opponent crashes violently onto the ring floor
    slamTl.to(targetFighter.position, { 
      y: 0, 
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

  // 6. 3D Hit Reaction (Taking Damage)
  playHitReaction() {
    if (this.state === 'blocking' || this.state === 'slamming' || this.state === 'slammed' || 
        this.state === 'down' || this.state === 'pinning' || this.state === 'pinned') return;
    
    this.state = 'stunned';
    const side = this.direction;
    const isOrthodox = (side === 1);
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

    // Flinch backwards and head snaps violently
    tl.to(this.position, { 
      x: this.position.x - side * 0.25, 
      duration: snapT + recoveryT 
    }, 0);
    tl.to(this.joints.head.rotation, { 
      x: -0.45, 
      y: (isOrthodox ? 0.5 : -0.5), 
      z: -0.2, 
      duration: snapT 
    }, 0);
    tl.to(this.joints.chest.rotation, { 
      x: -0.22, 
      duration: snapT 
    }, 0);
    tl.to(this.joints.root.position, { 
      y: 1.20, 
      duration: snapT 
    }, 0);

    // Recover back to upright guard
    tl.to(this.joints.head.rotation, { 
      x: 0.12, 
      y: (isOrthodox ? -0.35 : 0.35), 
      z: 0, 
      duration: recoveryT, 
      ease: "power2.out" 
    }, snapT);
    tl.to(this.joints.chest.rotation, { 
      x: 0.08, 
      duration: recoveryT, 
      ease: "power2.out" 
    }, snapT);
    tl.to(this.joints.root.position, { 
      y: 1.25, 
      duration: recoveryT 
    }, snapT);
  }

  // 7. Full 3D Knockdown (Collapsing to Canvas Mat)
  playKnockdown() {
    this.state = 'down';
    const side = this.direction;
    const fallT = 0.38;

    const tl = gsap.timeline();

    // Knees buckle, hips drop, torso falls backward 90 degrees
    tl.to(this.joints.leftKnee.rotation, { x: 0.85, duration: fallT * 0.6 }, 0);
    tl.to(this.joints.rightKnee.rotation, { x: 0.85, duration: fallT * 0.6 }, 0);
    tl.to(this.joints.root.position, { y: 0.32, duration: fallT, ease: "power2.in" }, 0);
    tl.to(this.joints.root.rotation, { x: -Math.PI * 0.48, duration: fallT, ease: "bounce.out" }, 0.1);

    // Arms sprawl flat on the canvas
    tl.to(this.joints.leftShoulder.rotation, { x: 0.2, y: 0.8, z: 1.1, duration: fallT }, 0.1);
    tl.to(this.joints.rightShoulder.rotation, { x: 0.2, y: -0.8, z: -1.1, duration: fallT }, 0.1);
    tl.to(this.joints.leftElbow.rotation, { x: -0.2, duration: fallT }, 0.1);
    tl.to(this.joints.rightElbow.rotation, { x: -0.2, duration: fallT }, 0.1);

    // Flatten shadow under fallen fighter
    if (this.shadowMesh) {
      tl.to(this.shadowMesh.scale, { x: 1.8, y: 0.7, duration: fallT }, 0);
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

    // Wobble head and torso back and forth
    tl.to(this.joints.head.rotation, { z: 0.25, duration: 0.12 }, 0);
    tl.to(this.joints.head.rotation, { z: -0.25, duration: 0.24, repeat: 3, yoyo: true }, 0.12);
    tl.to(this.joints.chest.rotation, { z: 0.12, duration: 0.12 }, 0);
    tl.to(this.joints.chest.rotation, { z: -0.12, duration: 0.24, repeat: 3, yoyo: true }, 0.12);
  }

  // 9. Standing Back Up
  playStandUp() {
    this.state = 'stunned';
    const standT = 0.55;

    const tl = gsap.timeline({
      onComplete: () => {
        this.state = 'idle';
        this.resetJoints();
      }
    });

    // Rise upright from canvas
    tl.to(this.joints.root.rotation, { x: 0, duration: standT, ease: "power2.out" }, 0);
    tl.to(this.joints.root.position, { y: 1.25, duration: standT, ease: "power2.out" }, 0);
    tl.to(this.joints.leftKnee.rotation, { x: 0.14, duration: standT }, 0);
    tl.to(this.joints.rightKnee.rotation, { x: 0.12, duration: standT }, 0);

    if (this.shadowMesh) {
      tl.to(this.shadowMesh.scale, { x: 1, y: 1, duration: standT }, 0);
    }
  }

  // 10. Referee Pinning Pose (Towering over fallen opponent)
  playPinningPose(targetFighter) {
    this.state = 'pinning';
    const side = this.direction;

    gsap.to(this.position, {
      x: targetFighter.position.x - side * 0.55,
      y: 0,
      duration: 0.25
    });

    // Dominant crouch over opponent
    gsap.to(this.joints.root.position, { y: 1.05, duration: 0.25 });
    gsap.to(this.joints.spine.rotation, { x: 0.35, duration: 0.25 });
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

    // Sudden explosive arch off canvas
    tl.to(this.joints.root.position, { y: 0.65, duration: kickoutT, ease: "power2.out" }, 0);
    tl.to(this.joints.root.position, { y: 0.32, duration: 0.15 }, kickoutT);
  }

  takeDamage(amount) {
    this.health = Math.max(0, this.health - amount);
    return this.health;
  }
}
