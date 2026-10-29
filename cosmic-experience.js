const CHAPTERS = [
    ['home', [0, 0, 34], [0, 0, 0]],
    ['about', [-7, 2, 8], [0, 1, -28]],
    ['education', [4, -1, -18], [0, 0, -47]],
    ['experience', [-5, 1, -44], [0, 0, -76]],
    ['skills', [6, -2, -70], [0, 0, -103]],
    ['certifications', [-4, 1, -96], [0, 0, -130]],
    ['projects', [5, 2, -122], [0, 1, -157]],
    ['contact', [0, -1, -150], [0, 0, -190]]
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const smootherStep = (value) => value * value * (3 - 2 * value);

function interpolateChapter(progress, property) {
    const scaled = clamp(progress, 0, 1) * (CHAPTERS.length - 1);
    const index = Math.min(CHAPTERS.length - 2, Math.floor(scaled));
    const amount = smootherStep(scaled - index);
    const start = CHAPTERS[index][property];
    const end = CHAPTERS[index + 1][property];
    return [
        start[0] + (end[0] - start[0]) * amount,
        start[1] + (end[1] - start[1]) * amount,
        start[2] + (end[2] - start[2]) * amount
    ];
}

function makeStars(THREE, count, depth, spread, size, opacity, tint) {
    const positions = new Float32Array(count * 3);
    const brightness = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
        const i3 = i * 3;
        positions[i3] = (Math.random() - 0.5) * spread[0];
        positions[i3 + 1] = (Math.random() - 0.5) * spread[1];
        positions[i3 + 2] = -Math.random() * depth + 70;
        brightness[i] = 0.25 + Math.random() * 0.75;
        const variation = 0.84 + Math.random() * 0.32;
        colors[i3] = tint[0] * variation;
        colors[i3 + 1] = tint[1] * variation;
        colors[i3 + 2] = tint[2] * variation;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aBrightness', new THREE.BufferAttribute(brightness, 1));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
            uTime: { value: 0 },
            uSize: { value: size },
            uOpacity: { value: opacity }
        },
        vertexShader: `
            attribute float aBrightness;
            attribute vec3 color;
            varying float vBrightness;
            varying vec3 vColor;
            uniform float uTime;
            uniform float uSize;
            void main() {
                vec3 moved = position;
                moved.x += sin(uTime * 0.035 + position.z * 0.018) * 0.32;
                moved.y += cos(uTime * 0.027 + position.x * 0.025) * 0.2;
                vec4 viewPosition = modelViewMatrix * vec4(moved, 1.0);
                gl_Position = projectionMatrix * viewPosition;
                gl_PointSize = clamp(uSize * aBrightness * (210.0 / max(1.0, -viewPosition.z)), 0.75, 5.5);
                vBrightness = aBrightness;
                vColor = color;
            }
        `,
        fragmentShader: `
            varying float vBrightness;
            varying vec3 vColor;
            uniform float uOpacity;
            void main() {
                vec2 point = gl_PointCoord - vec2(0.5);
                float radius = length(point);
                float core = smoothstep(0.5, 0.0, radius);
                float halo = exp(-radius * 9.0) * 0.26;
                float alpha = (core * 0.8 + halo) * vBrightness * uOpacity;
                gl_FragColor = vec4(vColor, alpha);
            }
        `
    });
    return { points: new THREE.Points(geometry, material), material, positions };
}

function makeNebula(THREE, index, tint, position, scale) {
    const material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
            uTime: { value: 0 },
            uTint: { value: new THREE.Vector3(...tint) },
            uOpacity: { value: 0.15 },
            uSeed: { value: index * 3.71 + 0.12 }
        },
        vertexShader: `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            varying vec2 vUv;
            uniform float uTime;
            uniform float uSeed;
            uniform float uOpacity;
            uniform vec3 uTint;
            float hash(vec2 p) {
                return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
            }
            float noise(vec2 p) {
                vec2 i = floor(p);
                vec2 f = fract(p);
                f = f * f * (3.0 - 2.0 * f);
                return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                           mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
            }
            void main() {
                vec2 p = (vUv - 0.5) * vec2(2.4, 1.1);
                float cloud = 0.0;
                float amplitude = 0.58;
                for (int octave = 0; octave < 4; octave++) {
                    float frequency = float(octave) * 1.7 + 2.2;
                    cloud += noise(p * frequency + vec2(uSeed, uTime * 0.018)) * amplitude;
                    amplitude *= 0.48;
                }
                float falloff = exp(-dot(p * vec2(0.7, 1.15), p * vec2(0.7, 1.15)) * 2.7);
                float wisps = smoothstep(0.42, 0.91, cloud) * falloff;
                float alpha = wisps * uOpacity;
                gl_FragColor = vec4(uTint * (0.72 + cloud * 0.48), alpha);
            }
        `
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    plane.position.set(...position);
    plane.scale.set(...scale, 1);
    return { plane, material };
}

function makeParticleWords(THREE, labels) {
    const words = [];
    labels.forEach((label, index) => {
        const canvas = document.createElement('canvas');
        canvas.width = 1200;
        canvas.height = 250;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) return;
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.font = '500 112px Arial, sans-serif';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillStyle = '#fff';
        context.fillText(label, canvas.width / 2, canvas.height / 2);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        const sampled = [];
        const step = 8;
        for (let y = 0; y < canvas.height; y += step) {
            for (let x = 0; x < canvas.width; x += step) {
                if (pixels[(y * canvas.width + x) * 4 + 3] > 110) {
                    sampled.push((x / canvas.width - 0.5) * 19, (0.5 - y / canvas.height) * 3.9, 0);
                }
            }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(sampled, 3));
        const material = new THREE.PointsMaterial({
            color: index === 0 ? 0xd9e1ff : 0xc9d7ff,
            size: 0.075,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            sizeAttenuation: true
        });
        const points = new THREE.Points(geometry, material);
        points.visible = true;
        words.push({ points, material, chapterIndex: index });
    });
    return words;
}

function makeProjectConstellation(THREE) {
    const positions = new Float32Array([
        -9, -1.5, -123,
        -4.8, 3.2, -123,
        -0.7, -1.2, -123,
        4.5, 3.7, -123,
        9, -0.4, -123
    ]);
    const lines = new Float32Array([
        -9, -1.5, -123, -4.8, 3.2, -123,
        -4.8, 3.2, -123, -0.7, -1.2, -123,
        -0.7, -1.2, -123, 4.5, 3.7, -123,
        4.5, 3.7, -123, 9, -0.4, -123,
        -4.8, 3.2, -123, 4.5, 3.7, -123
    ]);
    const nodesGeometry = new THREE.BufferGeometry();
    nodesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const nodesMaterial = new THREE.PointsMaterial({
        color: 0xdce7ff,
        size: 1.5,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: false
    });
    const nodes = new THREE.Points(nodesGeometry, nodesMaterial);
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(lines, 3));
    const lineMaterial = new THREE.LineBasicMaterial({
        color: 0xa9c5fb,
        transparent: true,
        opacity: 0.13,
        depthWrite: false
    });
    const connections = new THREE.LineSegments(lineGeometry, lineMaterial);
    return { nodes, nodesMaterial, connections, lineMaterial };
}

function initializeScrollMotion() {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    if (!gsap || !ScrollTrigger) throw new Error('Local GSAP or ScrollTrigger did not load.');
    gsap.registerPlugin(ScrollTrigger);

    const chapters = CHAPTERS.map(([id]) => document.getElementById(id)).filter(Boolean);
    chapters.forEach((chapter) => {
        const reveals = chapter.querySelectorAll('[data-reveal]');
        if (!reveals.length) return;
        gsap.fromTo(reveals,
            { autoAlpha: 0, y: 34, z: -28, rotateX: 1.2 },
            {
                autoAlpha: 1,
                y: 0,
                z: 0,
                rotateX: 0,
                ease: 'none',
                stagger: 0.12,
                scrollTrigger: {
                    trigger: chapter,
                    start: 'top 79%',
                    end: 'top 38%',
                    scrub: 0.7,
                    invalidateOnRefresh: true
                }
            });
    });

    chapters.forEach((chapter) => {
        const link = document.querySelector('.site-nav a[href="#' + chapter.id + '"]');
        if (!link) return;
        ScrollTrigger.create({
            trigger: chapter,
            start: 'top 45%',
            end: 'bottom 45%',
            onToggle: (self) => {
                if (self.isActive) {
                    document.querySelectorAll('.site-nav a[aria-current="location"]').forEach((active) => {
                        active.removeAttribute('aria-current');
                    });
                    link.setAttribute('aria-current', 'location');
                }
            }
        });
    });

    const scrollState = { progress: 0 };
    gsap.to(scrollState, {
        progress: 1,
        ease: 'none',
        scrollTrigger: {
            trigger: document.getElementById('main'),
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.85,
            invalidateOnRefresh: true
        }
    });
    ScrollTrigger.refresh();
    return { scrollState, gsap, ScrollTrigger };
}

export async function initializeCinematicExperience() {
    const canvas = document.getElementById('cosmic-scene');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches || !canvas || !('WebGLRenderingContext' in window)) {
        document.body.dataset.sceneFallback = 'true';
        document.querySelectorAll('[data-reveal]').forEach((item) => item.classList.add('is-visible'));
        return;
    }

    const scroll = initializeScrollMotion();
    const { scrollState, gsap, ScrollTrigger } = scroll;
    let THREE;
    try {
        THREE = await import('./vendor/three.module.min.js');
    } catch (error) {
        throw new Error('The local Three.js module failed to load.', { cause: error });
    }

    const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        powerPreference: 'low-power'
    });
    renderer.setClearColor(0x05060b, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 0.9 : 1.25));
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x080a15, 0.0016);

    const camera = new THREE.PerspectiveCamera(53, 1, 0.1, 1000);
    camera.position.set(...CHAPTERS[0][1]);
    const cameraTarget = new THREE.Vector3(...CHAPTERS[0][2]);
    camera.lookAt(cameraTarget);

    const mobile = window.innerWidth < 700;
    const starLayers = [
        makeStars(THREE, mobile ? 260 : 600, 350, [170, 110], 2.9, 0.7, [0.82, 0.87, 1]),
        makeStars(THREE, mobile ? 110 : 260, 210, [95, 62], 4.1, 0.52, [0.66, 0.77, 1]),
        makeStars(THREE, mobile ? 40 : 90, 120, [48, 34], 5.2, 0.38, [0.88, 0.82, 1])
    ];
    starLayers.forEach(({ points }) => scene.add(points));

    const nebulae = [
        makeNebula(THREE, 1, [0.24, 0.32, 0.65], [-13, 2, -23], [45, 24]),
        makeNebula(THREE, 2, [0.22, 0.38, 0.62], [13, -3, -69], [48, 25]),
        makeNebula(THREE, 3, [0.36, 0.26, 0.59], [-11, 4, -105], [46, 23]),
        makeNebula(THREE, 4, [0.2, 0.42, 0.62], [10, -2, -153], [51, 26])
    ];
    nebulae.forEach(({ plane }) => scene.add(plane));

    const labels = ['SCROLL TO DIVE IN', 'ABOUT', 'EDUCATION', 'EXPERIENCE', 'SKILLS', 'LEARNING', 'PROJECTS', 'CONTACT'];
    const particleWords = makeParticleWords(THREE, labels);
    particleWords.forEach(({ points, chapterIndex }) => {
        const [, cameraPosition, lookAt] = CHAPTERS[chapterIndex];
        points.position.set(lookAt[0], lookAt[1] + 2.8, cameraPosition[2] - 14);
        points.rotation.y = cameraPosition[0] * -0.006;
        scene.add(points);
    });

    const projectConstellation = makeProjectConstellation(THREE);
    scene.add(projectConstellation.nodes, projectConstellation.connections);

    const mouse = { x: 0, y: 0 };
    const targetMouse = { x: 0, y: 0 };
    let frame = 0;
    let elapsed = 0;
    let lastFrameTime = 0;
    let disposed = false;

    const resize = () => {
        const width = Math.max(1, window.innerWidth);
        const height = Math.max(1, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 700 ? 0.9 : 1.25));
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        ScrollTrigger.refresh();
    };

    const pointerMove = (event) => {
        targetMouse.x = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        targetMouse.y = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    const projectSelected = (event) => {
        const index = event.detail?.index;
        if (!Number.isInteger(index)) return;
        const positions = projectConstellation.nodes.geometry.attributes.position;
        const sizes = new Float32Array(positions.count).fill(1.25);
        sizes[index] = 2.5;
        const selected = projectConstellation.nodes.geometry.getAttribute('aSelectedSize');
        if (selected) {
            selected.array.set(sizes);
            selected.needsUpdate = true;
        } else {
            projectConstellation.nodes.geometry.setAttribute('aSelectedSize', new THREE.BufferAttribute(sizes, 1));
        }
    };

    const animate = (time) => {
        if (disposed) return;
        frame = window.requestAnimationFrame(animate);
        if (document.hidden) return;
        if (time - lastFrameTime < (mobile ? 50 : 30)) return;
        const delta = lastFrameTime ? Math.min((time - lastFrameTime) / 1000, 0.05) : 0.016;
        lastFrameTime = time;
        elapsed += delta;

        const progress = clamp(scrollState.progress, 0, 1);
        const position = interpolateChapter(progress, 1);
        const lookAt = interpolateChapter(progress, 2);
        mouse.x += (targetMouse.x - mouse.x) * 0.035;
        mouse.y += (targetMouse.y - mouse.y) * 0.035;
        camera.position.set(position[0] + mouse.x * 1.2, position[1] - mouse.y * 0.7, position[2]);
        cameraTarget.set(lookAt[0] + mouse.x * 1.7, lookAt[1] - mouse.y * 0.9, lookAt[2]);
        camera.lookAt(cameraTarget);

        const chapterValue = progress * (CHAPTERS.length - 1);
        particleWords.forEach(({ material, chapterIndex }) => {
            const distance = Math.abs(chapterValue - chapterIndex);
            const opacity = chapterIndex === 0 ? 0.08 : 0.23;
            material.opacity = Math.max(0, opacity * (1 - smootherStep(clamp((distance - 0.12) / 0.9, 0, 1))));
        });

        starLayers.forEach(({ material }, index) => {
            material.uniforms.uTime.value = elapsed * (index === 0 ? 0.55 : 0.34);
        });
        nebulae.forEach(({ material }, index) => {
            material.uniforms.uTime.value = elapsed + index * 7;
            const nearest = Math.abs((progress * 5) - (index + 0.5));
            material.uniforms.uOpacity.value = 0.13 * Math.max(0.2, 1 - nearest * 0.15);
        });

        projectConstellation.nodesMaterial.opacity = 0.15 + 0.46 * Math.max(0, 1 - Math.abs(progress - 0.79) / 0.22);
        projectConstellation.lineMaterial.opacity = 0.04 + 0.13 * Math.max(0, 1 - Math.abs(progress - 0.79) / 0.24);
        renderer.render(scene, camera);
    };

    const visibilityChange = () => {
        if (document.hidden) {
            window.cancelAnimationFrame(frame);
            lastFrameTime = 0;
        } else if (!disposed) {
            frame = window.requestAnimationFrame(animate);
        }
    };

    try {
        projectConstellation.nodes.geometry.setAttribute(
            'aSelectedSize',
            new THREE.BufferAttribute(new Float32Array(projectConstellation.nodes.geometry.attributes.position.count).fill(1.25), 1)
        );
        projectConstellation.nodes.material.onBeforeCompile = (shader) => {
            shader.vertexShader = shader.vertexShader.replace(
                '#include <common>',
                '#include <common>\nattribute float aSelectedSize;'
            ).replace(
                'gl_PointSize = size;',
                'gl_PointSize = size * aSelectedSize;'
            );
        };
        document.addEventListener('pointermove', pointerMove, { passive: true });
        document.addEventListener('portfolio:project-selected', projectSelected);
        document.addEventListener('visibilitychange', visibilityChange);
        window.addEventListener('resize', resize, { passive: true });
        resize();
        frame = window.requestAnimationFrame(animate);
    } catch (error) {
        disposed = true;
        window.cancelAnimationFrame(frame);
        renderer.dispose();
        throw error;
    }

    return () => {
        disposed = true;
        window.cancelAnimationFrame(frame);
        document.removeEventListener('pointermove', pointerMove);
        document.removeEventListener('portfolio:project-selected', projectSelected);
        document.removeEventListener('visibilitychange', visibilityChange);
        window.removeEventListener('resize', resize);
        starLayers.forEach(({ points, material }) => {
            points.geometry.dispose();
            material.dispose();
        });
        nebulae.forEach(({ plane, material }) => {
            plane.geometry.dispose();
            material.dispose();
        });
        particleWords.forEach(({ points, material }) => {
            points.geometry.dispose();
            material.dispose();
        });
        projectConstellation.nodes.geometry.dispose();
        projectConstellation.nodesMaterial.dispose();
        projectConstellation.connections.geometry.dispose();
        projectConstellation.lineMaterial.dispose();
        renderer.dispose();
        ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
        gsap.globalTimeline.clear();
    };
}
