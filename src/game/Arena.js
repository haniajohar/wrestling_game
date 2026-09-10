import * as THREE from 'three';

export class Arena {
  constructor(scene) {
    this.scene = scene;
    this.lights = [];
    this.flashSpheres = [];
    this.ropes = [];
    this.cheerIntensity = 0.0;
    
    this.createStage();
    this.createLights();
    this.createCrowd();
  }

  createStage() {
    // 1. Wrestling Mat (Center ring floor)
    const matSize = 14;
    const matGeom = new THREE.BoxGeometry(matSize, 0.4, matSize);
    
    // Draw procedural ring canvas texture for mat logo
    const matCanvas = document.createElement('canvas');
    matCanvas.width = 512;
    matCanvas.height = 512;
    const ctx = matCanvas.getContext('2d');
    
    // Background canvas color
    ctx.fillStyle = '#0f1118';
    ctx.fillRect(0, 0, 512, 512);
    
    // Draw outer boundary lines
    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(15, 15, 482, 482);
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, 456, 456);
    
    // Center circle
    ctx.beginPath();
    ctx.arc(256, 256, 120, 0, Math.PI * 2);
    ctx.strokeStyle = '#ff3333';
    ctx.lineWidth = 6;
    ctx.stroke();

    // SLAMFORCE logo text
    ctx.font = '900 36px "Orbitron", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('SLAMFORCE', 256, 240);
    ctx.font = '700 20px "Orbitron", sans-serif';
    ctx.fillStyle = '#ffd700';
    ctx.fillText('CHAMPIONSHIP', 256, 275);
    ctx.fillStyle = '#00ffff';
    ctx.fillText('★ 3D WebGL ★', 256, 305);

    const matTexture = new THREE.CanvasTexture(matCanvas);
    
    const matMaterial = new THREE.MeshStandardMaterial({
      map: matTexture,
      roughness: 0.8,
      metalness: 0.1,
    });
    
    const matMesh = new THREE.Mesh(matGeom, matMaterial);
    matMesh.position.y = -0.2; // canvas is at y=0, mat is offset below
    matMesh.receiveShadow = true;
    this.scene.add(matMesh);

    // 2. Ring Apron / Skirt (Sides of the ring)
    const skirtMat = new THREE.MeshPhysicalMaterial({
      color: '#08090d',
      roughness: 0.7,
      metalness: 0.1,
    });
    const skirtGeom = new THREE.BoxGeometry(matSize + 0.1, 0.8, matSize + 0.1);
    const skirtMesh = new THREE.Mesh(skirtGeom, skirtMat);
    skirtMesh.position.y = -0.6;
    skirtMesh.receiveShadow = true;
    this.scene.add(skirtMesh);

    // 3. Ring Posts (Four corner posts)
    const postHeight = 2.4;
    const postRadius = 0.15;
    const postGeom = new THREE.CylinderGeometry(postRadius, postRadius, postHeight, 16);
    const postMat = new THREE.MeshPhysicalMaterial({
      color: '#ffd700',
      roughness: 0.1,
      metalness: 0.9, // Metallic gold corner posts
      clearcoat: 1.0,
    });

    const postOffset = matSize / 2 - 0.15;
    const postPositions = [
      new THREE.Vector3(postOffset, postHeight/2 - 0.4, postOffset),
      new THREE.Vector3(-postOffset, postHeight/2 - 0.4, postOffset),
      new THREE.Vector3(postOffset, postHeight/2 - 0.4, -postOffset),
      new THREE.Vector3(-postOffset, postHeight/2 - 0.4, -postOffset),
    ];

    postPositions.forEach((pos) => {
      const post = new THREE.Mesh(postGeom, postMat);
      post.position.copy(pos);
      post.castShadow = true;
      post.receiveShadow = true;
      this.scene.add(post);
    });

    // 4. Ropes (3 lines on each side)
    const ropeMat = new THREE.MeshPhysicalMaterial({
      color: '#ff3333',
      roughness: 0.3,
      metalness: 0.8,
    });
    const ropeRadius = 0.04;
    
    // Rope heights
    const ropeHeights = [0.4, 0.9, 1.4];
    const ringSpan = postOffset * 2;

    // Build authentic ring ropes along Back, Left, and Right sides (camera side open for unobstructed broadcast view)
    ropeHeights.forEach((height) => {
      // 1. Back rope (parallel to X axis)
      const backRopeGeo = new THREE.CylinderGeometry(ropeRadius, ropeRadius, ringSpan, 12);
      backRopeGeo.rotateZ(Math.PI / 2);
      const backRope = new THREE.Mesh(backRopeGeo, ropeMat);
      backRope.position.set(0, height, -postOffset);
      backRope.receiveShadow = true;
      this.scene.add(backRope);
      this.ropes.push(backRope);

      // 2. Left rope (parallel to Z axis)
      const leftRopeGeo = new THREE.CylinderGeometry(ropeRadius, ropeRadius, ringSpan, 12);
      leftRopeGeo.rotateX(Math.PI / 2);
      const leftRope = new THREE.Mesh(leftRopeGeo, ropeMat);
      leftRope.position.set(-postOffset, height, 0);
      leftRope.receiveShadow = true;
      this.scene.add(leftRope);
      this.ropes.push(leftRope);

      // 3. Right rope (parallel to Z axis)
      const rightRopeGeo = new THREE.CylinderGeometry(ropeRadius, ropeRadius, ringSpan, 12);
      rightRopeGeo.rotateX(Math.PI / 2);
      const rightRope = new THREE.Mesh(rightRopeGeo, ropeMat);
      rightRope.position.set(postOffset, height, 0);
      rightRope.receiveShadow = true;
      this.scene.add(rightRope);
      this.ropes.push(rightRope);
    });

    // 5. Floor surrounding the ring (Ground)
    const groundGeom = new THREE.PlaneGeometry(100, 100);
    const groundMat = new THREE.MeshStandardMaterial({
      color: '#030406',
      roughness: 0.95,
      metalness: 0.05,
    });
    const ground = new THREE.Mesh(groundGeom, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.8;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  createLights() {
    // Soft ambient fill
    const ambientLight = new THREE.AmbientLight('#2a324b', 1.4);
    this.scene.add(ambientLight);

    // Camera-facing Front Key Light (Brightly illuminates boxers' faces, gloves, and trunks)
    const frontLight = new THREE.DirectionalLight('#ffffff', 3.0);
    frontLight.position.set(0, 4.5, 8.5);
    frontLight.target.position.set(0, 1.3, 0);
    this.scene.add(frontLight);
    this.scene.add(frontLight.target);
    this.lights.push(frontLight);

    // Back Rim Light (Separates boxers from background with sharp muscular rim highlight)
    const backRim = new THREE.DirectionalLight('#e0f2fe', 1.8);
    backRim.position.set(0, 5.5, -6.5);
    backRim.target.position.set(0, 1.3, 0);
    this.scene.add(backRim);
    this.scene.add(backRim.target);
    this.lights.push(backRim);

    // Main Overhead Spotlight with shadows
    const mainSpot = new THREE.SpotLight('#ffffff', 45.0);
    mainSpot.position.set(0, 10, 0);
    mainSpot.angle = Math.PI / 3.5;
    mainSpot.penumbra = 0.8;
    mainSpot.castShadow = true;
    mainSpot.shadow.mapSize.width = 2048;
    mainSpot.shadow.mapSize.height = 2048;
    mainSpot.shadow.camera.near = 1.0;
    mainSpot.shadow.camera.far = 25;
    mainSpot.shadow.bias = -0.0005;
    mainSpot.shadow.radius = 4; // soft shadows
    this.scene.add(mainSpot);
    this.lights.push(mainSpot);

    // Colored Neon Corner Spotlights
    const createNeonSpot = (color, pos) => {
      const spot = new THREE.SpotLight(color, 25.0);
      spot.position.copy(pos);
      spot.target.position.set(0, 0, 0);
      spot.angle = Math.PI / 4.5;
      spot.penumbra = 0.5;
      this.scene.add(spot);
      this.lights.push(spot);
      
      // Visual Volumetric Light Cone
      const coneHeight = 12;
      const coneRadius = Math.tan(spot.angle) * coneHeight;
      const coneGeom = new THREE.CylinderGeometry(0.1, coneRadius, coneHeight, 32, 1, true);
      
      // Custom Material simulating volumetric fog glow
      const coneMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(color),
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      
      const cone = new THREE.Mesh(coneGeom, coneMat);
      // Position center of cylinder
      cone.position.set(0, -coneHeight/2, 0);
      // Group to rotate relative to light source
      const coneGroup = new THREE.Group();
      coneGroup.position.copy(pos);
      coneGroup.add(cone);
      coneGroup.lookAt(0, 0, 0);
      
      // Fix cylinder rotation alignment
      cone.rotation.x += Math.PI / 2;
      
      this.scene.add(coneGroup);
    };

    // Spawn cyan and magenta spotlight beams pointing at the ring from diagonals
    createNeonSpot('#00ffff', new THREE.Vector3(7, 8, 7));
    createNeonSpot('#ff00bb', new THREE.Vector3(-7, 8, -7));
    createNeonSpot('#ffd700', new THREE.Vector3(-7, 8, 7));
    createNeonSpot('#00ff55', new THREE.Vector3(7, 8, -7));
  }

  createCrowd() {
    this.spectators = [];
    this.spectatorGroup = new THREE.Group();
    this.scene.add(this.spectatorGroup);

    // Geometries
    const headGeom = new THREE.SphereGeometry(0.12, 8, 8);
    const bodyGeom = new THREE.CylinderGeometry(0.15, 0.15, 0.42, 8);
    
    // Low poly seat geom
    const seatGeom = new THREE.BoxGeometry(0.42, 0.08, 0.42);
    const seatMat = new THREE.MeshStandardMaterial({ color: '#161925', roughness: 0.9 });

    // Dynamic sign texture generator
    const drawSignTexture = (text) => {
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#161925';
      ctx.fillRect(0, 0, 128, 64);
      ctx.strokeStyle = Math.random() < 0.5 ? '#00f0ff' : '#ffd700';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 124, 60);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px "Orbitron", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 4;
      ctx.fillText(text, 64, 32);
      const tex = new THREE.CanvasTexture(canvas);
      return tex;
    };

    const slogans = ["ALI!", "THE GREATEST", "TYSON!", "IRON MIKE", "ROCKY!", "ITALIAN STALLION", "KNOCKOUT!", "CHAMP!", "1-2-3!"];

    // Shirt colors for variety
    const colors = ['#3366cc', '#dc3912', '#109618', '#990099', '#3b3eac', '#0099c6', '#dd4477', '#66aa00', '#b82e2e', '#316395'];
    const skinColors = ['#ffdbac', '#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffad60'];

    // 4 sides around the ring: Left, Right, Front, Back
    const sides = ['left', 'right', 'front', 'back'];
    const tiers = [
      { dist: 8.2, height: 0.15 },
      { dist: 10.4, height: 0.75 },
      { dist: 12.6, height: 1.35 }
    ];

    sides.forEach((side) => {
      tiers.forEach((tier, tierIdx) => {
        // Place spectators along the row
        const span = 13.5; // width of ring seating span
        const step = 0.85;
        const count = Math.floor(span / step);
        
        for (let i = 0; i < count; i++) {
          const offset = (i - count / 2) * step;
          
          let x = 0, z = 0;
          let y = tier.height;
          let rotationY = 0;

          if (side === 'left') {
            x = -tier.dist;
            z = offset;
            rotationY = Math.PI / 2;
          } else if (side === 'right') {
            x = tier.dist;
            z = offset;
            rotationY = -Math.PI / 2;
          } else if (side === 'front') {
            x = offset;
            z = tier.dist;
            rotationY = 0;
          } else if (side === 'back') {
            x = offset;
            z = -tier.dist;
            rotationY = Math.PI;
          }

          // Don't spawn corner overlaps too much
          if (Math.abs(offset) > tier.dist - 0.5) continue;

          const spec = new THREE.Group();
          spec.position.set(x, y, z);
          spec.rotation.y = rotationY + (Math.random() * 0.3 - 0.15); // face slightly ring center

          // 1. Seat
          const seat = new THREE.Mesh(seatGeom, seatMat);
          seat.position.y = -0.15;
          spec.add(seat);

          // 2. Shirt Body
          const shirtColor = colors[Math.floor(Math.random() * colors.length)];
          const bodyMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(shirtColor),
            roughness: 0.8
          });
          const body = new THREE.Mesh(bodyGeom, bodyMat);
          body.castShadow = true;
          spec.add(body);

          // 3. Head
          const skinColor = skinColors[Math.floor(Math.random() * skinColors.length)];
          const headMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(skinColor),
            roughness: 0.6
          });
          const head = new THREE.Mesh(headGeom, headMat);
          head.position.y = 0.30;
          head.castShadow = true;
          spec.add(head);

          // 4. Arms (for raising/cheering)
          const armGeom = new THREE.CylinderGeometry(0.03, 0.03, 0.28, 6);
          
          const leftArm = new THREE.Mesh(armGeom, bodyMat);
          leftArm.position.set(-0.18, 0.08, 0);
          leftArm.rotation.z = Math.PI / 6; // default rest
          spec.add(leftArm);
          
          const rightArm = new THREE.Mesh(armGeom, bodyMat);
          rightArm.position.set(0.18, 0.08, 0);
          rightArm.rotation.z = -Math.PI / 6;
          spec.add(rightArm);

          // Add metadata
          spec.userData = {
            baseY: y,
            bobOffset: Math.random() * Math.PI * 2,
            bobSpeed: 3 + Math.random() * 4,
            leftArm: leftArm,
            rightArm: rightArm,
            sign: null
          };

          // Attach placard sign (22% chance)
          if (Math.random() < 0.22) {
            const txt = slogans[Math.floor(Math.random() * slogans.length)];
            const signTex = drawSignTexture(txt);
            const signGeom = new THREE.BoxGeometry(0.5, 0.3, 0.02);
            const signMat = new THREE.MeshStandardMaterial({
              map: signTex,
              roughness: 0.5,
              metalness: 0.1
            });
            const signMesh = new THREE.Mesh(signGeom, signMat);
            
            // Stick
            const stickGeom = new THREE.CylinderGeometry(0.012, 0.012, 0.35, 6);
            const stickMat = new THREE.MeshStandardMaterial({ color: '#8d5524', roughness: 0.8 });
            const stick = new THREE.Mesh(stickGeom, stickMat);
            stick.position.y = -0.2;
            signMesh.add(stick);
            
            // Position above head
            signMesh.position.set(0, 0.62, 0.05);
            spec.add(signMesh);
            spec.userData.sign = signMesh;
          }

          this.spectatorGroup.add(spec);
          this.spectators.push(spec);
        }
      });
    });

    // Blinking cameras / ambient stadium crowd stars
    const crowdCount = 120;
    const starGeom = new THREE.SphereGeometry(0.04, 8, 8);
    const starMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.8
    });

    for (let i = 0; i < crowdCount; i++) {
      const radius = 18 + Math.random() * 12;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos((Math.random() * 1.2) - 0.2);

      const x = radius * Math.sin(phi) * Math.cos(theta);
      const y = radius * Math.sin(phi) * Math.sin(theta);
      const z = radius * Math.cos(phi);

      const flash = new THREE.Mesh(starGeom, starMat.clone());
      flash.position.set(x, Math.max(0.5, y), z);
      
      flash.userData = {
        blinkSpeed: 0.05 + Math.random() * 0.15,
        isActive: Math.random() > 0.8,
        counter: Math.random() * 10
      };

      this.scene.add(flash);
      this.flashSpheres.push(flash);
    }
  }

  triggerCheer(intensity = 1.0) {
    this.cheerIntensity = Math.min(1.5, this.cheerIntensity + intensity);
  }

  update(deltaTime) {
    // Decay cheer intensity slowly
    this.cheerIntensity = Math.max(0, this.cheerIntensity - deltaTime * 1.8);

    // Animate spectators
    const time = Date.now() * 0.001;
    this.spectators.forEach((spec) => {
      const u = spec.userData;
      
      if (this.cheerIntensity > 0.05) {
        // High cheer bobbing (jumping)
        spec.position.y = u.baseY + Math.abs(Math.sin(time * 15 + u.bobOffset)) * (0.16 * this.cheerIntensity);
        // Hands up
        u.leftArm.rotation.z = Math.PI - 0.4 + Math.sin(time * 20) * 0.15;
        u.rightArm.rotation.z = -Math.PI + 0.4 - Math.sin(time * 20) * 0.15;
        
        // Shake signs
        if (u.sign) {
          u.sign.rotation.z = Math.sin(time * 25) * 0.15;
          u.sign.rotation.x = Math.cos(time * 15) * 0.08;
        }
      } else {
        // Idle ambient bobbing
        spec.position.y = u.baseY + Math.sin(time * u.bobSpeed + u.bobOffset) * 0.012;
        // Rest arms
        u.leftArm.rotation.z = Math.PI / 6;
        u.rightArm.rotation.z = -Math.PI / 6;
        
        // Idle signs sway
        if (u.sign) {
          u.sign.rotation.z = Math.sin(time * 2) * 0.03;
          u.sign.rotation.x = 0;
        }
      }
    });

    // Random camera flashes
    this.flashSpheres.forEach((flash) => {
      flash.userData.counter += deltaTime;
      
      if (flash.userData.isActive) {
        flash.material.opacity = Math.max(0.1, flash.material.opacity - deltaTime * 6);
        if (flash.material.opacity <= 0.1) {
          flash.userData.isActive = false;
          flash.userData.counter = 0;
          flash.material.color.set('#ffffff');
        }
      } else {
        flash.material.opacity = 0.15 + Math.sin(flash.userData.counter * flash.userData.blinkSpeed * 10) * 0.08;
        
        if (Math.random() < 0.001) {
          flash.userData.isActive = true;
          flash.material.opacity = 1.0;
          const rand = Math.random();
          if (rand < 0.1) flash.material.color.set('#00ffff');
          else if (rand < 0.2) flash.material.color.set('#ff00ff');
          else flash.material.color.set('#ffffff');
        }
      }
    });

    // Make ropes vibrate slightly over time (fake simulation)
    this.ropes.forEach((rope, idx) => {
      rope.scale.z = 1.0 + Math.sin(time * 2 + idx) * 0.0008;
    });
  }
}
