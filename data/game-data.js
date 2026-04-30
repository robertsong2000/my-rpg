window.GAME_DATA = {
  tileSize: 96,
  mapSize: 8,
  terrain: [
    ["m", "m", "b", "b", "p", "p", "m", "m"],
    ["m", "b", "b", "p", "p", "f", "f", "m"],
    ["b", "b", "p", "p", "p", "f", "f", "m"],
    ["w", "p", "p", "g", "p", "p", "f", "m"],
    ["w", "w", "p", "p", "p", "p", "s", "m"],
    ["m", "p", "p", "p", "t", "p", "p", "m"],
    ["m", "b", "p", "r", "p", "p", "p", "m"],
    ["m", "m", "b", "p", "p", "m", "m", "m"]
  ],
  points: {
    "3,3": {
      name: "山门",
      type: "gate",
      action: "叩门",
      choices: [
        { id: "main", label: "叩门" },
        { id: "listen", label: "听雨" },
        { id: "inspect", label: "看匾" }
      ]
    },
    "5,1": {
      name: "竹林",
      type: "bamboo",
      action: "寻痕",
      choices: [
        { id: "main", label: "寻痕" },
        { id: "listen", label: "听竹" },
        { id: "practice", label: "试剑" }
      ]
    },
    "4,5": {
      name: "茶亭",
      type: "tea",
      action: "歇脚",
      choices: [
        { id: "main", label: "歇脚" },
        { id: "ask", label: "与老人交谈" },
        { id: "brew", label: "煎茶" }
      ]
    },
    "1,5": {
      name: "古碑",
      type: "stele",
      action: "观碑",
      choices: [
        { id: "main", label: "观碑" },
        { id: "wipe", label: "拂苔" },
        { id: "trace", label: "摹字" }
      ]
    },
    "6,4": {
      name: "剑冢",
      type: "tomb",
      action: "入冢",
      choices: [
        { id: "main", label: "入冢" },
        { id: "bow", label: "祭剑" },
        { id: "listen", label: "辨风" }
      ]
    }
  },
  loreChunks: {
    intro: {
      source: "山门",
      tags: ["main", "origin"],
      text: "你在鸣玉山门前醒来，旧匾半坠，雨声像有人在远处练剑。师门失传的《听雨诀》或许仍在山中。"
    },
    alreadyGate: {
      source: "山门",
      tags: ["main", "memory"],
      text: "山门旧匾仍在雨里轻晃。你已记起归山来意，该循线索继续入山。"
    },
    bambooScar: {
      source: "竹林",
      tags: ["clue", "sword"],
      text: "竹节上有三道细痕，深浅如雨落檐角。那是归山派内门剑路，指向山腰古碑。"
    },
    alreadyBamboo: {
      source: "竹林",
      tags: ["clue", "memory"],
      text: "竹痕仍在，剑路已明。再看只觉雨意更深。"
    },
    teaRumor: {
      source: "茶亭",
      tags: ["rest", "rumor"],
      text: "茶亭老人说，剑冢只认两样东西：读得懂碑的人，和守得住心的人。你恢复了气血与内力。"
    },
    teaRest: {
      source: "茶亭",
      tags: ["rest"],
      text: "你在茶亭重新调息，茶汤温热，气血与内力都回到圆满。"
    },
    steleBlocked: {
      source: "古碑",
      tags: ["blocked", "rumor"],
      text: "碑阴字迹被苔痕掩住。你想起茶亭或许有人知道旧事，先去问清来历更稳妥。"
    },
    steleCipher: {
      source: "古碑",
      tags: ["clue", "cipher"],
      text: "碑阴刻着四字：听雨不争。你悟到剑招并非求快，而是等对手力尽的一瞬。"
    },
    alreadyStele: {
      source: "古碑",
      tags: ["clue", "memory"],
      text: "碑文已入心。听雨不争四字，比剑招更像一句告诫。"
    },
    tombBlocked: {
      source: "剑冢",
      tags: ["blocked", "trial"],
      text: "剑冢风冷，残碑之后无人现身。竹痕、茶亭旧闻与碑意缺一不可，试炼尚未承认你的来意。"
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
    },
    gateListen: {
      source: "山门",
      tags: ["ambient"],
      text: "雨声落在旧阶上，像有人以剑尖轻叩石面。山中几处气机隐隐相连，竹林方向最清。"
    },
    gateInspect: {
      source: "山门",
      tags: ["ambient"],
      text: "旧匾背面有半枚朱印，印文已残，只剩“归山”二字。你确认这里确是师门旧址。"
    },
    bambooListen: {
      source: "竹林",
      tags: ["ambient"],
      text: "风穿竹叶，细响忽远忽近。你静听片刻，内息随竹影起伏，内力稍稍回转。"
    },
    bambooPractice: {
      source: "竹林",
      tags: ["practice"],
      text: "你以竹枝试剑，三次出手都被风声带偏。剑路虽涩，手腕却更稳了些。"
    },
    teaAsk: {
      source: "茶亭",
      tags: ["rumor"],
      text: "茶亭老人捧着粗瓷茶盏，慢慢看你一眼：山中旧事不在嘴上，在石上、竹上、剑上。你若要入剑冢，先学会听。"
    },
    teaBrew: {
      source: "茶亭",
      tags: ["rest"],
      text: "你慢慢煎开一壶粗茶，茶气入喉，胸口寒意散去几分。"
    },
    steleWipe: {
      source: "古碑",
      tags: ["ambient"],
      text: "你拂去碑上苔痕，更多旧刻露出。字迹并非装饰，而像一套收势的法门。"
    },
    steleTrace: {
      source: "古碑",
      tags: ["practice"],
      text: "你以指摹碑文，笔画转折处藏着停顿。越是急着看懂，越看不清。"
    },
    tombBow: {
      source: "剑冢",
      tags: ["trial"],
      text: "你向剑冢一礼，残剑无声。风势暂缓，像是在等你把心安定下来。"
    },
    tombListen: {
      source: "剑冢",
      tags: ["trial"],
      text: "冢中风声并不杂乱，强弱三息一换。若要交手，守心比抢攻更要紧。"
    }
  },
  events: {
    gate: {
      loreId: "intro",
      repeatLoreId: "alreadyGate",
      note: "重返鸣玉山。",
      flag: "visitedGate"
    },
    bamboo: {
      loreId: "bambooScar",
      repeatLoreId: "alreadyBamboo",
      note: "发现三道剑痕。",
      flag: "foundBambooScar"
    },
    tea: {
      loreId: "teaRumor",
      repeatLoreId: "teaRest",
      note: "在茶亭恢复并听得旧闻。",
      flag: "heardTeaRumor",
      repeatableEffect: "restore"
    },
    stele: {
      loreId: "steleCipher",
      blockedLoreId: "steleBlocked",
      repeatLoreId: "alreadyStele",
      note: "读懂碑阴暗语。",
      flag: "readStele",
      requires: ["heardTeaRumor"],
      effects: { insight: 2, attack: 22 }
    },
    tomb: {
      loreId: "tombWarning",
      blockedLoreId: "tombBlocked",
      repeatLoreId: "victory",
      note: "守碑人现身。",
      flag: "wonTrial",
      requires: ["foundBambooScar", "heardTeaRumor", "readStele"],
      startsBattle: true
    }
  },
  sideActions: {
    gate: {
      listen: { loreId: "gateListen" },
      inspect: { loreId: "gateInspect" }
    },
    bamboo: {
      listen: { loreId: "bambooListen", effects: { mp: 6 }, toast: "内力 +6" },
      practice: { loreId: "bambooPractice", effects: { attack: 1 }, onceFlag: "practicedBamboo", toast: "攻击 +1" }
    },
    tea: {
      ask: { loreId: "teaAsk" },
      brew: { loreId: "teaBrew", effects: { hp: 12, mp: 8 }, toast: "气血 +12 内力 +8" }
    },
    stele: {
      wipe: { loreId: "steleWipe", requires: ["heardTeaRumor"] },
      trace: { loreId: "steleTrace", effects: { insight: 1 }, onceFlag: "tracedStele", toast: "悟性 +1" }
    },
    tomb: {
      bow: { loreId: "tombBow", effects: { hp: 8 }, toast: "气血 +8" },
      listen: { loreId: "tombListen", requires: ["readStele"] }
    }
  },
  enemies: {
    guardian: {
      name: "守碑人",
      hp: 96,
      attack: 16,
      defense: 6,
      intents: [
        { id: "probe", label: "试探", text: "守碑人剑尖微垂，似在试你的步法。", damageBonus: 0 },
        { id: "heavy", label: "蓄势", text: "守碑人沉肩蓄力，下一剑会更重。", damageBonus: 7 },
        { id: "recover", label: "回息", text: "守碑人收剑回息，若不打断会稳住气机。", damageBonus: -2, heal: 8 }
      ]
    }
  }
};
