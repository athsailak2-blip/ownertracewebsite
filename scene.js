import * as THREE from 'three';

// ─── SETUP ───
const canvas = document.getElementById('three-bg');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 2, 30);

// Mouse tracking
const mouse = { x: 0, y: 0 };
window.addEventListener('mousemove', (e) => {
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
});

// Scroll tracking
let scrollY = 0;
window.addEventListener('scroll', () => {
  scrollY = window.scrollY;
});

// ─── PARTICLES (data flow network) ───
const particleCount = 1200;
const particleGeo = new THREE.BufferGeometry();
const positions = new Float32Array(particleCount * 3);
const velocities = new Float32Array(particleCount * 3);
const sizes = new Float32Array(particleCount);

for (let i = 0; i < particleCount; i++) {
  positions[i * 3] = (Math.random() - 0.5) * 80;
  positions[i * 3 + 1] = (Math.random() - 0.5) * 80;
  positions[i * 3 + 2] = (Math.random() - 0.5) * 40 - 10;
  velocities[i * 3] = (Math.random() - 0.5) * 0.01;
  velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.01;
  velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.005;
  sizes[i] = Math.random() * 2 + 0.5;
}

particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
particleGeo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

const particleMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(0x00E5CC) },
    uColor2: { value: new THREE.Color(0x6B5CE7) },
    uOpacity: { value: 0.5 },
    uColorMix: { value: 0.0 },
  },
  vertexShader: `
    attribute float size;
    uniform float uTime;
    varying float vAlpha;
    void main() {
      vec3 pos = position;
      pos.y += sin(uTime * 0.3 + position.x * 0.1) * 0.5;
      pos.x += cos(uTime * 0.2 + position.z * 0.15) * 0.3;
      vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = size * (200.0 / -mvPos.z);
      gl_Position = projectionMatrix * mvPos;
      vAlpha = size / 2.5;
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    uniform vec3 uColor2;
    uniform float uOpacity;
    uniform float uColorMix;
    varying float vAlpha;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      if (d > 0.5) discard;
      float alpha = smoothstep(0.5, 0.0, d) * vAlpha * uOpacity;
      vec3 col = mix(uColor, uColor2, uColorMix);
      gl_FragColor = vec4(col, alpha);
    }
  `,
});

const particles = new THREE.Points(particleGeo, particleMat);
particles.name = 'particles';
scene.add(particles);

// ─── GRID PLANE ───
const gridSize = 60;
const gridDiv = 40;
const gridGeo = new THREE.BufferGeometry();
const gridPositions = [];

for (let i = 0; i <= gridDiv; i++) {
  const t = (i / gridDiv) * gridSize - gridSize / 2;
  gridPositions.push(-gridSize / 2, 0, t, gridSize / 2, 0, t);
  gridPositions.push(t, 0, -gridSize / 2, t, 0, gridSize / 2);
}

gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPositions, 3));

const gridMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(0x00E5CC) },
  },
  vertexShader: `
    uniform float uTime;
    varying vec3 vPos;
    void main() {
      vec3 pos = position;
      pos.y += sin(uTime * 0.5 + pos.x * 0.15) * 0.3 + cos(uTime * 0.4 + pos.z * 0.12) * 0.3;
      vPos = pos;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    varying vec3 vPos;
    void main() {
      float dist = length(vPos.xz) / 30.0;
      float alpha = smoothstep(1.0, 0.2, dist) * 0.12;
      gl_FragColor = vec4(uColor, alpha);
    }
  `,
});

const grid = new THREE.LineSegments(gridGeo, gridMat);
grid.name = 'heroGrid';
grid.position.y = -8;
scene.add(grid);

// ─── FLOATING CONNECTION LINES ───
const lineCount = 80;
const lineGeo = new THREE.BufferGeometry();
const linePositionsArr = new Float32Array(lineCount * 6);
const lineAlphas = new Float32Array(lineCount * 2);

for (let i = 0; i < lineCount; i++) {
  const x1 = (Math.random() - 0.5) * 50;
  const y1 = (Math.random() - 0.5) * 30;
  const z1 = (Math.random() - 0.5) * 20 - 10;
  const x2 = x1 + (Math.random() - 0.5) * 12;
  const y2 = y1 + (Math.random() - 0.5) * 8;
  const z2 = z1 + (Math.random() - 0.5) * 6;
  linePositionsArr[i * 6] = x1;
  linePositionsArr[i * 6 + 1] = y1;
  linePositionsArr[i * 6 + 2] = z1;
  linePositionsArr[i * 6 + 3] = x2;
  linePositionsArr[i * 6 + 4] = y2;
  linePositionsArr[i * 6 + 5] = z2;
  lineAlphas[i * 2] = Math.random() * 0.3;
  lineAlphas[i * 2 + 1] = Math.random() * 0.1;
}

lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositionsArr, 3));
lineGeo.setAttribute('alpha', new THREE.BufferAttribute(lineAlphas, 1));

const lineMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(0x00E5CC) },
  },
  vertexShader: `
    attribute float alpha;
    uniform float uTime;
    varying float vAlpha;
    void main() {
      vAlpha = alpha * (0.5 + 0.5 * sin(uTime + position.x * 0.5));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    varying float vAlpha;
    void main() {
      gl_FragColor = vec4(uColor, vAlpha * 0.3);
    }
  `,
});

const lines = new THREE.LineSegments(lineGeo, lineMat);
lines.name = 'connectionLines';
scene.add(lines);

// ─── VIGNETTE OVERLAY ───
const vignetteDiv = document.createElement('div');
vignetteDiv.style.cssText = `
  position: fixed;
  top: 0; left: 0;
  width: 100%; height: 100%;
  pointer-events: none;
  z-index: 0;
  background: radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.5) 80%, rgba(0,0,0,0.85) 100%);
`;
document.body.appendChild(vignetteDiv);

// ─── GLOWING ORB (hero accent) ───
const orbGeo = new THREE.IcosahedronGeometry(1.5, 4);
const orbMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(0x00E5CC) },
  },
  vertexShader: `
    uniform float uTime;
    varying vec3 vNormal;
    varying vec3 vPos;
    void main() {
      vec3 pos = position;
      pos += normal * sin(uTime * 2.0 + position.y * 3.0) * 0.08;
      vNormal = normalize(normalMatrix * normal);
      vPos = pos;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    uniform float uTime;
    varying vec3 vNormal;
    varying vec3 vPos;
    void main() {
      float rim = 1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0)));
      rim = pow(rim, 2.5);
      float pulse = 0.6 + 0.4 * sin(uTime * 1.5);
      gl_FragColor = vec4(uColor, rim * 0.35 * pulse);
    }
  `,
});

const orb = new THREE.Mesh(orbGeo, orbMat);
orb.name = 'heroOrb';
orb.position.set(18, 4, -5);
scene.add(orb);



// ─── SMALL FLOATING CUBES ───
const cubeGroup = new THREE.Group();
cubeGroup.name = 'floatingCubes';
scene.add(cubeGroup);

const cubeMat = new THREE.MeshBasicMaterial({
  color: 0x00E5CC,
  transparent: true,
  opacity: 0.08,
  wireframe: true,
});

for (let i = 0; i < 15; i++) {
  const size = Math.random() * 1.5 + 0.5;
  const cube = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), cubeMat);
  cube.position.set(
    (Math.random() - 0.5) * 60,
    (Math.random() - 0.5) * 40,
    (Math.random() - 0.5) * 20 - 10
  );
  cube.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
  cube.userData.speed = Math.random() * 0.3 + 0.1;
  cube.userData.offset = Math.random() * Math.PI * 2;
  cube.name = `floatingCube_${i}`;
  cubeGroup.add(cube);
}

// ─── LIVE TERMINAL FEED ───
const termBody = document.getElementById('terminal-body');
const termCounter = document.getElementById('terminal-counter');

const firstNames = ['James','Maria','Robert','Linda','David','Sarah','Michael','Jennifer','William','Patricia','John','Elizabeth','Carlos','Angela','Thomas','Karen','Daniel','Susan','Richard','Jessica','Brian','Emily','Kevin','Amanda'];
const lastNames = ['Smith','Johnson','Williams','Brown','Jones','Garcia','Miller','Davis','Rodriguez','Martinez','Anderson','Taylor','Thomas','Jackson','White','Harris','Martin','Thompson','Moore','Clark','Lewis','Robinson','Walker','Young'];
const cities = ['Houston TX','Phoenix AZ','Dallas TX','Atlanta GA','Tampa FL','Denver CO','Miami FL','Charlotte NC','Nashville TN','Orlando FL','San Antonio TX','Las Vegas NV','Austin TX','Jacksonville FL','Columbus OH','Indianapolis IN','Memphis TN','Raleigh NC','Oklahoma City OK','Tucson AZ'];
const carriers = ['T-Mobile','AT&T','Verizon','Google Voice','Comcast','Spectrum','Cricket','Metro PCS'];
const lineTypes = ['Wireless','Landline','VoIP'];
const domains = ['gmail.com','yahoo.com','outlook.com','aol.com','hotmail.com','icloud.com'];
const streets = ['Oak','Maple','Cedar','Pine','Elm','Birch','Walnut','Willow','Main','Park','Lake','River','Hill','Ridge','Valley','Sunset','Spring','Forest','Meadow','Harbor'];
const streetTypes = ['St','Ave','Blvd','Dr','Ln','Ct','Way','Rd'];

let recordCount = 0;
let termLineCount = 0;
const maxVisibleLines = 16;

function randomFrom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randomPhone() {
  const area = Math.floor(Math.random() * 800) + 200;
  const mid = Math.floor(Math.random() * 900) + 100;
  const end = Math.floor(Math.random() * 9000) + 1000;
  return `(${area}) ${mid}-${end}`;
}

function addTermLine(html, delay) {
  return new Promise(resolve => {
    setTimeout(() => {
      const div = document.createElement('div');
      div.className = 'term-line';
      div.style.animationDelay = '0s';
      div.innerHTML = html;
      termBody.appendChild(div);
      termLineCount++;
      if (termLineCount > maxVisibleLines) {
        const first = termBody.querySelector('.term-line');
        if (first) { first.style.transition = 'opacity 0.2s'; first.style.opacity = '0'; setTimeout(() => first.remove(), 200); }
      }
      termBody.scrollTop = termBody.scrollHeight;
      resolve();
    }, delay);
  });
}

async function runTerminalCycle() {
  const first = randomFrom(firstNames);
  const last = randomFrom(lastNames);
  const city = randomFrom(cities);
  const addr = `${Math.floor(Math.random()*9000)+1000} ${randomFrom(streets)} ${randomFrom(streetTypes)}`;

  await addTermLine(`<span class="term-prompt">▶</span> <span class="term-cmd">scrape</span> <span class="term-dim">"${first} ${last}" — ${addr}, ${city}</span>`, 200);
  await addTermLine(`<span class="term-comment">  ── searching public records...</span>`, 600);

  const p1Type = randomFrom(lineTypes);
  const p1Carrier = randomFrom(carriers);
  await addTermLine(`<span class="term-dim">  📞</span> <span class="term-highlight">${randomPhone()}</span> <span class="term-dim">${p1Type} · ${p1Carrier}</span>`, 350);

  const p2Type = randomFrom(lineTypes);
  const p2Carrier = randomFrom(carriers);
  await addTermLine(`<span class="term-dim">  📞</span> <span class="term-highlight">${randomPhone()}</span> <span class="term-dim">${p2Type} · ${p2Carrier}</span>`, 250);

  const p3Type = randomFrom(lineTypes);
  const p3Carrier = randomFrom(carriers);
  await addTermLine(`<span class="term-dim">  📞</span> <span class="term-highlight">${randomPhone()}</span> <span class="term-dim">${p3Type} · ${p3Carrier}</span>`, 250);

  const handle = first.toLowerCase() + '.' + last.toLowerCase();
  const email1 = handle + '@' + randomFrom(domains);
  const email2 = first.toLowerCase().charAt(0) + last.toLowerCase() + Math.floor(Math.random()*99) + '@' + randomFrom(domains);
  const email3 = last.toLowerCase() + first.toLowerCase().charAt(0) + '@' + randomFrom(domains);
  await addTermLine(`<span class="term-dim">  ✉️</span> <span class="term-dim">${email1} · ${email2} · ${email3}</span>`, 300);

  recordCount++;
  await addTermLine(`<span class="term-success">  ✓ record #${recordCount} complete</span> <span class="term-dim">— $0.001</span>`, 200);
  await addTermLine(`&nbsp;`, 100);

  if (termCounter) termCounter.textContent = `${recordCount} record${recordCount !== 1 ? 's' : ''}`;

  const nextDelay = 1500 + Math.random() * 2000;
  setTimeout(runTerminalCycle, nextDelay);
}

setTimeout(runTerminalCycle, 1200);

// ─── SOCIAL PROOF TICKER COUNTER ───
let tickerBase = 2847;
function updateTicker() {
  tickerBase += Math.floor(Math.random() * 3) + 1;
  const formatted = tickerBase.toLocaleString();
  const el1 = document.getElementById('ticker-count');
  const el2 = document.getElementById('ticker-count-2');
  if (el1) el1.textContent = formatted;
  if (el2) el2.textContent = formatted;
}
setInterval(updateTicker, 4000 + Math.random() * 3000);



// ─── FAQ TOGGLE ───
document.querySelectorAll('.faq-q').forEach((btn) => {
  btn.addEventListener('click', () => {
    const item = btn.parentElement;
    const wasOpen = item.classList.contains('open');
    document.querySelectorAll('.faq-item').forEach((i) => i.classList.remove('open'));
    if (!wasOpen) item.classList.add('open');
  });
});

// ─── ANIMATION LOOP ───
const clock = new THREE.Clock();

function animate() {
  const t = clock.getElapsedTime();

  // Update uniforms
  particleMat.uniforms.uTime.value = t;
  gridMat.uniforms.uTime.value = t;
  lineMat.uniforms.uTime.value = t;
  orbMat.uniforms.uTime.value = t;

  // Mouse parallax on camera
  camera.position.x += (mouse.x * 3 - camera.position.x) * 0.02;
  camera.position.y += (mouse.y * 2 + 2 - camera.position.y) * 0.02;

  // Scroll-based camera depth
  const scrollFactor = scrollY * 0.005;
  camera.position.z = 30 - scrollFactor * 2;

  camera.lookAt(0, 0, -10);

  // Animate orb
  orb.rotation.y = t * 0.3;
  orb.rotation.x = t * 0.15;
  orb.position.y = 4 + Math.sin(t * 0.8) * 1.5;

  // Animate cubes
  cubeGroup.children.forEach((cube) => {
    cube.rotation.x += 0.002 * cube.userData.speed;
    cube.rotation.y += 0.003 * cube.userData.speed;
    cube.position.y += Math.sin(t * cube.userData.speed + cube.userData.offset) * 0.003;
  });

  // Scroll-reactive color shift: cyan → purple as user scrolls
  const pageHeight = document.body.scrollHeight - window.innerHeight;
  const scrollPercent = pageHeight > 0 ? scrollY / pageHeight : 0;
  particleMat.uniforms.uOpacity.value = 0.5 - scrollPercent * 0.3;
  particleMat.uniforms.uColorMix.value += (scrollPercent - particleMat.uniforms.uColorMix.value) * 0.05;



  renderer.render(scene, camera);
}

renderer.setAnimationLoop(animate);

// ─── RESIZE ───
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});