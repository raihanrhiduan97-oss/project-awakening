const STORAGE_KEY = "awakening_v01_state";
const QUESTS = [
  {id:"pushup",name:"Push-up",target:"10 reps",xp:5,kind:"reps"},
  {id:"situp",name:"Sit-up",target:"10 reps",xp:5,kind:"reps"},
  {id:"pullup",name:"Pull-up",target:"3 reps",xp:8,kind:"reps"},
  {id:"cycling",name:"Indoor cycling",target:"10 minutes",xp:8,kind:"minutes"},
  {id:"stepper",name:"Indoor stepper",target:"5 minutes",xp:8,kind:"minutes"}
];
const PRAYERS = [
  {id:"fajr",name:"Fajr"},{id:"dhuhr",name:"Dhuhr"},{id:"asr",name:"Asr"},
  {id:"maghrib",name:"Maghrib"},{id:"isha",name:"Isha"}
];
const SKILLS = [
 {id:"power_strike",branch:"ASSAULT",name:"Power Strike",level:5,req:{atk:1},effect:"+5 ATK",bonus:{atk:5},desc:"Strengthens basic attack output."},
 {id:"battle_instinct",branch:"ASSAULT",name:"Battle Instinct",level:10,req:{atk:3},prereq:"power_strike",effect:"+8 ATK",bonus:{atk:8},desc:"Further increases attack power."},
 {id:"iron_wall",branch:"GUARDIAN",name:"Iron Wall",level:5,req:{def:1},effect:"+5 DEF",bonus:{def:5},desc:"Improves resistance against incoming damage."},
 {id:"vital_core",branch:"GUARDIAN",name:"Vital Core",level:10,req:{hp:2},prereq:"iron_wall",effect:"+30 HP",bonus:{hp:30},desc:"Expands the Hunter's health capacity."},
 {id:"mana_well",branch:"ARCANE",name:"Mana Well",level:5,req:{mp:1},effect:"+30 MP",bonus:{mp:30},desc:"Increases the Hunter's mana reserve."},
 {id:"arcane_focus",branch:"ARCANE",name:"Arcane Focus",level:10,req:{mp:3},prereq:"mana_well",effect:"+8 ATK",bonus:{atk:8},desc:"Improves magical output and skill potency."}
];
const ARMORY_ITEMS = [
 {id:"rookie_blade",name:"Rookie Blade",slot:"Weapon",rarity:"Common",stats:{atk:5},level:1,set:"Rookie Set",desc:"A reliable starter weapon."},
 {id:"rookie_hood",name:"Rookie Hood",slot:"Helmet",rarity:"Common",stats:{def:2,hp:10},level:1,set:"Rookie Set",desc:"Basic head protection."},
 {id:"rookie_vest",name:"Rookie Vest",slot:"Chest Armor",rarity:"Common",stats:{def:3,hp:20},level:1,set:"Rookie Set",desc:"Light training armour."},
 {id:"rookie_gloves",name:"Rookie Grips",slot:"Gloves",rarity:"Common",stats:{atk:2},level:1,set:"Rookie Set",desc:"Simple combat gloves."},
 {id:"rookie_boots",name:"Rookie Boots",slot:"Boots",rarity:"Common",stats:{def:2},level:1,set:"Rookie Set",desc:"Lightweight field boots."},
 {id:"shadowfang",name:"Shadowfang Blade",slot:"Weapon",rarity:"Epic",stats:{atk:35,crit:5},level:15,set:"Shadow Monarch Set",desc:"A blade that hums with shadow energy."},
 {id:"monarch_chest",name:"Monarch's Chestplate",slot:"Chest Armor",rarity:"Legendary",stats:{def:45,hp:100},level:30,set:"Shadow Monarch Set",desc:"Armour forged for a monarch."},
 {id:"monarch_helm",name:"Monarch's Visage",slot:"Helmet",rarity:"Legendary",stats:{def:20,hp:50},level:30,set:"Shadow Monarch Set",desc:"A crown-like helm of the abyss."}
];
const EQUIP_SLOTS=["Weapon","Helmet","Chest Armor","Gloves","Boots","Ring","Necklace"];
const DEFAULT = {
  level:1,xp:0,totalXp:0,steps:0,activity:0,
  hp:100,mp:100,atk:20,def:10,cp:100,
  attributePoints:0,allocatedAttributes:{atk:0,def:0,hp:0,mp:0},trainingRewardDate:"",
  unlockedSkills:[],
  armory:{capacity:20,inventory:["rookie_blade","rookie_hood","rookie_vest","rookie_gloves","rookie_boots"],equipped:{},upgrades:{},materials:{monster_core:0,upgrade_stone:0},upgradeAttempts:0},
  missions:[],missionHistory:[], profile:{}, quests:{},prayers:{},quranPages:0,fastedToday:false,fastingDays:0,questDate:new Date().toDateString(),
  discipline:{streak:0,status:"NOT RECORDED",offenses:0,weekKey:"",debuff:null,recovery:false},
  dungeon:{active:false,lastTick:null,battles:0,kills:0,coins:0,report:"No battle report yet."}
};
let state = loadState();
function normalizeState(saved){
  saved=saved&&typeof saved==="object"?saved:{};
  return {
    ...JSON.parse(JSON.stringify(DEFAULT)),
    ...saved,
    missions: Array.isArray(saved.missions) ? saved.missions : [],
    profile:{...DEFAULT.profile,...(saved.profile||{})},
    missionHistory: Array.isArray(saved.missionHistory) ? saved.missionHistory : [],
    quests: { ...DEFAULT.quests, ...(saved.quests || {}) },
    prayers: { ...DEFAULT.prayers, ...(saved.prayers || {}) },
    discipline: { ...DEFAULT.discipline, ...(saved.discipline || {}) },
    dungeon: { ...DEFAULT.dungeon, ...(saved.dungeon || {}) },
    allocatedAttributes: { ...DEFAULT.allocatedAttributes, ...(saved.allocatedAttributes || {}) },
    unlockedSkills: Array.isArray(saved.unlockedSkills) ? saved.unlockedSkills : [],
    armory:{...DEFAULT.armory,...(saved.armory||{}),inventory:Array.isArray(saved.armory?.inventory)?saved.armory.inventory:[...DEFAULT.armory.inventory],equipped:{...DEFAULT.armory.equipped,...(saved.armory?.equipped||{})},upgrades:{...(saved.armory?.upgrades||{})},materials:{...DEFAULT.armory.materials,...(saved.armory?.materials||{})}}
  };
}
function loadState(){
  try { return normalizeState(JSON.parse(localStorage.getItem(STORAGE_KEY)||"{}")); }
  catch(error){ return normalizeState({}); }
}
let firebaseDb=null, firebaseAuth=null, signedInUser=null, stateReady=false, saveTimer=null, appSetupDone=false;
function save(){
  if(firebaseDb && signedInUser && stateReady){
    clearTimeout(saveTimer);
    saveTimer=setTimeout(async()=>{
      try{
        const payload=JSON.parse(JSON.stringify(state));
        const raw=JSON.stringify(payload);
        if(raw.length>950000) throw new Error("Your Hunter data is too large for one secure database record. Remove large mission evidence files first.");
        await firebaseDb.collection("users").doc(signedInUser.uid).collection("private").doc("state").set({state:payload,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});
        setCloudStatus("SYNCED",true);
      }catch(err){console.error("Cloud save failed",err);setCloudStatus("SYNC ERROR",false);}
    },650);
  } else if(!window.AWAKENING_FIREBASE_CONFIG){
    localStorage.setItem(STORAGE_KEY,JSON.stringify(state));
  }
}
function setCloudStatus(label,ok){
  const node=document.getElementById("cloudStatus");
  if(node){node.textContent=label;node.style.color=ok?"#75d6b0":"#ff8c8c";}
}
function xpNeeded(level){return 100 + (level-1)*35;}
function rankFor(level){if(level<=10)return "E-CLASS";if(level<=20)return "D-CLASS";if(level<=30)return "C-CLASS";if(level<=50)return "B-CLASS";if(level<=75)return "A-CLASS";if(level<=100)return "S-CLASS";if(level<=150)return "SS-CLASS";return "NATIONAL LEVEL";}
function addXP(amount){state.xp+=amount;state.totalXp+=amount;while(state.xp>=xpNeeded(state.level)){state.xp-=xpNeeded(state.level);state.level++;}save();render();}
function todayKey(){return new Date().toDateString();}
function weekKey(){const d=new Date();const day=(d.getDay()+6)%7;d.setDate(d.getDate()-day);return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();}
function ensureDaily(){if(state.questDate!==todayKey()){state.questDate=todayKey();state.quests={};state.prayers={};state.quranPages=0;state.fastedToday=false;state.steps=0;state.activity=0;state.discipline.status="NOT RECORDED";save();}}
function showDialog(html){const dialog=document.getElementById("actionDialog");document.getElementById("dialogContent").innerHTML=html;if(!dialog.open)dialog.showModal();}
function calculateStats(){
 const a=state.allocatedAttributes||DEFAULT.allocatedAttributes;
 const bonus={atk:0,def:0,hp:0,mp:0};
 (state.unlockedSkills||[]).forEach(id=>{
   const skill=SKILLS.find(s=>s.id===id);
   if(skill)Object.entries(skill.bonus).forEach(([key,value])=>bonus[key]+=value);
 });
 state.atk=20+(a.atk||0)*2+bonus.atk;
 state.def=10+(a.def||0)*2+bonus.def;
 state.hp=100+(a.hp||0)*10+bonus.hp;
 state.mp=100+(a.mp||0)*10+bonus.mp;
 const gear={atk:0,def:0,hp:0,mp:0,crit:0};
 Object.values(state.armory?.equipped||{}).forEach(id=>{const item=ARMORY_ITEMS.find(x=>x.id===id);if(item){const lv=state.armory.upgrades[id]||0;Object.entries(item.stats).forEach(([k,v])=>{if(k in gear)gear[k]+=v+((k==="atk"||k==="def")?lv*3:lv*5);});}});
 const setCounts={};Object.values(state.armory?.equipped||{}).forEach(id=>{const item=ARMORY_ITEMS.find(x=>x.id===id);if(item?.set)setCounts[item.set]=(setCounts[item.set]||0)+1;});
 Object.entries(setCounts).forEach(([name,count])=>{if(count>=4){gear.atk+=10;gear.def+=10;gear.hp+=50;}else if(count>=2){gear.atk+=5;gear.def+=5;}});
 state.atk=20+(a.atk||0)*2+bonus.atk+gear.atk;
 state.def=10+(a.def||0)*2+bonus.def+gear.def;
 state.hp=100+(a.hp||0)*10+bonus.hp+gear.hp;
 state.mp=100+(a.mp||0)*10+bonus.mp+gear.mp;
 state.cp=100+(a.atk||0)*3+(a.def||0)*3+(a.hp||0)*2+(a.mp||0)*2+bonus.atk*2+bonus.def*2+bonus.hp+bonus.mp+gear.atk*2+gear.def*2+gear.hp+gear.mp+gear.crit*2;
}
function skillPointsEarned(){return Math.floor(state.level/5);}
function skillPointsAvailable(){return Math.max(0,skillPointsEarned()-(state.unlockedSkills||[]).length);}
function canUnlockSkill(skill){
 const a=state.allocatedAttributes||DEFAULT.allocatedAttributes;
 const prereq=!skill.prereq||(state.unlockedSkills||[]).includes(skill.prereq);
 const stats=Object.entries(skill.req).every(([key,value])=>(a[key]||0)>=value);
 return state.level>=skill.level && prereq && stats && skillPointsAvailable()>0;
}
function renderAttributes(){
 const points=state.attributePoints||0;
 document.getElementById("attributePoints").textContent=points+" POINTS";
 const root=document.getElementById("attributeList");root.innerHTML="";
 const rows=[
  {key:"atk",label:"ATK",desc:"+2 Attack Power / point"},
  {key:"def",label:"DEF",desc:"+2 Defence / point"},
  {key:"hp",label:"HP",desc:"+10 Health / point"},
  {key:"mp",label:"MP",desc:"+10 Mana / point"}
 ];
 rows.forEach(row=>{
  const item=document.createElement("div");item.className="attribute-row";
  item.innerHTML=`<div class="attribute-info"><b>${row.label}</b><small>${row.desc}</small><em>Allocated: ${state.allocatedAttributes[row.key]||0}</em></div><button class="allocate-btn" ${points<=0?"disabled":""}>＋</button>`;
  item.querySelector("button").addEventListener("click",()=>{
   if((state.attributePoints||0)<=0)return;
   state.attributePoints--;state.allocatedAttributes[row.key]=(state.allocatedAttributes[row.key]||0)+1;
   save();render();
  });
  root.appendChild(item);
 });
}
function renderSkillTree(){
 document.getElementById("skillPoints").textContent=skillPointsAvailable()+" SKILL POINTS";
 const root=document.getElementById("skillTree");root.innerHTML="";
 const branches=[
  {id:"ASSAULT",name:"ASSAULT",subtitle:"Attack power and offensive growth",icon:"⚔"},
  {id:"GUARDIAN",name:"GUARDIAN",subtitle:"Defence and survivability",icon:"⬡"},
  {id:"ARCANE",name:"ARCANE",subtitle:"Mana and special ability potential",icon:"✧"}
 ];
 branches.forEach(branch=>{
  const section=document.createElement("div");section.className="skill-branch "+branch.id.toLowerCase();
  section.innerHTML=`<div class="branch-head"><span class="branch-icon">${branch.icon}</span><div><b>${branch.name}</b><small>${branch.subtitle}</small></div></div>`;
  SKILLS.filter(s=>s.branch===branch.id).forEach(skill=>{
   const unlocked=(state.unlockedSkills||[]).includes(skill.id);
   const available=canUnlockSkill(skill);
   const reqs=[`LEVEL ${skill.level}`,...Object.entries(skill.req).map(([k,v])=>`${k.toUpperCase()} ${v}+`)];
   if(skill.prereq){const prev=SKILLS.find(s=>s.id===skill.prereq);reqs.push("Requires "+(prev?prev.name:skill.prereq));}
   const node=document.createElement("div");node.className="skill-node "+(unlocked?"unlocked":available?"available":"locked");
   node.innerHTML=`<div class="skill-node-main"><div><b>${skill.name}</b><small>${skill.desc}</small><em>${skill.effect} · PASSIVE</em><small class="skill-req">${unlocked?"UNLOCKED":reqs.join(" · ")}</small></div><button class="skill-unlock" ${(!available||unlocked)?"disabled":""}>${unlocked?"✓":"UNLOCK"}</button></div>`;
   node.querySelector("button").addEventListener("click",()=>{if(!canUnlockSkill(skill))return;state.unlockedSkills.push(skill.id);save();render();});
   section.appendChild(node);
  });
  root.appendChild(section);
 });
}
function renderQuests(){
 const list=document.getElementById("questList");list.innerHTML="";
 QUESTS.forEach(q=>{const done=!!state.quests[q.id];const row=document.createElement("div");row.className="quest"+(done?" done":"");
 row.innerHTML=`<input type="checkbox" id="${q.id}" ${done?"checked":""}><label for="${q.id}"><b>${q.name}</b><small class="exercise-target">${q.target}</small></label><small>+${q.xp} XP</small>`;
 row.querySelector("input").addEventListener("change",e=>{state.quests[q.id]=e.target.checked;if(e.target.checked)addXP(q.xp);else{state.xp=Math.max(0,state.xp-q.xp);state.totalXp=Math.max(0,state.totalXp-q.xp);save();render();}renderQuests();});list.appendChild(row);});
 const count=QUESTS.filter(q=>state.quests[q.id]).length;document.getElementById("questCount").textContent=`${count} / ${QUESTS.length}`;
 if(count===QUESTS.length && state.trainingRewardDate!==todayKey()){
   state.attributePoints=(state.attributePoints||0)+1;
   state.trainingRewardDate=todayKey();
 }
 renderWorship();
}
function renderWorship(){
 const prayerList=document.getElementById("prayerList");
 prayerList.innerHTML="";
 PRAYERS.forEach(p=>{
   const checked=!!state.prayers[p.id];
   const label=document.createElement("label");
   label.className="prayer-chip"+(checked?" checked":"");
   label.innerHTML=`<input type="checkbox" ${checked?"checked":""}><span>${p.name}</span>`;
   label.querySelector("input").addEventListener("change",e=>{state.prayers[p.id]=e.target.checked;save();renderWorship();});
   prayerList.appendChild(label);
 });
 document.getElementById("quranProgress").textContent=`${state.quranPages} / 1 PAGE`;
 const gate=PRAYERS.every(p=>state.prayers[p.id]) && state.quranPages>=1;
 const gateEl=document.getElementById("worshipGate");
 gateEl.textContent=gate?"BONUS ELIGIBLE":"GATE INCOMPLETE";
 gateEl.className="pill "+(gate?"blue":"warning");
 document.getElementById("fastingLabel").textContent=state.fastedToday?"Fast recorded today":"Fasting not recorded today";
 document.getElementById("fastingStatus").textContent=state.fastedToday?"RECORDED":"OPTIONAL LOG";
}
function armoryItem(id){return ARMORY_ITEMS.find(x=>x.id===id);}
function inventoryCount(){return state.armory.inventory.length;}
function setBonus(){
 const counts={};Object.values(state.armory.equipped).forEach(id=>{const item=armoryItem(id);if(item?.set)counts[item.set]=(counts[item.set]||0)+1;});
 return Object.entries(counts).filter(([name,n])=>n>=2).map(([name,n])=>({name,n,bonus:n>=4?"+10 ATK · +10 DEF · +50 HP":"+5 ATK · +5 DEF"}));
}

function renderArmory(){
 const a=state.armory;const slotGlyph={"Weapon":"⚔","Helmet":"⛑","Chest Armor":"🛡","Gloves":"♜","Boots":"🥾","Ring":"◉","Necklace":"✧"};const equipped=EQUIP_SLOTS.map(slot=>{const id=a.equipped[slot],item=id&&armoryItem(id),lv=id?(a.upgrades[id]||0):0;return `<div class="gear-slot"><div class="gear-icon">${slotGlyph[slot]||"✦"}</div><div><small>${slot.toUpperCase()}</small><b>${item?item.name:"Empty slot"}</b><em>${item?item.rarity+" · +"+lv:"No equipment"}</em></div>${item?`<button class="armory-btn" data-unequip="${slot}">UNEQUIP</button>`:""}</div>`;}).join("");
 const inv=a.inventory.map(id=>{const item=armoryItem(id);if(!item)return "";const lv=a.upgrades[id]||0;const isEquipped=Object.values(a.equipped).includes(id);const stats=Object.entries(item.stats).map(([k,v])=>`+${v+(k==="atk"||k==="def"?lv*3:lv*5)} ${k.toUpperCase()}`).join(" · ");return `<article class="item-card rarity-${item.rarity.toLowerCase()}"><div class="item-top"><span>${item.rarity.toUpperCase()}</span><small>${item.slot.toUpperCase()}</small></div><div class="item-art">${({"Weapon":"⚔","Helmet":"⛑","Chest Armor":"🛡","Gloves":"♜","Boots":"🥾","Ring":"◉","Necklace":"✧"})[item.slot]||"✦"}</div><b>${item.name}</b><p>${stats}</p><small>Req. Level ${item.level} · ${item.set||"No set"}</small><div class="item-actions"><button class="armory-btn" data-equip="${id}" ${isEquipped||state.level<item.level?"disabled":""}>${isEquipped?"EQUIPPED":state.level<item.level?"LEVEL LOCK":"EQUIP"}</button><button class="armory-btn upgrade" data-upgrade="${id}" ${lv>=10?"disabled":""}>UPGRADE +${lv}</button><button class="armory-btn dismantle" data-dismantle="${id}" ${isEquipped?"disabled":""}>DISMANTLE</button></div></article>`;}).join("");
 const sets=setBonus().map(x=>`<div class="set-bonus"><b>${x.name}</b><span>${x.n} pieces equipped</span><em>${x.bonus}</em></div>`).join("")||`<p class="armory-muted">Equip 2 or more pieces from the same set to activate a bonus.</p>`;
 const stones=a.materials.upgrade_stone||0,cores=a.materials.monster_core||0;
 showDialog(`<div class="armory-view"><div class="armory-title"><div class="eyebrow">HUNTER ARMORY</div><h2>Equipment & Inventory</h2><p>Manage your loadout, improve gear and build your set.</p></div><div class="armory-summary"><span>INVENTORY <b>${inventoryCount()} / ${a.capacity}</b></span><span>COINS <b>${state.dungeon.coins}</b></span><span>UPGRADE STONES <b>${stones}</b></span><span>MONSTER CORES <b>${cores}</b></span></div><h3>ACTIVE LOADOUT</h3><div class="gear-grid">${equipped}</div><h3>SET BONUSES</h3>${sets}<h3>INVENTORY</h3><div class="inventory-grid">${inv||`<p class="armory-muted">Inventory is empty.</p>`}</div><div class="armory-footnote">Capacity: ${a.capacity} item slots. Equipped items remain in inventory and cannot be dismantled. Upgrade chance decreases at higher levels; failed upgrades consume the listed materials but do not destroy the item.</div><button class="secondary-btn full-btn" id="armoryClose">Close Armory</button></div>`);
 document.getElementById("armoryClose").onclick=()=>document.getElementById("actionDialog").close();
 document.querySelectorAll("[data-equip]").forEach(b=>b.onclick=()=>{const id=b.dataset.equip,item=armoryItem(id);if(!item||state.level<item.level)return;const old=a.equipped[item.slot];a.equipped[item.slot]=id;save();render();renderArmory();});
 document.querySelectorAll("[data-unequip]").forEach(b=>b.onclick=()=>{delete a.equipped[b.dataset.unequip];save();render();renderArmory();});
 document.querySelectorAll("[data-upgrade]").forEach(b=>b.onclick=()=>upgradeItem(b.dataset.upgrade));
 document.querySelectorAll("[data-dismantle]").forEach(b=>b.onclick=()=>{const id=b.dataset.dismantle;if(Object.values(a.equipped).includes(id))return;if(!confirm("Dismantle this item into materials?"))return;a.inventory=a.inventory.filter(x=>x!==id);a.materials.monster_core=(a.materials.monster_core||0)+1;a.materials.upgrade_stone=(a.materials.upgrade_stone||0)+1;save();renderArmory();});
}
function upgradeItem(id){
 const a=state.armory,item=armoryItem(id),level=a.upgrades[id]||0;if(!item||level>=10)return;
 const costs={coins:20+level*25,stones:1+Math.floor(level/3)};const chance=Math.max(35,90-level*6);
 showDialog(`<h3>Upgrade ${item.name}</h3><p>Current level: <b>+${level}</b> → <b>+${level+1}</b></p><p>Success chance: <b>${chance}%</b></p><p>Cost: <b>${costs.coins} coins</b> + <b>${costs.stones} Upgrade Stones</b></p><p>Failure: materials are consumed; equipment and current upgrade level are retained.</p><div class="button-row"><button class="secondary-btn" id="upgradeCancel">Cancel</button><button class="primary-btn" id="upgradeConfirm">Attempt Upgrade</button></div>`);
 document.getElementById("upgradeCancel").onclick=()=>renderArmory();
 document.getElementById("upgradeConfirm").onclick=()=>{if(state.dungeon.coins<costs.coins||a.materials.upgrade_stone<costs.stones){showDialog(`<h3>Insufficient resources</h3><p>You need ${costs.coins} coins and ${costs.stones} Upgrade Stones.</p><button class="primary-btn" id="resourceBack">Back</button>`);document.getElementById("resourceBack").onclick=renderArmory;return;}state.dungeon.coins-=costs.coins;a.materials.upgrade_stone-=costs.stones;a.upgradeAttempts++;const success=Math.random()*100<chance;if(success)a.upgrades[id]=level+1;save();showDialog(`<h3>${success?"UPGRADE SUCCESS":"UPGRADE FAILED"}</h3><p>${success?item.name+" is now +"+(level+1)+".":"The upgrade did not take. Your equipment remains at +"+level+"."}</p><button class="primary-btn" id="upgradeDone">Return to Armory</button>`);document.getElementById("upgradeDone").onclick=()=>{render();renderArmory();};};
}
function grantDungeonLoot(kills){
 if(kills<=0)return;const a=state.armory;const rolls=Math.min(3,Math.floor(kills/8));
 for(let i=0;i<rolls;i++){if(Math.random()<0.28&&inventoryCount()<a.capacity){a.materials.upgrade_stone=(a.materials.upgrade_stone||0)+1;}else if(Math.random()<0.12&&inventoryCount()<a.capacity){a.materials.monster_core=(a.materials.monster_core||0)+1;} }
 if(inventoryCount()<a.capacity&&Math.random()<Math.min(.25,kills*.002)){const drops=["rookie_hood","rookie_vest","rookie_gloves","rookie_boots"];const pick=drops[Math.floor(Math.random()*drops.length)];a.inventory.push(pick);}
}

// SPECIAL MISSION BOARD — local prototype module
function escapeHTML(value){
 return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
function missionStatus(m){
 if(m.status==="CLAIMED")return "CLAIMED";
 if(m.status==="FAILED")return "FAILED";
 if(m.status==="COMPLETED")return "AWAITING REVIEW";
 if(m.deadline && m.deadline < new Date().toISOString().slice(0,10))return "OVERDUE";
 return "ACTIVE";
}
function renderMissionBoard(){
 const active=state.missions.filter(m=>!["CLAIMED","FAILED"].includes(m.status));
 const history=state.missionHistory||[];
 const cards=active.map(m=>{
  const status=missionStatus(m),pct=Math.max(0,Math.min(100,Number(m.progress)||0));
  return `<article class="mission-card mission-${status.toLowerCase().replaceAll(" ","-")}">
   <div class="mission-card-head"><span class="mission-rank">${escapeHTML(m.rank)}</span><span class="mission-status">${status}</span></div>
   <h3>${escapeHTML(m.name)}</h3><div class="mission-meta">${escapeHTML(m.category)} · ${escapeHTML(m.deadline||"No deadline")} · +${Number(m.rewardXp)||0} XP</div>
   <p>${escapeHTML(m.objective)}</p>
   <div class="mission-progress-label"><span>PROGRESS</span><b>${pct}%</b></div><div class="mission-progress"><i style="width:${pct}%"></i></div>
   ${m.evidence?`<div class="mission-evidence"><img src="${m.evidence}" alt="Mission evidence"><span>Evidence attached</span></div>`:""}
   <div class="mission-actions">
    ${m.status==="COMPLETED"?`<button class="mission-btn claim" data-claim="${m.id}">REVIEW & CLAIM XP</button>`:`<button class="mission-btn" data-progress="${m.id}">UPDATE PROGRESS</button>`}
    <button class="mission-btn" data-edit="${m.id}">EDIT</button>
    <button class="mission-btn danger" data-fail="${m.id}">FAIL / ARCHIVE</button>
   </div></article>`;
 }).join("");
 const historyRows=history.slice().reverse().map(m=>`<div class="mission-history-row"><div><b>${escapeHTML(m.name)}</b><small>${escapeHTML(m.result)} · ${escapeHTML(m.date||"")}</small></div><strong>${m.result==="CLAIMED"?"+"+(m.rewardXp||0)+" XP":"—"}</strong></div>`).join("");
 showDialog(`<div class="mission-board">
  <div class="mission-board-head"><div><div class="eyebrow">HUNTER OPERATIONS</div><h2>Special Mission Board</h2><p>Create your own challenges and track progress.</p></div><button class="primary-btn" id="createMission">＋ CREATE</button></div>
  <div class="mission-summary"><span>ACTIVE <b>${active.length}</b></span><span>COMPLETED <b>${state.missions.filter(m=>m.status==="COMPLETED").length}</b></span><span>CLAIMED XP <b>${history.filter(m=>m.result==="CLAIMED").reduce((s,m)=>s+(Number(m.rewardXp)||0),0)}</b></span></div>
  <h3>ACTIVE OPERATIONS</h3>${cards||`<div class="mission-empty">No active special missions. Create your first mission to begin.</div>`}
  <h3>MISSION HISTORY</h3>${historyRows||`<p class="armory-muted">Completed and archived missions will appear here.</p>`}
  <p class="mission-note">XP is awarded once only, after you complete the objective and confirm the review. Evidence is optional and stored locally in this browser.</p>
  <button class="secondary-btn full-btn" id="missionClose">Close Board</button>
 </div>`);
 document.getElementById("missionClose").onclick=()=>document.getElementById("actionDialog").close();
 document.getElementById("createMission").onclick=()=>showMissionForm();
 document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>showMissionForm(state.missions.find(m=>m.id===b.dataset.edit)));
 document.querySelectorAll("[data-progress]").forEach(b=>{b.onclick=()=>{const m=state.missions.find(x=>x.id===b.dataset.progress);if(m)showMissionProgress(m);};});
 document.querySelectorAll("[data-claim]").forEach(b=>b.onclick=()=>claimMission(b.dataset.claim));
 document.querySelectorAll("[data-fail]").forEach(b=>b.onclick=()=>archiveMission(b.dataset.fail));
}
function showMissionForm(m=null){
 const editing=!!m;
 showDialog(`<div class="mission-form"><div class="eyebrow">MISSION CONFIGURATION</div><h2>${editing?"Edit":"Create"} Special Mission</h2>
  <label>Mission name<input id="mName" maxlength="70" value="${escapeHTML(m?.name||"")}" placeholder="e.g. Conquer Bukit Selantai"></label>
  <label>Category<select id="mCategory">${["Hiking","Fitness","Health","Discipline","Personal Challenge","Learning","Other"].map(x=>`<option ${m?.category===x?"selected":""}>${x}</option>`).join("")}</select></label>
  <label>Difficulty rank<select id="mRank">${["E-Rank","D-Rank","C-Rank","B-Rank","A-Rank","S-Rank"].map(x=>`<option ${m?.rank===x?"selected":""}>${x}</option>`).join("")}</select></label>
  <label>Mission objective<textarea id="mObjective" maxlength="500" placeholder="Describe exactly what must be achieved">${escapeHTML(m?.objective||"")}</textarea></label>
  <div class="mission-form-row"><label>XP reward<input id="mXP" type="number" min="1" max="1000" value="${Number(m?.rewardXp)||100}"></label><label>Deadline<input id="mDeadline" type="date" value="${escapeHTML(m?.deadline||"")}"></label></div>
  <div class="mission-form-actions"><button class="secondary-btn" id="mCancel">Cancel</button><button class="primary-btn" id="mSave">${editing?"Save Changes":"Create Mission"}</button></div>
 </div>`);
 document.getElementById("mCancel").onclick=renderMissionBoard;
 document.getElementById("mSave").onclick=()=>{
  const name=document.getElementById("mName").value.trim(),objective=document.getElementById("mObjective").value.trim();
  const xp=Math.floor(Number(document.getElementById("mXP").value));
  if(!name||!objective||!Number.isFinite(xp)||xp<1||xp>1000){alert("Enter a mission name, objective and XP reward between 1 and 1000.");return;}
  const data={name,objective,category:document.getElementById("mCategory").value,rank:document.getElementById("mRank").value,rewardXp:xp,deadline:document.getElementById("mDeadline").value};
  if(editing)Object.assign(m,data);else state.missions.push({id:"mission_"+Date.now()+"_"+Math.random().toString(36).slice(2,7),...data,progress:0,status:"ACTIVE",evidence:"",createdAt:Date.now()});
  save();renderMissionBoard();
 };
}
function showMissionProgress(m){
 showDialog(`<div class="mission-form"><div class="eyebrow">MISSION UPDATE</div><h2>${escapeHTML(m.name)}</h2>
  <label>Progress (%)<input id="mProgress" type="number" min="0" max="100" value="${Math.max(0,Math.min(100,Number(m.progress)||0))}"></label>
  <label>Upload evidence image (optional)<input id="mEvidence" type="file" accept="image/*"></label>
  ${m.evidence?`<div class="mission-evidence"><img src="${m.evidence}" alt="Current evidence"><span>Current evidence</span></div>`:""}
  <p class="mission-note">For this prototype, use a compressed image under 700 KB. Evidence stays on this device.</p>
  <div class="mission-form-actions"><button class="secondary-btn" id="mProgressCancel">Cancel</button><button class="primary-btn" id="mProgressSave">Save Progress</button></div>
 </div>`);
 document.getElementById("mProgressCancel").onclick=renderMissionBoard;
 document.getElementById("mProgressSave").onclick=()=>{
  const pct=Math.floor(Number(document.getElementById("mProgress").value));
  if(!Number.isFinite(pct)||pct<0||pct>100){alert("Progress must be between 0 and 100.");return;}
  const file=document.getElementById("mEvidence").files[0];
  const saveProgress=(evidence)=>{m.progress=pct;if(evidence)m.evidence=evidence;if(pct>=100)m.status="COMPLETED";else m.status="ACTIVE";save();renderMissionBoard();};
  if(file){
   if(!file.type.startsWith("image/")||file.size>700*1024){alert("Please choose an image smaller than 700 KB.");return;}
   const reader=new FileReader();reader.onload=()=>saveProgress(reader.result);reader.onerror=()=>alert("Could not read that image.");reader.readAsDataURL(file);
  }else saveProgress("");
 };
}
function claimMission(id){
 const m=state.missions.find(x=>x.id===id);
 if(!m||m.status!=="COMPLETED"||m.rewardClaimed)return;
 showDialog(`<div class="mission-form"><div class="eyebrow">MISSION VERIFICATION</div><h2>Review Mission</h2><p><b>${escapeHTML(m.name)}</b></p><p>Objective: ${escapeHTML(m.objective)}</p><p>Progress: ${m.progress}%</p>${m.evidence?`<div class="mission-evidence"><img src="${m.evidence}" alt="Mission evidence"></div>`:`<p class="mission-note">No evidence attached. You can still self-verify this mission.</p>`}<p>Confirm that the objective has genuinely been completed? Reward: <b>+${m.rewardXp} XP</b>.</p><div class="mission-form-actions"><button class="secondary-btn" id="mReviewBack">Back</button><button class="primary-btn" id="mApprove">Confirm & Claim</button></div></div>`);
 document.getElementById("mReviewBack").onclick=renderMissionBoard;
 document.getElementById("mApprove").onclick=()=>{
  if(m.rewardClaimed)return;
  m.rewardClaimed=true;m.status="CLAIMED";
  state.missionHistory.push({id:m.id,name:m.name,result:"CLAIMED",rewardXp:m.rewardXp,date:new Date().toLocaleDateString()});
  state.missions=state.missions.filter(x=>x.id!==m.id);
  addXP(Number(m.rewardXp)||0);
  renderMissionBoard();
 };
}
function archiveMission(id){
 const m=state.missions.find(x=>x.id===id);if(!m)return;
 if(!confirm("Mark this mission as failed and move it to history? No XP will be awarded."))return;
 m.status="FAILED";state.missionHistory.push({id:m.id,name:m.name,result:"FAILED",rewardXp:0,date:new Date().toLocaleDateString()});
 state.missions=state.missions.filter(x=>x.id!==id);save();renderMissionBoard();
}

function render(){
 ensureDaily();
 calculateStats();
 document.getElementById("hunterTitle").textContent=rankFor(state.level)+" HUNTER";
 document.getElementById("levelText").textContent="LEVEL "+state.level;
 document.getElementById("rankText").textContent=rankFor(state.level);
 document.getElementById("xpText").textContent=`${state.xp} / ${xpNeeded(state.level)} XP`;
 document.getElementById("xpBar").style.width=Math.min(100,state.xp/xpNeeded(state.level)*100)+"%";
 document.getElementById("cpText").textContent="COMBAT POWER "+state.cp;
 ["hp","mp","atk","def"].forEach(k=>document.getElementById(k+"Stat").textContent=state[k]);
 document.getElementById("stepsStat").textContent=Number(state.steps).toLocaleString();
 document.getElementById("activityStat").textContent=state.activity;
 document.getElementById("quranStat").textContent=state.quranPages+"/1";
 document.getElementById("streakPill").textContent=state.discipline.streak+" DAY STREAK";
 document.getElementById("boundaryStatus").textContent=state.discipline.status;
 document.getElementById("dungeonStatus").textContent=state.dungeon.active?"DEPLOYED":"NOT DEPLOYED";
 document.getElementById("dungeonBtn").textContent=state.dungeon.active?"Return Hunter":"Deploy Hunter";
 renderQuests();renderAttributes();renderSkillTree();save();
}
function deployDungeon(){
 if(state.dungeon.active){resolveAFK();state.dungeon.active=false;save();render();showReport();return;}
 state.dungeon.active=true;state.dungeon.lastTick=Date.now();save();render();
 showDialog("<h3>Hunter deployed</h3><p>Your Hunter has entered the E-Rank Training Dungeon. Combat progress will be calculated when you return.</p><button class='primary-btn' id='okDialog'>Understood</button>");
 document.getElementById("okDialog").onclick=()=>document.getElementById("actionDialog").close();
}
function resolveAFK(){
 if(!state.dungeon.active||!state.dungeon.lastTick)return;
 const elapsed=Math.max(0,Date.now()-state.dungeon.lastTick);
 const minutes=Math.min(720,Math.floor(elapsed/60000)); // 12-hour offline cap for prototype
 const kills=Math.floor(minutes/2);const coins=kills*3;
 state.dungeon.kills+=kills;state.dungeon.coins+=coins;state.dungeon.battles+=minutes?1:0;grantDungeonLoot(kills);
 state.dungeon.report=`Offline duration: ${minutes} minutes. Monsters defeated: ${kills}. Coins earned: ${coins}.`;
 state.dungeon.lastTick=Date.now();
}
function showReport(){showDialog(`<h3>AFK Battle Report</h3><p>${state.dungeon.report}</p><p><b>Total kills:</b> ${state.dungeon.kills}<br><b>Dungeon coins:</b> ${state.dungeon.coins}</p><button class="primary-btn" id="okDialog">Close report</button>`);document.getElementById("okDialog").onclick=()=>document.getElementById("actionDialog").close();}
function recordDiscipline(maintained){
 const d=state.discipline;const wk=weekKey();
 if(d.weekKey!==wk){d.weekKey=wk;d.offenses=0;}
 if(maintained){
   d.status="BOUNDARY MAINTAINED";
   d.streak+=1;d.recovery=false;save();render();
   showDialog("<h3>Discipline maintained</h3><p>Your self-discipline streak has been updated. Keep going, one day at a time.</p><button class='primary-btn' id='okDialog'>Continue</button>");
 }else{
   d.status="SLIP RECORDED";d.streak=0;d.offenses+=1;d.recovery=true;
   const pct=[10,25,40,50][Math.min(d.offenses-1,3)];
   const attrs=["ATK","Attack Speed","HP","MP","DEF","Critical Rate","Movement Speed","Skill Cooldown Efficiency"];
   const shuffled=attrs.sort(()=>Math.random()-.5);
   d.debuff={pct,attributes:shuffled.slice(0,2),createdAt:Date.now()};
   save();render();
   showDialog(`<h3>Recovery mission required</h3><p>Weekly offense: ${d.offenses}. Two random Hunter attributes receive a temporary ${pct}% debuff: <b>${d.debuff.attributes.join(" + ")}</b>.</p><p><b>Recovery Mission:</b><br>1. 20 minutes of safe physical activity.<br>2. 10 minutes of honest reflection and a prevention plan.</p><p>Previously earned Health and Worship XP are not removed.</p><button class='primary-btn' id='okDialog'>I acknowledge</button>`);
 }
 document.getElementById("okDialog").onclick=()=>document.getElementById("actionDialog").close();
}
const KAABA={lat:21.422487,lon:39.826206};
let qiblaHeading=null,deviceHeading=null,qiblaWatchId=null;
function bearingToKaaba(lat,lon){
 const toRad=x=>x*Math.PI/180, toDeg=x=>x*180/Math.PI;
 const p1=toRad(lat),p2=toRad(KAABA.lat),dl=toRad(KAABA.lon-lon);
 const y=Math.sin(dl),x=Math.cos(p1)*Math.tan(p2)-Math.sin(p1)*Math.cos(dl);
 return (toDeg(Math.atan2(y,x))+360)%360;
}
function openQiblaCompass(){
 qiblaHeading=null;deviceHeading=null;
 showDialog(`<div class="qibla-view"><div class="eyebrow">ISLAMIC LIFESTYLE TOOL</div><h2>Qibla Compass</h2><p class="muted">Allow location and compass access to find the direction of the Kaaba from your current position.</p><div class="qibla-dial" id="qiblaDial"><div class="qibla-north">N</div><div class="qibla-ring"></div><div class="qibla-needle" id="qiblaNeedle"><span>▲</span></div><div class="qibla-center">☾</div></div><div class="qibla-reading"><div><small>QIBLA BEARING</small><strong id="qiblaBearing">—°</strong></div><div><small>PHONE HEADING</small><strong id="phoneHeading">—°</strong></div></div><div class="qibla-status" id="qiblaStatus">Compass not started.</div><button class="primary-btn full-btn" id="startQibla">Enable location & compass</button><p class="tiny-note">For best accuracy, hold your phone flat, calibrate it by moving it in a figure-eight, and stay away from metal objects, magnets and vehicles. Direction may be affected by device sensor accuracy and magnetic declination.</p><button class="secondary-btn full-btn" id="qiblaClose">Close</button></div>`);
 document.getElementById('startQibla').onclick=startQibla;
 document.getElementById('qiblaClose').onclick=()=>{stopQibla();document.getElementById('actionDialog').close();};
}
function startQibla(){
 const status=document.getElementById('qiblaStatus');
 if(!navigator.geolocation){status.textContent='This browser does not support location services.';return;}
 if(!window.isSecureContext){status.textContent='Location and compass require a secure HTTPS connection (or localhost). Open the hosted PWA rather than the downloaded file.';return;}
 status.textContent='Getting your location…';
 navigator.geolocation.getCurrentPosition(pos=>{
   qiblaHeading=bearingToKaaba(pos.coords.latitude,pos.coords.longitude);
   document.getElementById('qiblaBearing').textContent=Math.round(qiblaHeading)+'°';
   status.textContent='Location found. Waiting for phone compass sensor…';
   activateOrientation();
 },err=>{status.textContent=err.code===1?'Location permission was denied. Allow location access in browser settings.':'Unable to get location. Check GPS/location settings and try again.';},{enableHighAccuracy:true,timeout:15000,maximumAge:60000});
}
function activateOrientation(){
 const listen=()=>{
  window.addEventListener('deviceorientationabsolute',onOrientation,true);
  window.addEventListener('deviceorientation',onOrientation,true);
  const status=document.getElementById('qiblaStatus');if(status)status.textContent='Compass active. Rotate your phone until the arrow points towards the top marker.';
 };
 if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){
   DeviceOrientationEvent.requestPermission().then(result=>{if(result==='granted')listen();else{const s=document.getElementById('qiblaStatus');if(s)s.textContent='Compass permission denied. Enable Motion & Orientation access in browser settings.';}}).catch(()=>{const s=document.getElementById('qiblaStatus');if(s)s.textContent='Could not enable compass sensor. Check browser permissions.';});
 }else if('DeviceOrientationEvent' in window){listen();}else{const s=document.getElementById('qiblaStatus');if(s)s.textContent='This device/browser does not expose a compass sensor. Qibla bearing is shown, but live direction is unavailable.';}
}
function onOrientation(event){
 let heading=null;
 if(typeof event.webkitCompassHeading==='number')heading=event.webkitCompassHeading;
 else if(event.absolute&&typeof event.alpha==='number')heading=(360-event.alpha)%360;
 if(heading===null||!Number.isFinite(heading))return;
 deviceHeading=(heading+360)%360;
 const h=document.getElementById('phoneHeading'),needle=document.getElementById('qiblaNeedle');
 if(h)h.textContent=Math.round(deviceHeading)+'°';
 if(needle&&qiblaHeading!==null)needle.style.transform=`rotate(${qiblaHeading-deviceHeading}deg)`;
 const status=document.getElementById('qiblaStatus');if(status)status.textContent='Live compass active. Keep the phone flat and align the arrow with the top marker.';
}
function stopQibla(){window.removeEventListener('deviceorientationabsolute',onOrientation,true);window.removeEventListener('deviceorientation',onOrientation,true);}


function escapeHtml(value){return String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
function exportHunterData(){
 const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});
 const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="project-awakening-backup-"+new Date().toISOString().slice(0,10)+".json";a.click();URL.revokeObjectURL(url);
}
function showLoginMessage(message){const el=document.getElementById("loginMessage");if(el)el.textContent=message;}
function startPrivateApp(){
 const cfg=window.AWAKENING_FIREBASE_CONFIG||{};
 const configured=cfg.apiKey&&cfg.apiKey!=="REPLACE_API_KEY"&&cfg.projectId&&cfg.projectId!=="REPLACE_PROJECT_ID";
 const gate=document.getElementById("loginGate"),shell=document.getElementById("appShell");
 const authForm=document.getElementById("emailAuthForm");
 const emailInput=document.getElementById("authEmail"),passwordInput=document.getElementById("authPassword");
 const loginBtn=document.getElementById("emailLoginBtn"),registerBtn=document.getElementById("emailRegisterBtn");
 if(!configured){showLoginMessage("Setup required: add the Firebase web configuration in firebase-config.js, then publish the updated files.");loginBtn.disabled=true;registerBtn.disabled=true;return;}
 if(!window.firebase){showLoginMessage("Firebase could not load. Check your internet connection and reload.");return;}
 firebase.initializeApp(cfg);firebaseAuth=firebase.auth();firebaseDb=firebase.firestore();
 const setBusy=(busy)=>{loginBtn.disabled=busy;registerBtn.disabled=busy;loginBtn.textContent=busy?"Please wait…":"Sign in";};
 authForm.addEventListener("submit",async event=>{
  event.preventDefault();const email=emailInput.value.trim(),password=passwordInput.value;
  if(!email||!password){showLoginMessage("Enter your email address and password.");return;}
  setBusy(true);try{await firebaseAuth.signInWithEmailAndPassword(email,password);}
  catch(err){showLoginMessage("Sign-in failed: "+err.message);}finally{setBusy(false);}
 });
 registerBtn.addEventListener("click",async()=>{
  const email=emailInput.value.trim(),password=passwordInput.value;
  if(!email||!password){showLoginMessage("Enter your email address and a password of at least 6 characters.");return;}
  if(password.length<6){showLoginMessage("Password must contain at least 6 characters.");return;}
  setBusy(true);try{await firebaseAuth.createUserWithEmailAndPassword(email,password);}
  catch(err){showLoginMessage("Account creation failed: "+err.message);}finally{setBusy(false);}
 });
 firebaseAuth.onAuthStateChanged(async user=>{
  if(!user){signedInUser=null;stateReady=false;shell.hidden=true;gate.hidden=false;showLoginMessage("Sign in with your authorised email and password, or create your owner account.");return;}
  if(!window.AWAKENING_OWNER_UID||window.AWAKENING_OWNER_UID.indexOf("REPLACE_")===0){
    showLoginMessage("OWNER SETUP: Copy this Firebase Authentication UID into firebase-config.js and Firestore Rules: "+user.uid+". Keep this tab open; after updating the files and rules, reload the app.");return;
  }
  if(user.uid!==window.AWAKENING_OWNER_UID){await firebaseAuth.signOut();showLoginMessage("Access denied. This Hunter System is locked to its owner's email account.");return;}
  signedInUser=user;showLoginMessage("Verifying your private Hunter data…");
  try{
   const ref=firebaseDb.collection("users").doc(user.uid).collection("private").doc("state");const snap=await ref.get();
   if(snap.exists&&snap.data().state){state=normalizeState(snap.data().state);localStorage.removeItem(STORAGE_KEY);}
   else{const legacy=localStorage.getItem(STORAGE_KEY);if(legacy){state=normalizeState(JSON.parse(legacy));await ref.set({state:JSON.parse(JSON.stringify(state)),updatedAt:firebase.firestore.FieldValue.serverTimestamp()});localStorage.removeItem(STORAGE_KEY);}else{state=normalizeState({});await ref.set({state:JSON.parse(JSON.stringify(state)),updatedAt:firebase.firestore.FieldValue.serverTimestamp()});}}
   stateReady=true;if(state.dungeon.active){resolveAFK();state.dungeon.active=false;}
   gate.hidden=true;shell.hidden=false;if(!appSetupDone){setup();appSetupDone=true;}render();setCloudStatus("SYNCED",true);
  }catch(err){console.error(err);shell.hidden=true;gate.hidden=false;showLoginMessage("Could not access your private database. Check Firestore Security Rules and confirm your account UID is authorised. Details: "+err.message);}
 });
}
function setup(){
 document.getElementById("dungeonBtn").addEventListener("click",deployDungeon);
 document.getElementById("battleReportBtn").addEventListener("click",showReport);
 document.getElementById("trainingInfoBtn").addEventListener("click",()=>showDialog(
   "<h3>Hunter Training Guide</h3><p><b>Push-up:</b> 10 repetitions. Use knee or wall push-ups if standard push-ups are too difficult.</p><p><b>Sit-up:</b> 10 controlled repetitions. Stop if you feel back or neck pain; crunches are an alternative.</p><p><b>Pull-up:</b> 3 repetitions. Assisted pull-ups or resistance-band rows are acceptable alternatives if you cannot yet do a full pull-up.</p><p><b>Indoor cycling:</b> 10 minutes at a comfortable, steady pace.</p><p><b>Indoor stepper:</b> 5 minutes at a controlled pace.</p><p>Start with 2–3 strength-training days per week, with recovery between harder sessions. Cycling and stepper intensity should remain comfortable at first. Increase only one target at a time as it becomes manageable.</p><button class='primary-btn' id='okDialog'>Got it</button>"
 ));
 document.getElementById("qiblaOpenBtn").addEventListener("click",openQiblaCompass);
 document.getElementById("quranPlus").addEventListener("click",()=>{state.quranPages++;save();renderWorship();});
 document.getElementById("quranMinus").addEventListener("click",()=>{state.quranPages=Math.max(0,state.quranPages-1);save();renderWorship();});
 document.getElementById("fastingBtn").addEventListener("click",()=>{state.fastedToday=!state.fastedToday;if(state.fastedToday)state.fastingDays=(state.fastingDays||0)+1;else state.fastingDays=Math.max(0,(state.fastingDays||0)-1);save();renderWorship();});
 document.getElementById("maintainedBtn").addEventListener("click",()=>recordDiscipline(true));
 document.getElementById("slipBtn").addEventListener("click",()=>showDialog("<h3>Record a slip?</h3><p>This will reset your discipline streak, trigger a recovery mission and apply a temporary Hunter debuff. Continue only if you are ready to record honestly.</p><div class='button-row'><button class='secondary-btn' id='cancelSlip'>Cancel</button><button class='danger-btn' id='confirmSlip'>Confirm slip</button></div>"));
 document.getElementById("closeDialog").onclick=()=>document.getElementById("actionDialog").close();
 document.getElementById("settingsBtn").onclick=()=>showDialog(`<h3>Private Hunter Settings</h3><p><b>Account:</b> ${escapeHtml(signedInUser?.email||"Email account")}<br><b>Cloud:</b> <span>CONNECTED</span></p><p>Your Hunter data is stored in your private Firestore account and synchronised across your signed-in devices.</p><div class="button-row"><button class="secondary-btn" id="exportHunterData">Export backup</button><button class="danger-btn" id="signOutHunter">Sign out</button></div><button class="primary-btn full-btn" id="okDialog">Close</button>`);
 document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>openView(b.dataset.view)));
 document.getElementById("actionDialog").addEventListener("click",e=>{if(e.target.id==="confirmSlip"){document.getElementById("actionDialog").close();recordDiscipline(false);}if(e.target.id==="cancelSlip")document.getElementById("actionDialog").close();});
 document.addEventListener("click", e => {
  if (e.target.id === "exportHunterData") exportHunterData();
  if (e.target.id === "signOutHunter") firebaseAuth.signOut();
 });}
function openView(view){
 document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
 if(view==="home")return;
 if(view==="armory"){renderArmory();return;}
 if(view==="missions"){renderMissionBoard();return;}
 const content={
  missions:null,
  health:"<h3>Health & Fitness</h3><p>Hunter Daily Training now includes push-ups, sit-ups, pull-ups, indoor cycling and indoor stepper. Next modules: food diary, sleep, body metrics, step tracking and hiking tracker. Automatic background step tracking is not enabled in this prototype.</p>",
  worship:"<h3>Worship Hall</h3><p>Solat, Quran and puasa are tracked in the Islamic Lifestyle panel. Prayer and Quran completion are eligibility conditions for the Daily Completion Bonus only; they do not award individual XP. Fasting is tracked separately.</p><button class='primary-btn full-btn' id='qiblaOpenFromWorship'>☾ Open Qibla Compass</button>",
  armory:null,
  profile:"<h3>Hunter Profile</h3><p>Level: "+state.level+"<br>Rank: "+rankFor(state.level)+"<br>Total XP: "+state.totalXp+"<br>Dungeon coins: "+state.dungeon.coins+"</p><button class='secondary-btn' id='resetDemo'>Sign out</button>"
 };
 showDialog(content[view]||"");
 const qiblaBtn=document.getElementById("qiblaOpenFromWorship");if(qiblaBtn)qiblaBtn.onclick=openQiblaCompass;
 const reset=document.getElementById("resetDemo");if(reset)reset.onclick=()=>firebaseAuth.signOut();
}
// Authentication and cloud state load must complete before the app becomes available.
startPrivateApp();
