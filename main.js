const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const fileInput = document.querySelector("#music-file");
const startButton = document.querySelector("#start-button");
const musicName = document.querySelector("#music-name");
const menu = document.querySelector(".menu");

let musicUrl = null;
let analyser;
let frequencyData;
let bass = 0;
const audio = new Audio();

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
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
    const wave = canvas.height * 0.7
      + Math.sin(x * 0.01 + Date.now() * 0.002) * 40
      - bass * 0.4;
    ctx.lineTo(x, wave);
  }
  ctx.lineTo(canvas.width, canvas.height);
  ctx.fillStyle = "#713bff";
  ctx.fill();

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

startButton.addEventListener("click", () => {
  if (!musicUrl) return;
  const audioContext = new AudioContext();
  analyser = audioContext.createAnalyser();
  analyser.fftSize = 256;
  frequencyData = new Uint8Array(analyser.frequencyBinCount);
  const source = audioContext.createMediaElementSource(audio);
  source.connect(analyser);
  analyser.connect(audioContext.destination);
  audio.play();
  menu.hidden = true;
});

window.addEventListener("resize", resize);
resize();
draw();