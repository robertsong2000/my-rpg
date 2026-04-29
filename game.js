const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const TILE = 96;
const MAP_SIZE = 8;

const terrain = [
  ["m", "m", "b", "b", "p", "p", "m", "m"],
  ["m", "b", "b", "p", "p", "f", "f", "m"],
  ["b", "b", "p", "p", "p", "f", "f", "m"],
  ["w", "p", "p", "g", "p", "p", "f", "m"],
  ["w", "w", "p", "p", "p", "p", "s", "m"],
  ["m", "w", "p", "p", "t", "p", "p", "m"],
  ["m", "b", "p", "r", "p", "p", "p", "m"],
  ["m", "m", "b", "p", "p", "m", "m", "m"]
];

const points = {
  "3,3": { name: "山门", type: "gate", action: "叩门" },
  "5,1": { name: "竹林", type: "bamboo", action: "寻痕" },
  "4,5": { name: "茶亭", type: "tea", action: "歇脚" },
  "3,6": { name: "古碑", type: "stele", action: "观碑" },
  "6,4": { name: "剑冢", type: "tomb", action: "入冢" }
};

const loreChunks = {
  intro: {
    source: "山门",
    tags: ["main", "origin"],
    text: "你在鸣玉山门前醒来，旧匾半坠，雨声像有人在远处练剑。师门失传的《听雨诀》或许仍在山中。"
  },
  bambooScar: {
    source: "竹林",
    tags: ["clue", "sword"],
    text: "竹节上有三道细痕，深浅如雨落檐角。那是归山派内门剑路，指向山腰古碑。"
  },
  teaRumor: {
    source: "茶亭",
    tags: ["rest", "rumor"],
    text: "茶亭老人说，剑冢只认两样东西：读得懂碑的人，和守得住心的人。你恢复了气血与内力。"
  },
  steleCipher: {
    source: "古碑",
    tags: ["clue", "cipher"],
    text: "碑阴刻着四字：听雨不争。你悟到剑招并非求快，而是等对手力尽的一瞬。"
  },
  tombWarning: {
    source: "剑冢",
    tags: ["battle", "trial"],
    text: "剑冢风冷，残碑之后有人执木剑而立。他不问姓名，只问你是否带着竹痕与碑意而来。"
  },
  victory: {
    source: "剑冢",
    tags: ["ending", "manual"],
    text: "守碑人收剑，石匣自开。《听雨诀》没有招式，只有一句话：雨落万物，各成其声。"
  },
  defeat: {
    source: "剑冢",
    tags: ["failure", "recovery"],
    text: "你被木剑点中心口。再醒来时已回山门，线索仍在，心气未散。"
  }
};

const state = {
  turn: 1,
  player: {
    x: 3,
    y: 3,
    hp: 100,
    maxHp: 100,
    mp: 60,
    maxMp: 60,
    attack: 18,
    defense: 7,
    insight: 1
  },
  flags: {
    visitedGate: false,
    foundBambooScar: false,
    heardTeaRumor: false,
    readStele: false,
    wonTrial: false
  },
  journal: [],
  battle: null
};

const el = {
  questChip: document.getElementById("questChip"),
  levelText: document.getElementById("levelText"),
  hpMeter: document.getElementById("hpMeter"),
  mpMeter: document.getElementById("mpMeter"),
  hpText: document.getElementById("hpText"),
  mpText: document.getElementById("mpText"),
  attackText: document.getElementById("attackText"),
  defenseText: document.getElementById("defenseText"),
  insightText: document.getElementById("insightText"),
  clueText: document.getElementById("clueText"),
  locationName: document.getElementById("locationName"),
  actButton: document.getElementById("actButton"),
  storyText: document.getElementById("storyText"),
  journalList: document.getElementById("journalList"),
  debugText: document.getElementById("debugText"),
  resetButton: document.getElementById("resetButton"),
  battleModal: document.getElementById("battleModal"),
  enemyName: document.getElementById("enemyName"),
  battlePlayerHp: document.getElementById("battlePlayerHp"),
  battleEnemyHp: document.getElementById("battleEnemyHp"),
  battleEnemyLabel: document.getElementById("battleEnemyLabel"),
  battleLog: document.getElementById("battleLog"),
  strikeButton: document.getElementById("strikeButton"),
  skillButton: document.getElementById("skillButton"),
  guardButton: document.getElementById("guardButton")
};

function getPoint() {
  return points[`${state.player.x},${state.player.y}`] || null;
}

function clueCount() {
  return Number(state.flags.foundBambooScar) + Number(state.flags.heardTeaRumor) + Number(state.flags.readStele);
}

function addJournal(loreId, note) {
  const lore = loreChunks[loreId];
  state.journal.unshift({
    turn: state.turn,
    location: lore.source,
    loreId,
    note,
    text: lore.text
  });
  state.turn += 1;
}

function setStory(loreId) {
  el.storyText.textContent = loreChunks[loreId].text;
}

function currentQuest() {
  if (state.flags.wonTrial) return "主线完成：听雨诀已归山门";
  if (!state.flags.foundBambooScar) return "主线：去竹林寻找剑痕";
  if (!state.flags.heardTeaRumor) return "主线：去茶亭打听剑冢旧事";
  if (!state.flags.readStele) return "主线：去古碑解读门派暗语";
  return "主线：前往剑冢接受试炼";
}

function drawTile(x, y, type) {
  const px = x * TILE;
  const py = y * TILE;
  const colors = {
    p: "#d8c99b",
    b: "#8fae86",
    f: "#527961",
    m: "#8b907e",
    w: "#9eb8b1",
    g: "#c4b07a",
    t: "#c6a262",
    r: "#a78368",
    s: "#9a9484"
  };

  ctx.fillStyle = colors[type] || "#d8c99b";
  ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = "rgba(35, 42, 38, 0.16)";
  ctx.strokeRect(px + 0.5, py + 0.5, TILE, TILE);

  if (type === "b" || type === "f") drawBamboo(px, py, type === "f" ? 5 : 3);
  if (type === "m") drawMountain(px, py);
  if (type === "w") drawWater(px, py);
}

function drawBamboo(px, py, count) {
  ctx.strokeStyle = "rgba(21, 75, 53, 0.62)";
  ctx.lineWidth = 3;
  for (let i = 0; i < count; i += 1) {
    const x = px + 18 + i * 15;
    ctx.beginPath();
    ctx.moveTo(x, py + 74);
    ctx.lineTo(x + 7, py + 18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 4, py + 44);
    ctx.lineTo(x + 22, py + 36);
    ctx.stroke();
  }
}

function drawMountain(px, py) {
  ctx.fillStyle = "rgba(45, 55, 50, 0.35)";
  ctx.beginPath();
  ctx.moveTo(px + 10, py + 78);
  ctx.lineTo(px + 42, py + 24);
  ctx.lineTo(px + 58, py + 78);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(px + 36, py + 78);
  ctx.lineTo(px + 68, py + 32);
  ctx.lineTo(px + 88, py + 78);
  ctx.closePath();
  ctx.fill();
}

function drawWater(px, py) {
  ctx.strokeStyle = "rgba(45, 91, 98, 0.55)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(px + 12, py + 24 + i * 16);
    ctx.quadraticCurveTo(px + 34, py + 13 + i * 16, px + 55, py + 24 + i * 16);
    ctx.quadraticCurveTo(px + 70, py + 32 + i * 16, px + 86, py + 22 + i * 16);
    ctx.stroke();
  }
}

function drawPoint(x, y, point) {
  const cx = x * TILE + TILE / 2;
  const cy = y * TILE + TILE / 2;
  ctx.save();
  ctx.fillStyle = "rgba(244, 234, 210, 0.92)";
  ctx.strokeStyle = "#ad3326";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#1f5946";
  ctx.font = "20px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(point.name.slice(0, 1), cx, cy + 1);
  ctx.restore();
}

function drawPlayer() {
  const cx = state.player.x * TILE + TILE / 2;
  const cy = state.player.y * TILE + TILE / 2;
  ctx.save();
  ctx.fillStyle = "#1d2825";
  ctx.beginPath();
  ctx.arc(cx, cy - 11, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1d2825";
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx, cy + 1);
  ctx.lineTo(cx, cy + 27);
  ctx.stroke();
  ctx.strokeStyle = "#ad3326";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy + 9);
  ctx.lineTo(cx + 20, cy + 3);
  ctx.stroke();
  ctx.restore();
}

function renderMap() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < MAP_SIZE; y += 1) {
    for (let x = 0; x < MAP_SIZE; x += 1) drawTile(x, y, terrain[y][x]);
  }
  Object.entries(points).forEach(([key, point]) => {
    const [x, y] = key.split(",").map(Number);
    drawPoint(x, y, point);
  });
  drawPlayer();
}

function isBlocked(x, y) {
  if (x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE) return true;
  return terrain[y][x] === "m" || terrain[y][x] === "w";
}

function move(dx, dy) {
  if (state.battle) return;
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;
  if (isBlocked(nx, ny)) {
    el.storyText.textContent = "山势与溪涧挡住去路，只能另寻石径。";
    return;
  }
  state.player.x = nx;
  state.player.y = ny;
  updateUI();
}

function act() {
  const point = getPoint();
  if (!point || state.battle) {
    el.storyText.textContent = "此处只有风声掠过草木。";
    return;
  }

  if (point.type === "gate") {
    state.flags.visitedGate = true;
    setStory("intro");
    addJournal("intro", "重返鸣玉山。");
  }

  if (point.type === "bamboo") {
    state.flags.foundBambooScar = true;
    setStory("bambooScar");
    addJournal("bambooScar", "发现三道剑痕。");
  }

  if (point.type === "tea") {
    state.flags.heardTeaRumor = true;
    state.player.hp = state.player.maxHp;
    state.player.mp = state.player.maxMp;
    setStory("teaRumor");
    addJournal("teaRumor", "在茶亭恢复并听得旧闻。");
  }

  if (point.type === "stele") {
    state.flags.readStele = true;
    state.player.insight = 2;
    state.player.attack = 22;
    setStory("steleCipher");
    addJournal("steleCipher", "读懂碑阴暗语。");
  }

  if (point.type === "tomb") {
    if (!state.flags.foundBambooScar || !state.flags.readStele) {
      setStory("tombWarning");
      addJournal("tombWarning", "剑冢尚未认可你的来意。");
    } else if (!state.flags.wonTrial) {
      setStory("tombWarning");
      addJournal("tombWarning", "守碑人现身。");
      startBattle();
    } else {
      setStory("victory");
    }
  }

  updateUI();
}

function startBattle() {
  state.battle = {
    name: "守碑人",
    hp: 90,
    maxHp: 90,
    attack: 16,
    defense: 6,
    guarding: false
  };
  el.enemyName.textContent = state.battle.name;
  el.battleEnemyLabel.textContent = state.battle.name;
  el.battleLog.textContent = "守碑人横剑于前：能听见雨声，再入此冢。";
  el.battleModal.classList.remove("hidden");
  updateBattleUI();
}

function playerAttack(kind) {
  if (!state.battle) return;
  let log = "";
  let damage = 0;

  if (kind === "strike") {
    damage = Math.max(8, state.player.attack - state.battle.defense + randomInt(0, 6));
    log = `你使出破风一剑，木剑震鸣，造成 ${damage} 点伤害。`;
  }

  if (kind === "skill") {
    if (state.player.mp < 18) {
      el.battleLog.textContent = "内力不足，听雨式未能成形。";
      return;
    }
    state.player.mp -= 18;
    damage = Math.max(16, state.player.attack + state.player.insight * 8 - state.battle.defense + randomInt(2, 10));
    log = `你闭息听雨，剑势后发先至，造成 ${damage} 点伤害。`;
  }

  if (kind === "guard") {
    state.battle.guarding = true;
    state.player.mp = Math.min(state.player.maxMp, state.player.mp + 10);
    log = "你沉肩守心，调匀内息，准备承受下一击。";
  } else {
    state.battle.hp = Math.max(0, state.battle.hp - damage);
  }

  if (state.battle.hp <= 0) {
    winBattle(log);
    return;
  }

  enemyTurn(log);
}

function enemyTurn(prefix) {
  const guardReduction = state.battle.guarding ? 9 : 0;
  const damage = Math.max(4, state.battle.attack - state.player.defense - guardReduction + randomInt(0, 7));
  state.player.hp = Math.max(0, state.player.hp - damage);
  state.battle.guarding = false;
  el.battleLog.textContent = `${prefix} 守碑人还剑一点，你受 ${damage} 点伤害。`;

  if (state.player.hp <= 0) {
    loseBattle();
    return;
  }

  updateBattleUI();
  updateUI();
}

function winBattle(prefix) {
  state.flags.wonTrial = true;
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + 25);
  state.player.mp = state.player.maxMp;
  state.battle = null;
  el.battleLog.textContent = `${prefix} 守碑人收剑退开。`;
  el.battleModal.classList.add("hidden");
  setStory("victory");
  addJournal("victory", "取得听雨诀。");
  updateUI();
}

function loseBattle() {
  state.battle = null;
  state.player.x = 3;
  state.player.y = 3;
  state.player.hp = 72;
  state.player.mp = 35;
  el.battleModal.classList.add("hidden");
  setStory("defeat");
  addJournal("defeat", "试炼失败，回到山门。");
  updateUI();
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function updateBattleUI() {
  if (!state.battle) return;
  el.battlePlayerHp.max = state.player.maxHp;
  el.battlePlayerHp.value = state.player.hp;
  el.battleEnemyHp.max = state.battle.maxHp;
  el.battleEnemyHp.value = state.battle.hp;
}

function updateUI() {
  renderMap();
  const point = getPoint();
  el.locationName.textContent = point ? point.name : "山径";
  el.actButton.textContent = point ? point.action : "查看";
  el.questChip.textContent = currentQuest();
  el.levelText.textContent = state.flags.wonTrial ? "听雨" : state.flags.readStele ? "二境" : "一境";
  el.hpMeter.max = state.player.maxHp;
  el.hpMeter.value = state.player.hp;
  el.mpMeter.max = state.player.maxMp;
  el.mpMeter.value = state.player.mp;
  el.hpText.textContent = `${state.player.hp} / ${state.player.maxHp}`;
  el.mpText.textContent = `${state.player.mp} / ${state.player.maxMp}`;
  el.attackText.textContent = state.player.attack;
  el.defenseText.textContent = state.player.defense;
  el.insightText.textContent = state.player.insight;
  el.clueText.textContent = clueCount();

  el.journalList.innerHTML = state.journal
    .map((entry) => `<li>${entry.note}<small>${entry.location} · ${entry.loreId} · 第 ${entry.turn} 记</small></li>`)
    .join("");

  el.debugText.textContent = JSON.stringify(
    {
      position: { x: state.player.x, y: state.player.y },
      location: point ? point.name : "山径",
      flags: state.flags,
      clues: clueCount(),
      battle: state.battle ? state.battle.name : null
    },
    null,
    2
  );
}

function resetGame() {
  state.turn = 1;
  Object.assign(state.player, {
    x: 3,
    y: 3,
    hp: 100,
    maxHp: 100,
    mp: 60,
    maxMp: 60,
    attack: 18,
    defense: 7,
    insight: 1
  });
  Object.assign(state.flags, {
    visitedGate: false,
    foundBambooScar: false,
    heardTeaRumor: false,
    readStele: false,
    wonTrial: false
  });
  state.journal = [];
  state.battle = null;
  el.battleModal.classList.add("hidden");
  setStory("intro");
  addJournal("intro", "山门初醒。");
  updateUI();
}

document.querySelectorAll("[data-move]").forEach((button) => {
  button.addEventListener("click", () => {
    const direction = button.dataset.move;
    const deltas = {
      up: [0, -1],
      down: [0, 1],
      left: [-1, 0],
      right: [1, 0]
    };
    move(...deltas[direction]);
  });
});

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  const moves = {
    arrowup: [0, -1],
    w: [0, -1],
    arrowdown: [0, 1],
    s: [0, 1],
    arrowleft: [-1, 0],
    a: [-1, 0],
    arrowright: [1, 0],
    d: [1, 0]
  };
  if (moves[key]) {
    event.preventDefault();
    move(...moves[key]);
  }
  if (key === "enter") act();
});

el.actButton.addEventListener("click", act);
el.resetButton.addEventListener("click", resetGame);
el.strikeButton.addEventListener("click", () => playerAttack("strike"));
el.skillButton.addEventListener("click", () => playerAttack("skill"));
el.guardButton.addEventListener("click", () => playerAttack("guard"));

resetGame();
