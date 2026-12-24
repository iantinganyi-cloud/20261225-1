const DEFAULT_CSV = `id,category,question,optionA,optionB,optionC,optionD,answer,hint,explanation
1,和弦組成,"C 大三和弦（C）的組成音是哪三個？","C - E - G","C - D - E","C - F - A","C - G - B",A,"就是唱名的 Do - Mi - Sol。","C 大三和弦由 C（Do）、E（Mi）、G（Sol）組成。"
2,和弦組成,"a 小三和弦（Am）的組成音是哪三個？","A - B - C","A - C - E","A - D - F","A - E - G",B,"就是唱名的 La - Do - Mi。","Am 由 A（La）、C（Do）、E（Mi）組成。"
3,和弦組成,"G 大三和弦（G）的組成音是哪三個？","G - A - B","G - B - D","G - C - E","G - D - F",B,"就是唱名的 Sol - Si - Re。","G 大三和弦由 G（Sol）、B（Si）、D（Re）組成。"
4,和弦組成,"F 大三和弦（F）的組成音是哪三個？","F - G - A","F - A - C","F - B - D","F - C - E",B,"就是唱名的 Fa - La - Do。","F 大三和弦由 F（Fa）、A（La）、C（Do）組成。"
5,和弦組成,"d 小三和弦（Dm）的組成音是哪三個？","D - E - F","D - F - A","D - G - B","D - A - C",B,"就是唱名的 Re - Fa - La。","Dm 由 D（Re）、F（Fa）、A（La）組成。"
6,和弦組成,"e 小三和弦（Em）的組成音是哪三個？","E - F - G","E - G - B","E - A - C","E - B - D",B,"就是唱名的 Mi - Sol - Si。","Em 由 E（Mi）、G（Sol）、B（Si）組成。"
7,音階組成,"C 大調音階（Do Re Mi Fa Sol La Si）裡，有包含任何黑鍵嗎？","完全沒有","有 1 個黑鍵","有 2 個黑鍵","有 3 個黑鍵",A,"全部都是鋼琴的白鍵喔。","C 大調由全白鍵組成，沒有升降記號。"
8,音階組成,"在「C - D - E - F - G」中，哪兩個音是連在一起、中間沒有黑鍵的？","C 和 D","D 和 E","E 和 F","F 和 G",C,"想想看鋼琴上的 Mi 和 Fa。","E（Mi）和 F（Fa）之間沒有黑鍵，距離是半音。"
9,和弦組成,"「Do - Mi - Sol」如果用英文字母（音名）表示，會是哪一組？","A - B - C","C - D - E","C - E - G","D - F - A",C,"Do=C、Mi=E、Sol=G。","Do、Mi、Sol 對應的音名是 C、E、G。"
10,和弦組成,"「La - Do - Mi」這組組成音，屬於哪一個和弦？","C 和弦","F 和弦","G 和弦","Am 和弦",D,"第一個音是 La（A），聽起來比較溫柔憂傷。","A - C - E 就是常見的 Am（a 小三和弦）。"
11,音階組成,"C 大調音階中，第 5 個音是哪一個？","E（Mi）","F（Fa）","G（Sol）","A（La）",C,"從 Do 開始往右數 5 個：Do Re Mi Fa Sol。","第 5 音是 G（Sol）。"
12,和弦組成,"G 和弦（G - B - D）裡面，不包含下列哪一個音？","G","B","D","C",D,"對照一下選項，有一個不是 Sol、Si、Re。","G 和弦由 G、B、D 組成，不包含 C。"`;

let questionBank = [];
let sceneState = "START";
let endOutcome = "WIN";
let transitionAlpha = 0;
let transitionPhase = "NONE";
let nextSceneTarget = "";

let score = 0;
let hp = 3;
const maxHp = 3;
let answeredCorrect = 0;
let answeredWrong = 0;

// 橫向捲軸關卡設定（一路往右）
const WORLD_WIDTH = 1850;
let cameraX = 0;
let interactCooldown = 0;

const player = { x: 140, y: 410, speed: 4.2, dir: 1, walkFrame: 0 };
let guardians = [];
let activeGuardian = null;
let currentQuizList = [];
let currentQuizIndex = 0;
let quizAnswered = false;
let fairyActive = false;

const moveInput = { up: false, down: false, left: false, right: false };

// ==================== 互動角色台詞設定 ====================
const ROLE_LINES = {
  1: {
    correct: ["不錯嘛！節奏穩固，往前衝吧！", "漂亮！這題組成音難不倒你！"],
    wrong: ["擋下來了！再想想唱名與音名吧。", "差一點點！下一題穩住。"]
  },
  2: {
    correct: ["魔力共鳴成功！繼續往右走！", "太神了！和弦組成音你很熟喔！"],
    wrong: ["咒語反彈了！再聽聽白鍵結構。", "沒關係，法師試煉沒那麼簡單。"]
  },
  3: {
    correct: ["了不起！公主就在前方了！", "軍團認可你！去打開牢籠吧！"],
    wrong: ["這道防線還守得住！再檢查一次。", "別退縮！把咪咪的提示記在心裡。"]
  },
  hero: {
    correct: ["太好了，又突破一道關卡！", "音符在回應我，繼續前進！"],
    wrong: ["可惡，聽錯了……重整旗鼓！", "我不會在這裡倒下的！"]
  },
  fairy: {
    hint: ["先對照 Do-Re-Mi 再找字母。", "看清楚哪個音不在和弦裡。"],
    correct: ["耶～答對啦！勇者超棒！", "亮晶晶的音符飛起來了！"],
    wrong: ["嗚嗚，下次先叫我再作答喔！", "看上面的解說記起來就好！"]
  }
};

let speechState = {
  guardianId: null,
  guardianText: "",
  heroText: "",
  fairyText: "",
  timer: 0
};

function pickLine(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function setDialogue(guardianId, gText, hText, fText, durationFrames = 240) {
  speechState = {
    guardianId,
    guardianText: String(gText || "").trim(),
    heroText: String(hText || "").trim(),
    fairyText: String(fText || "").trim(),
    timer: durationFrames
  };
}

// ==================== 音效與背景音樂 (BGM) ====================
let audioCtx = null;
let bgmEnabled = true;
let bgmTimer = null;
let bgmStep = 0;

const NOTES = {
  D3: 146.83, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94, C4: 261.63,
  D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, C5: 523.25
};
const BGM_START = [NOTES.D4, NOTES.F4, NOTES.A4, NOTES.G4, NOTES.F4, NOTES.E4, NOTES.D4, NOTES.A3];
const BGM_PLAY = [
  NOTES.C4, NOTES.E4, NOTES.G4, NOTES.E4,
  NOTES.A3, NOTES.C4, NOTES.E4, NOTES.C4,
  NOTES.F3, NOTES.A3, NOTES.C4, NOTES.A3,
  NOTES.G3, NOTES.B3, NOTES.D4, NOTES.G4
];

function ensureAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

function playTone(freq, duration, type = "sine", vol = 0.14) {
  if (!freq) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (_) {}
}

function startBGM() {
  stopBGM();
  if (!bgmEnabled) return;
  ensureAudio();
  bgmStep = 0;
  bgmTimer = setInterval(() => {
    if (!bgmEnabled || sceneState === "END") return;
    if (sceneState === "START") playTone(BGM_START[bgmStep % BGM_START.length], 0.36, "triangle", 0.06);
    else if (sceneState === "PLAY") playTone(BGM_PLAY[bgmStep % BGM_PLAY.length], 0.2, "square", 0.035);
    bgmStep++;
  }, 320);
}

function stopBGM() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

function toggleBGM() {
  bgmEnabled = !bgmEnabled;
  const btn = document.getElementById("bgm-btn");
  if (btn) btn.textContent = bgmEnabled ? "🔊 音樂：開" : "🔇 音樂：關";
  if (bgmEnabled) startBGM();
  else stopBGM();
}

const sfxCorrect = () => { playTone(523, 0.12, "triangle"); setTimeout(() => playTone(659, 0.12, "triangle"), 100); setTimeout(() => playTone(784, 0.22, "triangle"), 200); };
const sfxWrong = () => { playTone(220, 0.18, "sawtooth", 0.1); setTimeout(() => playTone(165, 0.28, "sawtooth", 0.1), 140); };
const sfxHint = () => { playTone(880, 0.12, "sine", 0.1); setTimeout(() => playTone(1175, 0.16, "sine", 0.1), 100); };
const sfxWin = () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => playTone(f, 0.28, "triangle", 0.16), i * 160)); };
const sfxLose = () => { [330, 294, 247, 196].forEach((f, i) => setTimeout(() => playTone(f, 0.3, "sawtooth", 0.1), i * 200)); };

// ==================== CSV 題庫 ====================
function parseCSVLine(line) {
  const result = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (ch === "," && !inQuotes) {
      result.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  result.push(cur.trim());
  return result;
}

function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const p = parseCSVLine(lines[i]);
    if (p.length >= 10) {
      rows.push({
        id: p[0],
        category: p[1],
        question: p[2],
        options: { A: p[3], B: p[4], C: p[5], D: p[6] },
        answer: p[7].toUpperCase(),
        hint: p[8],
        explanation: p[9]
      });
    }
  }
  return rows;
}

async function loadQuestions() {
  questionBank = parseCSV(DEFAULT_CSV);
  try {
    const res = await fetch("data/questions.csv", { cache: "no-store" });
    if (res.ok) {
      const parsed = parseCSV(await res.text());
      if (parsed.length >= 6) questionBank = parsed;
    }
  } catch (_) {}
}

function downloadCSV() {
  const blob = new Blob(["\uFEFF" + DEFAULT_CSV], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "questions.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ==================== p5.js 主流程 ====================
function setupLevel() {
  if (questionBank.length < 6) questionBank = parseCSV(DEFAULT_CSV);
  score = 0;
  hp = maxHp;
  answeredCorrect = 0;
  answeredWrong = 0;
  player.x = 140;
  player.y = 410;
  player.dir = 1;
  cameraX = 0;
  interactCooldown = 0;
  activeGuardian = null;
  currentQuizList = [];
  currentQuizIndex = 0;
  fairyActive = false;
  speechState = { guardianId: null, guardianText: "", heroText: "", fairyText: "", timer: 0 };

  const shuffled = [...questionBank].sort(() => Math.random() - 0.5);
  guardians = [
    { id: 1, name: "提問者 1：節奏騎士", x: 480, y: 390, color: "#38bdf8", done: false, questions: shuffled.slice(0, 2) },
    { id: 2, name: "提問者 2：音程法師", x: 920, y: 390, color: "#a855f7", done: false, questions: shuffled.slice(2, 4) },
    { id: 3, name: "提問者 3：和弦將軍", x: 1360, y: 390, color: "#ef4444", done: false, questions: shuffled.slice(4, 6) }
  ];
}

function setup() {
  const canvas = createCanvas(800, 600);
  canvas.parent("game-wrapper");
  setupLevel();
  loadQuestions().then(setupLevel);
  bindMobileButtons();
}

function draw() {
  resetMatrix();
  if (sceneState === "START") drawOutsideCastle();
  else if (sceneState === "PLAY") {
    updatePlayer();
    const targetCamX = constrain(player.x - width * 0.35, 0, WORLD_WIDTH - width);
    cameraX = lerp(cameraX, targetCamX, 0.12);

    push();
    translate(-cameraX, 0);
    drawInsideCastleCorridor();
    drawEntities();
    pop();

    drawHUD();
  } else drawEndScene();

  if (transitionPhase === "OUT") {
    transitionAlpha = min(255, transitionAlpha + 22);
    if (transitionAlpha >= 255) {
      sceneState = nextSceneTarget;
      syncOverlays();
      transitionPhase = "IN";
    }
  } else if (transitionPhase === "IN") {
    transitionAlpha = max(0, transitionAlpha - 20);
    if (transitionAlpha <= 0) transitionPhase = "NONE";
  }

  if (transitionAlpha > 0) {
    noStroke();
    fill(0, transitionAlpha);
    rect(0, 0, width, height);
  }
}

function switchScene(target) {
  if (transitionPhase !== "NONE") return;
  nextSceneTarget = target;
  transitionPhase = "OUT";
}

function syncOverlays() {
  document.getElementById("start-overlay").classList.toggle("hidden", sceneState !== "START");
  document.getElementById("end-overlay").classList.toggle("hidden", sceneState !== "END");
  if (sceneState !== "PLAY") document.getElementById("quiz-overlay").classList.add("hidden");
}

function drawOutsideCastle() {
  background("#0f172a");
  noStroke();
  fill(254, 240, 138);
  circle(660, 100, 72);
  fill(255, 220);
  for (let i = 0; i < 18; i++) circle((i * 97) % width, (i * 53) % 210, (i % 2) + 2);
  fill("#1e293b");
  rect(220, 175, 360, 275);
  rect(175, 120, 80, 330);
  rect(545, 120, 80, 330);
  rect(345, 90, 110, 110);
  fill("#7f1d1d");
  triangle(165, 120, 215, 50, 265, 120);
  triangle(535, 120, 585, 50, 635, 120);
  triangle(335, 90, 400, 25, 465, 90);
  fill(251, 191, 36, 180 + sin(frameCount * 0.08) * 50);
  rect(205, 170, 20, 30, 8, 8, 0, 0);
  rect(575, 170, 20, 30, 8, 8, 0, 0);
  rect(390, 135, 20, 30, 8, 8, 0, 0);
  fill("#090d16");
  rect(355, 335, 90, 115, 45, 45, 0, 0);
  fill("#0f766e");
  rect(0, 450, width, 150);
  fill("#14532d");
  rect(0, 445, 290, 155);
  rect(510, 445, 290, 155);
  fill("#78350f");
  rect(315, 445, 170, 155);
  stroke("#451a03");
  for (let y = 460; y < 600; y += 22) line(315, y, 485, y);
  noStroke();
  drawHeroSprite(400, 520, 1, frameCount * 0.1, false);
}

function drawInsideCastleCorridor() {
  background("#1e1b2e");
  noStroke();
  fill("#2e294e");
  rect(0, 0, WORLD_WIDTH, 250);
  stroke("#1a162b");
  for (let y = 0; y < 250; y += 50) {
    line(0, y, WORLD_WIDTH, y);
    for (let x = (y % 100 === 0 ? 0 : 40); x < WORLD_WIDTH; x += 80) line(x, y, x, y + 50);
  }
  noStroke();

  for (let x = 220; x < WORLD_WIDTH; x += 320) {
    fill("#0f172a");
    rect(x - 30, 55, 60, 110, 30, 30, 0, 0);
    fill("#38bdf8");
    rect(x - 22, 65, 20, 90, 14, 0, 0, 0);
    fill("#fbbf24");
    rect(x + 2, 65, 20, 90, 0, 14, 0, 0);
    drawTorch(x - 95, 165);
  }

  fill("#334155");
  rect(0, 250, WORLD_WIDTH, 350);
  fill("#991b1b");
  rect(0, 345, WORLD_WIDTH, 115);
  fill("#fbbf24");
  rect(0, 352, WORLD_WIDTH, 6);
  rect(0, 448, WORLD_WIDTH, 6);

  fill(251, 191, 36, 150 + sin(frameCount * 0.1) * 70);
  textAlign(CENTER, CENTER);
  textSize(20);
  text("向右前進 ➔", 280, 310);
  text("➔", 700, 310);
  text("➔", 1140, 310);

  const princessX = 1660;
  drawPrincessSprite(princessX, 405, false);
  stroke("#94a3b8");
  strokeWeight(4);
  for (let x = princessX - 30; x <= princessX + 30; x += 15) line(x, 340, x, 445);
  noFill();
  rect(princessX - 35, 340, 70, 105);
  noStroke();
  strokeWeight(1);
}

function drawTorch(x, y) {
  fill("#78350f");
  rect(x - 5, y, 10, 30);
  const flicker = sin(frameCount * 0.25 + x) * 4;
  fill(251, 146, 60, 80);
  circle(x, y - 8, 52 + flicker);
  fill("#f59e0b");
  ellipse(x, y - 8, 16, 24 + flicker * 0.5);
  fill("#fef08a");
  ellipse(x, y - 4, 8, 12);
}

function drawSpeechBubble(x, y, textStr, borderColor = "#38bdf8") {
  const clean = String(textStr || "").trim();
  if (!clean) return;
  const maxChars = 13;
  const lines = [];
  for (let i = 0; i < clean.length; i += maxChars) {
    lines.push(clean.slice(i, i + maxChars));
  }
  const boxW = 186;
  const lineH = 18;
  const boxH = lines.length * lineH + 12;
  const bx = constrain(x - boxW / 2, cameraX + 12, cameraX + width - boxW - 12);
  const by = max(72, y - boxH - 8);

  push();
  fill(15, 23, 42, 240);
  stroke(borderColor);
  strokeWeight(2);
  rect(bx, by, boxW, boxH, 8);
  noStroke();
  fill("#f8fafc");
  textAlign(LEFT, TOP);
  textSize(12);
  lines.forEach((line, idx) => text(line, bx + 10, by + 6 + idx * lineH));
  pop();
}

function drawEntities() {
  const quizClosed = document.getElementById("quiz-overlay").classList.contains("hidden");
  for (const g of guardians) {
    drawGuardianSprite(g);
    if (!g.done && dist(player.x, player.y, g.x, g.y) < 95 && quizClosed) {
      fill(255, 235);
      rect(g.x - 56, g.y - 86, 112, 26, 6);
      fill("#0f172a");
      textAlign(CENTER, CENTER);
      textSize(12);
      text("空白鍵 / 點擊答題", g.x, g.y - 73);
    }
    if (speechState.timer > 0 && speechState.guardianId === g.id && speechState.guardianText) {
      drawSpeechBubble(g.x, g.y - 68, speechState.guardianText, g.color);
    }
  }

  drawHeroSprite(player.x, player.y, player.dir, player.walkFrame, false);

  if (fairyActive) {
    const fy = player.y - 60 + sin(frameCount * 0.15) * 8;
    const fx = player.x + 42;
    drawFairySprite(fx, fy);
    if (speechState.timer > 0 && speechState.fairyText) {
      drawSpeechBubble(fx, fy - 24, speechState.fairyText, "#06b6d4");
    }
  }

  if (speechState.timer > 0) {
    if (speechState.heroText) drawSpeechBubble(player.x, player.y - 62, speechState.heroText, "#fbbf24");
    speechState.timer--;
    if (speechState.timer === 0) {
      speechState = { guardianId: null, guardianText: "", heroText: "", fairyText: "", timer: 0 };
    }
  }
}

function drawHeroSprite(x, y, dir, frame, happy) {
  push();
  translate(x, y);
  const bob = sin(frame) * 3;
  fill(0, 80); ellipse(0, 26, 36, 12);
  fill("#dc2626"); rect(-16 * dir, -10 + bob, 14, 26, 4);
  fill("#38bdf8"); rect(-13, -12 + bob, 26, 28, 5);
  fill("#e2e8f0"); rect(dir > 0 ? 13 : -19, -8 + bob, 6, 22, 2);
  fill("#fde68a"); rect(-14, -36 + bob, 28, 25, 8);
  fill("#78350f"); rect(-15, -40 + bob, 30, 10, 5);
  fill("#f59e0b"); rect(-15, -34 + bob, 30, 5, 2);
  const eyeOffset = dir > 0 ? 2 : -2;
  fill("#0f172a"); circle(-5 + eyeOffset, -23 + bob, 5); circle(5 + eyeOffset, -23 + bob, 5);
  fill("#ffffff"); circle(-4 + eyeOffset, -24 + bob, 2); circle(6 + eyeOffset, -24 + bob, 2);
  fill(244, 114, 182, 130); ellipse(-9 + eyeOffset, -19 + bob, 5, 3); ellipse(9 + eyeOffset, -19 + bob, 5, 3);
  stroke("#78350f"); strokeWeight(1.8); noFill();
  if (happy) arc(eyeOffset, -19 + bob, 10, 8, 0, PI);
  else arc(eyeOffset, -18 + bob, 8, 4, 0, PI);
  noStroke();
  pop();
}

function drawGuardianSprite(g) {
  push();
  translate(g.x, g.y);
  const bob = sin(frameCount * 0.08 + g.id) * 2.5;
  fill(0, 80); ellipse(0, 26, 40, 12);
  fill(g.done ? "#475569" : g.color); rect(-16, -16 + bob, 32, 34, 6);
  fill(g.done ? "#94a3b8" : "#fed7aa"); rect(-14, -40 + bob, 28, 25, 8);
  fill(g.done ? "#334155" : "#1e293b"); rect(-16, -45 + bob, 32, 10, 4);
  stroke("#0f172a"); strokeWeight(2);
  if (!g.done) { line(-10, -32 + bob, -3, -30 + bob); line(10, -32 + bob, 3, -30 + bob); }
  noStroke(); fill("#0f172a"); circle(-6, -26 + bob, 5); circle(6, -26 + bob, 5);
  stroke("#0f172a"); strokeWeight(1.6); noFill();
  if (g.done) arc(0, -21 + bob, 10, 6, 0, PI);
  else line(-4, -20 + bob, 4, -20 + bob);
  noStroke(); fill("#f8fafc"); textAlign(CENTER, CENTER); textSize(12);
  text(g.done ? "✔ 已通過" : g.name, 0, -56 + bob);
  pop();
}

function drawPrincessSprite(x, y, happy) {
  push();
  translate(x, y);
  const bob = sin(frameCount * 0.1) * 2;
  fill("#f472b6"); triangle(-16, 22 + bob, 0, -10 + bob, 16, 22 + bob);
  fill("#fde68a"); circle(0, -20 + bob, 26);
  fill("#d97706"); arc(0, -22 + bob, 28, 24, PI, TWO_PI);
  fill("#facc15"); triangle(-9, -31 + bob, 0, -43 + bob, 9, -31 + bob);
  fill("#0f172a"); circle(-5, -20 + bob, 4); circle(5, -20 + bob, 4);
  fill("#ffffff"); circle(-4, -21 + bob, 1.5); circle(6, -21 + bob, 1.5);
  fill(244, 114, 182, 160); ellipse(-8, -16 + bob, 5, 3); ellipse(8, -16 + bob, 5, 3);
  stroke("#9d174d"); strokeWeight(1.5); noFill();
  if (happy) arc(0, -16 + bob, 9, 7, 0, PI);
  else ellipse(0, -14 + bob, 4, 3);
  noStroke();
  pop();
}

function drawVillainSprite(x, y) {
  push();
  translate(x, y);
  const bob = sin(frameCount * 0.08) * 4;
  fill(0, 110); ellipse(0, 42, 70, 16);
  fill("#4c1d95"); rect(-28, -22 + bob, 56, 58, 10);
  fill("#1e1b4b"); rect(-22, -56 + bob, 44, 36, 10);
  fill("#64748b"); triangle(-20, -54 + bob, -28, -74 + bob, -10, -56 + bob); triangle(20, -54 + bob, 28, -74 + bob, 10, -56 + bob);
  fill("#ef4444"); ellipse(-9, -38 + bob, 9, 6); ellipse(9, -38 + bob, 9, 6);
  stroke("#f8fafc"); strokeWeight(2); noFill(); arc(0, -28 + bob, 20, 10, 0, PI);
  noStroke();
  pop();
}

function drawFairySprite(x, y) {
  push();
  translate(x, y);
  fill(6, 182, 212, 80); circle(0, 0, 40);
  fill(255, 220); ellipse(-14, -4, 16, 9); ellipse(14, -4, 16, 9);
  fill("#67e8f9"); circle(0, 0, 22);
  fill("#083344"); circle(-4, -2, 3.5); circle(4, -2, 3.5);
  stroke("#083344"); strokeWeight(1.5); noFill(); arc(0, 2, 7, 5, 0, PI);
  noStroke();
  pop();
}

function drawHUD() {
  fill(15, 23, 42, 225);
  rect(14, 14, 320, 52, 10);
  fill("#fbbf24");
  textAlign(LEFT, CENTER);
  textSize(15);
  text(`分數: ${score}   生命: ${"❤".repeat(Math.max(0, hp))}`, 26, 31);
  fill("#e2e8f0");
  textSize(13);
  text(`已通過守衛: ${guardians.filter(g => g.done).length} / 3（往右走！）`, 26, 51);
}

function drawEndScene() {
  if (endOutcome === "WIN") {
    background("#1e3a8a");
    drawHeroSprite(355, 475, 1, frameCount * 0.12, true);
    drawPrincessSprite(445, 475, true);
    fill("#fef08a"); textSize(24);
    for (let i = 0; i < 8; i++) text("♪", (i * 110 + frameCount * 1.2) % width, 230 + sin(frameCount * 0.08 + i) * 28);
  } else {
    background("#1a0b12");
    drawVillainSprite(400, 455);
  }
}

function updatePlayer() {
  if (interactCooldown > 0) interactCooldown--;
  const quizEl = document.getElementById("quiz-overlay");
  if (!quizEl || !quizEl.classList.contains("hidden")) return;

  let dx = 0, dy = 0;
  if (keyIsDown(LEFT_ARROW) || keyIsDown(65) || moveInput.left) dx -= 1;
  if (keyIsDown(RIGHT_ARROW) || keyIsDown(68) || moveInput.right) dx += 1;
  if (keyIsDown(UP_ARROW) || keyIsDown(87) || moveInput.up) dy -= 1;
  if (keyIsDown(DOWN_ARROW) || keyIsDown(83) || moveInput.down) dy += 1;
  if (dx || dy) {
    player.x = constrain(player.x + dx * player.speed, 40, 1600);
    player.y = constrain(player.y + dy * player.speed, 280, 540);
    if (dx) player.dir = dx > 0 ? 1 : -1;
    player.walkFrame += 0.25;
  }
}

function keyPressed() {
  if (sceneState === "PLAY" && key === " ") {
    const quizEl = document.getElementById("quiz-overlay");
    if (quizEl && !quizEl.classList.contains("hidden")) return;
    triggerInteract();
  }
}

function bindMobileButtons() {
  document.querySelectorAll("[data-dir]").forEach(btn => {
    const dir = btn.dataset.dir;
    const on = e => { e.preventDefault(); moveInput[dir] = true; };
    const off = e => { e.preventDefault(); moveInput[dir] = false; };
    btn.addEventListener("pointerdown", on);
    btn.addEventListener("pointerup", off);
    btn.addEventListener("pointerleave", off);
    btn.addEventListener("pointercancel", off);
  });
}

function triggerInteract() {
  if (sceneState !== "PLAY" || transitionPhase !== "NONE" || interactCooldown > 0) return;
  const quizEl = document.getElementById("quiz-overlay");
  if (!quizEl || !quizEl.classList.contains("hidden")) return;
  for (const g of guardians) {
    if (!g.done && dist(player.x, player.y, g.x, g.y) < 95) {
      startQuiz(g);
      return;
    }
  }
}

function startGame() { ensureAudio(); setupLevel(); switchScene("PLAY"); startBGM(); }
function restartGame() { ensureAudio(); setupLevel(); switchScene("PLAY"); startBGM(); }

function startQuiz(g) {
  activeGuardian = g;
  currentQuizList = g.questions;
  currentQuizIndex = 0;
  fairyActive = false;
  document.getElementById("quiz-overlay").classList.remove("hidden");
  renderQuestion();
}

function renderQuestion() {
  quizAnswered = false;
  const q = currentQuizList[currentQuizIndex];
  document.getElementById("quiz-guardian-name").textContent = `${activeGuardian.name}（${q.category}）`;
  document.getElementById("quiz-progress").textContent = `第 ${currentQuizIndex + 1} / ${currentQuizList.length} 題`;
  document.getElementById("quiz-question").textContent = q.question;
  document.getElementById("hint-box").classList.add("hidden");
  document.getElementById("hint-btn").classList.remove("hidden");
  document.getElementById("next-btn").classList.add("hidden");
  document.getElementById("feedback-text").textContent = "";

  const box = document.getElementById("options-container");
  box.innerHTML = "";
  ["A", "B", "C", "D"].forEach(k => {
    const btn = document.createElement("button");
    btn.className = "opt-btn";
    btn.type = "button";
    btn.textContent = `${k}. ${q.options[k]}`;
    btn.onclick = () => selectAnswer(k, btn);
    box.appendChild(btn);
  });
}

function showHint() {
  sfxHint();
  fairyActive = true;
  const q = currentQuizList[currentQuizIndex];
  const box = document.getElementById("hint-box");
  box.textContent = `咪咪提示：${q.hint}`;
  box.classList.remove("hidden");
  if (activeGuardian) {
    setDialogue(activeGuardian.id, "哼，需要精靈幫忙嗎？", "咪咪，給點靈感！", pickLine(ROLE_LINES.fairy.hint), 260);
  }
}

function selectAnswer(choice, btn) {
  if (quizAnswered) return;
  quizAnswered = true;
  const q = currentQuizList[currentQuizIndex];
  const fb = document.getElementById("feedback-text");
  const gId = activeGuardian ? activeGuardian.id : 1;

  if (choice === q.answer) {
    btn.classList.add("correct");
    score += 100;
    answeredCorrect++;
    sfxCorrect();
    const gLine = pickLine(ROLE_LINES[gId].correct);
    const hLine = pickLine(ROLE_LINES.hero.correct);
    const fLine = pickLine(ROLE_LINES.fairy.correct);
    fairyActive = true;
    setDialogue(gId, gLine, hLine, fLine, 260);
    fb.style.color = "#4ade80";
    fb.textContent = `答對了！+100 分｜${activeGuardian.name}：「${gLine}」｜${q.explanation}`;
  } else {
    btn.classList.add("wrong");
    hp--;
    answeredWrong++;
    sfxWrong();
    const gLine = pickLine(ROLE_LINES[gId].wrong);
    const hLine = pickLine(ROLE_LINES.hero.wrong);
    const fLine = pickLine(ROLE_LINES.fairy.wrong);
    fairyActive = true;
    setDialogue(gId, gLine, hLine, fLine, 280);
    fb.style.color = "#f87171";
    fb.textContent = `答錯了（正解 ${q.answer}）｜${activeGuardian.name}：「${gLine}」｜${q.explanation}`;
  }

  document.getElementById("hint-btn").classList.add("hidden");
  const nextBtn = document.getElementById("next-btn");
  nextBtn.classList.remove("hidden");
  nextBtn.textContent = hp <= 0 ? "查看結局" : (currentQuizIndex < currentQuizList.length - 1 ? "下一題" : "完成此守衛");
}

function closeOrNextQuiz() {
  if (hp <= 0) return endGame("LOSE");
  if (currentQuizIndex < currentQuizList.length - 1) {
    currentQuizIndex++;
    renderQuestion();
  } else {
    if (activeGuardian) activeGuardian.done = true;
    activeGuardian = null;
    currentQuizList = [];
    fairyActive = false;
    interactCooldown = 25;
    document.getElementById("quiz-overlay").classList.add("hidden");
    if (guardians.length > 0 && guardians.every(g => g.done)) endGame("WIN");
  }
}

function endGame(outcome) {
  endOutcome = outcome;
  stopBGM();
  if (outcome === "WIN") sfxWin();
  else sfxLose();
  document.getElementById("quiz-overlay").classList.add("hidden");
  document.getElementById("end-title").textContent = outcome === "WIN" ? "挑戰成功！救出公主" : "挑戰失敗…被壞蛋打敗";
  document.getElementById("end-story").textContent = outcome === "WIN"
    ? "你通過了所有樂理試煉，成功打開牢籠救出公主！"
    : "勇者體力耗盡，被暗影魔王擊退了。再試一次吧！";
  document.getElementById("end-stats").textContent = `分數：${score}｜答對：${answeredCorrect}｜答錯：${answeredWrong}`;
  switchScene("END");
}