import * as THREE from 'three';

export class Arena {
  constructor(scene) {
    this.scene = scene;
    this.lights = [];
    this.flashSpheres = [];
    this.ropes = [];
    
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
    
    // Draw ropes connecting posts
    ropeHeights.forEach((height) => {
      // Connect corners clockwise
      const corners = [
        new THREE.Vector3(postOffset, height, postOffset),
        new THREE.Vector3(-postOffset, height, postOffset),
        new THREE.Vector3(-postOffset, height, -postOffset),
        new THREE.Vector3(postOffset, height, -postOffset),
      ];

      for (let i = 0; i < 4; i++) {
        const start = corners[i];
        const end = corners[(i + 1) % 4];
        const distance = start.distanceTo(end);
        
        const ropeGeom = new THREE.CylinderGeometry(ropeRadius, ropeRadius, distance, 8);
        const rope = new THREE.Mesh(ropeGeom, ropeMat);
        
        // Orient and position cylinder
        rope.position.copy(start).add(end).multiplyScalar(0.5);
        rope.lookAt(end);
        rope.rotation.x += Math.PI / 2;
        
        rope.receiveShadow = true;
        this.scene.add(rope);
        this.ropes.push(rope);
      }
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
    const ambientLight = new THREE.AmbientLight('#070913', 0.8);
    this.scene.add(ambientLight);

    // Main Overhead Spotlight with shadows
    const mainSpot = new THREE.SpotLight('#ffffff', 65.0);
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
    // Blinking cameras / ambient stadium crowd stars
    const crowdCount = 120;
    const group = new THREE.Group();
    
    const starGeom = new THREE.SphereGeometry(0.04, 8, 8);
    const starMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.8
    });

    for (let i = 0; i < crowdCount; i++) {
      // Place in a broad spherical ring around arena
      const radius = 18 + Math.random() * 12;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos((Math.random() * 1.2) - 0.2); // keep above ground/horizon

      const x = radius * Math.sin(phi) * Math.cos(theta);
      const y = radius * Math.sin(phi) * Math.sin(theta);
      const z = radius * Math.cos(phi);

      const flash = new THREE.Mesh(starGeom, starMat.clone());
      flash.position.set(x, Math.max(0.5, y), z);
      
      // Custom blink metadata
      flash.userData = {
        blinkSpeed: 0.05 + Math.random() * 0.15,
        isActive: Math.random() > 0.8,
        counter: Math.random() * 10
      };

      group.add(flash);
      this.flashSpheres.push(flash);
    }
    
    this.scene.add(group);
  }

  update(deltaTime) {
    // Random camera flashes
    this.flashSpheres.forEach((flash) => {
      flash.userData.counter += deltaTime;
      
      if (flash.userData.isActive) {
        // Decay bright flash
        flash.material.opacity = Math.max(0.1, flash.material.opacity - deltaTime * 6);
        if (flash.material.opacity <= 0.1) {
          flash.userData.isActive = false;
          flash.userData.counter = 0;
          flash.material.color.set('#ffffff'); // reset color
        }
      } else {
        // Low ambient glow
        flash.material.opacity = 0.15 + Math.sin(flash.userData.counter * flash.userData.blinkSpeed * 10) * 0.08;
        
        // Randomly trigger snap camera flash
        if (Math.random() < 0.001) {
          flash.userData.isActive = true;
          flash.material.opacity = 1.0;
          // Random tint for camera flashes (mostly white, some cyan/blue/magenta)
          const rand = Math.random();
          if (rand < 0.1) flash.material.color.set('#00ffff');
          else if (rand < 0.2) flash.material.color.set('#ff00ff');
          else flash.material.color.set('#ffffff');
        }
      }
    });

    // Make ropes vibrate slightly over time (fake simulation)
    const time = Date.now() * 0.001;
    this.ropes.forEach((rope, idx) => {
      // Very small scaling fluctuation to simulate springiness
      rope.scale.z = 1.0 + Math.sin(time + idx) * 0.0008;
    });
  }
}
