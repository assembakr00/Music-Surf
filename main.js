const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const fileInput = document.querySelector("#music-file");
const startButton = document.querySelector("#start-button");
const musicName = document.querySelector("#music-name");
const menu = document.querySelector(".menu");
const scoreText = document.querySelector("#score");
const gameOverMenu = document.querySelector("#game-over");
const finalScore = document.querySelector("#final-score");
const restartButton = document.querySelector("#restart-button");

let musicUrl = null;
let audioContext;
let analyser;
let frequencyData;
let bass = 0;
let playing = false;
let startTime = 0;
let score = 0;
const audio = new Audio();
const surfer = new Image();
surfer.src = "assets/Surfer.png";
let surferY = 0;
let jumpSpeed = 0;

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

function draw() {
  ctx.fillStyle = "#10131a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (analyser) {
    analyser.getByteFrequencyData(frequencyData);
    let total = 0;
    for (let i = 0; i < 8; i++) total += frequencyData[i];
    bass = total / 8;
  }

  ctx.beginPath();
  ctx.moveTo(0, canvas.height);
  for (let x = 0; x <= canvas.width; x += 8) {
    ctx.lineTo(x, waveY(x));
  }
  ctx.lineTo(canvas.width, canvas.height);
  ctx.fillStyle = "#713bff";
  ctx.fill();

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
  if (playing && event.code === "Space" && jumpSpeed === 0) jumpSpeed = -22;
});

window.addEventListener("resize", resize);
resize();
draw();