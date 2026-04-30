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
    "3,3": { name: "山门", type: "gate", action: "叩门" },
    "5,1": { name: "竹林", type: "bamboo", action: "寻痕" },
    "4,5": { name: "茶亭", type: "tea", action: "歇脚" },
    "1,5": { name: "古碑", type: "stele", action: "观碑" },
    "6,4": { name: "剑冢", type: "tomb", action: "入冢" }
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
