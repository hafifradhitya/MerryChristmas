(() => {
  'use strict';

  /* ==========================================================================
     1. STATE & STAGE NAVIGATION
     ========================================================================== */
  let currentStage = 1;
  let isTransitioning = false;
  const unlockedStages = new Set([1]);
  const stages = document.querySelectorAll('.stage');
  const heartDots = document.querySelectorAll('.heart-dot');

  function goToStage(num) {
    if (num < 1 || num > 6 || num === currentStage || isTransitioning) return;
    isTransitioning = true;

    const prevStageEl = stages[currentStage - 1];
    const nextStageEl = stages[num - 1];

    currentStage = num;
    unlockedStages.add(num);

    heartDots.forEach((dot) => {
      const s = Number(dot.dataset.stage);
      dot.classList.toggle('is-active', s === num);
      dot.classList.toggle('is-unlocked', unlockedStages.has(s));
    });

    // 1. Exit animation (menghilang / out)
    prevStageEl.classList.remove('is-active');
    prevStageEl.classList.add('is-exiting');

    // 2. Wait for exit to finish, then enter next stage (muncul / in)
    setTimeout(() => {
      prevStageEl.classList.remove('is-exiting');
      nextStageEl.scrollTop = 0;
      nextStageEl.classList.add('is-active');
      isTransitioning = false;
    }, 460);
  }

  heartDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const s = Number(dot.dataset.stage);
      if (unlockedStages.has(s)) {
        goToStage(s);
      }
    });
  });

  /* ==========================================================================
     2. AUDIO PLAYER (assets/merrychristmas-song.mp3) + FALLBACK SYNTH + VOLUME SLIDER
     ========================================================================== */
  const musicPill = document.getElementById('music-pill');
  const musicToggle = document.getElementById('music-toggle');
  const musicLabel = document.getElementById('music-label');
  const musicVolumeSlider = document.getElementById('music-volume');
  let audioCtx = null;
  let masterGain = null;
  let isMusicPlaying = false;
  let musicTimer = null;
  let noteIndex = 0;
  let useFallbackSynth = false;
  let currentVolume = Number(musicVolumeSlider.value) / 100;

  const bgMusicAudio = new Audio('assets/merrychristmas-song.mp3');
  bgMusicAudio.loop = true;
  bgMusicAudio.preload = 'auto';
  bgMusicAudio.volume = currentVolume;
  bgMusicAudio.addEventListener('error', () => {
    useFallbackSynth = true;
  });

  function syncSliderVisual(pct) {
    musicVolumeSlider.style.setProperty('--vol-pct', `${pct}%`);
  }
  syncSliderVisual(musicVolumeSlider.value);

  // "We Wish You a Merry Christmas" melody in Hz + duration (beats)
  const MELODY = [
    [392.0, 0.5], [523.25, 0.5], [523.25, 0.25], [587.33, 0.25], [523.25, 0.25], [493.88, 0.25],
    [440.0, 0.5], [440.0, 0.5], [440.0, 0.5],
    [587.33, 0.5], [587.33, 0.25], [659.25, 0.25], [587.33, 0.25], [523.25, 0.25],
    [493.88, 0.5], [392.0, 0.5], [392.0, 0.5],
    [659.25, 0.5], [659.25, 0.25], [698.46, 0.25], [659.25, 0.25], [587.33, 0.25],
    [523.25, 0.5], [440.0, 0.5], [392.0, 0.25], [392.0, 0.25],
    [440.0, 0.5], [587.33, 0.5], [493.88, 0.5], [523.25, 1.0],
    [0, 0.35],
    // Jingle Bells chorus snippet
    [659.25, 0.4], [659.25, 0.4], [659.25, 0.8],
    [659.25, 0.4], [659.25, 0.4], [659.25, 0.8],
    [659.25, 0.4], [783.99, 0.4], [523.25, 0.6], [587.33, 0.2], [659.25, 1.2],
    [698.46, 0.4], [698.46, 0.4], [698.46, 0.6], [698.46, 0.2],
    [698.46, 0.4], [659.25, 0.4], [659.25, 0.4], [659.25, 0.4],
    [659.25, 0.4], [587.33, 0.4], [587.33, 0.4], [659.25, 0.4], [587.33, 0.8], [783.99, 0.8],
    [0, 0.5]
  ];

  function playChimeNote(freq, durSec) {
    if (!audioCtx || freq <= 0) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + durSec * 1.45);

    const g2 = audioCtx.createGain();
    g2.gain.value = 0.16;

    osc.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(masterGain || audioCtx.destination);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + durSec * 1.5);
    osc2.stop(now + durSec * 1.5);
  }

  function scheduleNextNote() {
    if (!isMusicPlaying) return;
    const [freq, beats] = MELODY[noteIndex % MELODY.length];
    const ms = beats * 520;
    playChimeNote(freq, (ms / 1000) * 0.9);
    noteIndex++;
    musicTimer = setTimeout(scheduleNextNote, ms);
  }

  function ensureAudioContext() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(currentVolume, audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function setMusicState(play) {
    if (play === isMusicPlaying) return;
    if (play) {
      if (currentVolume <= 0) {
        currentVolume = 0.75;
        musicVolumeSlider.value = '75';
        syncSliderVisual(75);
      }
      isMusicPlaying = true;
      musicPill.classList.add('is-playing');
      musicToggle.setAttribute('aria-pressed', 'true');
      musicLabel.textContent = 'MUSIC ON';

      if (!useFallbackSynth) {
        bgMusicAudio.volume = currentVolume;
        const playPromise = bgMusicAudio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            if (!isMusicPlaying) return;
            useFallbackSynth = true;
            ensureAudioContext();
            masterGain.gain.setValueAtTime(currentVolume, audioCtx.currentTime);
            scheduleNextNote();
          });
        }
      } else {
        ensureAudioContext();
        masterGain.gain.setValueAtTime(currentVolume, audioCtx.currentTime);
        scheduleNextNote();
      }
    } else {
      isMusicPlaying = false;
      clearTimeout(musicTimer);
      bgMusicAudio.pause();
      musicPill.classList.remove('is-playing');
      musicToggle.setAttribute('aria-pressed', 'false');
      musicLabel.textContent = 'PLAY MUSIC';
    }
  }

  musicToggle.addEventListener('click', () => {
    setMusicState(!isMusicPlaying);
  });

  musicVolumeSlider.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    currentVolume = val / 100;
    syncSliderVisual(val);

    bgMusicAudio.volume = currentVolume;
    if (masterGain && audioCtx) {
      masterGain.gain.setTargetAtTime(currentVolume, audioCtx.currentTime, 0.02);
    }

    if (val === 0 && isMusicPlaying) {
      setMusicState(false);
    } else if (val > 0 && !isMusicPlaying) {
      setMusicState(true);
    }
  });

  /* ==========================================================================
     3. BACKGROUND CANVAS: FALLING SANTA HATS & TWINKLING STARS
     ========================================================================== */
  const bgCanvas = document.getElementById('bg-canvas');
  const bgCtx = bgCanvas.getContext('2d');
  let bgW = 0;
  let bgH = 0;

  function resizeCanvases() {
    bgW = window.innerWidth;
    bgH = window.innerHeight;
    bgCanvas.width = bgW;
    bgCanvas.height = bgH;
    fxCanvas.width = bgW;
    fxCanvas.height = bgH;
  }

  const hats = Array.from({ length: 24 }, () => createHat(true));
  const stars = Array.from({ length: 58 }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    r: 1 + Math.random() * 2.4,
    isCross: Math.random() < 0.35,
    gold: Math.random() < 0.55,
    phase: Math.random() * Math.PI * 2,
    speed: 0.015 + Math.random() * 0.025,
    drift: 0.12 + Math.random() * 0.22
  }));

  function createHat(randomY = false) {
    const scale = 0.42 + Math.random() * 0.72;
    return {
      x: Math.random() * (window.innerWidth || 1280),
      y: randomY ? Math.random() * (window.innerHeight || 800) : -60 - Math.random() * 120,
      vy: 0.45 + Math.random() * 0.65,
      vx: (Math.random() - 0.5) * 0.35,
      rot: (Math.random() - 0.5) * 0.9,
      vrot: (Math.random() - 0.5) * 0.008,
      scale,
      alpha: 0.45 + Math.random() * 0.45,
      swayPhase: Math.random() * Math.PI * 2
    };
  }

  function drawSantaHat(ctx, hat) {
    ctx.save();
    ctx.translate(hat.x, hat.y);
    ctx.rotate(hat.rot);
    ctx.scale(hat.scale, hat.scale);
    ctx.globalAlpha = hat.alpha;

    // Red hat body
    ctx.beginPath();
    ctx.moveTo(-18, 8);
    ctx.bezierCurveTo(-14, -18, 8, -26, 20, -14);
    ctx.bezierCurveTo(14, -8, 12, 0, 16, 8);
    ctx.closePath();
    const grad = ctx.createLinearGradient(-16, -20, 18, 10);
    grad.addColorStop(0, '#d63434');
    grad.addColorStop(1, '#8c1818');
    ctx.fillStyle = grad;
    ctx.fill();

    // White fluffy brim
    ctx.beginPath();
    ctx.roundRect(-21, 5, 40, 10, 5);
    ctx.fillStyle = '#f3efe6';
    ctx.fill();

    // Pom-pom
    ctx.beginPath();
    ctx.arc(21, -14, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.restore();
  }

  function drawSparkle(ctx, x, y, r, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, -r * 2.4);
    ctx.quadraticCurveTo(0, 0, r * 2.4, 0);
    ctx.quadraticCurveTo(0, 0, 0, r * 2.4);
    ctx.quadraticCurveTo(0, 0, -r * 2.4, 0);
    ctx.quadraticCurveTo(0, 0, 0, -r * 2.4);
    ctx.fill();
    ctx.restore();
  }

  function animateBg() {
    bgCtx.clearRect(0, 0, bgW, bgH);

    // Stars
    for (const s of stars) {
      s.phase += s.speed;
      s.y += s.drift;
      if (s.y > bgH + 10) {
        s.y = -10;
        s.x = Math.random() * bgW;
      }
      const alpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(s.phase));
      const color = s.gold ? '#e6c36a' : '#ffffff';
      if (s.isCross) {
        drawSparkle(bgCtx, s.x, s.y, s.r, color, alpha);
      } else {
        bgCtx.save();
        bgCtx.globalAlpha = alpha * 0.8;
        bgCtx.fillStyle = color;
        bgCtx.beginPath();
        bgCtx.arc(s.x, s.y, s.r * 0.65, 0, Math.PI * 2);
        bgCtx.fill();
        bgCtx.restore();
      }
    }

    // Falling Santa Hats
    for (let i = 0; i < hats.length; i++) {
      const h = hats[i];
      h.swayPhase += 0.015;
      h.y += h.vy;
      h.x += h.vx + Math.sin(h.swayPhase) * 0.25;
      h.rot += h.vrot;
      if (h.y > bgH + 60) {
        hats[i] = createHat(false);
        hats[i].x = Math.random() * bgW;
      }
      drawSantaHat(bgCtx, h);
    }

    requestAnimationFrame(animateBg);
  }

  /* ==========================================================================
     4. FOREGROUND FX CANVAS: CONFETTI, GIFT EXPLOSION & FIREWORKS
     ========================================================================== */
  const fxCanvas = document.getElementById('fx-canvas');
  const fxCtx = fxCanvas.getContext('2d');
  const particles = [];

  const FX_COLORS = ['#e6c36a', '#ff5e7e', '#4ecdc4', '#ffe66d', '#ffffff', '#c0392b', '#ff9f43'];

  // Preload crisp Christmas sticker images for the gift explosion
  const EXPLOSION_STICKERS = [];
  const STICKER_SVGS = [
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 96'><polygon points='40,12 66,46 14,46' fill='%231d6b3c'/><polygon points='40,28 70,64 10,64' fill='%23185b32'/><polygon points='40,44 74,82 6,82' fill='%23134b29'/><rect x='34' y='82' width='12' height='10' rx='2' fill='%237a4b26'/><polygon points='40,2 43,10 51,10 45,15 47,23 40,18 33,23 35,15 29,10 37,10' fill='%23ffd859'/><circle cx='34' cy='38' r='3.5' fill='%23e74c3c'/><circle cx='48' cy='40' r='3' fill='%23ffd859'/><circle cx='28' cy='56' r='3.5' fill='%23f1c40f'/><circle cx='50' cy='58' r='3.5' fill='%23e74c3c'/></svg>",
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 96'><circle cx='40' cy='68' r='22' fill='%23f8f9fa' stroke='%23d8dee4' stroke-width='1.5'/><circle cx='40' cy='38' r='15' fill='%23ffffff' stroke='%23d8dee4' stroke-width='1.5'/><rect x='25' y='21' width='30' height='4' rx='2' fill='%231e2226'/><rect x='30' y='7' width='20' height='15' rx='2' fill='%231e2226'/><rect x='30' y='18' width='20' height='3' fill='%23c0392b'/><circle cx='35' cy='35' r='2' fill='%23222'/><circle cx='45' cy='35' r='2' fill='%23222'/><polygon points='40,38 50,41 40,43' fill='%23e67e22'/><path d='M28 48 Q40 54 52 48' stroke='%23c0392b' stroke-width='5' stroke-linecap='round' fill='none'/><circle cx='17' cy='55' r='4.5' fill='%23c0392b'/><circle cx='63' cy='55' r='4.5' fill='%23c0392b'/></svg>",
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 84 96'><ellipse cx='26' cy='54' rx='18' ry='22' fill='%23b92b3a'/><path d='M32 42 Q48 36 62 42 L66 76 L28 76 Z' fill='%23d13b4b'/><rect x='28' y='72' width='38' height='6' rx='3' fill='%23f5f5f5'/><rect x='35' y='78' width='8' height='12' rx='2' fill='%23222'/><rect x='50' y='78' width='8' height='12' rx='2' fill='%23222'/><circle cx='47' cy='28' r='13' fill='%23fbd3b6'/><path d='M33 24 Q47 6 61 24 Z' fill='%23d13b4b'/><rect x='32' y='22' width='30' height='5' rx='2.5' fill='%23ffffff'/><circle cx='63' cy='22' r='4' fill='%23ffffff'/><path d='M35 30 Q47 48 59 30 Z' fill='%23ffffff'/></svg>",
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 70 80'><path d='M22 24 C10 38, 10 70, 35 72 C60 70, 60 38, 48 24 Z' fill='%23b92b3a'/><path d='M24 22 L46 22 L50 12 L20 12 Z' fill='%23d13b4b'/><rect x='22' y='21' width='26' height='4' rx='2' fill='%23e6c36a'/><circle cx='28' cy='12' r='5' fill='%23ffffff'/><circle cx='36' cy='10' r='5' fill='%23ffd859'/><circle cx='44' cy='13' r='4.5' fill='%232ecc71'/></svg>"
  ];
  STICKER_SVGS.forEach((src) => {
    const img = new Image();
    img.src = src;
    EXPLOSION_STICKERS.push(img);
  });

  function spawnGiftExplosion(cx, cy) {
    // 1. Bright radial rays with hearts/stars shooting out of the box opening
    const rayColors = ['#ff5e7e', '#4ecdc4', '#ffe66d', '#e6c36a', '#ff9f43', '#7ce8ff'];
    for (let i = 0; i < 24; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const speed = 5 + Math.random() * 6.5;
      particles.push({
        x: cx + (Math.random() - 0.5) * 40,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        gravity: 0.08,
        drag: 0.965,
        size: 7 + Math.random() * 6,
        rot: angle,
        vrot: 0,
        color: rayColors[i % rayColors.length],
        shape: i % 2 === 0 ? 'rayheart' : 'raystar',
        life: 1,
        decay: 0.011 + Math.random() * 0.006
      });
    }

    // 2. Rich Christmas objects: baubles, mini gifts, gold stars, candy canes, wire trees, stickers
    const itemShapes = ['bauble', 'minigift', 'goldstar', 'candy', 'wiretree', 'sticker'];
    for (let i = 0; i < 58; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.55;
      const speed = 6.5 + Math.random() * 9.5;
      const shape = itemShapes[i % itemShapes.length];
      particles.push({
        x: cx + (Math.random() - 0.5) * 46,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.5,
        gravity: 0.18,
        drag: 0.985,
        size: shape === 'sticker' ? 28 + Math.random() * 14 : 11 + Math.random() * 8,
        rot: (Math.random() - 0.5) * 1.4,
        vrot: (Math.random() - 0.5) * 0.09,
        color: FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)],
        shape,
        stickerImg: shape === 'sticker' ? EXPLOSION_STICKERS[i % EXPLOSION_STICKERS.length] : null,
        life: 1.25,
        decay: 0.0055 + Math.random() * 0.003
      });
    }
  }

  function spawnConfettiBurst(cx, cy, count = 70, power = 9) {
    const shapes = ['rect', 'star', 'heart', 'circle', 'cane'];
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.65;
      const speed = (0.35 + Math.random() * 0.9) * power;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        gravity: 0.16,
        drag: 0.985,
        size: 5 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.18,
        color: FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)],
        shape: shapes[Math.floor(Math.random() * shapes.length)],
        life: 1,
        decay: 0.008 + Math.random() * 0.007
      });
    }
  }

  const FW_COLORS = ['#2ee59d', '#ff4757', '#ff7eb3', '#ffd966', '#48dbfb', '#ffffff', '#ff6b81'];

  function spawnFirework(cx, cy, scale = 1) {
    const count = Math.round(42 * scale);
    const tipTypes = ['star', 'heart', 'dot'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
      const startR = (26 + Math.random() * 18) * scale;
      const speed = (2.8 + Math.random() * 5.2) * scale;
      const color = FW_COLORS[i % FW_COLORS.length];
      particles.push({
        x: cx + Math.cos(angle) * startR,
        y: cy + Math.sin(angle) * startR,
        originX: cx + Math.cos(angle) * (startR * 0.65),
        originY: cy + Math.sin(angle) * (startR * 0.65),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 0.025,
        drag: 0.962,
        size: (7.5 + Math.random() * 6.5) * scale,
        rot: angle,
        vrot: 0,
        color,
        tip: tipTypes[i % tipTypes.length],
        shape: 'fw_trail',
        life: 1.15,
        decay: 0.0085 + Math.random() * 0.0045
      });
    }
  }

  function drawFxParticle(p) {
    fxCtx.save();
    fxCtx.globalAlpha = Math.max(0, p.life);
    fxCtx.translate(p.x, p.y);
    fxCtx.rotate(p.rot);
    fxCtx.fillStyle = p.color;
    fxCtx.strokeStyle = p.color;

    if (p.shape === 'rect') {
      fxCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.6);
    } else if (p.shape === 'circle') {
      fxCtx.beginPath();
      fxCtx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
      fxCtx.fill();
    } else if (p.shape === 'streak') {
      fxCtx.lineWidth = 2.5;
      fxCtx.beginPath();
      fxCtx.moveTo(-p.size * 1.4, 0);
      fxCtx.lineTo(p.size * 1.4, 0);
      fxCtx.stroke();
    } else if (p.shape === 'star') {
      fxCtx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
        const r = p.size * 0.75;
        if (i === 0) fxCtx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else fxCtx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      fxCtx.closePath();
      fxCtx.fill();
    } else if (p.shape === 'heart') {
      const s = p.size * 0.45;
      fxCtx.beginPath();
      fxCtx.moveTo(0, s);
      fxCtx.bezierCurveTo(-s * 1.5, -s * 0.3, -s * 0.8, -s * 1.5, 0, -s * 0.5);
      fxCtx.bezierCurveTo(s * 0.8, -s * 1.5, s * 1.5, -s * 0.3, 0, s);
      fxCtx.fill();
    } else if (p.shape === 'cane') {
      fxCtx.lineWidth = 3;
      fxCtx.beginPath();
      fxCtx.moveTo(0, p.size * 0.7);
      fxCtx.lineTo(0, -p.size * 0.3);
      fxCtx.arc(p.size * 0.25, -p.size * 0.3, p.size * 0.25, Math.PI, 0, false);
      fxCtx.stroke();
    } else if (p.shape === 'fw_trail') {
      // Undo translate/rotate to draw world-space gradient trail from origin toward tip
      fxCtx.restore();
      fxCtx.save();
      const alpha = Math.min(1, Math.max(0, p.life));
      const dx = p.x - p.originX;
      const dy = p.y - p.originY;
      const dist = Math.hypot(dx, dy);
      const maxTrail = Math.min(dist, 95);
      const tailX = p.x - (dist > 0 ? (dx / dist) * maxTrail : 0);
      const tailY = p.y - (dist > 0 ? (dy / dist) * maxTrail : 0);

      const grad = fxCtx.createLinearGradient(tailX, tailY, p.x, p.y);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      grad.addColorStop(1, p.color);
      fxCtx.globalAlpha = alpha * 0.55;
      fxCtx.strokeStyle = grad;
      fxCtx.lineWidth = 2.6;
      fxCtx.lineCap = 'round';
      fxCtx.beginPath();
      fxCtx.moveTo(tailX, tailY);
      fxCtx.lineTo(p.x, p.y);
      fxCtx.stroke();

      // Glowing tip icon
      fxCtx.globalAlpha = alpha;
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rot + Math.PI / 2);
      fxCtx.fillStyle = p.color;
      fxCtx.shadowColor = p.color;
      fxCtx.shadowBlur = 10;

      if (p.tip === 'dot') {
        fxCtx.beginPath();
        fxCtx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
        fxCtx.fill();
      } else if (p.tip === 'heart') {
        const s = p.size * 0.52;
        fxCtx.beginPath();
        fxCtx.moveTo(0, s);
        fxCtx.bezierCurveTo(-s * 1.5, -s * 0.3, -s * 0.8, -s * 1.5, 0, -s * 0.5);
        fxCtx.bezierCurveTo(s * 0.8, -s * 1.5, s * 1.5, -s * 0.3, 0, s);
        fxCtx.fill();
      } else {
        // Chunky 4-point star
        const r = p.size * 0.82;
        const inner = r * 0.34;
        fxCtx.beginPath();
        fxCtx.moveTo(0, -r);
        fxCtx.lineTo(inner, -inner);
        fxCtx.lineTo(r, 0);
        fxCtx.lineTo(inner, inner);
        fxCtx.lineTo(0, r);
        fxCtx.lineTo(-inner, inner);
        fxCtx.lineTo(-r, 0);
        fxCtx.lineTo(-inner, -inner);
        fxCtx.closePath();
        fxCtx.fill();
      }
    } else if (p.shape === 'rayheart' || p.shape === 'raystar') {
      fxCtx.lineWidth = 2.4;
      fxCtx.beginPath();
      fxCtx.moveTo(-p.size * 1.6, 0);
      fxCtx.lineTo(p.size * 0.8, 0);
      fxCtx.stroke();
      fxCtx.beginPath();
      fxCtx.arc(p.size * 1.1, 0, 3.2, 0, Math.PI * 2);
      fxCtx.fill();
    } else if (p.shape === 'bauble') {
      const r = p.size * 0.72;
      fxCtx.fillStyle = '#9e2634';
      fxCtx.strokeStyle = '#f2cf78';
      fxCtx.lineWidth = 1.6;
      fxCtx.beginPath();
      fxCtx.arc(0, 2, r, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.stroke();
      fxCtx.fillStyle = '#e6c36a';
      fxCtx.fillRect(-3, -r - 2, 6, 4);
      fxCtx.strokeStyle = '#ffffff';
      fxCtx.lineWidth = 1.4;
      fxCtx.beginPath();
      fxCtx.arc(-r * 0.28, -r * 0.1, r * 0.45, Math.PI * 0.9, Math.PI * 1.45);
      fxCtx.stroke();
    } else if (p.shape === 'minigift') {
      const s = p.size * 1.25;
      fxCtx.fillStyle = '#174936';
      fxCtx.strokeStyle = '#e6c36a';
      fxCtx.lineWidth = 1.6;
      fxCtx.fillRect(-s / 2, -s / 2, s, s);
      fxCtx.strokeRect(-s / 2, -s / 2, s, s);
      fxCtx.fillStyle = '#e6c36a';
      fxCtx.fillRect(-2, -s / 2, 4, s);
    } else if (p.shape === 'goldstar') {
      const rOuter = p.size * 0.9;
      const rInner = rOuter * 0.44;
      fxCtx.fillStyle = '#f5de98';
      fxCtx.strokeStyle = '#fff9e6';
      fxCtx.lineWidth = 1.2;
      fxCtx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? rOuter : rInner;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) fxCtx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else fxCtx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      fxCtx.closePath();
      fxCtx.fill();
      fxCtx.stroke();
    } else if (p.shape === 'candy') {
      const s = p.size * 0.75;
      fxCtx.strokeStyle = '#ffffff';
      fxCtx.lineWidth = 4.5;
      fxCtx.lineCap = 'round';
      fxCtx.beginPath();
      fxCtx.moveTo(0, s);
      fxCtx.lineTo(0, -s * 0.35);
      fxCtx.arc(s * 0.35, -s * 0.35, s * 0.35, Math.PI, 0, false);
      fxCtx.stroke();
      fxCtx.strokeStyle = '#b92b3a';
      fxCtx.lineWidth = 3.2;
      fxCtx.setLineDash([4, 4]);
      fxCtx.stroke();
      fxCtx.setLineDash([]);
    } else if (p.shape === 'wiretree') {
      const s = p.size * 0.85;
      fxCtx.strokeStyle = '#e6c36a';
      fxCtx.lineWidth = 1.5;
      fxCtx.beginPath();
      fxCtx.moveTo(0, -s);
      fxCtx.lineTo(s * 0.8, s * 0.7);
      fxCtx.lineTo(-s * 0.8, s * 0.7);
      fxCtx.closePath();
      fxCtx.stroke();
    } else if (p.shape === 'sticker' && p.stickerImg && p.stickerImg.complete) {
      const sz = p.size;
      fxCtx.drawImage(p.stickerImg, -sz / 2, -sz / 2, sz, sz * 1.12);
    }
    fxCtx.restore();
  }

  function animateFx() {
    fxCtx.clearRect(0, 0, bgW, bgH);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      p.life -= p.decay;
      if (p.life <= 0) {
        particles.splice(i, 1);
      } else {
        drawFxParticle(p);
      }
    }
    requestAnimationFrame(animateFx);
  }

  resizeCanvases();
  window.addEventListener('resize', resizeCanvases);
  animateBg();
  animateFx();

  /* ==========================================================================
     5. STAGE 1: INTERACTIVE 3D TREE, PULL SWITCH & CARD ILLUMINATION
     ========================================================================== */
  const heroCard = document.getElementById('hero-card');
  const pullSwitchWrap = document.getElementById('pull-switch-wrap');
  const pullCord = document.getElementById('pull-cord');
  const pullKnob = document.getElementById('pull-knob');
  const pullBadge = document.getElementById('pull-badge');
  const heroTitle = document.getElementById('hero-title');
  const titleSpans = document.querySelectorAll('#hero-title span');
  const treeCanvas = document.getElementById('tree-canvas');
  const treeCtx = treeCanvas.getContext('2d');

  let cardLit = false;
  let pulling = false;
  let pullStartY = 0;
  let pulledDistance = 0;
  let stage1AutoTimer = null;

  // --- 3D Christmas Tree State ---
  let treeYaw = 0.35;
  let treeVel = 0.004;
  let isDraggingTree = false;
  let treeDragLastX = 0;
  let treeLitProgress = 0; // 0 = dark ornaments/topper, 1 = fully lit bottom-to-top
  let treeLitTarget = 0;

  const TREE_CONES = [
    { topY: -78, botY: -34, r: 28 },
    { topY: -46, botY: 4, r: 44 },
    { topY: -12, botY: 44, r: 60 },
    { topY: 22, botY: 78, r: 76 }
  ];

  // Generate 24 3D ornaments distributed around 360 deg on the 4 cones
  const ORNAMENT_COLORS = ['#fff7d6', '#ffe074', '#ff7b7b', '#7fe6d8', '#ffffff'];
  const TREE_ORNAMENTS = [];
  for (let i = 0; i < 24; i++) {
    const t = i / 23; // 0 = bottom, 1 = top
    const y = 70 - t * 134;
    // Find matching cone radius at y
    let rAtY = 20;
    for (const c of TREE_CONES) {
      if (y >= c.topY && y <= c.botY) {
        const frac = (y - c.topY) / (c.botY - c.topY);
        rAtY = frac * c.r;
        break;
      }
    }
    const angle = i * 2.39996; // Golden angle distribution
    TREE_ORNAMENTS.push({
      y,
      r: rAtY + 2.5,
      angle,
      threshold: t * 0.88,
      color: ORNAMENT_COLORS[i % ORNAMENT_COLORS.length],
      size: 4.2 + (1 - t) * 1.4
    });
  }

  function setupTreeCanvasDPR() {
    const dpr = window.devicePixelRatio || 1;
    const rect = treeCanvas.getBoundingClientRect();
    const w = Math.max(210, Math.round(rect.width || 210));
    const h = Math.max(205, Math.round(rect.height || 205));
    treeCanvas.width = w * dpr;
    treeCanvas.height = h * dpr;
    treeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  setupTreeCanvasDPR();
  window.addEventListener('resize', setupTreeCanvasDPR);

  function render3DTree() {
    const dpr = window.devicePixelRatio || 1;
    const w = treeCanvas.width / dpr;
    const h = treeCanvas.height / dpr;
    const cx = w / 2;
    const cy = h / 2 + 8;

    treeCtx.clearRect(0, 0, w, h);

    // Smoothly animate rotation & lighting progress
    if (!isDraggingTree) {
      treeYaw += treeVel;
      treeVel = treeVel * 0.94 + 0.004 * 0.06;
    }
    treeLitProgress += (treeLitTarget - treeLitProgress) * 0.045;

    // 1. Ambient glow behind tree when lit
    if (treeLitProgress > 0.02) {
      const glowGrad = treeCtx.createRadialGradient(cx, cy, 8, cx, cy, 98);
      glowGrad.addColorStop(0, `rgba(246, 216, 120, ${0.32 * treeLitProgress})`);
      glowGrad.addColorStop(1, 'rgba(246, 216, 120, 0)');
      treeCtx.fillStyle = glowGrad;
      treeCtx.beginPath();
      treeCtx.arc(cx, cy, 98, 0, Math.PI * 2);
      treeCtx.fill();
    }

    // 2. Base shadow, trunk & golden ring
    treeCtx.fillStyle = 'rgba(7, 22, 15, 0.55)';
    treeCtx.beginPath();
    treeCtx.ellipse(cx, cy + 88, 36, 9, 0, 0, Math.PI * 2);
    treeCtx.fill();

    const trunkGrad = treeCtx.createLinearGradient(cx - 12, 0, cx + 12, 0);
    trunkGrad.addColorStop(0, '#5c3818');
    trunkGrad.addColorStop(0.45, '#96612d');
    trunkGrad.addColorStop(1, '#472a10');
    treeCtx.fillStyle = trunkGrad;
    treeCtx.fillRect(cx - 11, cy + 72, 22, 16);

    treeCtx.strokeStyle = '#d9b55c';
    treeCtx.lineWidth = 3.2;
    treeCtx.beginPath();
    treeCtx.ellipse(cx, cy + 87, 28, 7, 0, 0, Math.PI * 2);
    treeCtx.stroke();

    // Helper: compute 3D helical garland points
    const garlandPts = [];
    const turns = 4.2;
    const steps = 150;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps; // 0 = bottom, 1 = top
      const gy = 74 - u * 136;
      const gr = (75 * (1 - u * 0.72)) + 3;
      const ga = u * Math.PI * 2 * turns + treeYaw;
      garlandPts.push({
        x: cx + Math.sin(ga) * gr,
        y: cy + gy + Math.cos(ga) * 5.5,
        z: Math.cos(ga)
      });
    }

    // 3. Draw BACK half of garland (z < 0)
    treeCtx.lineCap = 'round';
    for (let i = 1; i < garlandPts.length; i++) {
      const p0 = garlandPts[i - 1];
      const p1 = garlandPts[i];
      if (p0.z < 0 && p1.z < 0) {
        treeCtx.strokeStyle = '#9a772b';
        treeCtx.lineWidth = 3.4;
        treeCtx.beginPath();
        treeCtx.moveTo(p0.x, p0.y);
        treeCtx.lineTo(p1.x, p1.y);
        treeCtx.stroke();
      }
    }

    // 4. Draw BACK ornaments (z < -0.15)
    for (const o of TREE_ORNAMENTS) {
      const a = o.angle + treeYaw;
      const z = Math.cos(a);
      if (z < -0.15) {
        const ox = cx + Math.sin(a) * o.r;
        const oy = cy + o.y + z * 5;
        const isOn = treeLitProgress > o.threshold;
        treeCtx.fillStyle = isOn ? o.color : '#101513';
        treeCtx.beginPath();
        treeCtx.arc(ox, oy, o.size * 0.85, 0, Math.PI * 2);
        treeCtx.fill();
      }
    }

    // 5. Draw 4 stacked 3D cones (bottom to top)
    for (let i = TREE_CONES.length - 1; i >= 0; i--) {
      const c = TREE_CONES[i];
      const grad = treeCtx.createLinearGradient(cx - c.r, cy + c.topY, cx + c.r, cy + c.botY);
      grad.addColorStop(0, '#32995f');
      grad.addColorStop(0.55, '#1e6e42');
      grad.addColorStop(1, '#0f3d23');
      treeCtx.fillStyle = grad;

      treeCtx.beginPath();
      treeCtx.moveTo(cx, cy + c.topY);
      treeCtx.lineTo(cx + c.r, cy + c.botY);
      treeCtx.ellipse(cx, cy + c.botY, c.r, c.r * 0.16, 0, 0, Math.PI);
      treeCtx.closePath();
      treeCtx.fill();

      // Subtle dark underside rim
      treeCtx.fillStyle = 'rgba(7, 26, 16, 0.35)';
      treeCtx.beginPath();
      treeCtx.ellipse(cx, cy + c.botY + 1, c.r * 0.96, c.r * 0.14, 0, 0, Math.PI);
      treeCtx.fill();
    }

    // 6. Draw FRONT half of garland (z >= 0)
    for (let i = 1; i < garlandPts.length; i++) {
      const p0 = garlandPts[i - 1];
      const p1 = garlandPts[i];
      if (p0.z >= -0.05 && p1.z >= -0.05) {
        const g = treeCtx.createLinearGradient(p0.x, p0.y, p1.x, p1.y);
        g.addColorStop(0, '#d6ad4e');
        g.addColorStop(0.5, '#fae39c');
        g.addColorStop(1, '#c5993b');
        treeCtx.strokeStyle = g;
        treeCtx.lineWidth = 3.8;
        treeCtx.beginPath();
        treeCtx.moveTo(p0.x, p0.y);
        treeCtx.lineTo(p1.x, p1.y);
        treeCtx.stroke();
      }
    }

    // 7. Draw FRONT ornaments (z >= -0.15)
    for (const o of TREE_ORNAMENTS) {
      const a = o.angle + treeYaw;
      const z = Math.cos(a);
      if (z >= -0.15) {
        const ox = cx + Math.sin(a) * o.r;
        const oy = cy + o.y + z * 5;
        const isOn = treeLitProgress > o.threshold;
        if (isOn) {
          treeCtx.save();
          treeCtx.shadowColor = o.color;
          treeCtx.shadowBlur = 11;
          treeCtx.fillStyle = o.color;
          treeCtx.beginPath();
          treeCtx.arc(ox, oy, o.size, 0, Math.PI * 2);
          treeCtx.fill();
          treeCtx.restore();
        } else {
          treeCtx.fillStyle = '#111614';
          treeCtx.beginPath();
          treeCtx.arc(ox, oy, o.size * 0.9, 0, Math.PI * 2);
          treeCtx.fill();
        }
      }
    }

    // 8. Draw 3D Diamond Star Topper
    const topperOn = treeLitProgress >= 0.92;
    const starW = Math.max(3, Math.abs(Math.cos(treeYaw)) * 9.5);
    const ty = cy - 90;
    treeCtx.save();
    if (topperOn) {
      treeCtx.shadowColor = '#ffe999';
      treeCtx.shadowBlur = 18;
      treeCtx.fillStyle = '#fff9df';
    } else {
      treeCtx.fillStyle = '#121615';
    }
    treeCtx.beginPath();
    treeCtx.moveTo(cx, ty - 14);
    treeCtx.lineTo(cx + starW, ty);
    treeCtx.lineTo(cx, ty + 14);
    treeCtx.lineTo(cx - starW, ty);
    treeCtx.closePath();
    treeCtx.fill();
    treeCtx.restore();

    requestAnimationFrame(render3DTree);
  }
  render3DTree();

  // Drag-to-rotate 3D tree
  treeCanvas.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    isDraggingTree = true;
    treeDragLastX = e.clientX;
    treeVel = 0;
    treeCanvas.setPointerCapture(e.pointerId);
    if (stage1AutoTimer) {
      clearTimeout(stage1AutoTimer);
      stage1AutoTimer = null;
    }
  });

  treeCanvas.addEventListener('pointermove', (e) => {
    if (!isDraggingTree) return;
    const dx = e.clientX - treeDragLastX;
    treeDragLastX = e.clientX;
    treeVel = dx * 0.014;
    treeYaw += treeVel;
  });

  function endTreeDrag() {
    if (!isDraggingTree) return;
    isDraggingTree = false;
    if (cardLit && currentStage === 1) {
      scheduleStage1AutoAdvance(5200);
    }
  }
  treeCanvas.addEventListener('pointerup', endTreeDrag);
  treeCanvas.addEventListener('pointercancel', endTreeDrag);

  function scheduleStage1AutoAdvance(delayMs = 4600) {
    if (stage1AutoTimer) clearTimeout(stage1AutoTimer);
    stage1AutoTimer = setTimeout(() => {
      if (currentStage === 1 && !isDraggingTree) {
        goToStage(2);
      }
    }, delayMs);
  }

  function launchCardTopFireworks() {
    const rect = heroCard.getBoundingClientRect();
    const topY = Math.max(48, rect.top - 12);
    const centerX = rect.left + rect.width / 2;

    spawnFirework(centerX, topY);
    setTimeout(() => spawnFirework(centerX - 110, topY + 8), 220);
    setTimeout(() => spawnFirework(centerX + 110, topY + 8), 420);
  }

  function triggerLightUp() {
    if (cardLit) return;
    cardLit = true;
    pullSwitchWrap.classList.add('is-pulled');
    pullCord.style.height = '76px';
    heroCard.classList.add('is-lit');

    // Start gentle music automatically when the switch is pulled
    if (!isMusicPlaying) {
      setMusicState(true);
    }

    // Light up 3D tree ornaments bottom-to-top, then topper
    treeLitTarget = 1;

    // Sequentially illuminate MERRY CHRISTMAS letters, then start sweeping gold shimmer
    titleSpans.forEach((span, i) => {
      setTimeout(() => span.classList.add('is-on'), 350 + i * 115);
    });
    const shimmerStartMs = 350 + titleSpans.length * 115 + 150;
    setTimeout(() => heroTitle.classList.add('is-shimmer'), shimmerStartMs);

    // Launch fireworks above the card after MERRY CHRISTMAS finishes lighting up
    setTimeout(() => {
      if (currentStage === 1) {
        launchCardTopFireworks();
      }
    }, shimmerStartMs + 250);

    // Transition to Stage 2 only after the fireworks finish
    scheduleStage1AutoAdvance(shimmerStartMs + 2350);
  }

  let isAnimatingSwitchPull = false;

  function animatePullAndLightUp() {
    if (cardLit || isAnimatingSwitchPull) return;
    isAnimatingSwitchPull = true;
    pullCord.style.height = '';
    pullSwitchWrap.classList.add('is-pulling-down');

    setTimeout(() => {
      pullSwitchWrap.classList.remove('is-pulling-down');
      triggerLightUp();
      isAnimatingSwitchPull = false;
    }, 260);
  }

  pullKnob.addEventListener('pointerdown', (e) => {
    if (cardLit || isAnimatingSwitchPull) return;
    pulling = true;
    pullStartY = e.clientY;
    pulledDistance = 0;
    pullKnob.setPointerCapture(e.pointerId);
  });

  pullKnob.addEventListener('pointermove', (e) => {
    if (!pulling || cardLit) return;
    const dy = Math.max(0, Math.min(72, e.clientY - pullStartY));
    pulledDistance = dy;
    pullCord.style.height = `${76 + dy}px`;
    if (dy >= 46) {
      pulling = false;
      triggerLightUp();
    }
  });

  pullKnob.addEventListener('pointerup', () => {
    if (!pulling) return;
    pulling = false;
    // Simple click/tap: smoothly animate pulling downward first, then light up & spring back!
    if (pulledDistance < 12) {
      animatePullAndLightUp();
    } else {
      pullCord.style.height = '76px';
    }
  });

  pullBadge.addEventListener('click', (e) => {
    e.stopPropagation();
    animatePullAndLightUp();
  });

  // Clicking on the lit card does NOT skip Stage 1; it advances automatically after the fireworks finish.

  /* ==========================================================================
     6. STAGE 2: TEAR-OFF NORTH POLE EXPRESS TICKET
     ========================================================================== */
  const ticketStub = document.getElementById('ticket-stub');
  let ticketTorn = false;
  let draggingStub = false;
  let stubStartX = 0;
  let stubStartY = 0;
  let stubDragDist = 0;

  function tearTicket() {
    if (ticketTorn) return;
    ticketTorn = true;
    ticketStub.style.transform = '';
    ticketStub.classList.add('is-torn');

    const rect = ticketStub.getBoundingClientRect();
    spawnConfettiBurst(rect.left + 10, rect.top + rect.height / 2, 75, 10);

    setTimeout(() => {
      if (currentStage === 2) {
        goToStage(3);
      }
    }, 1050);
  }

  ticketStub.addEventListener('pointerdown', (e) => {
    if (ticketTorn) return;
    draggingStub = true;
    stubStartX = e.clientX;
    stubStartY = e.clientY;
    stubDragDist = 0;
    ticketStub.setPointerCapture(e.pointerId);
  });

  ticketStub.addEventListener('pointermove', (e) => {
    if (!draggingStub || ticketTorn) return;
    const dx = Math.max(0, e.clientX - stubStartX);
    const dy = Math.max(0, e.clientY - stubStartY);
    stubDragDist = Math.hypot(dx, dy);
    const angle = Math.min(24, stubDragDist * 0.2);
    ticketStub.style.transform = `translate(${dx * 0.35}px, ${dy * 0.55}px) rotate(${angle}deg)`;
    if (stubDragDist > 68) {
      draggingStub = false;
      tearTicket();
    }
  });

  ticketStub.addEventListener('pointerup', () => {
    if (!draggingStub) return;
    draggingStub = false;
    if (stubDragDist < 14) {
      tearTicket();
    } else if (!ticketTorn) {
      ticketStub.style.transform = '';
    }
  });

  ticketStub.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      tearTicket();
    }
  });

  /* ==========================================================================
     7. STAGE 3: POLAROID MEMORIES & LIGHTBOX MODAL
     ========================================================================== */
  const polaroidCards = document.querySelectorAll('.polaroid-card');
  const memoriesCountEl = document.getElementById('memories-count');
  const photoModal = document.getElementById('photo-modal');
  const photoModalBackdrop = document.getElementById('photo-modal-backdrop');
  const photoModalClose = document.getElementById('photo-modal-close');
  const photoModalImg = document.getElementById('photo-modal-img');
  const photoModalCaption = document.getElementById('photo-modal-caption');

  const viewedMemories = new Set();
  let autoToLetterScheduled = false;

  function openPhotoModal(card) {
    const idx = card.dataset.index;
    const title = card.dataset.title;
    const src = card.dataset.src;

    photoModalImg.src = src;
    photoModalImg.alt = title;
    photoModalCaption.textContent = title;
    photoModal.classList.add('is-open');
    photoModal.setAttribute('aria-hidden', 'false');

    if (!viewedMemories.has(idx)) {
      viewedMemories.add(idx);
      card.classList.add('is-viewed');
      memoriesCountEl.textContent = String(viewedMemories.size);
    }
  }

  function closePhotoModal() {
    photoModal.classList.remove('is-open');
    photoModal.setAttribute('aria-hidden', 'true');
    if (viewedMemories.size === 6 && !autoToLetterScheduled) {
      autoToLetterScheduled = true;
      setTimeout(() => {
        if (currentStage === 3) {
          goToStage(4);
        }
      }, 650);
    }
  }

  polaroidCards.forEach((card) => {
    card.addEventListener('click', () => openPhotoModal(card));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openPhotoModal(card);
      }
    });
  });

  photoModalClose.addEventListener('click', closePhotoModal);
  photoModalBackdrop.addEventListener('click', closePhotoModal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && photoModal.classList.contains('is-open')) {
      closePhotoModal();
    }
  });

  /* ==========================================================================
     8. STAGE 4: LETTER -> STAGE 5 PRESENT BOX
     ========================================================================== */
  document.getElementById('open-gift-btn').addEventListener('click', () => {
    goToStage(5);
  });

  /* ==========================================================================
     9. STAGE 5: TAP YOUR CHRISTMAS PRESENT
     ========================================================================== */
  const giftBoxBtn = document.getElementById('gift-box-btn');
  const presentHeader = document.getElementById('present-header');
  const presentSub = document.getElementById('present-sub');
  const presentActions = document.getElementById('present-actions');
  const replayGiftBtn = document.getElementById('replay-gift-btn');
  const toFinalBtn = document.getElementById('to-final-btn');
  let giftOpened = false;
  let giftShaking = false;

  giftBoxBtn.addEventListener('mouseenter', () => {
    if (!giftOpened && !giftShaking) {
      presentSub.textContent = 'Click the ribboned box to unwrap the magic...';
    }
  });

  giftBoxBtn.addEventListener('mouseleave', () => {
    if (!giftOpened && !giftShaking) {
      presentSub.textContent = 'Something magical is inside...';
    }
  });

  function unwrapGift() {
    if (giftOpened || giftShaking) return;
    giftShaking = true;
    giftBoxBtn.classList.add('is-shaking');

    setTimeout(() => {
      giftShaking = false;
      giftOpened = true;
      giftBoxBtn.classList.remove('is-shaking');
      giftBoxBtn.classList.add('is-opened');
      presentHeader.classList.add('is-dimmed');

      const rect = giftBoxBtn.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height * 0.38;

      spawnGiftExplosion(cx, cy);
      setTimeout(() => spawnGiftExplosion(cx, cy), 180);
      setTimeout(() => spawnConfettiBurst(cx, cy, 55, 11), 340);

      setTimeout(() => {
        presentActions.hidden = false;
      }, 750);
    }, 850);
  }

  function resetGift() {
    giftOpened = false;
    giftShaking = false;
    giftBoxBtn.classList.remove('is-shaking', 'is-opened');
    presentHeader.classList.remove('is-dimmed');
    presentSub.textContent = 'Something magical is inside...';
    presentActions.hidden = true;
  }

  giftBoxBtn.addEventListener('click', unwrapGift);
  replayGiftBtn.addEventListener('click', resetGift);
  toFinalBtn.addEventListener('click', () => goToStage(6));

  /* ==========================================================================
     10. STAGE 6: SEND SOME LOVE & FIREWORKS
     ========================================================================== */
  const sendLoveBtn = document.getElementById('send-love-btn');
  const finalWishPill = document.getElementById('final-wish-pill');
  const finalCluster = document.getElementById('final-cluster');

  sendLoveBtn.addEventListener('click', () => {
    finalWishPill.hidden = false;

    const btnRect = sendLoveBtn.getBoundingClientRect();
    const clusterRect = finalCluster.getBoundingClientRect();

    // 1. Burst outward from behind the heart button
    spawnFirework(btnRect.left + btnRect.width / 2, btnRect.top + btnRect.height / 2, 1.05);

    // 2. Burst above the gift & tree cluster
    setTimeout(() => {
      spawnFirework(clusterRect.left + clusterRect.width / 2, Math.max(60, clusterRect.top + 10), 1.0);
    }, 90);

    // 3. Large left & right sky fireworks
    setTimeout(() => spawnFirework(bgW * 0.2, bgH * 0.28, 1.2), 160);
    setTimeout(() => spawnFirework(bgW * 0.8, bgH * 0.26, 1.2), 230);

    // 4. Secondary mid-left & mid-right festive bursts
    setTimeout(() => spawnFirework(bgW * 0.27, bgH * 0.48, 0.85), 340);
    setTimeout(() => spawnFirework(bgW * 0.72, bgH * 0.46, 0.85), 420);
  });
})();
