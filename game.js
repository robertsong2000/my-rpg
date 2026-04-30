const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const gameData = window.GAME_DATA;
const TILE = gameData.tileSize;
const MAP_SIZE = gameData.mapSize;
const STEP = TILE / 3;
const terrain = gameData.terrain;
const points = gameData.points;
const loreChunks = gameData.loreChunks;
const events = gameData.events;
const sideActions = gameData.sideActions;
const enemies = gameData.enemies;
const STORAGE_KEY = "mingyu-mountain-save-v2";
let rewardTimer = null;
const animation = {
  frame: 0,
  lastMoveAt: 0,
  facing: "down",
  strikeAt: 0
};

const sprites = {
  hero: new Image(),
  map: new Image(),
  teaElder: new Image()
};
window.sprites = sprites;
sprites.hero.src = "assets/sprites/hero_walk/sheet-transparent.png";
sprites.hero.loaded = false;
sprites.hero.addEventListener("load", () => {
  sprites.hero.loaded = true;
});
sprites.map.src = "assets/maps/mingyu-mountain.png";
sprites.map.loaded = false;
sprites.map.addEventListener("load", () => {
  sprites.map.loaded = true;
});
sprites.teaElder.src = "assets/sprites/tea_elder/sheet-transparent.png";
sprites.teaElder.loaded = false;
sprites.teaElder.addEventListener("load", () => {
  sprites.teaElder.loaded = true;
});

const state = {
  turn: 1,
  player: {
    x: 3,
    y: 3,
    offsetX: 0,
    offsetY: 0,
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
    wonTrial: false,
    practicedBamboo: false,
    tracedStele: false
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
  locationCard: document.getElementById("locationCard"),
  actButton: document.getElementById("actButton"),
  locationActions: document.getElementById("locationActions"),
  storyText: document.getElementById("storyText"),
  journalList: document.getElementById("journalList"),
  journalPanel: document.querySelector(".journal-panel"),
  dialogueToggle: document.getElementById("dialogueToggle"),
  rewardToast: document.getElementById("rewardToast"),
  debugText: document.getElementById("debugText"),
  saveStatus: document.getElementById("saveStatus"),
  resetButton: document.getElementById("resetButton"),
  battleModal: document.getElementById("battleModal"),
  enemyName: document.getElementById("enemyName"),
  battlePlayerHp: document.getElementById("battlePlayerHp"),
  battleEnemyHp: document.getElementById("battleEnemyHp"),
  battleEnemyLabel: document.getElementById("battleEnemyLabel"),
  battleLog: document.getElementById("battleLog"),
  enemyIntent: document.getElementById("enemyIntent"),
  battleStage: document.querySelector(".battle-stage"),
  techniqueName: document.getElementById("techniqueName"),
  techniqueDetail: document.getElementById("techniqueDetail"),
  enemyDamage: document.getElementById("enemyDamage"),
  heroDamage: document.getElementById("heroDamage"),
  strikeButton: document.getElementById("strikeButton"),
  skillButton: document.getElementById("skillButton"),
  guardButton: document.getElementById("guardButton")
};

const battleMoves = {
  strike: {
    name: "破风一剑",
    detail: "以快剑压进，专破回息空门。"
  },
  skill: {
    name: "听雨式",
    detail: "以内力听势，雨线成剑，后发先至。"
  },
  guard: {
    name: "守心归息",
    detail: "沉肩敛息，以守势化去重剑。"
  },
  enemyHeavy: {
    name: "守碑人·沉碑势",
    detail: "木剑压身，势重如碑。"
  },
  enemyRecover: {
    name: "守碑人·回息",
    detail: "收剑入静，气机回转。"
  },
  victory: {
    name: "听雨诀",
    detail: "雨落万物，各成其声。"
  }
};

function getPoint() {
  const world = getPlayerWorldPosition();
  return (
    Object.entries(points).find(([key]) => {
      const [x, y] = key.split(",").map(Number);
      const px = x * TILE + TILE / 2;
      const py = y * TILE + TILE / 2;
      return Math.abs(world.x - px) <= STEP && Math.abs(world.y - py) <= STEP;
    })?.[1] || null
  );
}

function getPlayerWorldPosition() {
  return {
    x: state.player.x * TILE + TILE / 2 + (state.player.offsetX || 0),
    y: state.player.y * TILE + TILE / 2 + (state.player.offsetY || 0)
  };
}

function worldToTile(x, y) {
  return {
    x: Math.floor(x / TILE),
    y: Math.floor(y / TILE)
  };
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

function currentTargetType() {
  if (state.flags.wonTrial) return "gate";
  if (!state.flags.foundBambooScar) return "bamboo";
  if (!state.flags.heardTeaRumor) return "tea";
  if (!state.flags.readStele) return "stele";
  return "tomb";
}

function requirementsMet(requirements = []) {
  return requirements.every((flag) => state.flags[flag]);
}

function applyEventEffects(event) {
  if (event.repeatableEffect === "restore") {
    state.player.hp = state.player.maxHp;
    state.player.mp = state.player.maxMp;
  }

  if (event.effects) Object.assign(state.player, event.effects);
}

function applySideEffects(effects = {}) {
  Object.entries(effects).forEach(([key, value]) => {
    if (!(key in state.player)) return;
    state.player[key] += value;
  });
  state.player.hp = Math.min(state.player.maxHp, Math.max(0, state.player.hp));
  state.player.mp = Math.min(state.player.maxMp, Math.max(0, state.player.mp));
}

function rewardTextFor(event) {
  if (!event.flag) return "";
  if (event.flag === "foundBambooScar") return "获得线索：竹痕";
  if (event.flag === "heardTeaRumor") return "获得线索：茶亭旧闻";
  if (event.flag === "readStele") return "悟得碑意：听雨不争";
  if (event.flag === "wonTrial") return "获得心法：听雨诀";
  return "札记已更新";
}

function showReward(text) {
  if (!text) return;
  clearTimeout(rewardTimer);
  el.rewardToast.textContent = text;
  el.rewardToast.classList.remove("hidden");
  el.rewardToast.classList.add("show");
  rewardTimer = setTimeout(() => {
    el.rewardToast.classList.remove("show");
    el.rewardToast.classList.add("hidden");
  }, 1800);
}

function getSavePayload() {
  return {
    version: 2,
    savedAt: Date.now(),
    turn: state.turn,
    player: { ...state.player },
    flags: { ...state.flags },
    journal: state.journal.slice(0, 40)
  };
}

function saveGame() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(getSavePayload()));
    return true;
  } catch (error) {
    return false;
  }
}

function loadSavedGame() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw);
    if (saved.version !== 2 || !saved.player || !saved.flags) return false;
    state.turn = saved.turn || 1;
    Object.assign(state.player, saved.player);
    state.player.offsetX = state.player.offsetX || 0;
    state.player.offsetY = state.player.offsetY || 0;
    Object.assign(state.flags, saved.flags);
    state.journal = Array.isArray(saved.journal) ? saved.journal : [];
    state.battle = null;
    return true;
  } catch (error) {
    return false;
  }
}

function clearSave() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    // Ignore storage failures so the game still resets in private contexts.
  }
}

function drawTile(x, y, type, time) {
  const px = x * TILE;
  const py = y * TILE;
  const colors = {
    p: "#d9c991",
    b: "#93b184",
    f: "#4e775a",
    m: "#7f8778",
    w: "#92b9b4",
    g: "#b99f63",
    t: "#bd9652",
    r: "#a57863",
    s: "#878579"
  };

  ctx.fillStyle = colors[type] || "#d8c99b";
  ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.fillRect(px + 8, py + 8, TILE - 16, TILE - 16);
  ctx.strokeStyle = "rgba(35, 42, 38, 0.18)";
  ctx.strokeRect(px + 0.5, py + 0.5, TILE, TILE);

  if (type === "b" || type === "f") drawBamboo(px, py, type === "f" ? 5 : 3, time);
  if (type === "m") drawMountain(px, py);
  if (type === "w") drawWater(px, py, time);
}

function drawBamboo(px, py, count, time) {
  ctx.strokeStyle = "rgba(21, 75, 53, 0.62)";
  ctx.lineWidth = 3;
  for (let i = 0; i < count; i += 1) {
    const x = px + 18 + i * 15;
    const sway = Math.sin(time / 520 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(x, py + 74);
    ctx.lineTo(x + 7 + sway, py + 18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 4, py + 44);
    ctx.lineTo(x + 22 + sway, py + 36);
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

function drawWater(px, py, time) {
  ctx.strokeStyle = "rgba(45, 91, 98, 0.55)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    const wave = Math.sin(time / 360 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(px + 12, py + 24 + i * 16 + wave);
    ctx.quadraticCurveTo(px + 34, py + 13 + i * 16 - wave, px + 55, py + 24 + i * 16 + wave);
    ctx.quadraticCurveTo(px + 70, py + 32 + i * 16 - wave, px + 86, py + 22 + i * 16 + wave);
    ctx.stroke();
  }
}

function drawPoint(x, y, point, time) {
  const cx = x * TILE + TILE / 2;
  const cy = y * TILE + TILE / 2;
  const pulse = 1 + Math.sin(time / 420 + x + y) * 0.08;
  const isTarget = point.type === currentTargetType();
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = isTarget ? "rgba(181, 58, 44, 0.34)" : "#fff4cf";
  ctx.beginPath();
  ctx.arc(cx, cy, (isTarget ? 42 : 34) * pulse, 0, Math.PI * 2);
  ctx.fill();
  if (isTarget) {
    ctx.strokeStyle = "rgba(181, 58, 44, 0.76)";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.arc(cx, cy, 45 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.globalAlpha = 1;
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

function drawProceduralPlayer(time) {
  const { x: cx, y: cy } = getPlayerWorldPosition();
  const moving = time - animation.lastMoveAt < 260;
  const step = moving ? Math.sin(time / 58) : Math.sin(time / 420);
  const bob = moving ? Math.abs(step) * -5 : Math.sin(time / 480) * -2;
  const coatSwing = moving ? step * 6 : Math.sin(time / 560) * 2;
  const facingAngle = {
    down: 0,
    up: Math.PI,
    left: Math.PI / 2,
    right: -Math.PI / 2
  }[animation.facing];

  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
  ctx.beginPath();
  ctx.ellipse(0, 32, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(facingAngle);
  ctx.fillStyle = "#17231f";
  ctx.beginPath();
  ctx.arc(0, -16, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1f3f36";
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.lineTo(20 + coatSwing, 28);
  ctx.lineTo(-20 + coatSwing, 28);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#17231f";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-7, 18);
  ctx.lineTo(-13 + step * 5, 36);
  ctx.moveTo(7, 18);
  ctx.lineTo(13 - step * 5, 36);
  ctx.stroke();

  ctx.strokeStyle = "#ad3326";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-23, 3);
  ctx.lineTo(24, -2);
  ctx.stroke();
  ctx.restore();
}

function drawPlayer(time) {
  const { x: cx, y: cy } = getPlayerWorldPosition();
  const moving = time - animation.lastMoveAt < 280;
  const framePhase = moving ? Math.floor(time / 120) % 4 : 0;
  const row = { down: 0, left: 1, right: 2, up: 3 }[animation.facing];

  if (!sprites.hero.loaded || !sprites.hero.naturalWidth) {
    drawProceduralPlayer(time);
    return;
  }

  const sourceW = sprites.hero.naturalWidth / 4;
  const sourceH = sprites.hero.naturalHeight / 4;
  const drawH = 58 + Math.sin(time / 480) * 2;
  const drawW = drawH * (sourceW / sourceH);
  const bob = moving ? Math.abs(Math.sin(time / 58)) * -5 : Math.sin(time / 480) * -2;

  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 32, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    sprites.hero,
    framePhase * sourceW,
    row * sourceH,
    sourceW,
    sourceH,
    cx - drawW / 2,
    cy - drawH / 2 + bob,
    drawW,
    drawH
  );
  ctx.restore();
}

function drawTeaElder(time) {
  const cx = 4 * TILE + TILE / 2 - 66;
  const cy = 5 * TILE + TILE / 2 + 4;
  const frame = Math.floor(time / 420) % 4;
  const col = frame % 2;
  const row = Math.floor(frame / 2);

  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 28, 24, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!sprites.teaElder.loaded || !sprites.teaElder.naturalWidth) {
    ctx.fillStyle = "rgba(244, 234, 210, 0.92)";
    ctx.strokeStyle = "#143e34";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy - 10, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#5e6558";
    ctx.fillRect(cx - 14, cy + 2, 28, 28);
    ctx.restore();
    return;
  }

  const sourceW = sprites.teaElder.naturalWidth / 2;
  const sourceH = sprites.teaElder.naturalHeight / 2;
  const drawH = 68 + Math.sin(time / 520) * 1.5;
  const drawW = drawH * (sourceW / sourceH);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(
    sprites.teaElder,
    col * sourceW,
    row * sourceH,
    sourceW,
    sourceH,
    cx - drawW / 2,
    cy - drawH + 30,
    drawW,
    drawH
  );
  ctx.restore();
}

function drawAtmosphere(time) {
  ctx.save();
  for (let i = 0; i < 12; i += 1) {
    const y = ((time / 42 + i * 67) % (canvas.height + 80)) - 40;
    const x = (i * 83 + Math.sin(time / 900 + i) * 28) % canvas.width;
    ctx.strokeStyle = "rgba(255, 250, 232, 0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 18, y + 38);
    ctx.stroke();
  }
  ctx.restore();
}

function renderMap(time = performance.now()) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (sprites.map.loaded && sprites.map.naturalWidth) {
    ctx.drawImage(sprites.map, 0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(17, 35, 31, 0.08)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    for (let y = 0; y < MAP_SIZE; y += 1) {
      for (let x = 0; x < MAP_SIZE; x += 1) drawTile(x, y, terrain[y][x], time);
    }
  }
  Object.entries(points).forEach(([key, point]) => {
    const [x, y] = key.split(",").map(Number);
    drawPoint(x, y, point, time);
  });
  drawTeaElder(time);
  drawAtmosphere(time);
  drawPlayer(time);
}

function isBlocked(x, y) {
  if (x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE) return true;
  return terrain[y][x] === "m" || terrain[y][x] === "w";
}

function move(dx, dy) {
  if (state.battle) return;
  const current = getPlayerWorldPosition();
  const nextWorld = {
    x: current.x + dx * STEP,
    y: current.y + dy * STEP
  };
  const nextTile = worldToTile(nextWorld.x, nextWorld.y);
  if (dx > 0) animation.facing = "right";
  if (dx < 0) animation.facing = "left";
  if (dy > 0) animation.facing = "down";
  if (dy < 0) animation.facing = "up";
  if (isBlocked(nextTile.x, nextTile.y)) {
    el.storyText.textContent = "山势与溪涧挡住去路，只能另寻石径。";
    return;
  }
  state.player.x = nextTile.x;
  state.player.y = nextTile.y;
  state.player.offsetX = nextWorld.x - (nextTile.x * TILE + TILE / 2);
  state.player.offsetY = nextWorld.y - (nextTile.y * TILE + TILE / 2);
  animation.lastMoveAt = performance.now();
  updateUI();
}

function performSideAction(point, actionId) {
  const action = sideActions[point.type] && sideActions[point.type][actionId];
  if (!action) {
    el.storyText.textContent = "你略作停留，风声从山道尽头掠过。";
    updateUI();
    return;
  }

  if (!requirementsMet(action.requires)) {
    el.storyText.textContent = "时机未到，此处的玄机还隔着一层雾。";
    updateUI();
    return;
  }

  const alreadyDone = action.onceFlag && state.flags[action.onceFlag];
  setStory(action.loreId);

  if (!alreadyDone) {
    applySideEffects(action.effects);
    if (action.onceFlag) state.flags[action.onceFlag] = true;
    showReward(action.toast);
  } else if (action.toast) {
    showReward("此处修行已记在心里");
  }

  updateUI();
}

function act(actionId = "main") {
  const point = getPoint();
  if (!point || state.battle) {
    el.storyText.textContent = "此处只有风声掠过草木。";
    return;
  }

  if (actionId !== "main") {
    performSideAction(point, actionId);
    return;
  }

  const event = events[point.type];
  if (!event) {
    el.storyText.textContent = "此处只有风声掠过草木。";
    updateUI();
    return;
  }

  if (!requirementsMet(event.requires)) {
    setStory(event.blockedLoreId);
    updateUI();
    return;
  }

  if (event.startsBattle && !state.flags[event.flag]) {
    setStory(event.loreId);
    addJournal(event.loreId, event.note);
    showReward("试炼开启");
    startBattle();
    updateUI();
    return;
  }

  const alreadyDone = Boolean(event.flag && state.flags[event.flag]);
  applyEventEffects(event);
  setStory(alreadyDone ? event.repeatLoreId : event.loreId);

  if (!alreadyDone && event.flag) {
    state.flags[event.flag] = true;
    addJournal(event.loreId, event.note);
    showReward(rewardTextFor(event));
  }

  updateUI();
}

function startBattle() {
  const guardian = enemies.guardian;
  state.battle = {
    name: guardian.name,
    hp: guardian.hp,
    maxHp: guardian.hp,
    attack: guardian.attack,
    defense: guardian.defense,
    intentIndex: 0,
    guarding: false,
    animating: false
  };
  el.enemyName.textContent = state.battle.name;
  el.battleEnemyLabel.textContent = state.battle.name;
  el.battleLog.textContent = "守碑人横剑于前：能听见雨声，再入此冢。";
  showBattleTechnique("守碑人现身", "辨清敌意，再决定出招。");
  resetBattleEffects();
  el.battleModal.classList.remove("hidden");
  updateBattleUI();
}

function currentEnemyIntent() {
  const intent = enemies.guardian.intents[state.battle.intentIndex % enemies.guardian.intents.length];
  return intent || enemies.guardian.intents[0];
}

function advanceEnemyIntent() {
  state.battle.intentIndex = (state.battle.intentIndex + 1) % enemies.guardian.intents.length;
}

function setBattleButtonsDisabled(disabled) {
  [el.strikeButton, el.skillButton, el.guardButton].forEach((button) => {
    button.disabled = disabled;
  });
}

function showBattleTechnique(name, detail) {
  el.techniqueName.textContent = name;
  el.techniqueDetail.textContent = detail;
}

function resetBattleEffects() {
  el.battleStage.classList.remove(
    "action-strike",
    "action-skill",
    "action-guard",
    "enemy-heavy",
    "enemy-recover",
    "show-enemy-damage",
    "show-hero-damage"
  );
  el.enemyDamage.textContent = "";
  el.heroDamage.textContent = "";
}

function playBattleEffect({ kind, enemyDamage = 0, heroDamage = 0, intentId = "" }) {
  resetBattleEffects();
  // Force a layout pass so repeated uses of the same move replay the CSS animation.
  void el.battleStage.offsetWidth;

  const classes = [];
  if (kind === "strike") classes.push("action-strike");
  if (kind === "skill") classes.push("action-skill");
  if (kind === "guard") classes.push("action-guard");
  if (intentId === "heavy") classes.push("enemy-heavy");
  if (intentId === "recover") classes.push("enemy-recover");
  if (enemyDamage > 0) {
    el.enemyDamage.textContent = `-${enemyDamage}`;
    classes.push("show-enemy-damage");
  }
  if (heroDamage > 0) {
    el.heroDamage.textContent = `-${heroDamage}`;
    classes.push("show-hero-damage");
  }
  if (classes.length) el.battleStage.classList.add(...classes);
}

function playerAttack(kind) {
  if (!state.battle || state.battle.animating) return;
  let log = "";
  let damage = 0;
  let moveDetail = "";
  animation.strikeAt = performance.now();
  const intent = currentEnemyIntent();

  if (kind === "strike") {
    damage = Math.max(8, state.player.attack - state.battle.defense + randomInt(0, 6));
    if (intent.id === "recover") damage += 6;
    moveDetail = intent.id === "recover" ? "趁守碑人回息，一剑切入空门。" : battleMoves.strike.detail;
    log = `你使出「破风一剑」，剑光横过残碑，造成 ${damage} 点伤害。`;
  }

  if (kind === "skill") {
    if (state.player.mp < 18) {
      el.battleLog.textContent = "内力不足，听雨式未能成形。";
      showBattleTechnique("听雨式未成", "丹田内息不足，剑势散在雨声里。");
      playBattleEffect({ kind: "guard" });
      return;
    }
    state.player.mp -= 18;
    damage = Math.max(16, state.player.attack + state.player.insight * 8 - state.battle.defense + randomInt(2, 10));
    if (intent.id === "heavy") damage += state.player.insight * 3;
    moveDetail = intent.id === "heavy" ? "你听出重剑落点，以雨线截断蓄势。" : battleMoves.skill.detail;
    log = `你运起「听雨式」，雨线如剑，造成 ${damage} 点伤害。`;
  }

  if (kind === "guard") {
    state.battle.guarding = true;
    state.player.mp = Math.min(state.player.maxMp, state.player.mp + 10);
    moveDetail = battleMoves.guard.detail;
    log = "你使出「守心归息」，调匀内息，准备承受下一击。";
  } else {
    state.battle.hp = Math.max(0, state.battle.hp - damage);
  }

  showBattleTechnique(battleMoves[kind].name, moveDetail || battleMoves[kind].detail);
  playBattleEffect({ kind, enemyDamage: damage, intentId: intent.id });
  el.battleLog.textContent = log;

  if (state.battle.hp <= 0) {
    winBattle(log);
    return;
  }

  state.battle.animating = true;
  setBattleButtonsDisabled(true);
  updateBattleUI();
  updateUI();
  setTimeout(() => enemyTurn(log), 520);
}

function enemyTurn(prefix) {
  if (!state.battle) return;
  const intent = currentEnemyIntent();
  const healed = intent.heal && !state.battle.guarding ? intent.heal : 0;
  if (healed) {
    state.battle.hp = Math.min(state.battle.maxHp, state.battle.hp + intent.heal);
  }
  const guardReduction = state.battle.guarding ? (intent.id === "heavy" ? 18 : 10) : 0;
  const damage = Math.max(3, state.battle.attack + intent.damageBonus - state.player.defense - guardReduction + randomInt(0, 7));
  state.player.hp = Math.max(0, state.player.hp - damage);
  const counter = state.battle.guarding && intent.id === "heavy" ? 12 : 0;
  if (counter) state.battle.hp = Math.max(0, state.battle.hp - counter);
  state.battle.guarding = false;
  const enemyMove = intent.id === "heavy" ? battleMoves.enemyHeavy : intent.id === "recover" ? battleMoves.enemyRecover : null;
  if (enemyMove) showBattleTechnique(enemyMove.name, enemyMove.detail);
  playBattleEffect({ kind: counter ? "guard" : "", enemyDamage: counter, heroDamage: damage, intentId: intent.id });
  el.battleLog.textContent = `${prefix} ${intent.text} 你受 ${damage} 点伤害${counter ? `，守心反震 ${counter} 点` : ""}${healed ? `，守碑人回息 ${healed} 点` : ""}。`;

  if (state.player.hp <= 0) {
    loseBattle();
    return;
  }

  if (state.battle.hp <= 0) {
    winBattle(el.battleLog.textContent);
    return;
  }

  advanceEnemyIntent();
  state.battle.animating = false;
  setBattleButtonsDisabled(false);
  updateBattleUI();
  updateUI();
}

function winBattle(prefix) {
  const battleLog = `${prefix} 守碑人收剑退开。`;
  state.flags.wonTrial = true;
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + 25);
  state.player.mp = state.player.maxMp;
  state.battle.animating = true;
  setBattleButtonsDisabled(true);
  showBattleTechnique(battleMoves.victory.name, battleMoves.victory.detail);
  el.battleLog.textContent = battleLog;
  setTimeout(() => {
    state.battle = null;
    setBattleButtonsDisabled(false);
    el.battleModal.classList.add("hidden");
    setStory("victory");
    addJournal("victory", "取得听雨诀。");
    showReward("获得心法：听雨诀");
    updateUI();
  }, 720);
}

function loseBattle() {
  if (state.battle) {
    state.battle.animating = true;
    setBattleButtonsDisabled(true);
    showBattleTechnique("试炼失手", "木剑点中心口，雨声骤远。");
  }
  state.player.x = 3;
  state.player.y = 3;
  state.player.offsetX = 0;
  state.player.offsetY = 0;
  state.player.hp = 72;
  state.player.mp = 35;
  setTimeout(() => {
    state.battle = null;
    setBattleButtonsDisabled(false);
    el.battleModal.classList.add("hidden");
    setStory("defeat");
    addJournal("defeat", "试炼失败，回到山门。");
    updateUI();
  }, 720);
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function updateBattleUI() {
  if (!state.battle) return;
  const intent = currentEnemyIntent();
  el.battlePlayerHp.max = state.player.maxHp;
  el.battlePlayerHp.value = state.player.hp;
  el.battleEnemyHp.max = state.battle.maxHp;
  el.battleEnemyHp.value = state.battle.hp;
  el.enemyIntent.textContent = `敌意：${intent.label}。${intent.text}`;
}

function renderLocationActions(point) {
  if (!point) {
    el.locationCard.classList.add("hidden");
    el.locationActions.innerHTML = "";
    return;
  }

  el.locationCard.classList.remove("hidden");
  const choices = point.choices || [{ id: "main", label: point.action }];
  el.locationActions.innerHTML = choices
    .map((choice, index) => `<button data-action="${choice.id}" class="${index === 0 ? "primary-action" : ""}">${choice.label}</button>`)
    .join("");
}

function positionLocationCard(point) {
  if (!point || el.locationCard.classList.contains("hidden")) return;
  const entry = Object.entries(points).find(([, item]) => item === point);
  if (!entry) return;
  const [tileX, tileY] = entry[0].split(",").map(Number);
  const canvasRect = canvas.getBoundingClientRect();
  const scaleX = canvasRect.width / canvas.width;
  const scaleY = canvasRect.height / canvas.height;
  const anchorX = canvasRect.left + (tileX + 0.5) * TILE * scaleX;
  const anchorY = canvasRect.top + (tileY + 0.5) * TILE * scaleY;
  const cardWidth = el.locationCard.offsetWidth || 280;
  const cardHeight = el.locationCard.offsetHeight || 60;
  const safeX = Math.min(window.innerWidth - cardWidth / 2 - 10, Math.max(cardWidth / 2 + 10, anchorX));
  const safeY = Math.min(window.innerHeight - 130, Math.max(cardHeight + 24, anchorY));

  el.locationCard.style.left = `${safeX}px`;
  el.locationCard.style.top = `${safeY}px`;
}

function updateUI() {
  renderMap();
  const point = getPoint();
  el.locationName.textContent = point ? point.name : "山径";
  renderLocationActions(point);
  positionLocationCard(point);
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
  el.saveStatus.textContent = state.battle ? "战斗中暂停存档" : `已存档 · 第 ${Math.max(1, state.turn - 1)} 记`;

  el.journalList.innerHTML = state.journal
    .map((entry) => `<li>${entry.note}<small>${entry.location} · ${entry.loreId} · 第 ${entry.turn} 记</small></li>`)
    .join("");

  el.debugText.textContent = JSON.stringify(
    {
      position: { x: state.player.x, y: state.player.y },
      offset: { x: state.player.offsetX || 0, y: state.player.offsetY || 0 },
      location: point ? point.name : "山径",
      flags: state.flags,
      clues: clueCount(),
      target: currentTargetType(),
      battle: state.battle ? { name: state.battle.name, intent: currentEnemyIntent().id } : null
    },
    null,
    2
  );

  if (!state.battle) saveGame();
}

function resetGame() {
  clearSave();
  state.turn = 1;
  Object.assign(state.player, {
    x: 3,
    y: 3,
    offsetX: 0,
    offsetY: 0,
    hp: 100,
    maxHp: 100,
    mp: 60,
    maxMp: 60,
    attack: 18,
    defense: 7,
    insight: 1
  });
  Object.assign(state.flags, {
    visitedGate: true,
    foundBambooScar: false,
    heardTeaRumor: false,
    readStele: false,
    wonTrial: false,
    practicedBamboo: false,
    tracedStele: false
  });
  state.journal = [];
  state.battle = null;
  el.battleModal.classList.add("hidden");
  setStory("intro");
  addJournal("intro", "山门初醒。");
  updateUI();
}

function initGame() {
  if (loadSavedGame()) {
    const lastEntry = state.journal[0];
    el.battleModal.classList.add("hidden");
    el.storyText.textContent = lastEntry ? lastEntry.text : loreChunks.intro.text;
    updateUI();
    return;
  }

  resetGame();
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

el.locationActions.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  act(button.dataset.action);
});
el.dialogueToggle.addEventListener("click", () => {
  el.journalPanel.classList.toggle("expanded");
  el.dialogueToggle.textContent = el.journalPanel.classList.contains("expanded") ? "收" : "记";
  el.dialogueToggle.setAttribute("aria-label", el.journalPanel.classList.contains("expanded") ? "收起江湖札记" : "展开江湖札记");
});
el.resetButton.addEventListener("click", resetGame);
el.strikeButton.addEventListener("click", () => playerAttack("strike"));
el.skillButton.addEventListener("click", () => playerAttack("skill"));
el.guardButton.addEventListener("click", () => playerAttack("guard"));

initGame();

function animationLoop(time) {
  animation.frame = time;
  renderMap(time);
  requestAnimationFrame(animationLoop);
}

requestAnimationFrame(animationLoop);
