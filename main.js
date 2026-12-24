const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const fileInput = document.querySelector("#music-file");
const startButton = document.querySelector("#start-button");
const builtinButton = document.querySelector("#builtin-button");
const musicName = document.querySelector("#music-name");
const menu = document.querySelector(".menu");
const scoreText = document.querySelector("#score");
const gameOverMenu = document.querySelector("#game-over");
const finalScore = document.querySelector("#final-score");
const restartButton = document.querySelector("#restart-button");
const helpOpen = document.querySelector("#help-open");
const helpPanel = document.querySelector("#help-panel");
const helpTitlebar = document.querySelector("#help-titlebar");
const helpClose = document.querySelector("#help-close");

let musicUrl = null;
let audioContext;
let analyser;
let frequencyData;
let bass = 0;
let playing = false;
let startTime = 0;
let score = 0;
let shake = 0;
const audio = new Audio();
const surfer = new Image();
surfer.src = "assets/Surfer.png";
let surferY = 0;
let jumpSpeed = 0;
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
let draggingHelp = false;
let dragX = 0;
let dragY = 0;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function waveY(x) {
  return canvas.height * 0.7
    + Math.sin(x * 0.01 + Date.now() * 0.002) * 40
    - bass * 0.4;
}

function endGame() {
  playing = false;
  audio.pause();
  scoreText.hidden = true;
  finalScore.textContent = `Score: ${score}`;
  gameOverMenu.hidden = false;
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
  jumpSpeed = -22;
  splash(canvas.width * 0.25, surferY);
}

function draw() {
  ctx.fillStyle = "#10131a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.globalAlpha = 0.22;
  if (backgroundArt[0].complete && backgroundArt[0].naturalWidth) ctx.drawImage(backgroundArt[0], canvas.width * 0.08, canvas.height * 0.2, 60, 60);
  if (backgroundArt[1].complete && backgroundArt[1].naturalWidth) ctx.drawImage(backgroundArt[1], canvas.width * 0.8, canvas.height * 0.18, 85, 85);
  if (backgroundArt[2].complete && backgroundArt[2].naturalWidth) ctx.drawImage(backgroundArt[2], canvas.width * 0.82, canvas.height * 0.42, 90, 90);
  if (backgroundArt[3].complete && backgroundArt[3].naturalWidth) ctx.drawImage(backgroundArt[3], canvas.width * 0.05, canvas.height * 0.4, 100, 100);
  ctx.restore();

  if (analyser) {
    analyser.getByteFrequencyData(frequencyData);
    let total = 0;
    for (let i = 0; i < 8; i++) total += frequencyData[i];
    const newBass = total / 8;
    if (newBass > 180 && bass < 100) shake = 10;
    bass = newBass;
  }

  ctx.save();
  ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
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

  const surferX = canvas.width * 0.25;
  const groundY = waveY(surferX);
  if (!playing || jumpSpeed === 0) {
    surferY = groundY;
  } else {
    surferY += jumpSpeed;
    jumpSpeed += 0.5;
    if (jumpSpeed > 0 && surferY > groundY) {
      const slope = Math.abs(waveY(surferX + 10) - waveY(surferX - 10));
      if (slope > 7) endGame();
      else {
        surferY = groundY;
        jumpSpeed = 0;
      }
    }
  }
  if (playing) {
    score = Math.floor((Date.now() - startTime) / 1000);
    scoreText.textContent = `Score: ${score}`;
    if (surferY < 80) endGame();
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
  playing = true;
  startTime = Date.now();
  score = 0;
  scoreText.hidden = false;
  menu.hidden = true;
  gameOverMenu.hidden = true;
}

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);

window.addEventListener("keydown", (event) => {
  if (event.code === "Space") jump();
});
canvas.addEventListener("pointerdown", jump);

helpOpen.addEventListener("click", () => helpPanel.hidden = false);
helpClose.addEventListener("click", () => helpPanel.hidden = true);
helpTitlebar.addEventListener("pointerdown", (event) => {
  draggingHelp = true;
  dragX = event.clientX - helpPanel.offsetLeft;
  dragY = event.clientY - helpPanel.offsetTop;
});
window.addEventListener("pointermove", (event) => {
  if (!draggingHelp) return;
  helpPanel.style.left = `${event.clientX - dragX}px`;
  helpPanel.style.top = `${event.clientY - dragY}px`;
  helpPanel.style.bottom = "auto";
});
window.addEventListener("pointerup", () => draggingHelp = false);

window.addEventListener("resize", resize);
resize();
draw();