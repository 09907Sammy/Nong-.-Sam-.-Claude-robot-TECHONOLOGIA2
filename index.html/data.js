/* ============================================================
   MATERIALS (ที่ไม่ใช่ตารางธาตุ) — ใช้คราฟ/อัพเกรดอุปกรณ์ และขายได้
   minTool = เลเวลเครื่องมือเก็บของขั้นต่ำที่ต้องมีจึงจะเก็บได้
============================================================ */
const MATERIALS = {
  wood:          { name: "ไม้",              icon: "🌳", sell: 2,  minTool: 1, time: 900 },
  stone:         { name: "หิน",               icon: "🪨", sell: 3,  minTool: 1, time: 1000 },
  copper_ore:    { name: "แร่ทองแดง",         icon: "🟠", sell: 9,  minTool: 1, time: 1400 },
  scrap_metal:   { name: "เศษโลหะ",           icon: "⚙️", sell: 6,  minTool: 1, time: 1200 },

  petroleum:     { name: "ปิโตรเลียม",        icon: "🛢️", sell: 14, minTool: 2, time: 1600 },
  gemstone:      { name: "อัญมณี",            icon: "💎", sell: 45, minTool: 2, time: 2000 },
  titanium_ore:  { name: "แร่ไทเทเนียม",      icon: "🔷", sell: 26, minTool: 2, time: 1800 },

  basalt_rock:      { name: "หินบะซอลต์",      icon: "⬛", sell: 11, minTool: 2, time: 1300 },
  anorthosite_rock: { name: "หินแอนอร์โทไซต์", icon: "⬜", sell: 16, minTool: 2, time: 1500 },

  coal:          { name: "ถ่านหิน",           icon: "⚫", sell: 5,  minTool: 1, time: 1000 },
  iron_ore:      { name: "แร่เหล็ก",          icon: "⛏️", sell: 10, minTool: 1, time: 1300 },
  silver_ore:    { name: "แร่เงิน",           icon: "🥈", sell: 32, minTool: 3, time: 2000 },
  gold_ore:      { name: "แร่ทองคำ",          icon: "🥇", sell: 55, minTool: 3, time: 2400 },

  hematite:      { name: "แร่เหล็กแดง",       icon: "🔴", sell: 13, minTool: 2, time: 1400 },

  sulfur:        { name: "กำมะถัน",           icon: "🟡", sell: 9,  minTool: 1, time: 1100 },
  silicon:       { name: "ซิลิคอน",           icon: "◾", sell: 22, minTool: 3, time: 1900 },
};

/* ============================================================
   MAPS
============================================================ */
const MAPS = [
  {
    id: "ground", name: "พื้นดิน", icon: "🌍", unlockCost: 0,
    bg: ["#1c3d2e", "#0f2419"], groundEmoji: ["🌿","🍀","🌾"],
    materials: ["wood", "stone", "copper_ore", "scrap_metal"],
    elementRange: [1, 30], nodeCount: 26, worldSize: 2000,
    desc: "แมพเริ่มต้น มีต้นไม้ หิน แร่ทองแดง และเศษโลหะ",
  },
  {
    id: "ocean", name: "ใต้มหาสมุทร", icon: "🌊", unlockCost: 350,
    bg: ["#0d3a52", "#062033"], groundEmoji: ["🫧","🐚","🌊"],
    materials: ["petroleum", "gemstone", "titanium_ore"],
    elementRange: [15, 45], nodeCount: 24, worldSize: 2100,
    desc: "แหล่งปิโตรเลียม อัญมณี และแร่ไทเทเนียม",
  },
  {
    id: "moon", name: "ดวงจันทร์", icon: "🌙", unlockCost: 900,
    bg: ["#3a3a45", "#17171f"], groundEmoji: ["⚪","🪨","⭐"],
    materials: ["basalt_rock", "anorthosite_rock"],
    elementRange: [30, 60], nodeCount: 22, worldSize: 2200,
    desc: "พื้นผิวดวงจันทร์ เต็มไปด้วยหินบะซอลต์และแอนอร์โทไซต์",
  },
  {
    id: "mine", name: "เหมืองแร่ลึก", icon: "⛏️", unlockCost: 1700,
    bg: ["#3d2b1c", "#1a1109"], groundEmoji: ["⛰️","🕳️","💠"],
    materials: ["coal", "iron_ore", "silver_ore", "gold_ore"],
    elementRange: [45, 75], nodeCount: 24, worldSize: 2200,
    desc: "เหมืองลึกอันตราย มีถ่านหิน เหล็ก เงิน และทองคำ",
  },
  {
    id: "mars", name: "ดาวอังคาร", icon: "🔴", unlockCost: 3200,
    bg: ["#5a2a1c", "#2b120b"], groundEmoji: ["🟥","🪨","💨"],
    materials: ["hematite", "iron_ore"],
    elementRange: [60, 95], nodeCount: 22, worldSize: 2300,
    desc: "พื้นผิวสีแดงของดาวอังคาร อุดมด้วยแร่เหล็กแดง",
  },
  {
    id: "venus", name: "ดาวศุกร์", icon: "🟡", unlockCost: 6000,
    bg: ["#6b4a1c", "#2e2109"], groundEmoji: ["☁️","🌋","✨"],
    materials: ["sulfur", "basalt_rock", "iron_ore", "silicon"],
    elementRange: [80, 118], nodeCount: 22, worldSize: 2400,
    desc: "โลกที่ร้อนระอุ มีกำมะถัน หินบะซอลต์ เหล็ก และซิลิคอน — แมพขั้นสูงสุด",
  },
];

/* ============================================================
   ROBOT PARTS — 6 ตำแหน่ง แต่ละตำแหน่งมี 4 ระดับ (tier1 = ฟรี/เริ่มต้น)
============================================================ */
function partTiers(slotIcons, bonusKey) {
  const names = ["มาตรฐาน", "ปรับปรุง", "ขั้นสูง", "อีลีท"];
  const costs = [0, 260, 900, 2400];
  const mats = [
    null,
    { copper_ore: 3, scrap_metal: 2 },
    { iron_ore: 4, titanium_ore: 2 },
    { gold_ore: 2, titanium_ore: 4 },
  ];
  const bonusVals = [0, 1, 2, 3.2];
  return names.map((n, i) => ({
    tier: i + 1,
    name: n,
    icon: slotIcons[i],
    cost: costs[i],
    materials: mats[i],
    bonus: { [bonusKey]: bonusVals[i] },
  }));
}

const PARTS = {
  head:  { label: "ส่วนหัว",   desc: "เพิ่มระยะสแกนตรวจจับทรัพยากร", tiers: partTiers(["🔲","🔷","🔶","💠"], "scanRadius") },
  body:  { label: "ลำตัว",     desc: "เพิ่มช่องเก็บของโบนัสจากถังบรรทุกในตัว", tiers: partTiers(["🟦","🟩","🟨","🟪"], "capacityBonus") },
  armL:  { label: "แขนซ้าย",   desc: "เพิ่มพลังขุด/เก็บของ", tiers: partTiers(["🦾","🦾","🦾","🦾"], "miningPower") },
  armR:  { label: "แขนขวา",    desc: "เพิ่มพลังขุด/เก็บของ", tiers: partTiers(["🦾","🦾","🦾","🦾"], "miningPower") },
  legL:  { label: "ขาซ้าย",    desc: "เพิ่มความเร็วในการเคลื่อนที่", tiers: partTiers(["🦿","🦿","🦿","🦿"], "moveSpeed") },
  legR:  { label: "ขาขวา",     desc: "เพิ่มความเร็วในการเคลื่อนที่", tiers: partTiers(["🦿","🦿","🦿","🦿"], "moveSpeed") },
};

/* ============================================================
   BACKPACK TIERS
============================================================ */
const BACKPACK_TIERS = [
  { tier: 1, name: "กระเป๋าผ้าใบ",      cost: 0,    materials: null,                          slots: 6,  stack: 20 },
  { tier: 2, name: "กระเป๋าเสริมเหล็ก", cost: 300,  materials: { scrap_metal: 5, stone: 5 },   slots: 9,  stack: 30 },
  { tier: 3, name: "คลังเก็บไทเทเนียม", cost: 1100, materials: { titanium_ore: 5 },             slots: 13, stack: 45 },
  { tier: 4, name: "โมดูลเก็บของควอนตัม", cost: 2600, materials: { gold_ore: 3, silicon: 3 },   slots: 18, stack: 65 },
  { tier: 5, name: "คลังมิติ (Elite)",   cost: 5200, materials: { gemstone: 4, titanium_ore: 6 }, slots: 24, stack: 99 },
];

/* ============================================================
   TOOLS — เครื่องมือสำรวจ (exploration) และเครื่องมือเก็บของ (collection)
============================================================ */
const EXPLORE_TOOL_TIERS = [
  { tier: 1, name: "เครื่องสแกนพื้นฐาน", cost: 0,   materials: null,                     detectRadius: 160, speedBonus: 0 },
  { tier: 2, name: "เรดาร์ระยะไกล",       cost: 400, materials: { copper_ore: 4, scrap_metal: 3 }, detectRadius: 260, speedBonus: 0.4 },
  { tier: 3, name: "ระบบสแกนควอนตัม",     cost: 1600, materials: { titanium_ore: 5, silicon: 3 }, detectRadius: 400, speedBonus: 0.9 },
];

const COLLECT_TOOL_TIERS = [
  { tier: 1, name: "เครื่องเก็บของมือ 1",  cost: 0,    materials: null,                          speedMult: 1.0, unlockLevel: 1 },
  { tier: 2, name: "เครื่องเก็บของไฮดรอลิก", cost: 500, materials: { iron_ore: 5, scrap_metal: 4 }, speedMult: 1.4, unlockLevel: 2 },
  { tier: 3, name: "เครื่องเจาะเลเซอร์",      cost: 1800, materials: { titanium_ore: 6, silver_ore: 2 }, speedMult: 1.9, unlockLevel: 3 },
  { tier: 4, name: "เครื่องเก็บของนาโน",      cost: 4200, materials: { gold_ore: 4, gemstone: 3 },  speedMult: 2.6, unlockLevel: 4 },
];

/* ============================================================
   DEFAULT SAVE STATE
============================================================ */
function defaultState() {
  return {
    money: 50,
    firstBuildDone: false,
    equipped: { head: 1, body: 1, armL: 1, armR: 1, legL: 1, legR: 1 },
    backpackTier: 1,
    exploreToolTier: 1,
    collectToolTier: 1,
    unlockedMaps: ["ground"],
    inventory: {},      // { materialId or 'el:Z' : qty }
    discoveredElements: [],  // list of Z numbers
  };
}
