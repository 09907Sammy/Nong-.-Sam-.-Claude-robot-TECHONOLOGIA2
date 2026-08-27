"use strict";

/* ============================================================
   STATE / SAVE
============================================================ */
const SAVE_KEY = "robosurveyor_save_v1";
let STATE = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed);
    }
  } catch (e) { /* ignore corrupted save */ }
  return defaultState();
}
function saveState() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(STATE)); } catch (e) {}
}

/* ============================================================
   HELPERS
============================================================ */
function toast(msg, ms) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.add("hidden"), ms || 1800);
}
function fmt(n) { return Math.round(n).toLocaleString("th-TH"); }
function itemName(key) {
  if (key.startsWith("el:")) {
    const z = parseInt(key.slice(3), 10);
    const e = elementById(z);
    return e ? `${e.name} (${e.symbol})` : key;
  }
  return MATERIALS[key] ? MATERIALS[key].name : key;
}
function itemIcon(key) {
  if (key.startsWith("el:")) return "⚛️";
  return MATERIALS[key] ? MATERIALS[key].icon : "❔";
}
function itemSellPrice(key) {
  if (key.startsWith("el:")) {
    const z = parseInt(key.slice(3), 10);
    const e = elementById(z);
    return Math.round(15 + z * 2.2 + (e ? e.mass * 0.4 : 0));
  }
  return MATERIALS[key] ? MATERIALS[key].sell : 1;
}
function currentBackpack() { return BACKPACK_TIERS[STATE.backpackTier - 1]; }
function backpackSlotsUsed() { return Object.keys(STATE.inventory).length; }
function backpackSlotsMax() {
  const base = currentBackpack().slots;
  const bodyTier = PARTS.body.tiers[STATE.equipped.body - 1];
  return base + Math.floor(bodyTier.bonus.capacityBonus || 0);
}
function stackMax() { return currentBackpack().stack; }

function addToInventory(key, qty) {
  qty = qty || 1;
  const inv = STATE.inventory;
  const cap = stackMax();
  if (inv[key] !== undefined) {
    if (inv[key] >= cap) return false;
    inv[key] = Math.min(cap, inv[key] + qty);
    return true;
  }
  if (backpackSlotsUsed() >= backpackSlotsMax()) return false;
  inv[key] = Math.min(cap, qty);
  return true;
}
function removeAllOfItem(key) { delete STATE.inventory[key]; }

function canAfford(cost, materials) {
  if (STATE.money < cost) return false;
  if (materials) {
    for (const m in materials) {
      if ((STATE.inventory[m] || 0) < materials[m]) return false;
    }
  }
  return true;
}
function payFor(cost, materials) {
  STATE.money -= cost;
  if (materials) {
    for (const m in materials) {
      STATE.inventory[m] -= materials[m];
      if (STATE.inventory[m] <= 0) delete STATE.inventory[m];
    }
  }
}

function playerStats() {
  const e = STATE.equipped;
  const miningPower = (PARTS.armL.tiers[e.armL - 1].bonus.miningPower || 0) + (PARTS.armR.tiers[e.armR - 1].bonus.miningPower || 0);
  const moveBonus = (PARTS.legL.tiers[e.legL - 1].bonus.moveSpeed || 0) + (PARTS.legR.tiers[e.legR - 1].bonus.moveSpeed || 0);
  const scanRadius = (PARTS.head.tiers[e.head - 1].bonus.scanRadius || 0);
  const exploreTool = EXPLORE_TOOL_TIERS[STATE.exploreToolTier - 1];
  const collectTool = COLLECT_TOOL_TIERS[STATE.collectToolTier - 1];
  return {
    miningPower, moveBonus, scanRadius,
    detectRadius: exploreTool.detectRadius + scanRadius * 30,
    moveSpeed: 190 * (1 + moveBonus * 0.09 + exploreTool.speedBonus * 0.12),
    miningSpeedMult: collectTool.speedMult * (1 + miningPower * 0.16),
    collectTier: STATE.collectToolTier,
  };
}

/* ============================================================
   SCREEN MANAGER
============================================================ */
function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById("screen-" + id).classList.add("active");
  if (id === "hub") renderHub();
  if (id === "mapselect") renderMapSelect();
  if (id === "craft") renderCraft();
  if (id === "shop") renderShop();
  if (id === "dex") renderDex();
  if (id === "help") renderHelp();
}
document.querySelectorAll("[data-back]").forEach(b => b.addEventListener("click", () => showScreen(b.dataset.back)));
document.querySelectorAll("[data-screen]").forEach(b => b.addEventListener("click", () => showScreen(b.dataset.screen)));

/* ============================================================
   BUILD SCREEN (first-time robot assembly)
============================================================ */
const BUILD_ICON_MAP = {
  head: document.getElementById("preview-head"),
  body: document.getElementById("preview-body"),
  armL: document.getElementById("preview-armL"),
  armR: document.getElementById("preview-armR"),
  legL: document.getElementById("preview-legL"),
  legR: document.getElementById("preview-legR"),
};
function renderBuildScreen() {
  const wrap = document.getElementById("build-options");
  wrap.innerHTML = "";
  Object.keys(PARTS).forEach(slot => {
    const group = document.createElement("div");
    group.className = "build-slot-group";
    const title = document.createElement("div");
    title.className = "build-slot-title";
    title.textContent = PARTS[slot].label;
    group.appendChild(title);
    const row = document.createElement("div");
    row.className = "option-row";
    // At initial build, only tier-1 (free) is offered per slot.
    const tier = PARTS[slot].tiers[0];
    const chip = document.createElement("button");
    chip.className = "option-chip selected";
    chip.textContent = `${tier.icon} ${tier.name} (ฟรี)`;
    row.appendChild(chip);
    group.appendChild(row);
    wrap.appendChild(group);
  });
}
document.getElementById("btn-start-boot").addEventListener("click", () => {
  if (STATE.firstBuildDone) { showScreen("hub"); }
  else { renderBuildScreen(); showScreen("build"); }
});
document.getElementById("btn-confirm-build").addEventListener("click", () => {
  STATE.firstBuildDone = true;
  saveState();
  toast("ประกอบหุ่นยนต์สำเร็จ! ยินดีต้อนรับสู่ฐานปฏิบัติการ");
  showScreen("hub");
});

/* ============================================================
   HUB
============================================================ */
function renderHub() {
  document.getElementById("hub-money").textContent = fmt(STATE.money);
  document.getElementById("hub-elements").textContent = STATE.discoveredElements.length;
}

/* ============================================================
   MAP SELECT
============================================================ */
function renderMapSelect() {
  const grid = document.getElementById("map-grid");
  grid.innerHTML = "";
  MAPS.forEach(map => {
    const unlocked = STATE.unlockedMaps.includes(map.id);
    const card = document.createElement("div");
    card.className = "map-card" + (unlocked ? "" : " locked");
    card.style.background = `linear-gradient(160deg, ${map.bg[0]}, ${map.bg[1]})`;
    card.innerHTML = `
      <div class="map-card-title">${map.icon} ${map.name}</div>
      <div class="map-card-sub">${map.desc}</div>
    `;
    if (!unlocked) {
      const lock = document.createElement("div");
      lock.className = "map-card-lock";
      lock.innerHTML = `<div>🔒 ปิดอยู่</div><div class="cost">ปลดล็อกด้วย 💰 ${fmt(map.unlockCost)}</div>`;
      card.appendChild(lock);
      card.addEventListener("click", () => {
        if (STATE.money >= map.unlockCost) {
          STATE.money -= map.unlockCost;
          STATE.unlockedMaps.push(map.id);
          saveState();
          toast(`ปลดล็อกแมพ ${map.name} แล้ว!`);
          renderMapSelect();
        } else {
          toast("เงินไม่พอสำหรับปลดล็อกแมพนี้");
        }
      });
    } else {
      card.addEventListener("click", () => startMap(map.id));
    }
    grid.appendChild(card);
  });
}

/* ============================================================
   CRAFT SCREEN
============================================================ */
let craftTab = "parts";
document.querySelectorAll(".tab-btn").forEach(b => {
  b.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(x => x.classList.remove("active"));
    b.classList.add("active");
    craftTab = b.dataset.tab;
    renderCraft();
  });
});
function matCostString(materials) {
  if (!materials) return "";
  return Object.entries(materials).map(([k, v]) => `${MATERIALS[k].icon}${v} ${MATERIALS[k].name}`).join(" · ");
}
function renderCraft() {
  document.getElementById("craft-money").textContent = fmt(STATE.money);
  const wrap = document.getElementById("craft-content");
  wrap.innerHTML = "";

  if (craftTab === "parts") {
    Object.keys(PARTS).forEach(slot => {
      const def = PARTS[slot];
      const curTier = STATE.equipped[slot];
      def.tiers.forEach(t => {
        const owned = t.tier <= curTier;
        const isNext = t.tier === curTier + 1;
        const card = document.createElement("div");
        card.className = "craft-card";
        const equippedBadge = t.tier === curTier ? '<span class="tier-badge">✅ สวมใส่อยู่</span>' : (owned ? '<span class="tier-badge">ปลดล็อกแล้ว</span>' : "");
        card.innerHTML = `
          <div class="craft-icon">${t.icon}</div>
          <div class="craft-info">
            <div class="name">${def.label} — ${t.name} (Tier ${t.tier})</div>
            <div class="desc">${def.desc}</div>
            ${equippedBadge}
          </div>
          <div class="craft-action"></div>
        `;
        const action = card.querySelector(".craft-action");
        if (t.tier === curTier) {
          // already equipped tier - nothing to do
          const lbl = document.createElement("span");
          lbl.className = "craft-cost";
          lbl.textContent = "ใช้งานอยู่";
          action.appendChild(lbl);
        } else if (owned) {
          const btn = document.createElement("button");
          btn.className = "btn btn-primary btn-sm";
          btn.textContent = "สวมใส่";
          btn.addEventListener("click", () => { STATE.equipped[slot] = t.tier; saveState(); renderCraft(); toast(`สวมใส่ ${def.label} ${t.name} แล้ว`); });
          action.appendChild(btn);
        } else if (isNext) {
          const costLbl = document.createElement("div");
          costLbl.className = "craft-cost";
          costLbl.innerHTML = `💰 ${fmt(t.cost)}` + (t.materials ? `<span class="mat">${matCostString(t.materials)}</span>` : "");
          action.appendChild(costLbl);
          const btn = document.createElement("button");
          btn.className = "btn btn-primary btn-sm";
          btn.textContent = "คราฟ";
          btn.disabled = !canAfford(t.cost, t.materials);
          btn.addEventListener("click", () => {
            if (!canAfford(t.cost, t.materials)) { toast("วัตถุดิบหรือเงินไม่พอ"); return; }
            payFor(t.cost, t.materials);
            STATE.equipped[slot] = t.tier;
            saveState(); renderCraft();
            toast(`คราฟ ${def.label} ${t.name} สำเร็จ!`);
          });
          action.appendChild(btn);
        } else {
          const lbl = document.createElement("span");
          lbl.className = "craft-cost";
          lbl.style.color = "#5b6c8d";
          lbl.textContent = "ต้องคราฟระดับก่อนหน้าก่อน";
          action.appendChild(lbl);
        }
        wrap.appendChild(card);
      });
    });
  }

  if (craftTab === "backpack") {
    BACKPACK_TIERS.forEach(t => {
      const owned = t.tier <= STATE.backpackTier;
      const isNext = t.tier === STATE.backpackTier + 1;
      const card = document.createElement("div");
      card.className = "craft-card";
      card.innerHTML = `
        <div class="craft-icon">🎒</div>
        <div class="craft-info">
          <div class="name">${t.name} (Tier ${t.tier})</div>
          <div class="desc">ช่องเก็บของ ${t.slots} ช่อง • สแตกสูงสุด ${t.stack} ต่อช่อง</div>
          ${t.tier === STATE.backpackTier ? '<span class="tier-badge">✅ ใช้งานอยู่</span>' : ""}
        </div>
        <div class="craft-action"></div>
      `;
      const action = card.querySelector(".craft-action");
      if (owned) {
        const lbl = document.createElement("span");
        lbl.className = "craft-cost";
        lbl.textContent = t.tier === STATE.backpackTier ? "ใช้งานอยู่" : "ปลดล็อกแล้ว";
        action.appendChild(lbl);
      } else if (isNext) {
        const costLbl = document.createElement("div");
        costLbl.className = "craft-cost";
        costLbl.innerHTML = `💰 ${fmt(t.cost)}` + (t.materials ? `<span class="mat">${matCostString(t.materials)}</span>` : "");
        action.appendChild(costLbl);
        const btn = document.createElement("button");
        btn.className = "btn btn-primary btn-sm";
        btn.textContent = "อัพเกรด";
        btn.disabled = !canAfford(t.cost, t.materials);
        btn.addEventListener("click", () => {
          if (!canAfford(t.cost, t.materials)) { toast("วัตถุดิบหรือเงินไม่พอ"); return; }
          payFor(t.cost, t.materials);
          STATE.backpackTier = t.tier;
          saveState(); renderCraft();
          toast(`อัพเกรดกระเป๋าเป็น ${t.name} สำเร็จ!`);
        });
        action.appendChild(btn);
      } else {
        const lbl = document.createElement("span");
        lbl.className = "craft-cost"; lbl.style.color = "#5b6c8d";
        lbl.textContent = "ต้องอัพเกรดระดับก่อนหน้าก่อน";
        action.appendChild(lbl);
      }
      wrap.appendChild(card);
    });
  }

  if (craftTab === "tools") {
    const renderToolList = (title, icon, tiersArr, curTierKey, applyFn) => {
      const header = document.createElement("div");
      header.className = "build-slot-title";
      header.style.margin = "6px 0";
      header.textContent = title;
      wrap.appendChild(header);
      tiersArr.forEach(t => {
        const cur = STATE[curTierKey];
        const owned = t.tier <= cur;
        const isNext = t.tier === cur + 1;
        const card = document.createElement("div");
        card.className = "craft-card";
        card.innerHTML = `
          <div class="craft-icon">${icon}</div>
          <div class="craft-info">
            <div class="name">${t.name} (Tier ${t.tier})</div>
            <div class="desc">${t.detectRadius ? "ระยะตรวจจับ " + t.detectRadius + "px" : "ความเร็วเก็บของ x" + t.speedMult}</div>
            ${t.tier === cur ? '<span class="tier-badge">✅ ใช้งานอยู่</span>' : ""}
          </div>
          <div class="craft-action"></div>
        `;
        const action = card.querySelector(".craft-action");
        if (owned) {
          const lbl = document.createElement("span");
          lbl.className = "craft-cost";
          lbl.textContent = t.tier === cur ? "ใช้งานอยู่" : "ปลดล็อกแล้ว";
          action.appendChild(lbl);
        } else if (isNext) {
          const costLbl = document.createElement("div");
          costLbl.className = "craft-cost";
          costLbl.innerHTML = `💰 ${fmt(t.cost)}` + (t.materials ? `<span class="mat">${matCostString(t.materials)}</span>` : "");
          action.appendChild(costLbl);
          const btn = document.createElement("button");
          btn.className = "btn btn-primary btn-sm";
          btn.textContent = "อัพเกรด";
          btn.disabled = !canAfford(t.cost, t.materials);
          btn.addEventListener("click", () => {
            if (!canAfford(t.cost, t.materials)) { toast("วัตถุดิบหรือเงินไม่พอ"); return; }
            payFor(t.cost, t.materials);
            STATE[curTierKey] = t.tier;
            saveState(); renderCraft();
            toast(`อัพเกรด${title}สำเร็จ!`);
          });
          action.appendChild(btn);
        } else {
          const lbl = document.createElement("span");
          lbl.className = "craft-cost"; lbl.style.color = "#5b6c8d";
          lbl.textContent = "ต้องอัพเกรดระดับก่อนหน้าก่อน";
          action.appendChild(lbl);
        }
        wrap.appendChild(card);
      });
    };
    renderToolList("เครื่องมือสำรวจ", "📡", EXPLORE_TOOL_TIERS, "exploreToolTier");
    renderToolList("เครื่องมือเก็บของ", "🧰", COLLECT_TOOL_TIERS, "collectToolTier");
  }
}

/* ============================================================
   SHOP
============================================================ */
function renderShop() {
  document.getElementById("shop-money").textContent = fmt(STATE.money);
  const grid = document.getElementById("shop-grid");
  grid.innerHTML = "";
  const keys = Object.keys(STATE.inventory);
  if (keys.length === 0) {
    grid.innerHTML = `<div style="grid-column:1/-1;color:#5b6c8d;text-align:center;padding:30px 10px;">กระเป๋าว่างเปล่า ออกไปสำรวจแล้วเก็บของกลับมาขายกันเถอะ!</div>`;
    return;
  }
  keys.forEach(key => {
    const qty = STATE.inventory[key];
    const price = itemSellPrice(key);
    const slot = document.createElement("div");
    slot.className = "inv-slot";
    slot.innerHTML = `
      <div class="ic">${itemIcon(key)}</div>
      <div class="nm">${itemName(key)}</div>
      <div class="ct">x${qty}</div>
      <div class="pr">💰${price}/ชิ้น</div>
    `;
    slot.addEventListener("click", () => {
      STATE.money += price;
      STATE.inventory[key] -= 1;
      if (STATE.inventory[key] <= 0) delete STATE.inventory[key];
      saveState();
      renderShop();
    });
    grid.appendChild(slot);
  });
}
document.getElementById("btn-sell-all").addEventListener("click", () => {
  let total = 0;
  Object.keys(STATE.inventory).forEach(key => {
    total += itemSellPrice(key) * STATE.inventory[key];
    delete STATE.inventory[key];
  });
  STATE.money += total;
  saveState();
  renderShop();
  toast(total > 0 ? `ขายทั้งหมดได้ 💰 ${fmt(total)}` : "ไม่มีของให้ขาย");
});

/* ============================================================
   ELEMENT DEX
============================================================ */
function renderDex() {
  document.getElementById("dex-count").textContent = STATE.discoveredElements.length;
  const grid = document.getElementById("dex-grid");
  grid.innerHTML = "";
  ELEMENTS.forEach(e => {
    const found = STATE.discoveredElements.includes(e.z);
    const cell = document.createElement("div");
    cell.className = "dex-cell " + (found ? "found" : "locked");
    cell.innerHTML = found
      ? `<span class="sym">${e.symbol}</span>${e.z} · ${e.name}`
      : `<span class="sym">?</span>${e.z}`;
    if (found) {
      cell.addEventListener("click", () => openElementModal(e, false));
    }
    grid.appendChild(cell);
  });
}

/* ============================================================
   HELP
============================================================ */
function renderHelp() {
  document.querySelector("#screen-help .help-content").innerHTML = `
    <h3>🎮 การควบคุม</h3>
    <ul>
      <li>เคลื่อนที่: <span class="kbd">W A S D</span> หรือ <span class="kbd">ลูกศร</span> (มือถือใช้ปุ่มทิศทางล่างซ้าย)</li>
      <li>เก็บทรัพยากร: เดินเข้าใกล้จุดทรัพยากรแล้วกด <span class="kbd">E</span> (มือถือกดปุ่ม "⛏️ เก็บ")</li>
      <li>ออกจากแมพ: ปุ่ม "✕ ออกจากแมพ" มุมซ้ายบน</li>
    </ul>
    <h3>🛠️ ลำดับการเล่น</h3>
    <ul>
      <li>ประกอบหุ่นยนต์ครั้งแรก (หัว ลำตัว แขนซ้าย-ขวา ขาซ้าย-ขวา) ฟรีในการเริ่มเกม</li>
      <li>กลับมาที่ฐานเพื่อ <b>คราฟ/อัพเกรด</b> ชิ้นส่วน กระเป๋า และเครื่องมือด้วยเงินและวัตถุดิบ</li>
      <li>กด <b>PLAY</b> เพื่อเลือกแมพที่ปลดล็อกแล้ว แล้วออกสำรวจ</li>
      <li>เก็บวัตถุดิบและแร่ธาตุใส่กระเป๋า นำกลับมา <b>ขาย</b> ที่ร้านค้าเพื่อรับเงิน</li>
      <li>ใช้เงินและวัตถุดิบปลดล็อกแมพใหม่และอัพเกรดอุปกรณ์ให้แข็งแกร่งขึ้น</li>
    </ul>
    <h3>🗺️ แมพทั้งหมด</h3>
    <ul>
      ${MAPS.map(m => `<li>${m.icon} <b>${m.name}</b> — ${m.desc}</li>`).join("")}
    </ul>
    <h3>⚛️ ธาตุและตารางธาตุ</h3>
    <p>ในทุกแมพจะมีธาตุกระจายอยู่รวม 118 ธาตุ เมื่อเก็บได้จะแสดงชื่อ สัญลักษณ์ เลขอะตอม มวลอะตอม สถานะ หมู่ คาบ และประเภทของธาตุ สามารถดูสารานุกรมธาตุที่เคยค้นพบได้จากเมนูหลัก และนำธาตุไปขายเป็นเงินได้เช่นกัน</p>
    <h3>🔧 ระบบอุปกรณ์</h3>
    <ul>
      <li><b>หัว</b> — เพิ่มระยะตรวจจับทรัพยากร</li>
      <li><b>ลำตัว</b> — เพิ่มช่องกระเป๋าโบนัส</li>
      <li><b>แขนซ้าย/ขวา</b> — เพิ่มพลังขุด ทำให้เก็บของเร็วขึ้น</li>
      <li><b>ขาซ้าย/ขวา</b> — เพิ่มความเร็วเคลื่อนที่</li>
      <li><b>เครื่องมือสำรวจ</b> — เพิ่มระยะตรวจจับและความเร็ว</li>
      <li><b>เครื่องมือเก็บของ</b> — จำเป็นสำหรับเก็บวัตถุดิบบางชนิด และเพิ่มความเร็วในการเก็บ</li>
    </ul>
    <p style="margin-top:20px;color:#5b6c8d;">เกมนี้บันทึกอัตโนมัติในเครื่องของคุณ (localStorage) และสามารถติดตั้งเป็นแอปได้ผ่านเมนูเบราว์เซอร์ (Add to Home Screen)</p>
  `;
}

/* ============================================================
   ELEMENT MODAL
============================================================ */
function openElementModal(e, isNew) {
  document.getElementById("em-symbol").textContent = e.symbol;
  document.getElementById("em-name").textContent = e.name;
  document.getElementById("em-z").textContent = e.z;
  document.getElementById("em-mass").textContent = e.mass;
  document.getElementById("em-state").textContent = STATE_TH[e.state];
  document.getElementById("em-group").textContent = e.group || "f-block";
  document.getElementById("em-period").textContent = e.period;
  document.getElementById("em-category").textContent = CATEGORY_TH[e.category];
  document.getElementById("em-new-badge").style.display = isNew ? "block" : "none";
  document.getElementById("modal-element").classList.remove("hidden");
  GAME.paused = true;
}
document.getElementById("btn-close-element").addEventListener("click", () => {
  document.getElementById("modal-element").classList.add("hidden");
  GAME.paused = false;
});
function showGenericModal(text) {
  document.getElementById("generic-modal-text").textContent = text;
  document.getElementById("modal-generic").classList.remove("hidden");
  GAME.paused = true;
}
document.getElementById("btn-close-generic").addEventListener("click", () => {
  document.getElementById("modal-generic").classList.add("hidden");
  GAME.paused = false;
});

/* ============================================================
   GAME (CANVAS EXPLORATION)
============================================================ */
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

const GAME = {
  active: false, paused: false,
  map: null, nodes: [], decor: [],
  player: { x: 0, y: 0, facing: 1 },
  keys: {}, touchDir: {},
  mining: null, // { node, startTime, duration }
  lastTime: 0,
};

function elementsForMap(map) {
  return ELEMENTS.filter(e => e.z >= map.elementRange[0] && e.z <= map.elementRange[1]);
}

function spawnNode(map, rand, elPool) {
  const isElement = rand() < 0.4;
  const margin = 120;
  const x = margin + rand() * (map.worldSize - margin * 2);
  const y = margin + rand() * (map.worldSize - margin * 2);
  if (isElement && elPool.length) {
    const e = elPool[Math.floor(rand() * elPool.length)];
    return { x, y, kind: "element", z: e.z, active: true };
  }
  const matId = map.materials[Math.floor(rand() * map.materials.length)];
  return { x, y, kind: "material", id: matId, active: true };
}

function startMap(mapId) {
  const map = MAPS.find(m => m.id === mapId);
  GAME.map = map;
  GAME.player.x = map.worldSize / 2;
  GAME.player.y = map.worldSize / 2;
  GAME.mining = null;

  const rand = seededRandom(mapId.length * 977 + map.worldSize);
  const elPool = elementsForMap(map);
  GAME.nodes = [];
  for (let i = 0; i < map.nodeCount; i++) GAME.nodes.push(spawnNode(map, rand, elPool));

  GAME.decor = [];
  const decorRand = seededRandom(mapId.length * 331 + 17);
  for (let i = 0; i < 40; i++) {
    GAME.decor.push({
      x: decorRand() * map.worldSize, y: decorRand() * map.worldSize,
      emoji: map.groundEmoji[Math.floor(decorRand() * map.groundEmoji.length)],
      size: 16 + decorRand() * 14,
    });
  }

  document.getElementById("game-map-name").textContent = `${map.icon} ${map.name}`;
  updateGameHud();
  GAME.active = true; GAME.paused = false;
  showScreen("game");
  GAME.lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}
document.getElementById("btn-exit-game").addEventListener("click", () => {
  GAME.active = false;
  saveState();
  showScreen("hub");
});

function updateGameHud() {
  document.getElementById("game-money").textContent = fmt(STATE.money);
  const used = backpackSlotsUsed(), max = backpackSlotsMax();
  document.getElementById("backpack-label").textContent = `${used}/${max}`;
  document.getElementById("backpack-fill").style.width = Math.min(100, (used / max) * 100) + "%";
}

/* ---- input ---- */
window.addEventListener("keydown", e => {
  GAME.keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === "e" && GAME.active && !GAME.paused) tryStartMining();
});
window.addEventListener("keyup", e => { GAME.keys[e.key.toLowerCase()] = false; });

document.querySelectorAll(".dpad button").forEach(btn => {
  const dir = btn.dataset.dir;
  const on = ev => { ev.preventDefault(); GAME.touchDir[dir] = true; };
  const off = ev => { ev.preventDefault(); GAME.touchDir[dir] = false; };
  btn.addEventListener("touchstart", on); btn.addEventListener("touchend", off);
  btn.addEventListener("mousedown", on); btn.addEventListener("mouseup", off); btn.addEventListener("mouseleave", off);
});
document.getElementById("btn-mine-mobile").addEventListener("click", () => { if (GAME.active && !GAME.paused) tryStartMining(); });

function nearestNode() {
  let best = null, bestDist = Infinity;
  GAME.nodes.forEach(n => {
    if (!n.active) return;
    const dx = n.x - GAME.player.x, dy = n.y - GAME.player.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < bestDist) { bestDist = d; best = n; }
  });
  return best && bestDist <= 60 ? best : null;
}

function nodeDisplay(n) {
  if (n.kind === "element") {
    const e = elementById(n.z);
    return { name: `${e.name} (${e.symbol})`, icon: "⚛️" };
  }
  const m = MATERIALS[n.id];
  return { name: m.name, icon: m.icon };
}

function tryStartMining() {
  if (GAME.mining) return;
  const node = nearestNode();
  if (!node) return;
  if (node.kind === "material") {
    const m = MATERIALS[node.id];
    if (STATE.collectToolTier < m.minTool) {
      toast(`ต้องใช้เครื่องมือเก็บของระดับ ${m.minTool} ขึ้นไปเพื่อเก็บ ${m.name}`);
      return;
    }
  }
  const key = node.kind === "element" ? ("el:" + node.z) : node.id;
  const alreadyHave = STATE.inventory[key] !== undefined;
  if (!alreadyHave && backpackSlotsUsed() >= backpackSlotsMax()) {
    toast("กระเป๋าเต็ม! ไปขายของที่ร้านค้าก่อน");
    return;
  }
  if (alreadyHave && STATE.inventory[key] >= stackMax()) {
    toast("ไอเทมนี้เต็มสแตกแล้ว");
    return;
  }
  const baseTime = node.kind === "element" ? 1600 : MATERIALS[node.id].time;
  const stats = playerStats();
  const duration = Math.max(250, baseTime / stats.miningSpeedMult);
  GAME.mining = { node, startTime: performance.now(), duration };
}

function finishMining() {
  const node = GAME.mining.node;
  node.active = false;
  const map = GAME.map;
  const rand = seededRandom(Date.now() % 100000);
  const elPool = elementsForMap(map);
  setTimeout(() => { Object.assign(node, spawnNode(map, rand, elPool), { active: true }); }, 14000);

  if (node.kind === "element") {
    const e = elementById(node.z);
    const isNew = !STATE.discoveredElements.includes(node.z);
    if (isNew) STATE.discoveredElements.push(node.z);
    addToInventory("el:" + node.z, 1);
    saveState();
    openElementModal(e, isNew);
  } else {
    addToInventory(node.id, 1);
    saveState();
    toast(`เก็บ ${MATERIALS[node.id].icon} ${MATERIALS[node.id].name} สำเร็จ`);
  }
  updateGameHud();
}

/* ---- main loop ---- */
function gameLoop(now) {
  if (!GAME.active) return;
  const dt = Math.min(0.05, (now - GAME.lastTime) / 1000);
  GAME.lastTime = now;
  if (!GAME.paused) {
    update(dt, now);
    render(now);
  }
  requestAnimationFrame(gameLoop);
}

function update(dt, now) {
  const stats = playerStats();
  let dx = 0, dy = 0;
  if (GAME.keys["w"] || GAME.keys["arrowup"] || GAME.touchDir.up) dy -= 1;
  if (GAME.keys["s"] || GAME.keys["arrowdown"] || GAME.touchDir.down) dy += 1;
  if (GAME.keys["a"] || GAME.keys["arrowleft"] || GAME.touchDir.left) dx -= 1;
  if (GAME.keys["d"] || GAME.keys["arrowright"] || GAME.touchDir.right) dx += 1;

  if (dx !== 0 || dy !== 0) {
    const len = Math.sqrt(dx * dx + dy * dy);
    dx /= len; dy /= len;
    GAME.player.facing = dx >= 0 ? 1 : -1;
    if (GAME.mining) { GAME.mining = null; } // moving cancels mining
    GAME.player.x = Math.min(GAME.map.worldSize, Math.max(0, GAME.player.x + dx * stats.moveSpeed * dt));
    GAME.player.y = Math.min(GAME.map.worldSize, Math.max(0, GAME.player.y + dy * stats.moveSpeed * dt));
  }

  const promptEl = document.getElementById("mine-prompt");
  const progWrap = document.getElementById("mine-progress-wrap");
  if (GAME.mining) {
    const p = Math.min(1, (now - GAME.mining.startTime) / GAME.mining.duration);
    document.getElementById("mine-progress").style.width = (p * 100) + "%";
    progWrap.classList.remove("hidden");
    promptEl.classList.add("hidden");
    if (p >= 1) { GAME.mining = null; finishMining(); progWrap.classList.add("hidden"); }
  } else {
    progWrap.classList.add("hidden");
    const near = nearestNode();
    if (near) {
      const d = nodeDisplay(near);
      document.getElementById("mine-target-name").textContent = `${d.icon} ${d.name}`;
      promptEl.classList.remove("hidden");
    } else {
      promptEl.classList.add("hidden");
    }
  }
}

function worldToScreen(x, y) {
  return { sx: x - GAME.player.x + canvas.width / 2, sy: y - GAME.player.y + canvas.height / 2 };
}

function render(now) {
  const map = GAME.map;
  const stats = playerStats();
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, map.bg[0]); grad.addColorStop(1, map.bg[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // subtle grid
  ctx.strokeStyle = "rgba(255,255,255,0.05)";
  ctx.lineWidth = 1;
  const gridSize = 60;
  const offX = ((canvas.width / 2 - GAME.player.x) % gridSize + gridSize) % gridSize;
  const offY = ((canvas.height / 2 - GAME.player.y) % gridSize + gridSize) % gridSize;
  for (let x = offX; x < canvas.width; x += gridSize) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
  for (let y = offY; y < canvas.height; y += gridSize) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }

  // decor
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  GAME.decor.forEach(d => {
    const { sx, sy } = worldToScreen(d.x, d.y);
    if (sx < -40 || sx > canvas.width + 40 || sy < -40 || sy > canvas.height + 40) return;
    ctx.font = d.size + "px sans-serif";
    ctx.globalAlpha = 0.55;
    ctx.fillText(d.emoji, sx, sy);
    ctx.globalAlpha = 1;
  });

  // nodes
  const detectR = stats.detectRadius;
  GAME.nodes.forEach(n => {
    if (!n.active) return;
    const { sx, sy } = worldToScreen(n.x, n.y);
    if (sx < -60 || sx > canvas.width + 60 || sy < -60 || sy > canvas.height + 60) return;
    const dx = n.x - GAME.player.x, dy = n.y - GAME.player.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const inRange = dist <= detectR;
    const d = nodeDisplay(n);

    ctx.globalAlpha = inRange ? 1 : 0.4;
    ctx.beginPath();
    ctx.arc(sx, sy, 22, 0, Math.PI * 2);
    ctx.fillStyle = n.kind === "element" ? "rgba(73,216,201,0.18)" : "rgba(255,209,102,0.14)";
    ctx.fill();
    if (dist <= 60) { ctx.lineWidth = 2; ctx.strokeStyle = "#49d8c9"; ctx.stroke(); }

    ctx.font = "26px sans-serif";
    ctx.fillStyle = "#fff";
    ctx.fillText(d.icon, sx, sy);
    if (inRange) {
      ctx.font = "bold 11px sans-serif";
      ctx.fillStyle = "#e7edf7";
      ctx.fillText(d.name, sx, sy + 26);
    }
    ctx.globalAlpha = 1;
  });

  // player
  const { sx, sy } = worldToScreen(GAME.player.x, GAME.player.y);
  ctx.save();
  ctx.translate(sx, sy);
  if (GAME.player.facing < 0) ctx.scale(-1, 1);
  ctx.font = "44px sans-serif";
  ctx.fillText("🤖", 0, 0);
  ctx.restore();
}

/* ============================================================
   BOOT
============================================================ */
window.addEventListener("load", () => {
  updateGameHud();
});

/* ============================================================
   PWA SERVICE WORKER
============================================================ */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}
