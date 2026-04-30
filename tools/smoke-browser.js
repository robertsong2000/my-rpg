const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const port = Number(process.env.PORT || 8787);

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".gif": "image/gif"
};

function serveFile(request, response) {
  const url = new URL(request.url, `http://127.0.0.1:${port}`);
  const requested = url.pathname === "/" ? "/index.html" : url.pathname;
  const filePath = path.normalize(path.join(root, requested));

  if (!filePath.startsWith(root)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }

    response.writeHead(200, { "Content-Type": mime[path.extname(filePath)] || "application/octet-stream" });
    response.end(data);
  });
}

async function run() {
  const server = http.createServer(serveFile);
  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));

  const browser = await chromium.launch({ headless: true });
  const errors = [];

  try {
    for (const viewport of [
      { name: "desktop", width: 1440, height: 1000 },
      { name: "mobile", width: 390, height: 900 }
    ]) {
      const page = await browser.newPage({ viewport });
      page.on("pageerror", (error) => errors.push(`${viewport.name}: ${error.message}`));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(`${viewport.name}: ${message.text()}`);
      });
      await page.goto(`http://127.0.0.1:${port}/index.html`);
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await page.waitForTimeout(250);

      const layout = await page.evaluate(() => ({
        bodyWidth: document.body.scrollWidth,
        windowWidth: window.innerWidth,
        location: document.getElementById("locationName").textContent,
        saveStatus: document.getElementById("saveStatus").textContent
      }));

      if (layout.bodyWidth > layout.windowWidth) {
        throw new Error(`${viewport.name} has horizontal overflow: ${layout.bodyWidth} > ${layout.windowWidth}`);
      }

      await page.close();
    }

    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`http://127.0.0.1:${port}/index.html`);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForTimeout(250);

    const result = await page.evaluate(() => {
      resetGame();
      function stepTo(x, y) {
        const targetX = x * GAME_DATA.tileSize + GAME_DATA.tileSize / 2;
        const targetY = y * GAME_DATA.tileSize + GAME_DATA.tileSize / 2;
        let guard = 240;
        while (guard > 0) {
          guard -= 1;
          const current = getPlayerWorldPosition();
          if (Math.abs(current.x - targetX) <= 1 && Math.abs(current.y - targetY) <= 1) break;
          if (current.x < targetX) move(1, 0);
          else if (current.x > targetX) move(-1, 0);
          else if (current.y < targetY) move(0, 1);
          else if (current.y > targetY) move(0, -1);
        }
        const current = getPlayerWorldPosition();
        return Math.abs(current.x - targetX) <= 1 && Math.abs(current.y - targetY) <= 1;
      }

      const route = [
        [5, 1],
        [4, 5],
        [1, 5],
        [6, 4]
      ];

      const reached = route.map(([x, y]) => {
        const ok = stepTo(x, y);
        act();
        return ok;
      });

      let turns = 0;
      while (state.battle && turns < 20) {
        const intent = state.battle.intentIndex % GAME_DATA.enemies.guardian.intents.length;
        playerAttack(intent === 1 ? "guard" : "skill");
        if (state.battle && state.player.mp < 18) playerAttack("strike");
        turns += 1;
      }

      const beforeReload = {
        reached,
        won: state.flags.wonTrial,
        quest: currentQuest(),
        journal: state.journal.length,
        saveStatus: document.getElementById("saveStatus").textContent
      };

      return beforeReload;
    });

    await page.reload();
    const persisted = await page.evaluate(() => ({
      won: state.flags.wonTrial,
      quest: currentQuest(),
      journal: state.journal.length
    }));
    await page.close();

    if (errors.length) throw new Error(errors.join("\n"));
    if (result.reached.includes(false)) throw new Error(`route failed: ${JSON.stringify(result.reached)}`);
    if (!result.won || !persisted.won) throw new Error(`main quest did not persist: ${JSON.stringify({ result, persisted })}`);

    console.log(JSON.stringify({ ok: true, result, persisted }, null, 2));
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
