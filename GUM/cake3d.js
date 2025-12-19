// 3D Birthday Cake using Three.js
let scene, camera, renderer, cake;

function init3DCake() {
    const container = document.getElementById('cake-container');

    // Create scene
    scene = new THREE.Scene();

    // Create camera
    camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(0, 5, 12);
    camera.lookAt(0, 0, 0);

    // Create renderer with better quality
    renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance"
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Enhanced lighting setup for vibrant colors
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);

    // Main directional light (simulating overhead lighting)
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.8);
    directionalLight.position.set(5, 10, 5);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 50;
    scene.add(directionalLight);

    // Strong fill light for color visibility
    const fillLight = new THREE.PointLight(0xffffff, 1.0);
    fillLight.position.set(-5, 5, 5);
    scene.add(fillLight);

    // Candle glow light
    const candleGlow = new THREE.PointLight(0xffaa55, 0.6);
    candleGlow.position.set(0, 8, 0);
    scene.add(candleGlow);

    // Side light for better definition
    const sideLight = new THREE.DirectionalLight(0xffffff, 1.0);
    sideLight.position.set(-5, 3, -5);
    scene.add(sideLight);

    // Create cake group
    cake = new THREE.Group();

    // Create cake tiers with realistic colors
    createCakeTier(0, -2, 3.5, 2, 0xf8f6f0, 0xffe5c1); // Bottom tier
    createCakeTier(0, 0, 2.5, 1.8, 0xf8f6f0, 0xffe5c1); // Middle tier
    createCakeTier(0, 1.8, 1.5, 1.5, 0xf8f6f0, 0xffe5c1); // Top tier

    // Add piped frosting borders between tiers
    addPipedBorder(0, -0.1, 3.5, 0xfffaf5);
    addPipedBorder(0, 1.7, 2.5, 0xfffaf5);

    // Add decorative frosting rosettes
    addFrostingRosettes(0, -0.1, 3.5, 0xfff8f0);
    addFrostingRosettes(0, 1.7, 2.5, 0xfff8f0);
    addFrostingRosettes(0, 3.3, 1.5, 0xfff8f0);

    // Add abundant colorful sprinkles
    addSprinkles(0, -1, 3.5, 2, 200);
    addSprinkles(0, 0.9, 2.5, 1.8, 150);
    addSprinkles(0, 2.55, 1.5, 1.5, 100);

    // Add decorative colored stripes
    addColorfulDecorations(0, -1, 3.5, 2);
    addColorfulDecorations(0, 0.9, 2.5, 1.8);
    addColorfulDecorations(0, 2.55, 1.5, 1.5);

    scene.add(cake);

    // Animation loop
    animate3DCake();

    // Handle window resize
    window.addEventListener('resize', onWindowResize, false);
}

function createCakeTier(x, y, radius, height, frostingColor, cakeColor) {
    // Main cake body (vanilla/yellow cake inside)
    const geometry = new THREE.CylinderGeometry(radius, radius, height, 64);
    const material = new THREE.MeshStandardMaterial({
        color: cakeColor,
        roughness: 0.8,
        metalness: 0.1,
        emissive: 0x332211,
        emissiveIntensity: 0.05
    });
    const tier = new THREE.Mesh(geometry, material);
    tier.position.set(x, y, 0);
    tier.castShadow = true;
    tier.receiveShadow = true;
    cake.add(tier);

    // Realistic frosting layer with slight cream color
    const frostingGeometry = new THREE.CylinderGeometry(
        radius + 0.08,
        radius + 0.08,
        height + 0.15,
        64
    );
    const frostingMaterial = new THREE.MeshStandardMaterial({
        color: frostingColor,
        roughness: 0.4,
        metalness: 0.15,
        emissive: 0xfff8f0,
        emissiveIntensity: 0.08
    });
    const frosting = new THREE.Mesh(frostingGeometry, frostingMaterial);
    frosting.position.set(x, y, 0);
    frosting.castShadow = true;
    frosting.receiveShadow = true;
    cake.add(frosting);

    // Top frosting surface (smooth buttercream)
    const topGeometry = new THREE.CircleGeometry(radius + 0.08, 64);
    const topMaterial = new THREE.MeshStandardMaterial({
        color: frostingColor,
        roughness: 0.3,
        metalness: 0.2,
        emissive: 0xfff5e6,
        emissiveIntensity: 0.1,
        side: THREE.DoubleSide
    });
    const top = new THREE.Mesh(topGeometry, topMaterial);
    top.rotation.x = -Math.PI / 2;
    top.position.set(x, y + height / 2 + 0.08, 0);
    top.receiveShadow = true;
    cake.add(top);

    // Add subtle frosting texture on top
    addFrostingTexture(x, y + height / 2 + 0.09, radius + 0.08, frostingColor);
}

function addSprinkles(x, y, radius, height, count) {
    const colors = [
        0xff1744, // Bright Red
        0xff3d00, // Deep Orange
        0xffc400, // Amber
        0x00e676, // Green
        0x00b0ff, // Light Blue
        0xe91e63, // Pink
        0xaa00ff, // Purple
        0x00e5ff, // Cyan
        0xff6d00, // Orange
        0x76ff03  // Light Green
    ];

    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.random() * radius * 0.9;
        const sprinkleX = x + Math.cos(angle) * distance;
        const sprinkleZ = Math.sin(angle) * distance;
        const sprinkleY = y + (Math.random() - 0.5) * height * 0.9;

        // Create realistic sprinkle (small elongated cylinder)
        const sprinkleLength = 0.15 + Math.random() * 0.1;
        const sprinkleGeometry = new THREE.CylinderGeometry(0.035, 0.035, sprinkleLength, 6);
        const sprinkleColor = colors[Math.floor(Math.random() * colors.length)];
        const sprinkleMaterial = new THREE.MeshStandardMaterial({
            color: sprinkleColor,
            roughness: 0.3,
            metalness: 0.2,
            emissive: sprinkleColor,
            emissiveIntensity: 0.4
        });
        const sprinkle = new THREE.Mesh(sprinkleGeometry, sprinkleMaterial);

        // Random rotation for realistic sprinkle scatter
        sprinkle.rotation.x = Math.random() * Math.PI * 2;
        sprinkle.rotation.z = Math.random() * Math.PI * 2;
        sprinkle.position.set(sprinkleX, sprinkleY, sprinkleZ);
        sprinkle.castShadow = true;

        cake.add(sprinkle);
    }
}

function addFrostingTexture(x, y, radius, color) {
    // Add subtle swirl patterns on frosting top
    const swirls = 40;
    for (let i = 0; i < swirls; i++) {
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.random() * radius * 0.7;
        const swirlX = x + Math.cos(angle) * distance;
        const swirlZ = Math.sin(angle) * distance;

        const geometry = new THREE.SphereGeometry(0.08, 8, 8);
        const material = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.5,
            metalness: 0.1,
            transparent: true,
            opacity: 0.3
        });
        const swirl = new THREE.Mesh(geometry, material);
        swirl.position.set(swirlX, y, swirlZ);
        swirl.scale.set(1, 0.3, 1);
        cake.add(swirl);
    }
}

function addPipedBorder(x, y, radius, color) {
    // Create piped frosting border (shell border style) attached to cake edge
    const borderCount = 40;
    const borderRadius = 0.12;

    for (let i = 0; i < borderCount; i++) {
        const angle = (i / borderCount) * Math.PI * 2;
        const borderX = x + Math.cos(angle) * (radius - 0.05);
        const borderZ = Math.sin(angle) * (radius - 0.05);

        // Create shell-like frosting piping
        const geometry = new THREE.SphereGeometry(borderRadius, 12, 12);
        const material = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.4,
            metalness: 0.1,
            emissive: 0xfff5e0,
            emissiveIntensity: 0.05
        });
        const border = new THREE.Mesh(geometry, material);
        border.position.set(borderX, y, borderZ);
        border.scale.set(1, 0.5, 1);
        border.castShadow = true;
        border.receiveShadow = true;

        cake.add(border);
    }
}

function addFrostingRosettes(x, y, radius, color) {
    // Add decorative frosting rosettes on top of the tier
    const rosetteCount = 8;
    const rosetteRadius = radius * 0.7;

    for (let i = 0; i < rosetteCount; i++) {
        const angle = (i / rosetteCount) * Math.PI * 2;
        const rosetteX = x + Math.cos(angle) * rosetteRadius;
        const rosetteZ = Math.sin(angle) * rosetteRadius;

        // Create rosette center - sitting on the cake surface
        const centerGeometry = new THREE.SphereGeometry(0.15, 12, 12);
        const centerMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.4,
            metalness: 0.1,
            emissive: 0xfff0e0,
            emissiveIntensity: 0.08
        });
        const center = new THREE.Mesh(centerGeometry, centerMaterial);
        center.position.set(rosetteX, y + 0.05, rosetteZ);
        center.scale.set(1, 0.4, 1);
        center.castShadow = true;
        cake.add(center);

        // Add rosette petals
        for (let j = 0; j < 6; j++) {
            const petalAngle = (j / 6) * Math.PI * 2;
            const petalDist = 0.10;
            const petalX = rosetteX + Math.cos(petalAngle) * petalDist;
            const petalZ = rosetteZ + Math.sin(petalAngle) * petalDist;

            const petalGeometry = new THREE.SphereGeometry(0.07, 8, 8);
            const petal = new THREE.Mesh(petalGeometry, centerMaterial);
            petal.position.set(petalX, y + 0.04, petalZ);
            petal.scale.set(0.8, 0.3, 0.8);
            cake.add(petal);
        }
    }
}

function addColorfulDecorations(x, y, radius, height) {
    // Add colorful decorative elements on the sides - attached to cake
    const decorCount = 12;
    const colors = [
        0xff1744, 0xff3d00, 0xffc400, 0x00e676,
        0x00b0ff, 0xe91e63, 0xaa00ff, 0x00e5ff
    ];

    for (let i = 0; i < decorCount; i++) {
        const angle = (i / decorCount) * Math.PI * 2;
        const decorX = x + Math.cos(angle) * (radius + 0.04);
        const decorZ = Math.sin(angle) * (radius + 0.04);

        // Colorful candy/sprinkle decoration attached to sides
        const geometry = new THREE.CylinderGeometry(0.05, 0.05, height * 0.5, 6);
        const material = new THREE.MeshStandardMaterial({
            color: colors[i % colors.length],
            roughness: 0.3,
            metalness: 0.1,
            emissive: colors[i % colors.length],
            emissiveIntensity: 0.4
        });
        const decoration = new THREE.Mesh(geometry, material);
        decoration.position.set(decorX, y, decorZ);
        decoration.castShadow = true;

        cake.add(decoration);
    }
}

function animate3DCake() {
    requestAnimationFrame(animate3DCake);

    // No rotation - static cake
    // cake.rotation.y += 0.003;

    renderer.render(scene, camera);
}

function onWindowResize() {
    const container = document.getElementById('cake-container');
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
}

// Initialize when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init3DCake);
} else {
    init3DCake();
}
