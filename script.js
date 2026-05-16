/**
 * ECHO VISION | PROIECTIO TRANSMEDIA UNIVERSE
 * -------------------------------------------
 * Esta interfaz es una simulación sensorial de la "Ene-Propiocepción" (OCP),
 * la habilidad de ecolocalización biológica de Echo, personaje de la saga PROIECTIO.
 * 
 * PROPÓSITO:
 * Permitir al lector experimentar el mundo a través de pulsos sónicos, 
 * reconstruyendo un entorno oscuro mediante el rebote del sonido.
 * 
 * ESCENA: "El Refugio: La Esperanza"
 * Un rincón del taller industrial de la Resistencia donde los niños
 * dibujan llamas en los servidores viejos.
 * 
 * COLABORACIÓN:
 * - Joshua (Dirección Creativa / Lore de Proiectio)
 * - Antigravity (Arquitecto Técnico / AI Coding Assistant @ Google DeepMind)
 * -------------------------------------------
 */

const canvas = document.getElementById('echoCanvas');
const ctx = canvas.getContext('2d');
const modeText = document.getElementById('mode-text');
const statusText = document.getElementById('status-text');

let width, height;
let particles = [];
let pulses = [];
const particlePerObject = 1200; // Densidad de partículas por objeto
const waveWidth = 35; // Ancho de la onda de sonido que revela las formas

// Contexto de Audio para el feedback sonoro (Chasquidos de Echo)
let audioCtx = null;

/**
 * CONFIGURACIÓN DEL ESCENARIO
 * Define las coordenadas (0.0 a 1.0) y escala de los objetos en la escena.
 */
const objectConfigs = [
    { name: 'Esquina', src: 'vent.png', x: 0.1, y: 0.15, scale: 0.3 }, 
    { name: 'Lámpara', src: 'lamp.png', x: 0.5, y: 0.1, scale: 0.25 }, 
    { name: 'Servidores', src: 'servers.png', x: 0.5, y: 0.55, scale: 0.6 },
    { name: 'Llama', src: 'flame.png', x: 0.45, y: 0.72, scale: 0.1, isFlame: true }, // La llama del niño
    { name: 'Niños', src: 'children.png', x: 0.8, y: 0.82, scale: 0.28 },
    { name: 'Chatarra', src: 'tech.png', x: 0.18, y: 0.82, scale: 0.35 },
    { name: 'Echo', src: 'echo_silhouette.png', x: 0.6, y: 0.72, scale: 0.45 }
];

/**
 * CLASE PULSE (La Onda de Sonido)
 * Representa el chasquido sónico que se expande radialmente.
 */
class Pulse {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = 0;
        this.maxRadius = 600; // Alcance máximo del eco
        this.speed = 12; // Velocidad de expansión
        this.active = true;
        this.opacity = 0.7;
    }

    update() {
        this.radius += this.speed;
        this.opacity -= 0.015; // El sonido pierde fuerza con la distancia
        if (this.radius > this.maxRadius || this.opacity <= 0) {
            this.active = false;
        }
    }

    draw() {
        // Visualización sutil de la onda expansiva
        ctx.strokeStyle = `rgba(0, 242, 255, ${this.opacity * 0.4})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.stroke();
    }
}

/**
 * CLASE PARTICLE (La neurona visual/eco)
 * Cada partícula representa un punto de rebote de sonido en el espacio.
 */
class Particle {
    constructor(tx, ty, isFlame = false) {
        this.tx = tx; // Coordenada objetivo X (donde rebota el sonido)
        this.ty = ty; // Coordenada objetivo Y
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.vx = (Math.random() - 0.5) * 1.5;
        this.vy = (Math.random() - 0.5) * 1.5;
        this.size = isFlame ? Math.random() * 2 + 1 : Math.random() * 1.2 + 0.5;
        this.baseAlpha = 0.04; // Visibilidad en estado de reposo (ruido sónico)
        this.alpha = this.baseAlpha;
        this.life = 0; // Tiempo que permanece la partícula en su objetivo tras el pulso
        this.isFlame = isFlame;
        this.color = isFlame ? '255, 120, 0' : '0, 242, 255'; 
    }

    update(pulses) {
        let inWave = false;

        // Detección de colisión con las ondas de sonido activas
        for (let pulse of pulses) {
            const dx = this.tx - pulse.x;
            const dy = this.ty - pulse.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            // Si la onda toca el punto objetivo de la partícula
            if (dist < pulse.radius && dist > pulse.radius - waveWidth) {
                inWave = true;
                this.life = 35; // Se "ilumina" por 35 frames (Ceguera de Datos progresiva)
            }
        }

        if (this.life > 0) {
            this.life--;
            inWave = true;
        }

        if (inWave) {
            // Atracción hacia el punto de rebote (Forma del objeto)
            const dx = this.tx - this.x;
            const dy = this.ty - this.y;
            this.vx += dx * 0.1;
            this.vy += dy * 0.1;
            this.vx *= 0.75;
            this.vy *= 0.75;
            this.alpha = Math.min(0.9, this.alpha + 0.15);
        } else {
            // Movimiento errático (Ruido sónico ambiental)
            this.vx += (Math.random() - 0.5) * 0.15;
            this.vy += (Math.random() - 0.5) * 0.15;
            this.vx *= 0.98;
            this.vy *= 0.98;
            this.alpha = Math.max(this.baseAlpha, this.alpha - 0.03);
        }

        this.x += this.vx;
        this.y += this.vy;
    }

    draw() {
        ctx.fillStyle = `rgba(${this.color}, ${this.alpha})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

/**
 * INICIALIZACIÓN
 */
async function init() {
    resize();
    await loadScene();
    animate();
    
    window.addEventListener('resize', resize);
    window.addEventListener('mousedown', handleInteraction);
    window.addEventListener('touchstart', (e) => {
        handleInteraction(e.touches[0]);
    });
}

function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
}

/**
 * CARGA DE ESCENARIO
 * Procesa las imágenes de silueta y las convierte en nubes de puntos tácticos.
 */
async function loadScene() {
    particles = [];
    statusText.innerText = "SINTONIZANDO RECUERDO: LA ESPERANZA...";
    for (const config of objectConfigs) {
        const points = await getImagePoints(config);
        points.forEach(pt => {
            particles.push(new Particle(pt.x, pt.y, !!config.isFlame));
        });
    }
    statusText.innerText = "ESCENARIO COMPLETO. EXPLORA EL REFUGIO.";
}

/**
 * RASTERIZACIÓN SÓNICA
 * Escanea los píxeles de las siluetas para crear los "targets" de las partículas.
 */
function getImagePoints(config) {
    return new Promise((resolve) => {
        const img = new Image();
        img.src = config.src;
        img.onload = () => {
            const tempCanvas = document.createElement('canvas');
            const tempCtx = tempCanvas.getContext('2d');
            tempCanvas.width = width;
            tempCanvas.height = height;
            
            const size = Math.min(width, height) * config.scale;
            const scale = size / Math.max(img.width, img.height);
            const x = (width * config.x) - (img.width * scale) / 2;
            const y = (height * config.y) - (img.height * scale) / 2;
            
            tempCtx.drawImage(img, x, y, img.width * scale, img.height * scale);
            const imageData = tempCtx.getImageData(0, 0, width, height).data;
            const possiblePoints = [];
            for (let i = 0; i < imageData.length; i += 4) {
                if (imageData[i + 3] > 128 && imageData[i] < 50) {
                    const idx = i / 4;
                    possiblePoints.push({ x: idx % width, y: Math.floor(idx / width) });
                }
            }

            const points = [];
            const count = config.isFlame ? 1000 : particlePerObject;
            for (let i = 0; i < count; i++) {
                const pt = possiblePoints[Math.floor(Math.random() * possiblePoints.length)];
                if (pt) points.push(pt);
            }
            resolve(points);
        };
    });
}

/**
 * GENERADOR DE AUDIO (Chasquido Sónico)
 * Sintetiza un pulso de alta frecuencia para feedback auditivo inmediato.
 */
function playClickSound() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(250 + Math.random() * 200, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.15);
}

/**
 * INTERACCIÓN DEL USUARIO
 */
function handleInteraction(e) {
    playClickSound();
    pulses.push(new Pulse(e.clientX, e.clientY));
    modeText.innerText = "PULSO RECIBIDO";
    statusText.innerText = "IDENTIFICANDO SÍMBOLO...";
}

/**
 * BUCLE DE ANIMACIÓN
 */
function animate() {
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, width, height);
    
    // Limpieza de ondas inactivas
    pulses = pulses.filter(p => p.active);
    pulses.forEach(p => {
        p.update();
        p.draw();
    });
    
    // Actualización de partículas
    particles.forEach(p => {
        p.update(pulses);
        p.draw();
    });
    requestAnimationFrame(animate);
}

init();
