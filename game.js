const PD = "۰۱۲۳۴۵۶۷۸۹";
const fa = n => String(n).replace(/\d/g, d => PD[+d]);
function normalize(s){
  return s.replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/[\u064B-\u065F\u0670]/g,"").replace(/\u200c/g,"").replace(/\s+/g,"").trim();
}

const RAW_DICT = [
  "خانه","دسترخوان","کرسی","قالین","چادر","آشپزخانه","اتاق","بام","حویلی","صحن","دروازه","چوکی","تخت","بستر","لحاف","بالشت","پرده","آینه","چراغ","فانوس",
  "بابه","کاکا","کاکه","برادر","خواهر","ماما","عمه","نیکه","عروس","مهمان",
  "رفیق","همسایه","کاروان",
  "مکتب","صنف","معلم","شاگرد","قلم","دفتر","تخته","درس","رخصتی","استاد","کتابخانه","امتحان","نتیجه","زنگ","تفریح","ورزش","چوک","کتابچه",
  "کابل","هرات","بلخ","کندز","بامیان","غزنی","ننگرهار","پکتیا","خوست","فراه","نیمروز","بدخشان","تخار","سمنگان","سرپل","جوزجان","فاریاب","بادغیس","دایکندی","لوگر","وردک","پروان","قندهار","چاریکار",
  "بازار","سرک","مناره","قلعه","کاریز","مسجد","مزار","کوتل",
  "کوه","دریا","باغ","درخت","گل","آفتاب","ماه","ستاره","باران","برف","آسمان","ابر","باد","طوفان","سیلاب","چشمه","جوی","تپه","دشت","چمن","علف","کاه","دره","رود",
  "گاو","گوسفند","اسب","مرغ","سگ","گربه","شیر","پلنگ","گرگ","روباه","خرگوش","آهو","مار","عقاب","کبوتر","بلبل","شتر","الاغ","ماهی","گنجشک",
  "نان","چای","پلو","کباب","شوربا","تربوز","قابلی","آش","دوغ","شیرینی","کلوچه","روغن","پنیر","ماست","انار","سیب","ناک","انگور","کشمش","زردالو","شفتالو","خربزه","کچالو","پیاز","گندم","آشک","منتو","دال","ماش","کدو","لوبیا","بادام","جلغوزه","بولانی","سمنک","دریشی","مسکه","قروت","کیچیری",
  "پیراهن","تنبان","واسکت","چپن","پتو","کلاه","پکول","دستمال","چپلی","تسبیح","شال","شانه","پیاله","لنگی",
  "جرگه","ملا","قصاب","بقال","نانوا",
  "وطن","ترقی","آزادی","استقلال","پامیر",
  "پشتو","ازبک","هزاره","سادات","میله","یلدا",
  "زکام","تیار","پیسه","جوره"
];
const DICT = [];
const _seen = new Set();
for(const w of RAW_DICT){
  const nw = normalize(w);
  if(_seen.has(nw)) continue;
  _seen.add(nw); DICT.push(w);
}
const DICT_NORM = new Set(DICT.map(normalize));

function mulberry32(a){
  return function(){
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function shuffleWithRng(arr, rng){
  const a = [...arr];
  for(let i=a.length-1; i>0; i--){
    const j = Math.floor(rng() * (i+1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function scrambleIntervalExpansion(letters, rng){
  const n = letters.length;
  const original = normalize(letters.join(""));
  for(let attempt=0; attempt<25; attempt++){
    const start = n >= 4 ? (1 + Math.floor(rng() * (n - 2))) : Math.floor(rng() * n);
    const positions = [start];
    let L = start, R = start;
    const dirs = [];
    for(let k=1; k<n; k++){
      const canLeft = L > 0, canRight = R < n - 1;
      let goLeft = (canLeft && canRight) ? (rng() < 0.5) : canLeft;
      if(goLeft){ L--; positions.push(L); } else { R++; positions.push(R); }
      dirs.push(goLeft);
    }
    if(n >= 4 && dirs.length && dirs.every(d => d === dirs[0])) continue;
    const arranged = new Array(n);
    for(let k=0; k<n; k++) arranged[positions[k]] = letters[k];
    const jn = normalize(arranged.join(""));
    if(jn !== original && DICT_NORM.has(jn)) continue;
    return arranged;
  }
  return [...letters];
}

/* موزیک و صدا */
let audioCtx = null, musicMaster = null, musicOn = true, musicTimer = null, nextNoteTime = 0, stepIndex = 0;
function initAudio(){
  if(!audioCtx && (window.AudioContext || window.webkitAudioContext)){
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    musicMaster = audioCtx.createGain();
    musicMaster.gain.value = 0.14;
    musicMaster.connect(audioCtx.destination);
  }
}
function playTone(freq, start, dur, type, vol, dest){
  if(!audioCtx) return;
  const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
  osc.type = type || "triangle";
  osc.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(vol || 0.08, start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g); g.connect(dest || musicMaster || audioCtx.destination);
  osc.start(start); osc.stop(start + dur + 0.02);
}
function playPerc(start, freq, dur, vol){
  if(!audioCtx) return;
  const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq || 120, start);
  osc.frequency.exponentialRampToValueAtTime(40, start + dur);
  g.gain.setValueAtTime(vol || 0.05, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g); g.connect(musicMaster);
  osc.start(start); osc.stop(start + dur + 0.01);
}
const STEP_DUR = (60 / 112) / 2;
const MELODY = [
  587.33,0,698.46,0, 783.99,0,880,0, 783.99,0,698.46,0, 587.33,0,523.25,0,
  440,0,523.25,0, 587.33,0,698.46,0, 587.33,0,523.25,0, 440,0,392,0,
  523.25,0,587.33,0, 659.25,0,783.99,0, 880,0,783.99,0, 659.25,0,587.33,0,
  440,0,523.25,0, 659.25,0,783.99,0, 880,0,1046.5,0, 880,0,783.99,0,
  1174.66,0,1046.5,0, 880,0,783.99,0, 698.46,0,783.99,0, 880,0,783.99,0,
  659.25,0,783.99,0, 880,0,987.77,0, 880,0,783.99,0, 659.25,0,587.33,0,
  523.25,0,659.25,0, 783.99,0,880,0, 1046.5,0,880,0, 783.99,0,659.25,0,
  587.33,0,523.25,0, 440,0,523.25,0, 587.33,0,659.25,0, 587.33,0,0,0
];
const BASS = [146.83,146.83,130.81,130.81,116.54,116.54,146.83,146.83];
const ARP = [293.66,349.23,440,523.25];
function scheduleMusic(){
  if(!audioCtx || !musicOn) return;
  while(nextNoteTime < audioCtx.currentTime + 0.15){
    const s = stepIndex % 128, bar = Math.floor(s/16), b = s%16;
    if(MELODY[s]) playTone(MELODY[s], nextNoteTime, 0.28, "triangle", 0.09);
    if(b % 4 === 2) playTone(ARP[(bar + b) % ARP.length] * 0.5, nextNoteTime, 0.22, "sine", 0.04);
    if(b === 0 || b === 8){
      playTone(BASS[bar % BASS.length], nextNoteTime, 0.5, "sawtooth", 0.045);
      playPerc(nextNoteTime, 95, 0.12, 0.06);
    }
    if(b === 4 || b === 12) playPerc(nextNoteTime, 140, 0.07, 0.04);
    if(b % 2 === 1) playPerc(nextNoteTime, 1800, 0.025, 0.012);
    nextNoteTime += STEP_DUR; stepIndex++;
  }
}
function startMusic(){
  initAudio();
  if(!audioCtx || musicTimer) return;
  nextNoteTime = audioCtx.currentTime + 0.05;
  musicTimer = setInterval(scheduleMusic, 35);
}
function stopMusic(){ if(musicTimer){ clearInterval(musicTimer); musicTimer = null; } }
function toggleMusic(){
  initAudio();
  musicOn = !musicOn;
  document.getElementById("musicBtn").textContent = musicOn ? "🔊" : "🔇";
  if(musicOn){
    if(audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    startMusic();
  } else stopMusic();
}
function sfxLetter(){ initAudio(); if(audioCtx) playTone(880, audioCtx.currentTime, 0.05, "sine", 0.06, audioCtx.destination); }
function sfxSuccess(){ initAudio(); if(!audioCtx) return; const t=audioCtx.currentTime; [523,659,784].forEach((f,i)=>playTone(f, t+i*0.07, 0.15, "triangle", 0.11, audioCtx.destination)); }
function sfxError(){ initAudio(); if(!audioCtx) return; const t=audioCtx.currentTime; playTone(180, t, 0.18, "sawtooth", 0.12, audioCtx.destination); playTone(130, t+0.1, 0.2, "sawtooth", 0.12, audioCtx.destination); }
function sfxWin(){ initAudio(); if(!audioCtx) return; const t=audioCtx.currentTime; [523,659,784,1047,1319].forEach((f,i)=>playTone(f, t+i*0.09, 0.22, "triangle", 0.12, audioCtx.destination)); }
function sfxLose(){ initAudio(); if(!audioCtx) return; const t=audioCtx.currentTime; [392,330,262].forEach((f,i)=>playTone(f, t+i*0.15, 0.25, "sawtooth", 0.1, audioCtx.destination)); }
function sfxCoin(){ initAudio(); if(!audioCtx) return; const t=audioCtx.currentTime; playTone(880, t, 0.06, "sine", 0.08, audioCtx.destination); playTone(1320, t+0.05, 0.08, "sine", 0.08, audioCtx.destination); }
function vibrate(p){ if(navigator.vibrate) navigator.vibrate(p); }

/* ذخیره */
const TOTAL_STAGES = 50, SAVE_KEY = "bsraq_v14";
let save = { unlocked:1, best:{}, stars:{}, coins:0, lastDailyDate:null, initialized:false, stagePlans:{}, dailyPlans:{}, darkMode:false, season:"auto", skin:"teal", ownedSkins:["teal","leather"] };
function loadSave(){
  try {
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem("bsraq_v13");
    if(raw) save = Object.assign(save, JSON.parse(raw));
  } catch(e) {}
  if(!save.stars) save.stars = {};
  if(!save.stagePlans) save.stagePlans = {};
  if(!save.dailyPlans) save.dailyPlans = {};
  if(!save.best) save.best = {};
  if(!save.unlocked) save.unlocked = 1;
  if(!Array.isArray(save.ownedSkins)) save.ownedSkins = ["teal","leather"];
  if(!save.initialized){ save.coins = 100; save.initialized = true; persistSave(); }
}
function persistSave(){ try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch(e) {} }
function addCoins(n){ save.coins += n; persistSave(); updateCoinDisplay(); }
function spendCoins(n){ if(save.coins < n) return false; save.coins -= n; persistSave(); updateCoinDisplay(); return true; }
function updateCoinDisplay(){
  document.getElementById("coinDisplay").textContent = fa(save.coins);
  document.getElementById("shopCoins").textContent = fa(save.coins);
}

function applyAppearance(){
  document.body.classList.toggle("dark-mode", !!save.darkMode);
  document.body.classList.remove("skin-teal","skin-leather","skin-ruby","skin-gold");
  document.body.classList.add("skin-" + (save.skin || "teal"));
  applySeason(); updateAppearanceUI();
}
function applySeason(){
  const layer = document.getElementById("seasonLayer");
  layer.innerHTML = "";
  let mode = save.season || "auto";
  if(mode === "auto"){
    const m = new Date().getMonth() + 1;
    mode = (m>=3&&m<=5)?"spring":(m>=6&&m<=8)?"fireflies":(m>=9&&m<=11)?"autumn":"winter";
  }
  if(mode === "none") return;
  const conf = {
    spring:{chars:["🌸","🌺","🌷"], count:18, fs:18},
    autumn:{chars:["🍂","🍁","🍃"], count:18, fs:18},
    winter:{chars:["❄️","❄","•"], count:22, fs:16},
    fireflies:{chars:["✨","•","✦"], count:20, fs:14}
  }[mode];
  if(!conf) return;
  for(let i=0; i<conf.count; i++){
    const p = document.createElement("div");
    p.className = "season-p";
    p.textContent = conf.chars[Math.floor(Math.random()*conf.chars.length)];
    p.style.left = (Math.random()*100) + "vw";
    p.style.fontSize = (conf.fs*(0.7+Math.random()*0.7)) + "px";
    p.style.animationDuration = (9+Math.random()*12) + "s";
    p.style.animationDelay = (-Math.random()*15) + "s";
    p.style.setProperty("--drift", ((Math.random()*140)-70) + "px");
    p.style.setProperty("--rot", ((Math.random()*360)-180) + "deg");
    layer.appendChild(p);
  }
}

/* ساخت مراحل */
function getStageSpec(id){
  if(id <= 3) return { wordCount:3, minLen:3, maxLen:4 };
  if(id <= 10) return { wordCount:4, minLen:3, maxLen:5 };
  if(id <= 25) return { wordCount:4, minLen:3, maxLen:6 };
  if(id <= 40) return { wordCount:4, minLen:4, maxLen:6 };
  return { wordCount:4, minLen:4, maxLen:7 };
}
function pickWordsForStage(id, spec){
  const rng = mulberry32(id * 7919 + 790);
  const candidates = DICT.filter(w => w.length >= spec.minLen && w.length <= spec.maxLen);
  const usedGlobal = new Set();
  Object.values(save.stagePlans).forEach(arr => arr.forEach(w => usedGlobal.add(normalize(w))));
  let pool = candidates.filter(w => !usedGlobal.has(normalize(w)));
  const shuffled = shuffleWithRng(pool, rng);
  const chosen = [], local = new Set();
  for(const w of shuffled){
    const nw = normalize(w);
    if(local.has(nw)) continue;
    local.add(nw); chosen.push(w);
    if(chosen.length >= spec.wordCount) break;
  }
  if(chosen.length < spec.wordCount){
    const fb = shuffleWithRng(candidates.filter(w => !local.has(normalize(w))), rng);
    for(const w of fb){
      const nw = normalize(w);
      if(local.has(nw)) continue;
      local.add(nw); chosen.push(w);
      if(chosen.length >= spec.wordCount) break;
    }
  }
  return chosen;
}
function getStagePlan(id){
  const spec = getStageSpec(id);
  const ex = save.stagePlans[id];
  if(ex && ex.length >= spec.wordCount) return ex;
  const words = pickWordsForStage(id, spec);
  save.stagePlans[id] = words; persistSave(); return words;
}
function buildLevelFromWords(words, seed){
  const rng = mulberry32(seed);
  return { rows: words.map(w => ({ word:w, letters:scrambleIntervalExpansion([...w], rng), found:false })) };
}
function getDailyPlan(dateStr){
  const spec = { wordCount:4, minLen:3, maxLen:6 };
  const ex = save.dailyPlans[dateStr];
  if(ex && ex.length >= spec.wordCount) return ex;
  const rng = mulberry32(parseInt(dateStr.replace(/-/g,"")) + 555);
  const candidates = DICT.filter(w => w.length >= spec.minLen && w.length <= spec.maxLen);
  const exclude = new Set();
  Object.values(save.stagePlans).forEach(arr => arr.forEach(w => exclude.add(normalize(w))));
  let pool = candidates.filter(w => !exclude.has(normalize(w)));
  const shuffled = shuffleWithRng(pool, rng);
  const chosen = [], local = new Set();
  for(const w of shuffled){
    const nw = normalize(w);
    if(local.has(nw)) continue;
    local.add(nw); chosen.push(w);
    if(chosen.length >= spec.wordCount) break;
  }
  save.dailyPlans[dateStr] = chosen; persistSave(); return chosen;
}

/* وضعیت بازی */
let currentStage = 1, gameMode = "stage", dailyDateStr = null, level = null;
let selected = [], isDragging = false, currentRowIdx = -1, focusedRow = -1;
let hintAvailable = 3, mistakes = 0, score = 0, lives = 3;
let timeLeft = 90, maxTime = 90, timerInterval = null, gameOver = false;
let bonusFound = new Set(), currentStars = 0;

const boardEl = document.getElementById("board");
const lineLayer = document.getElementById("lineLayer");
const boardWrap = document.getElementById("boardWrap");

function renderAll(){ renderBoard(); renderHud(); updateWordDisplay(); drawLines(); }
function renderBoard(){
  boardEl.innerHTML = "";
  level.rows.forEach((row, rIdx) => {
    const rowEl = document.createElement("div");
    rowEl.className = "word-row";
    if(row.found) rowEl.classList.add("found");
    if(rIdx === focusedRow && !row.found) rowEl.classList.add("focused");
    rowEl.dataset.row = rIdx;
    const letters = row.found ? [...row.word] : row.letters;
    letters.forEach((ch, cIdx) => {
      const cell = document.createElement("div");
      cell.className = "cell";
      if(row.found) cell.classList.add("found");
      if(isSelected(rIdx, cIdx)) cell.classList.add("selected");
      cell.textContent = ch;
      cell.dataset.row = rIdx; cell.dataset.col = cIdx;
      rowEl.appendChild(cell);
    });
    boardEl.appendChild(rowEl);
  });
}
function renderHud(){
  document.getElementById("stageNum").textContent = gameMode === "daily" ? "روزانه" : fa(currentStage);
  document.getElementById("hearts").textContent = "❤️".repeat(Math.max(0,lives)) + "🖤".repeat(Math.max(0,3-lives));
  const hb = document.getElementById("hintBtn");
  hb.textContent = "💡 راهنما (" + fa(Math.max(0,hintAvailable)) + ")";
  hb.disabled = hintAvailable <= 0;
  updateTimerUI();
}
function updateTimerUI(){
  const pct = Math.max(0, Math.min(100, (timeLeft/maxTime)*100));
  const fill = document.getElementById("timerFill");
  fill.style.width = pct + "%";
  fill.className = "timer-fill" + (timeLeft<=15?" danger":timeLeft<=35?" warn":"");
  document.getElementById("timerText").textContent = "⏱️ " + fa(Math.ceil(timeLeft));
}
function isSelected(r,c){ return selected.some(s => s.row===r && s.col===c); }
function updateWordDisplay(){
  const el = document.getElementById("wordDisplay");
  if(selected.length === 0){ el.textContent = "با انگشت روی حروف بکش"; el.classList.add("empty"); return; }
  const row = level.rows[selected[0].row];
  el.textContent = selected.map(s => row.letters[s.col]).join("");
  el.classList.remove("empty");
}
function drawLines(){
  const wrapRect = boardWrap.getBoundingClientRect();
  lineLayer.setAttribute("viewBox", `0 0 ${wrapRect.width} ${wrapRect.height}`);
  lineLayer.innerHTML = "";
  if(selected.length < 2) return;
  const pts = selected.map(s => {
    const el = boardEl.querySelector(`.cell[data-row="${s.row}"][data-col="${s.col}"]`);
    if(!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left - wrapRect.left + r.width/2, y: r.top - wrapRect.top + r.height/2 };
  }).filter(Boolean);
  if(pts.length < 2) return;
  const path = document.createElementNS("http://www.w3.org/2000/svg","path");
  path.setAttribute("d", pts.map((p,i)=>(i===0?"M":"L")+p.x+" "+p.y).join(" "));
  path.setAttribute("fill","none"); path.setAttribute("stroke","#fde68a");
  path.setAttribute("stroke-width","8"); path.setAttribute("stroke-linecap","round");
  path.setAttribute("opacity","0.9");
  lineLayer.appendChild(path);
}
function getTodayStr(){
  const d = new Date();
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,'0')+"-"+String(d.getDate()).padStart(2,'0');
}
function renderStageSelector(){
  const box = document.getElementById("stageRow");
  box.innerHTML = "";
  const today = getTodayStr();
  const dailyBtn = document.createElement("button");
  dailyBtn.className = "stage-btn daily-btn";
  if(gameMode === "daily") dailyBtn.classList.add("current");
  if(save.lastDailyDate === today) dailyBtn.classList.add("done");
  dailyBtn.textContent = "📅 روزانه";
  dailyBtn.addEventListener("click", () => {
    if(save.lastDailyDate === today){ setMsg("چالش امروز را تمام کردی! فردا برگرد",""); return; }
    showDailyModal();
  });
  box.appendChild(dailyBtn);
  for(let id=1; id<=TOTAL_STAGES; id++){
    const btn = document.createElement("button");
    btn.className = "stage-btn";
    btn.textContent = fa(id);
    if(save.stars[id]) btn.classList.add("done");
    if(gameMode === "stage" && id === currentStage) btn.classList.add("current");
    if(id > save.unlocked) btn.classList.add("locked");
    btn.addEventListener("click", () => {
      if(id <= save.unlocked) startStage(id);
      else setMsg("اول مرحله‌های قبل را تمام کن","bad");
    });
    box.appendChild(btn);
  }
}
function setMsg(text, cls){
  const el = document.getElementById("msg");
  el.textContent = text; el.className = "msg" + (cls ? " " + cls : "");
}
function showRowClue(rIdx){
  if(!level || rIdx < 0 || rIdx >= level.rows.length) return;
  const row = level.rows[rIdx];
  if(row.found) return;
  const first = [...row.word][0];
  setMsg("ردیف " + fa(rIdx+1) + " · کلمه " + fa(row.word.length) + " حرفی · با «" + first + "» شروع می‌شود", "");
}
function focusRow(rIdx){
  if(!level || rIdx < 0 || rIdx >= level.rows.length) return;
  if(level.rows[rIdx].found) return;
  focusedRow = rIdx;
  renderBoard();
  showRowClue(rIdx);
  /* روشن کردن ملایم حرف اول */
  const first = [...level.rows[rIdx].word][0];
  const rowEl = boardEl.querySelector(`.word-row[data-row="${rIdx}"]`);
  if(rowEl){
    [...rowEl.children].forEach(cell => {
      if(cell.textContent === first){
        cell.classList.add("hint-glow");
        setTimeout(() => cell.classList.remove("hint-glow"), 1400);
      }
    });
  }
}
function getCellFromPoint(x, y){
  const el = document.elementFromPoint(x, y);
  if(!el) return null;
  const cell = el.closest(".cell");
  if(!cell) return null;
  return { row:+cell.dataset.row, col:+cell.dataset.col, el:cell };
}

boardWrap.addEventListener("pointerdown", e => {
  if(gameOver || !level) return;
  initAudio();
  if(audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  if(musicOn && !musicTimer) startMusic();
  const info = getCellFromPoint(e.clientX, e.clientY);
  if(!info) return;
  const row = level.rows[info.row];
  if(row.found) return;
  focusRow(info.row);
  isDragging = true; currentRowIdx = info.row;
  selected = [{ row:info.row, col:info.col }];
  boardWrap.setPointerCapture(e.pointerId);
  sfxLetter(); vibrate(8);
  renderBoard(); updateWordDisplay(); drawLines();
});
boardWrap.addEventListener("pointermove", e => {
  if(!isDragging) return;
  const info = getCellFromPoint(e.clientX, e.clientY);
  if(!info || info.row !== currentRowIdx) return;
  const row = level.rows[info.row];
  if(row.found || isSelected(info.row, info.col)) return;
  selected.push({ row:info.row, col:info.col });
  sfxLetter(); vibrate(6);
  renderBoard(); updateWordDisplay(); drawLines();
});
boardWrap.addEventListener("pointerup", () => {
  if(!isDragging) return;
  isDragging = false; checkSwipe();
});
boardWrap.addEventListener("pointercancel", () => {
  if(!isDragging) return;
  isDragging = false; selected = []; currentRowIdx = -1;
  renderBoard(); updateWordDisplay(); drawLines();
});

function checkSwipe(){
  if(selected.length < 3){
    selected = []; currentRowIdx = -1;
    renderBoard(); updateWordDisplay(); drawLines();
    if(focusedRow >= 0 && level && !level.rows[focusedRow].found) showRowClue(focusedRow);
    return;
  }
  const rIdx = selected[0].row;
  const row = level.rows[rIdx];
  const letters = selected.map(s => row.letters[s.col]).join("");
  const norm = normalize(letters);
  if(norm === normalize(row.word)){
    row.found = true;
    const pts = baseScore(row.word) * 2;
    score += pts;
    timeLeft = Math.min(maxTime, timeLeft + 6);
    sfxSuccess(); vibrate([20,30,40]);
    setMsg("آفرین! «" + row.word + "» درست شد! +" + fa(pts) + " +۶ ثانیه","good");
    const rect = boardWrap.getBoundingClientRect();
    pointsFloat(rect.left + rect.width/2, rect.top + rect.height/2 - 20, "+" + fa(pts));
    selected = []; currentRowIdx = -1;
    const nextUnfound = level.rows.findIndex(r => !r.found);
    focusedRow = nextUnfound;
    renderAll();
    if(level.rows.every(r => r.found)) setTimeout(() => endGame(true), 450);
    else if(nextUnfound >= 0) showRowClue(nextUnfound);
    return;
  }
  if(DICT_NORM.has(norm) && !bonusFound.has(norm)){
    bonusFound.add(norm);
    const pts = Math.round(baseScore(norm) * 0.5);
    score += pts; timeLeft = Math.min(maxTime, timeLeft + 2);
    addCoins(5); sfxSuccess(); sfxCoin();
    const r2 = boardWrap.getBoundingClientRect();
    coinFloat(r2.left + r2.width/2, r2.top + 60, "+۵ 🪙");
    setMsg("کلمه جایزه! «" + letters + "» +" + fa(pts) + " امتیاز و +۵ سکه","good");
    selected = []; currentRowIdx = -1; renderAll(); return;
  }
  lives--; timeLeft = Math.max(0, timeLeft - 3);
  sfxError(); vibrate([30,50,30]);
  setMsg("«" + letters + "» درست نیست! (-۱ جان، -۳ ثانیه)","bad");
  selected.forEach(s => {
    const el = boardEl.querySelector(`.cell[data-row="${s.row}"][data-col="${s.col}"]`);
    if(el){ el.classList.add("shake"); setTimeout(()=>el.classList.remove("shake"),420); }
  });
  selected = []; currentRowIdx = -1; renderAll();
  if(lives <= 0 || timeLeft <= 0) setTimeout(() => endGame(false), 400);
}
function baseScore(w){
  const l = w.length;
  return l===3?100:l===4?200:l===5?350:l===6?550:l===7?800:1100;
}
function pointsFloat(x,y,t){
  const el = document.createElement("div");
  el.className = "points-float"; el.textContent = t;
  el.style.left = x+"px"; el.style.top = y+"px";
  document.body.appendChild(el); setTimeout(()=>el.remove(),1000);
}
function coinFloat(x,y,t){
  const el = document.createElement("div");
  el.className = "coin-float"; el.textContent = t;
  el.style.left = x+"px"; el.style.top = y+"px";
  document.body.appendChild(el); setTimeout(()=>el.remove(),1200);
}

/* دکمه‌ها و راهنما */
document.getElementById("hintBtn").addEventListener("click", () => {
  if(gameOver || !level) return;
  if(hintAvailable <= 0){ setMsg("راهنماهای این مرحله تمام شد","bad"); return; }
  let target = null;
  if(focusedRow >= 0 && level.rows[focusedRow] && !level.rows[focusedRow].found){
    target = { row: level.rows[focusedRow], idx: focusedRow };
  } else {
    const unf = level.rows.map((r,i)=>({row:r,idx:i})).filter(o=>!o.row.found);
    if(!unf.length){ setMsg("همه کلمه‌ها پیدا شدند","good"); return; }
    target = unf[0];
  }
  hintAvailable--; timeLeft = Math.max(0, timeLeft - 5); renderHud();
  focusedRow = target.idx;
  const firstLetter = [...target.row.word][0];
  renderBoard();
  const rowEl = boardEl.querySelector(`.word-row[data-row="${target.idx}"]`);
  if(rowEl){
    [...rowEl.children].forEach(cell => {
      if(cell.textContent === firstLetter){
        cell.classList.add("hint-glow");
        setTimeout(()=>cell.classList.remove("hint-glow"), 3500);
      }
    });
  }
  setMsg("راهنمای ردیف " + fa(target.idx+1) + ": کلمه " + fa(target.row.word.length) + " حرفی با «" + firstLetter + "» شروع می‌شود (-۵ ثانیه)","good");
});

document.getElementById("clearBtn").addEventListener("click", () => {
  if(gameOver) return;
  selected = []; currentRowIdx = -1;
  renderBoard(); updateWordDisplay(); drawLines();
  if(focusedRow >= 0 && level && !level.rows[focusedRow].found) showRowClue(focusedRow);
  else setMsg("انتخاب پاک شد","");
});

/* فروشگاه و مودال‌ها */
const shopOverlay = document.getElementById("shopOverlay");
const buyCoinsOverlay = document.getElementById("buyCoinsOverlay");
const dailyOverlay = document.getElementById("dailyOverlay");
const mapOverlay = document.getElementById("mapOverlay");
const appearanceOverlay = document.getElementById("appearanceOverlay");

document.getElementById("shopBtn").addEventListener("click", () => {
  if(gameOver){ setMsg("اول مرحله را تمام کن","bad"); return; }
  updateCoinDisplay(); refreshShopItems(); shopOverlay.classList.add("show");
});
function refreshShopItems(){
  document.querySelectorAll(".shop-item").forEach(btn => {
    if(btn.dataset.item === "life" && lives >= 3) btn.classList.add("disabled");
    else btn.classList.remove("disabled");
  });
}
document.querySelectorAll(".shop-item").forEach(btn => {
  btn.addEventListener("click", () => {
    const item = btn.dataset.item;
    if(item === "shuffle"){
      if(spendCoins(20)){
        level.rows.forEach(row => {
          if(row.found) return;
          row.letters = scrambleIntervalExpansion([...row.word], mulberry32(Date.now()+Math.random()*9999));
        });
        sfxCoin(); renderBoard(); setMsg("حروف شافل شد","good"); refreshShopItems();
      } else setMsg("سکه کافی نیست","bad");
    } else if(item === "hint"){
      if(spendCoins(30)){ hintAvailable++; renderHud(); sfxCoin(); setMsg("+۱ راهنما اضافه شد","good"); refreshShopItems(); }
      else setMsg("سکه کافی نیست","bad");
    } else if(item === "time"){
      if(spendCoins(40)){ timeLeft += 30; updateTimerUI(); sfxCoin(); setMsg("+۳۰ ثانیه","good"); refreshShopItems(); }
      else setMsg("سکه کافی نیست","bad");
    } else if(item === "life"){
      if(lives >= 3){ setMsg("جان پر است","bad"); return; }
      if(spendCoins(50)){ lives++; renderHud(); sfxCoin(); setMsg("+۱ جان اضافه شد","good"); refreshShopItems(); }
      else setMsg("سکه کافی نیست","bad");
    }
  });
});
document.getElementById("shopClose").addEventListener("click", ()=>shopOverlay.classList.remove("show"));
document.getElementById("buyCoinsBtn").addEventListener("click", ()=>{
  shopOverlay.classList.remove("show"); buyCoinsOverlay.classList.add("show");
});
document.getElementById("buyCoinsClose").addEventListener("click", ()=>buyCoinsOverlay.classList.remove("show"));

function showDailyModal(){
  if(save.lastDailyDate === getTodayStr()){ setMsg("چالش امروز را تمام کردی — فردا بیا!","good"); return; }
  dailyOverlay.classList.add("show");
}
document.getElementById("dailyStart").addEventListener("click", ()=>{ dailyOverlay.classList.remove("show"); startDaily(); });
document.getElementById("dailyCancel").addEventListener("click", ()=>dailyOverlay.classList.remove("show"));

const MAP_REGIONS = [
  { from:1, to:8, title:"بخش ۱", sub:"مرحله‌های آغازین" },
  { from:9, to:16, title:"بخش ۲", sub:"کلمات تازه" },
  { from:17, to:24, title:"بخش ۳", sub:"چالش بیشتر" },
  { from:25, to:32, title:"بخش ۴", sub:"کلمات طولانی" },
  { from:33, to:40, title:"بخش ۵", sub:"استادانه" },
  { from:41, to:50, title:"بخش ۶", sub:"فاتحان بسراق" }
];
function openMap(){ renderMap(); mapOverlay.classList.add("show"); }
function renderMap(){
  const body = document.getElementById("mapBody");
  body.innerHTML = "";
  MAP_REGIONS.forEach(reg => {
    const div = document.createElement("div");
    div.className = "map-region";
    div.innerHTML = `<h3>${reg.title}</h3><p>${reg.sub}</p>`;
    const grid = document.createElement("div");
    grid.className = "map-stages";
    for(let id=reg.from; id<=reg.to; id++){
      const btn = document.createElement("button");
      btn.className = "map-stage";
      if(gameMode === "stage" && id === currentStage) btn.classList.add("current");
      if(id > save.unlocked) btn.classList.add("locked");
      const st = save.stars[id] || 0;
      btn.innerHTML = `<span>${fa(id)}</span><span class="mstars">${st ? "★".repeat(st) : "☆"}</span>`;
      btn.addEventListener("click", ()=>{
        mapOverlay.classList.remove("show");
        if(id <= save.unlocked) startStage(id);
        else setMsg("اول مرحله‌های قبل را تمام کن","bad");
      });
      grid.appendChild(btn);
    }
    div.appendChild(grid); body.appendChild(div);
  });
}
document.getElementById("mapBtn").addEventListener("click", openMap);
document.getElementById("mapClose").addEventListener("click", ()=>mapOverlay.classList.remove("show"));

function updateAppearanceUI(){
  document.getElementById("themeLight").classList.toggle("active", !save.darkMode);
  document.getElementById("themeDark").classList.toggle("active", !!save.darkMode);
  document.querySelectorAll("[data-season]").forEach(b => b.classList.toggle("active", b.dataset.season === (save.season || "auto")));
  document.querySelectorAll("[data-skin]").forEach(b => b.classList.toggle("active", b.dataset.skin === save.skin));
  document.getElementById("skinRubyBtn").innerHTML = '<span class="swatch" style="background:#be123c"></span>یاقوت انار' + (save.ownedSkins.includes("ruby")?"":" (۸۰🪙)");
  document.getElementById("skinGoldBtn").innerHTML = '<span class="swatch" style="background:#ca8a04"></span>طلایی نوروز' + (save.ownedSkins.includes("gold")?"":" (۱۵۰🪙)");
}
document.getElementById("appearanceBtn").addEventListener("click", ()=>{ updateAppearanceUI(); appearanceOverlay.classList.add("show"); });
document.getElementById("appearanceClose").addEventListener("click", ()=>appearanceOverlay.classList.remove("show"));
document.getElementById("themeLight").addEventListener("click", ()=>{ save.darkMode=false; persistSave(); applyAppearance(); });
document.getElementById("themeDark").addEventListener("click", ()=>{ save.darkMode=true; persistSave(); applyAppearance(); });
document.querySelectorAll("[data-season]").forEach(b => b.addEventListener("click", ()=>{ save.season=b.dataset.season; persistSave(); applyAppearance(); }));
document.querySelectorAll("[data-skin]").forEach(b => b.addEventListener("click", ()=>{
  const skin = b.dataset.skin;
  if(save.ownedSkins.includes(skin)){ save.skin=skin; persistSave(); applyAppearance(); }
  else {
    const price = skin === "ruby" ? 80 : 150;
    if(spendCoins(price)){ save.ownedSkins.push(skin); save.skin=skin; persistSave(); applyAppearance(); sfxCoin(); }
    else setMsg("سکه کافی نیست","bad");
  }
}));

async function shareWin(){
  const text = `🏆 من در بازی «بسراق» ${gameMode==="daily"?"چالش روزانه":"مرحله "+fa(currentStage)} را با ${fa(score)} امتیاز و ${"⭐".repeat(currentStars)} تمام کردم! 🎮`;
  if(navigator.share){ try { await navigator.share({ title:"بسراق", text }); return; } catch(e){} }
  try { await navigator.clipboard.writeText(text); setMsg("متن اشتراک کپی شد!","good"); } catch(e){ alert(text); }
}
document.getElementById("shareWinBtn").addEventListener("click", shareWin);
document.getElementById("shareBtn").addEventListener("click", ()=>{
  const text = "🎮 بازی «بسراق» — بازی کلمه‌سازی دری! امتحان کن";
  if(navigator.share) navigator.share({ title:"بسراق", text }).catch(()=>{});
  else { try { navigator.clipboard.writeText(text); setMsg("متن اشتراک کپی شد!","good"); } catch(e){ setMsg("اشتراک پشتیبانی نمی‌شود","bad"); } }
});

function startTimer(){
  if(timerInterval) clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if(gameOver) return;
    timeLeft -= 0.25;
    if(timeLeft <= 0){ timeLeft=0; updateTimerUI(); endGame(false); return; }
    updateTimerUI();
  }, 250);
}

function startStage(id){
  if(timerInterval){ clearInterval(timerInterval); timerInterval = null; }
  gameMode = "stage"; currentStage = id;
  hintAvailable = 3; mistakes = 0; score = 0; lives = 3;
  selected = []; currentRowIdx = -1; focusedRow = -1; isDragging = false;
  bonusFound = new Set(); gameOver = false; currentStars = 0;
  const plan = getStagePlan(id);
  level = buildLevelFromWords(plan, id * 7919 + 13);
  maxTime = 28 + 11 * level.rows.length; timeLeft = maxTime;
  renderAll(); renderStageSelector(); updateCoinDisplay();
  setMsg("روی یک ردیف انگشت بگذار تا حرف اولش را بگوید","");
  document.getElementById("overlay").classList.remove("show");
  startTimer();
}
function startDaily(){
  if(timerInterval){ clearInterval(timerInterval); timerInterval = null; }
  gameMode = "daily"; dailyDateStr = getTodayStr();
  hintAvailable = 3; mistakes = 0; score = 0; lives = 3;
  selected = []; currentRowIdx = -1; focusedRow = -1; isDragging = false;
  bonusFound = new Set(); gameOver = false; currentStars = 0;
  const plan = getDailyPlan(dailyDateStr);
  level = buildLevelFromWords(plan, parseInt(dailyDateStr.replace(/-/g,"")));
  maxTime = 90; timeLeft = maxTime;
  renderAll(); renderStageSelector(); updateCoinDisplay();
  setMsg("چالش روزانه — همه کلمات را پیدا کن و +۵۰ سکه بگیر","good");
  document.getElementById("overlay").classList.remove("show");
  startTimer();
}

function buildStars(c){
  const box = document.getElementById("stars");
  box.innerHTML = "";
  for(let i=0;i<3;i++){
    const s = document.createElement("span");
    s.textContent = "★";
    if(i >= c) s.className = "dim";
    box.appendChild(s);
  }
}
function endGame(won){
  if(gameOver) return;
  gameOver = true;
  if(timerInterval){ clearInterval(timerInterval); timerInterval = null; }
  const overlay = document.getElementById("overlay");
  const nextBtn = document.getElementById("nextBtn");
  const coinGain = document.getElementById("coinGain");
  if(won){
    const stars = mistakes === 0 && timeLeft > maxTime*0.3 ? 3 : mistakes <= 3 ? 2 : 1;
    currentStars = stars;
    let gained = stars===3?45:stars===2?30:15;
    if(mistakes === 0) gained += 10;
    let dailyBonus = 0;
    if(gameMode === "daily" && save.lastDailyDate !== dailyDateStr){
      dailyBonus = 50; save.lastDailyDate = dailyDateStr; gained += 50;
    }
    if(gameMode === "stage"){
      save.best[currentStage] = Math.max(save.best[currentStage]||0, score);
      save.stars[currentStage] = Math.max(save.stars[currentStage]||0, stars);
      if(currentStage >= save.unlocked) save.unlocked = Math.min(currentStage+1, TOTAL_STAGES);
    }
    addCoins(gained); sfxCoin(); buildStars(stars);
    document.getElementById("modalTitle").textContent = gameMode==="daily"?"چالش روزانه تمام شد! 🎉":"آفرین! 🎉";
    document.getElementById("modalText").textContent = "امتیاز: " + fa(score) + " · اشتباهات: " + fa(mistakes) + " · زمان: " + fa(Math.ceil(timeLeft)) + " ثانیه";
    coinGain.style.display = "inline-block";
    coinGain.innerHTML = "🪙 +" + fa(gained) + " سکه" + (dailyBonus?" (شامل +۵۰ جایزه روزانه!)":"");
    if(gameMode === "stage" && currentStage < TOTAL_STAGES){
      nextBtn.style.display = "block";
      nextBtn.textContent = "مرحله بعد →";
      nextBtn.onclick = ()=>{ overlay.classList.remove("show"); startStage(currentStage+1); };
    } else nextBtn.style.display = "none";
    sfxWin(); vibrate([50,30,50,30,80]);
  } else {
    buildStars(0);
    document.getElementById("modalTitle").textContent = lives<=0?"جان‌ها تمام شد!":"زمان تمام شد!";
    document.getElementById("modalText").textContent = "امتیاز: " + fa(score) + " · کلمات پیدا شده: " + fa(level.rows.filter(r=>r.found).length) + " از " + fa(level.rows.length);
    coinGain.style.display = "none"; nextBtn.style.display = "none";
    sfxLose(); vibrate([80,60,120]);
  }
  overlay.classList.add("show");
  renderStageSelector(); renderHud();
}

document.getElementById("playAgain").addEventListener("click", ()=>{
  document.getElementById("overlay").classList.remove("show");
  if(gameMode==="daily") startDaily(); else startStage(currentStage);
});
document.getElementById("resetBtn").addEventListener("click", ()=>{
  if(gameMode==="daily") startDaily(); else startStage(currentStage);
});
document.getElementById("musicBtn").addEventListener("click", toggleMusic);

let titleTaps = 0, titleTapTimer = null;
document.getElementById("titleEl").addEventListener("click", ()=>{
  titleTaps++;
  if(titleTapTimer) clearTimeout(titleTapTimer);
  titleTapTimer = setTimeout(()=>{ titleTaps=0; }, 1500);
  if(titleTaps >= 7){ titleTaps=0; addCoins(500); sfxCoin(); setMsg("🎁 ۵۰۰ سکه تستی اضافه شد!","good"); }
});

document.addEventListener("pointerdown", ()=>{
  initAudio();
  if(audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  if(musicOn && !musicTimer) startMusic();
}, { once:true });
window.addEventListener("resize", ()=>drawLines());

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js').catch(()=>{});
  });
}

loadSave();
applyAppearance();
updateCoinDisplay();
startStage(1);
