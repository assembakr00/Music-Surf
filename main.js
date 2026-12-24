const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const fileInput = document.querySelector("#music-file");
const startButton = document.querySelector("#start-button");
const builtinButton = document.querySelector("#builtin-button");
const modeSelect = document.querySelector("#wave-mode");
const musicName = document.querySelector("#music-name");
const menu = document.querySelector(".menu");
const scoreText = document.querySelector("#score");
const exitButton = document.querySelector("#exit-button");
const gameOverMenu = document.querySelector("#game-over");
const finalScore = document.querySelector("#final-score");
const restartButton = document.querySelector("#restart-button");
const helpOpen = document.querySelector("#help-open");
const helpPanel = document.querySelector("#help-panel");
const helpTitlebar = document.querySelector("#help-titlebar");
const helpClose = document.querySelector("#help-close");
const eventsOpen = document.querySelector("#events-open");
const eventsPanel = document.querySelector("#events-panel");
const eventsTitlebar = document.querySelector("#events-titlebar");
const eventsClose = document.querySelector("#events-close");

let musicUrl = null;
let audioContext;
let analyser;
let frequencyData = new Uint8Array(128);
let bass = 0;
let playing = false;
let gameStarted = false;
let falling = false;
let startTime = 0;
let score = 0;
let shake = 0;
let speedSurge = 0;
const audio = new Audio();
const surfer = new Image();
surfer.src = "assets/Surfer.png";
let surferY = 0;
let jumpSpeed = 0;
let surferX = 0;
let sharkX = 0;
const particles = [];
const backgroundArt = [
  "assets/bell.png",
  "assets/greenthing.png",
  "assets/broke-santa.png",
  "assets/xmas tree.png"
].map((path) => {
  const image = new Image();
  image.src = path;
  return image;
});
const artThoughts = [
  "*CLANG*",
  ".... i cant talk",
  "i got no presents am broke",
  "*glow* am shiny!!"
];
let hoveredArt = -1;
let thoughtArt = -1;
let thoughtTime = 0;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  if (!playing) surferX = canvas.width * 0.25;
}

function artBoxes() {
  return [
    { x: canvas.width * 0.08, y: canvas.height * 0.2, size: 60 },
    { x: canvas.width * 0.8, y: canvas.height * 0.18, size: 85 },
    { x: canvas.width * 0.82, y: canvas.height * 0.42, size: 90 },
    { x: canvas.width * 0.05, y: canvas.height * 0.4, size: 100 }
  ];
}

function artAt(x, y) {
  const boxes = artBoxes();
  for (let i = 0; i < boxes.length; i++) {
    const box = boxes[i];
    if (x >= box.x && x <= box.x + box.size && y >= box.y && y <= box.y + box.size) return i;
  }
  return -1;
}

function artAtPointer(event) {
  const bounds = canvas.getBoundingClientRect();
  const x = (event.clientX - bounds.left) * canvas.width / bounds.width;
  const y = (event.clientY - bounds.top) * canvas.height / bounds.height;
  return artAt(x, y);
}

function drawThought() {
  if (thoughtTime === 0) return;
  const box = artBoxes()[thoughtArt];
  const text = artThoughts[thoughtArt];
  ctx.font = "16px ThaleahFat";
  const width = ctx.measureText(text).width + 24;
  const x = Math.max(10, Math.min(canvas.width - width - 10, box.x + box.size / 2 - width / 2));
  const y = Math.max(12, box.y - 55);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#10131a";
  ctx.beginPath();
  ctx.ellipse(x + width / 2, y + 20, width / 2, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#10131a";
  ctx.fillText(text, x + 12, y + 25);
  ctx.beginPath();
  ctx.arc(box.x + box.size / 2, y + 44, 4, 0, Math.PI * 2);
  ctx.fill();
  thoughtTime--;
}

function waveY(x) {
  const time = Date.now() * 0.002;
  const smoothWave = canvas.height * 0.82 + Math.sin(x * 0.006 + time) * 25 - bass * 0.4;
  if (modeSelect.value === "smooth") return smoothWave;
  const bin = Math.min(Math.floor(x / canvas.width * frequencyData.length), frequencyData.length - 1);
  return smoothWave
    - Math.abs(Math.sin(x * 0.025 + time * 2)) * 15
    - frequencyData[bin] * 0.45;
}

function endGame() {
  falling = false;
  audio.pause();
  scoreText.hidden = true;
  exitButton.hidden = true;
  finalScore.textContent = `Score: ${score}`;
  gameOverMenu.hidden = false;
}

function crash() {
  playing = false;
  falling = true;
  jumpSpeed = Math.max(jumpSpeed, 0);
  audio.pause();
  exitButton.hidden = true;
}

function drawFin(x) {
  const y = waveY(x);
  ctx.beginPath();
  ctx.moveTo(x - 18, y);
  ctx.lineTo(x, y - 38);
  ctx.lineTo(x + 18, y);
  ctx.fillStyle = "#ff593d";
  ctx.fill();
  return y;
}

function makeMovable(panel, titlebar) {
  let dragging = false;
  let offsetX = 0;
  let offsetY = 0;
  titlebar.addEventListener("pointerdown", (event) => {
    dragging = true;
    offsetX = event.clientX - panel.offsetLeft;
    offsetY = event.clientY - panel.offsetTop;
  });
  window.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    panel.style.left = `${event.clientX - offsetX}px`;
    panel.style.top = `${event.clientY - offsetY}px`;
    panel.style.bottom = "auto";
  });
  window.addEventListener("pointerup", () => dragging = false);
}

function splash(x, y) {
  for (let i = 0; i < 8; i++) {
    particles.push({
      x,
      y,
      vx: Math.random() * 4 - 2,
      vy: -Math.random() * 4,
      life: 30
    });
  }
}

function jump() {
  if (!playing || jumpSpeed !== 0) return;
  jumpSpeed = -10;
  splash(surferX, surferY);
}

function draw() {
  ctx.fillStyle = "#10131a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  const boxes = artBoxes();
  for (let i = 0; i < backgroundArt.length; i++) {
    const box = boxes[i];
    ctx.globalAlpha = hoveredArt === i ? 0.9 : 0.22;
    if (backgroundArt[i].complete && backgroundArt[i].naturalWidth) {
      ctx.drawImage(backgroundArt[i], box.x, box.y, box.size, box.size);
    }
  }
  ctx.restore();
  drawThought();

  if (analyser) {
    analyser.getByteFrequencyData(frequencyData);
    let total = 0;
    for (let i = 0; i < 8; i++) total += frequencyData[i];
    const newBass = total / 8;
    if (newBass > 150 && bass < 90) {
      shake = 10;
      speedSurge = 90;
    }
    bass = newBass;
  }
  if (speedSurge > 0) speedSurge--;

  ctx.save();
  ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  if (modeSelect.value === "rough") {
    ctx.save();
    ctx.strokeStyle = "#eeeeee";
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    for (let x = 0; x < canvas.width; x += 4) {
      const bin = Math.floor(x / canvas.width * frequencyData.length);
      ctx.moveTo(x, canvas.height);
      ctx.lineTo(x, canvas.height - frequencyData[bin] * 0.7);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(0, canvas.height);
  for (let x = 0; x <= canvas.width; x += 8) {
    ctx.lineTo(x, waveY(x));
  }
  ctx.lineTo(canvas.width, canvas.height);
  ctx.fillStyle = "#713bff";
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, waveY(0));
  for (let x = 8; x <= canvas.width; x += 8) {
    ctx.lineTo(x, waveY(x));
  }
  ctx.strokeStyle = "#ffc4e1";
  ctx.lineWidth = 4;
  ctx.stroke();

  let sharkY = waveY(sharkX);
  let shark2Y = waveY(sharkX + 85);
  if (playing) {
    sharkX -= speedSurge > 0 ? 8 : 4;
    if (sharkX < -120) sharkX = canvas.width + 180;
    sharkY = drawFin(sharkX);
    shark2Y = drawFin(sharkX + 85);
  }

  const groundY = waveY(surferX);
  if (!gameStarted) {
    surferY = groundY;
  } else if (playing && jumpSpeed === 0) {
    surferY += (groundY - surferY) * 0.35;
  } else if (playing || falling) {
    surferY += jumpSpeed;
    jumpSpeed += 0.25;
    if (falling && surferY > groundY + 55) endGame();
    else if (playing && jumpSpeed > 0 && surferY > groundY) {
      const slope = Math.abs(waveY(surferX + 10) - waveY(surferX - 10));
      if (slope > 7) crash();
      else {
        surferY += (groundY - surferY) * 0.35;
        jumpSpeed = 0;
      }
    }
  }
  if (playing) {
    score = Math.floor((Date.now() - startTime) / 1000);
    scoreText.textContent = `Score: ${score}`;
    const hitFirstFin = Math.abs(sharkX - surferX) < 30 && surferY > sharkY - 38;
    const hitSecondFin = Math.abs(sharkX + 85 - surferX) < 30 && surferY > shark2Y - 38;
    if (surferY < 45 || hitFirstFin || hitSecondFin) {
      crash();
    }
  }
  if (surfer.complete && surfer.naturalWidth) {
    ctx.drawImage(surfer, surferX - 60, surferY - 90, 120, 120);
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const particle = particles[i];
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += 0.15;
    particle.life--;
    ctx.fillStyle = "#ffc4e1";
    ctx.fillRect(particle.x, particle.y, 5, 5);
    if (particle.life === 0) particles.splice(i, 1);
  }

  ctx.restore();
  shake *= 0.8;
  requestAnimationFrame(draw);
}

fileInput.addEventListener("change", () => {
  const file = fileInput.files[0];
  if (!file) return;

  musicUrl = URL.createObjectURL(file);
  audio.src = musicUrl;
  musicName.textContent = file.name;
  startButton.disabled = false;
});

builtinButton.addEventListener("click", () => {
  musicUrl = "assets/nickpanek-rpg-battle-chiptune-video-game-music-346666.mp3";
  audio.src = musicUrl;
  musicName.textContent = "Built-in song";
  startButton.disabled = false;
});

function startGame() {
  if (!musicUrl) return;
  if (!audioContext) {
    audioContext = new AudioContext();
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    frequencyData = new Uint8Array(analyser.frequencyBinCount);
    const source = audioContext.createMediaElementSource(audio);
    source.connect(analyser);
    analyser.connect(audioContext.destination);
  }
  audio.currentTime = 0;
  audio.loop = true;
  audio.play();
  gameStarted = true;
  sharkX = canvas.width + 120;
  surferX = canvas.width * 0.25;
  surferY = waveY(surferX);
  jumpSpeed = 0;
  falling = false;
  speedSurge = 0;
  playing = true;
  startTime = Date.now();
  score = 0;
  scoreText.hidden = false;
  exitButton.hidden = false;
  menu.hidden = true;
  gameOverMenu.hidden = true;
}

function exitGame() {
  playing = false;
  falling = false;
  gameStarted = false;
  speedSurge = 0;
  audio.pause();
  scoreText.hidden = true;
  exitButton.hidden = true;
  gameOverMenu.hidden = true;
  menu.hidden = false;
}

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);
exitButton.addEventListener("click", exitGame);

window.addEventListener("keydown", (event) => {
  if (event.code === "Space") jump();
  if (!playing) return;
  if (event.code === "ArrowRight" || event.code === "KeyD") {
    surferX = Math.min(canvas.width * 0.75, surferX + 24);
  }
  if (event.code === "ArrowLeft" || event.code === "KeyA") {
    surferX = Math.max(50, surferX - 24);
  }
});
window.addEventListener("pointermove", (event) => {
  hoveredArt = artAtPointer(event);
  document.body.style.cursor = hoveredArt >= 0 ? "pointer" : "default";
});
window.addEventListener("click", (event) => {
  const art = artAtPointer(event);
  if (art < 0) return;
  thoughtArt = art;
  thoughtTime = 240;
});
canvas.addEventListener("pointerdown", (event) => {
  if (artAtPointer(event) < 0) jump();
});

helpOpen.addEventListener("click", () => helpPanel.hidden = false);
helpClose.addEventListener("click", () => helpPanel.hidden = true);
eventsOpen.addEventListener("click", () => eventsPanel.hidden = false);
eventsClose.addEventListener("click", () => eventsPanel.hidden = true);
makeMovable(helpPanel, helpTitlebar);
makeMovable(eventsPanel, eventsTitlebar);

window.addEventListener("resize", resize);
resize();
draw();