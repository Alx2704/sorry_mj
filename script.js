const canvas = document.getElementById('asciiCanvas');
const ctx = canvas.getContext('2d');
const replayBtn = document.getElementById('replayBtn');
const rotateBtn = document.getElementById('rotateBtn');
const imageInput = document.getElementById('imageInput');

// Configuración principal
const IMAGE_SRC = 'foto.jpg'; // Guarda tu imagen con este nombre en la misma carpeta
const CHARS = ' .:-=+*#%@';    // Densidad ASCII de más oscuro a más claro
const COLS = 135;             // Resolución horizontal (más alto = más detalle)
const ANIM_DURATION = 2200;   // Duración de la animación en ms
let rotationDeg = -90;        // -90° para enderezar tu foto adjunta

let particles = [];
let img = new Image();
let animStartTime = null;
let animationFrameId = null;

// Función ease_out_cubic igual que en el video
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

// Carga y procesa la imagen en una cuadrícula de caracteres a color
function buildAsciiParticles(image) {
  const isRotated = Math.abs(rotationDeg % 180) === 90;
  const imgW = isRotated ? image.naturalHeight : image.naturalWidth;
  const imgH = isRotated ? image.naturalWidth : image.naturalHeight;

  const aspect = imgH / imgW;
  const cellAspect = 0.55; // Compensación de proporción alto/ancho de fuentes monospace
  const rows = Math.max(1, Math.floor(COLS * aspect * cellAspect));

  // Canvas temporal para leer los píxeles de la imagen ya rotada
  const offCanvas = document.createElement('canvas');
  offCanvas.width = COLS;
  offCanvas.height = rows;
  const offCtx = offCanvas.getContext('2d');

  offCtx.translate(COLS / 2, rows / 2);
  offCtx.rotate((rotationDeg * Math.PI) / 180);

  const drawW = isRotated ? rows : COLS;
  const drawH = isRotated ? COLS : rows;
  offCtx.drawImage(image, -drawW / 2, -drawH / 2, drawW, drawH);

  const imageData = offCtx.getImageData(0, 0, COLS, rows).data;

  // Ajustar canvas principal al tamaño de la ventana
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const fontSize = Math.min(
    (canvas.width * 0.94) / (COLS * 0.6),
    (canvas.height * 0.92) / rows
  );
  const cellW = fontSize * 0.6;
  const cellH = fontSize;

  const gridW = COLS * cellW;
  const gridH = rows * cellH;
  const offsetX = (canvas.width - gridW) / 2;
  const offsetY = (canvas.height - gridH) / 2;

  ctx.font = `bold ${fontSize}px Consolas, "Courier New", monospace`;
  ctx.textBaseline = 'top';

  particles = [];

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < COLS; x++) {
      const idx = (y * COLS + x) * 4;
      const r = imageData[idx];
      const g = imageData[idx + 1];
      const b = imageData[idx + 2];

      // Luminosidad para elegir el carácter ASCII
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const charIndex = Math.min(
        CHARS.length - 1,
        Math.floor(lum * CHARS.length)
      );
      const char = CHARS[charIndex];

      // Omitir espacios vacíos para mejorar el rendimiento
      if (char === ' ') continue;

      const targetX = offsetX + x * cellW;
      const targetY = offsetY + y * cellH;

      // Posición inicial aleatoria en la pantalla (efecto explosión/convergencia)
      const startX = Math.random() * canvas.width;
      const startY = Math.random() * canvas.height;

      // Pequeño boost de brillo para que los colores resalten sobre el fondo negro
      const boost = 1.15;
      const cr = Math.min(255, Math.floor(r * boost));
      const cg = Math.min(255, Math.floor(g * boost));
      const cb = Math.min(255, Math.floor(b * boost));

      particles.push({
        char,
        color: `rgb(${cr}, ${cg}, ${cb})`,
        startX,
        startY,
        targetX,
        targetY,
        // Ligero desfase individual para que el movimiento se vea más orgánico
        delay: Math.random() * 0.18
      });
    }
  }
}

function animate(timestamp) {
  if (!animStartTime) animStartTime = timestamp;
  const elapsed = timestamp - animStartTime;
  const rawProgress = Math.min(1, elapsed / ANIM_DURATION);

  ctx.fillStyle = '#050507';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const localT = Math.max(0, Math.min(1, (rawProgress - p.delay) / (1 - p.delay)));
    const eased = easeOutCubic(localT);

    const x = p.startX + (p.targetX - p.startX) * eased;
    const y = p.startY + (p.targetY - p.startY) * eased;

    ctx.fillStyle = p.color;
    ctx.fillText(p.char, x, y);
  }

  if (rawProgress < 1) {
    animationFrameId = requestAnimationFrame(animate);
  }
}

function startAnimation() {
  if (!img.complete || img.naturalWidth === 0) return;
  if (animationFrameId) cancelAnimationFrame(animationFrameId);
  buildAsciiParticles(img);
  animStartTime = null;
  animationFrameId = requestAnimationFrame(animate);
}

// Eventos
replayBtn.addEventListener('click', startAnimation);

rotateBtn.addEventListener('click', () => {
  rotationDeg = (rotationDeg + 90) % 360;
  startAnimation();
});

imageInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    rotationDeg = 0;
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

window.addEventListener('resize', startAnimation);

img.onload = startAnimation;
img.src = IMAGE_SRC;
