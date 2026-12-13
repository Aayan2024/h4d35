(() => {
  const $ = (id) => document.getElementById(id);
  const canvas = $('game'), ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const W=960,H=540, world={w:1900,h:1200};
  const ui={screen:$('screen'),hud:$('hud'),dialogue:$('dialogue'),battle:$('battle'),toast:$('toast')};
  // Persistent proximity prompt: make interactions discoverable instead of relying on guesswork.
  const interactHint=document.createElement('div');
  interactHint.id='interact-hint';
  interactHint.className='interact-hint hidden';
  interactHint.setAttribute('aria-live','polite');
  document.querySelector('.game-frame').appendChild(interactHint);
  const names=['Ash','Ember','Moss','Nyx','Rune','Pip','Marlow','Iris','Hex','Clover','Finn','Moth','Jinx','Vale','Sol'];
  const heroes=names.map((name,i)=>({name,src:`assets/characters/hero-${String(i+1).padStart(2,'0')}.png`}));
  const npcDefs=[
    {id:'wizard',name:'THE WIZARD',role:'POTION KEEPER',x:360,y:310,img:'assets/npcs/wizard.png',kind:'wizard'},
    {id:'pirate',name:'THE PIRATE',role:'UNLICENSED FERRYMAN',x:520,y:430,img:'assets/npcs/pirate.png',kind:'pirate'},
    {id:'viking',name:'THE VIKING',role:'GATEKEEPER (ON BREAK)',x:1270,y:360,img:'assets/npcs/viking.png',kind:'viking'},
    {id:'bull',name:'THE BULL',role:'LOCAL PHILOSOPHER',x:1080,y:690,img:'assets/npcs/bull.png',kind:'bull'},
    {id:'princess',name:'THE PRINCESS',role:'CURRENTLY IN DISTRESS',x:1710,y:210,img:'assets/npcs/princess.png',kind:'princess'},
    {id:'dragon',name:'THE DRAGON',role:'FINAL ADMINISTRATOR OF BAD DECISIONS',x:1710,y:390,img:'assets/npcs/dragon.png',kind:'dragon'}
  ];
  const enemies={vampire:{name:'THE VAMPIRE',img:'assets/enemies/vampire.png',hp:3,copy:'A vampire unfolds from the shadows. It looks personally offended by your pulse.'},monster:{name:'THE ROUND MONSTER',img:'assets/enemies/round-monster.png',hp:4,copy:'A round, deeply unpleasant creature blocks the path. It has no visible neck.'}};
  const images={};
  const environment=['dead-tree-1','dead-tree-2','rock-pile','skull-bones','grave-marker','ground-dirt','ground-rocky','bridge-straight','bridge-arched','castle','hut-small','hut-large','well','fence','bones-ground','lava-rock'];
  [...heroes.map(x=>x.src),...npcDefs.map(x=>x.img),...Object.values(enemies).map(x=>x.img),...environment.map(n=>`assets/environment/${n}.png`)].forEach(src=>{const im=new Image();im.src=src;images[src]=im;});
  // Resolve images by their relative path exactly as used above.
  function img(src){return images[src]||null}
  let state='transition', selected=0, player={x:160,y:390,speed:2.35,hp:6,maxHp:6}, keys={}, last=0, potion=false, pirateQuest=false,coinPicked=false,pirateDone=false,vikingQuest=false,messageDelivered=false,vikingDone=false, wizardDone=false, vampireDone=false, monsterDone=false, activeBattle=null, enemyHp=0, battleTurns=0, toastTimer=0;
  const camera={x:0,y:0};
  function showToast(t){$('toast').textContent=t;ui.toast.classList.remove('hidden');clearTimeout(toastTimer);toastTimer=setTimeout(()=>ui.toast.classList.add('hidden'),2200)}
  function setScreen(html){ui.screen.innerHTML=html;ui.screen.classList.remove('hidden')}
  function startSelection(){state='select';setScreen(`<div class="screen-card select-card"><p class="eyebrow">CHOOSE YOUR CHARACTER</p><h1 style="font-size:38px">PICK A <span>SOUL</span></h1><p class="intro-copy">Choose the soul you'll take into the underworld.</p><div class="hero-grid">${heroes.map((h,i)=>`<button class="hero-option ${i===selected?'chosen':''}" data-hero="${i}"><img src="${h.src}" alt=""><span>${h.name}</span></button>`).join('')}</div><div class="select-footer"><span id="selected-name">SELECTED: ${heroes[selected].name}</span><button id="confirm-hero" class="primary">THAT'LL DO →</button></div></div>`);
    ui.screen.querySelectorAll('[data-hero]').forEach(b=>b.addEventListener('click',()=>{selected=+b.dataset.hero;ui.screen.querySelectorAll('.hero-option').forEach(x=>x.classList.toggle('chosen',+x.dataset.hero===selected));$('selected-name').textContent='SELECTED: '+heroes[selected].name}));
    $('confirm-hero').addEventListener('click',showInstructions);
  }
  function showInstructions(){state='instructions';setScreen(`<div class="screen-card"><p class="eyebrow">FIELD MANUAL · PAGE 0</p><h1 style="font-size:42px">BEFORE YOU <span>PERISH</span></h1><p class="intro-copy">Find the wizard and take his potion.<br>Complete the pirate's task to earn safe passage.<br>Survive the vampire and the round monster.<br>Help the Viking, enter the Black Keep and slay the dragon.</p><div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin:18px 0"><span class="keycap">W A S D</span><span class="keycap">↑ ↓ ← →</span><span class="keycap">MOVE</span><span class="keycap">E</span><span class="keycap">INTERACT</span></div><p class="micro">TIP: Follow the red stone path. Press E beside people and objects to interact.</p><button id="begin" class="primary">I ACCEPT MY FATE →</button></div>`);$('begin').addEventListener('click',()=>{state='playing';ui.screen.classList.add('hidden');ui.hud.classList.remove('hidden');if('ontouchstart' in window)$('touch-controls').classList.remove('hidden');updateHud();showToast('THE ASHEN GATE · Find the wizard. Press E nearby.');});}
  function updateHud(){$('health').textContent='♥ '.repeat(player.hp).trim()+'♡ '.repeat(player.maxHp-player.hp).trim();$('inventory').textContent=potion?'✦ POTION':'—';$('location').textContent=player.x<560?'THE ASHEN GATE':player.x<1040?'THE HELL RIVER':player.x<1450?'THE FORGOTTEN MILE':'THE BLACK KEEP'}
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
  function drawEnv(name,x,y,w,h){const im=img(`assets/environment/${name}.png`);if(im&&im.complete&&im.naturalWidth)ctx.drawImage(im,Math.round(x-w/2),Math.round(y-h),w,h)}
  function drawTree(x,y,s=1){drawEnv(s>1.1?'dead-tree-2':'dead-tree-1',x,y,108*s,132*s)}
  function drawSkeleton(x,y){drawEnv('bones-ground',x,y,92,48);drawEnv('skull-bones',x+8,y-10,58,42)}
  function drawHut(x,y){drawEnv('hut-small',x,y,112,102)}
  function drawCastle(x,y){drawEnv('castle',x,y,260,190)}
  function drawWorld(){rect(0,0,world.w,world.h,'#4a1717'); // ground
    // mottled ground grid
    for(let y=0;y<world.h;y+=48)for(let x=0;x<world.w;x+=48){let v=((x*7+y*13)%11);if(v<3)rect(x+5,y+7,13,4,'#552020');if(v===5)rect(x+24,y+27,7,5,'#36191b')}
    // hell river winding band
    ctx.beginPath();ctx.moveTo(650,0);ctx.bezierCurveTo(590,250,790,330,690,570);ctx.bezierCurveTo(640,790,850,920,760,1200);ctx.lineTo(930,1200);ctx.bezierCurveTo(1010,920,820,780,880,570);ctx.bezierCurveTo(980,300,760,200,840,0);ctx.closePath();ctx.fillStyle='#a92319';ctx.fill();ctx.strokeStyle='#ed5930';ctx.lineWidth=8;ctx.stroke();ctx.strokeStyle='#f18a48';ctx.lineWidth=2;ctx.stroke();
    // stone causeways
    drawEnv('bridge-arched',780,345,330,104);drawEnv('bridge-straight',830,845,300,92);
    // path
    ctx.strokeStyle='#98644a';ctx.lineWidth=54;ctx.setLineDash([10,5]);ctx.beginPath();ctx.moveTo(100,390);ctx.lineTo(520,390);ctx.lineTo(780,305);ctx.lineTo(1030,500);ctx.lineTo(1270,500);ctx.lineTo(1500,300);ctx.lineTo(1740,300);ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle='#c08a5b';ctx.lineWidth=3;ctx.stroke();
    // set dressing
    [[120,160],[250,570],[500,180],[550,720],[1010,180],[1150,720],[1430,160],[1550,650],[1800,720],[320,900],[1280,1000]].forEach(([x,y],i)=>drawTree(x,y,1+(i%3)*.12));
    [[400,760],[930,160],[1160,950],[1510,720]].forEach(([x,y])=>drawSkeleton(x,y));
    drawEnv('ground-dirt',360,760,190,120);drawEnv('ground-rocky',980,760,190,120);drawEnv('rock-pile',250,760,130,82);drawEnv('lava-rock',820,575,125,92);drawEnv('well',1090,405,72,76);drawEnv('grave-marker',1450,735,78,92);drawEnv('grave-marker',1510,745,72,86);drawEnv('fence',320,500,150,95);drawEnv('fence',1480,850,170,95);
    drawHut(490,420);drawHut(1080,390);drawHut(1370,680);drawCastle(1740,270);
    if(pirateQuest&&!coinPicked){rect(580,468,12,12,'#f6b844');rect(583,471,6,6,'#fff0a4');}if(vikingQuest&&!messageDelivered){rect(1118,370,16,18,'#5c3327');rect(1114,366,24,5,'#c18a5c');rect(1122,377,8,3,'#f4c99b');}
    // torches and signposts
    [[180,420],[610,390],[990,500],[1430,310],[1660,300]].forEach(([x,y])=>{rect(x,y-22,5,23,'#32201b');rect(x-3,y-29,11,8,'#f06a35');rect(x-1,y-34,7,5,'#ffbd64')});
    // region labels
    ctx.fillStyle='rgba(245,188,145,.45)';ctx.font='11px monospace';ctx.fillText('THE ASHEN GATE',70,90);ctx.fillText('HELL RIVER',675,90);ctx.fillText('THE FORGOTTEN MILE',1030,90);ctx.fillText('THE BLACK KEEP',1590,90);
    // NPCs
    npcDefs.forEach(n=>{if(n.id==='dragon'&&(!vikingDone||state==='won'))return;if(n.id==='princess'&&state!=='won')return;drawSprite(n.img,n.x,n.y,46,58);ctx.fillStyle='#f2c69d';ctx.font='10px monospace';ctx.textAlign='center';ctx.fillText(n.name.replace('THE ',''),n.x,n.y-42);ctx.textAlign='left'});
    if(!vampireDone)drawSprite(enemies.vampire.img,920,505,48,55);if(!monsterDone)drawSprite(enemies.monster.img,1390,500,52,50);
    // princess visible only after boss
  }
  function drawSprite(src,x,y,w,h){const im=img(src);if(im&&im.complete&&im.naturalWidth){ctx.drawImage(im,Math.round(x-w/2),Math.round(y-h),w,h)}else{rect(x-10,y-28,20,28,'#e7b68c');rect(x-12,y-15,24,15,'#39221f')}}
  function drawPlayer(){const h=heroes[selected];drawSprite(h.src,player.x,player.y,42,54);rect(player.x-13,player.y-2,26,3,'#281313')}
  function loop(t){const dt=Math.min(32,t-last||16);last=t;if(state==='playing'){let dx=0,dy=0;if(keys.ArrowLeft||keys.a)dx--;if(keys.ArrowRight||keys.d)dx++;if(keys.ArrowUp||keys.w)dy--;if(keys.ArrowDown||keys.s)dy++;if(dx||dy){const l=Math.hypot(dx,dy);const nx=player.x+dx/l*player.speed*dt/16,ny=player.y+dy/l*player.speed*dt/16;const crossing=(player.x<650&&nx>=650)||(player.x>900&&nx<=900);if(crossing&&(!pirateDone||ny<255||ny>360)){showToast('THE HELL RIVER BLOCKS THE WAY. FIND THE PIRATE.');}else{player.x=nx;player.y=ny;}}player.x=Math.max(30,Math.min(world.w-30,player.x));player.y=Math.max(80,Math.min(world.h-25,player.y));camera.x=Math.max(0,Math.min(world.w-W,player.x-W/2));camera.y=Math.max(0,Math.min(world.h-H,player.y-H/2));updateHud();}updateInteractHint();
    ctx.clearRect(0,0,W,H);ctx.save();ctx.translate(-camera.x,-camera.y);drawWorld();if(state==='playing'||state==='dialogue'||state==='battle')drawPlayer();ctx.restore();requestAnimationFrame(loop)}
  function near(x,y,d=112){return Math.hypot(player.x-x,player.y-y)<d}
  function updateInteractHint(){
    if(state!=='playing'){interactHint.classList.add('hidden');return}
    let hint='';
    if(pirateQuest&&!coinPicked&&near(580,475,86)) hint='E  ·  PICK UP THE LUCKY COIN';
    else if(vikingQuest&&!messageDelivered&&near(1125,390,86)) hint='E  ·  DELIVER THE MESSAGE';
    else {
      const nearby=npcDefs.find(n=>{if(n.id==='dragon'&&(!vikingDone||state==='won'))return false;if(n.id==='princess'&&state!=='won')return false;return near(n.x,n.y,112)});
      if(nearby) hint=`E  ·  TALK TO ${nearby.name}`;
      else if(!vampireDone&&near(920,505,112)) hint='E  ·  CHALLENGE THE VAMPIRE';
      else if(!monsterDone&&near(1390,500,112)) hint='E  ·  CHALLENGE THE MONSTER';
    }
    interactHint.textContent=hint;interactHint.classList.toggle('hidden',!hint);
  }
  function interact(){if(state!=='playing')return;
    if(pirateQuest&&!coinPicked&&near(580,475,86)){coinPicked=true;showToast('LUCKY COIN FOUND · It is sticky.');return}if(vikingQuest&&!messageDelivered&&near(1125,390,86)){messageDelivered=true;showToast('MESSAGE DELIVERED · The mailbox groans.');return}if(near(360,310,112)){wizardTalk();return}if(near(520,430,112)){pirateTalk();return}if(near(1270,360,112)){vikingTalk();return}if(near(1080,690,112)){bullTalk();return}if(near(1710,390)){if(!vikingDone||!pirateDone||!vampireDone||!monsterDone){showToast('THE KEEP IS SEALED. FINISH THE BUSINESS OUTSIDE.');return}dragonTalk();return}
    if(!vampireDone&&near(920,505,82)){beginBattle('vampire');return}if(!vampireDone&&near(1390,500,82)){showToast('THE VAMPIRE GUARDS THIS PASS. DEAL WITH IT FIRST.');return}if(!monsterDone&&near(1390,500,82)){beginBattle('monster');return}if(state==='won'&&near(1710,210)){showToast('THE PRINCESS: I was starting to think you got lost.');return}showToast('NOTHING HERE. JUST THE SOUND OF YOUR OWN BAD DECISIONS.')
  }
  function openDialogue(npc,text,choices){state='dialogue';ui.dialogue.classList.remove('hidden');$('speaker-img').src=npc.img;$('speaker-name').textContent=npc.name;$('speaker-role').textContent=npc.role;$('dialogue-text').textContent=text;const box=$('dialogue-choices');box.innerHTML='';choices.forEach(c=>{const b=document.createElement('button');b.textContent=c.label;b.onclick=()=>c.action();box.appendChild(b)});}
  function closeDialogue(){ui.dialogue.classList.add('hidden');state='playing'}
  function wizardTalk(){if(!wizardDone){openDialogue(npcDefs[0],'Ah. A volunteer. Either brave or unfamiliar with the local mortality rate. The dragon has the princess. Take this potion. It may save your life. It tastes like regret.',[{label:'TAKE THE POTION',action:()=>{potion=true;wizardDone=true;closeDialogue();updateHud();showToast('POTION ACQUIRED · One emergency heal.')}},{label:'WHAT DOES IT DO?',action:()=>{$('dialogue-text').textContent='It heals you. Unless it doesn’t. I am a wizard, not customer support.'}}]);}else openDialogue(npcDefs[0],'Still alive? How inconvenient for the dragon.',[{label:'GOODBYE',action:closeDialogue}]);}
  function pirateTalk(){if(!wizardDone){openDialogue(npcDefs[1],'Arrr. No potion, no passage. I have standards. Very low ones, but standards.',[{label:'I WILL RETURN',action:closeDialogue}]);return}if(!pirateDone){if(coinPicked){openDialogue(npcDefs[1],'My lucky coin! You found it. It is worth absolutely nothing, but sentiment is priceless. Fine, I will mark the safe crossing for you.',[{label:'A DEAL IS A DEAL',action:()=>{pirateDone=true;closeDialogue();showToast('PIRATE TASK COMPLETE · A safe crossing is marked.')}}]);}else{openDialogue(npcDefs[1],'The bridge is washed out. I can ferry you across, but first: fetch my lucky red coin. I dropped it beside that little hut. It is very obviously beside the hut.', [{label:'I WILL FIND IT',action:()=>{pirateQuest=true;closeDialogue();showToast('NEW TASK · Find the pirate’s lucky coin near the hut.')}},{label:'CAN I JUST PAY YOU?',action:()=>{$('dialogue-text').textContent='Do I look like a man with a banking app? Find the coin.'}}]);}}else openDialogue(npcDefs[1],'A deal is a deal. Follow the red stones. And try not to get eaten. It ruins the paperwork.',[{label:'THANKS, PIRATE',action:closeDialogue}]);}
  function vikingTalk(){if(!pirateDone){openDialogue(npcDefs[2],'Halt. I guard the northern pass. The pirate says you are trustworthy. The pirate also once sold me a wooden fish. Prove yourself.',[{label:'I WILL COME BACK',action:closeDialogue}]);return}if(!vikingDone){if(messageDelivered){openDialogue(npcDefs[2],'You delivered the message. Excellent. It says the dragon still owes me money. The Black Keep is open. Try not to die in there.',[{label:'ONWARD',action:()=>{vikingDone=true;closeDialogue();showToast('VIKING TASK COMPLETE · The Black Keep is unsealed.')}}]);}else{openDialogue(npcDefs[2],'I need a message delivered to the old watchtower. It is that hut over there. Put the message in its mailbox and I will open the keep.',[{label:'I WILL DELIVER IT',action:()=>{vikingQuest=true;closeDialogue();showToast('NEW TASK · Deliver the Viking’s message to the mailbox.')}},{label:'WHY NOT GO YOURSELF?',action:()=>{$('dialogue-text').textContent='I am on guard duty. Also, my knees.'}}]);}}else openDialogue(npcDefs[2],'The keep is open. The dragon is in a terrible mood. Do with that information what you will.',[{label:'ONWARD',action:closeDialogue}]);}
  function bullTalk(){openDialogue(npcDefs[3],'MOOOO. Sorry. That is the ancient language for “the path ahead is full of monsters.” I would help, but I am contractually a bull.',[{label:'VERY INFORMATIVE',action:closeDialogue},{label:'MOO TO YOU TOO',action:()=>{$('dialogue-text').textContent='Moooo. We understand each other.'}}]);}
  function dragonTalk(){openDialogue(npcDefs[5],'You crossed the river, bargained with pirates, ran errands for a Viking and survived my security system. I am almost impressed. Almost. The princess stays.',[{label:'LET HER GO',action:()=>{closeDialogue();beginBattle('dragon')}},{label:'I HAVE A POTION',action:()=>{$('dialogue-text').textContent='A potion? Against a dragon? That is adorable.'}}]);}
  function beginBattle(id){activeBattle=id;enemyHp=enemies[id]?.hp||6;battleTurns=0;state='battle';ui.battle.classList.remove('hidden');const e=enemies[id]||{name:'THE DRAGON',img:npcDefs[5].img,copy:'The dragon rises. The whole keep seems to inhale.'};$('enemy-img').src=e.img;$('enemy-name').textContent=e.name;$('battle-copy').textContent=e.copy;updateEnemyBar();}
  function updateEnemyBar(){$('enemy-health-fill').style.width=(enemyHp/(enemies[activeBattle]?.hp||6)*100)+'%'}
  function battleHit(){if(state!=='battle')return;enemyHp--;battleTurns++;if(enemyHp<=0){ui.battle.classList.add('hidden');state='playing';if(activeBattle==='vampire'){vampireDone=true;showToast('VAMPIRE DEFEATED · The path is clear.')}else if(activeBattle==='monster'){monsterDone=true;showToast('THE ROUND MONSTER HAS BEEN DEFEATED.')}else{state='won';setScreen(`<div class="screen-card"><p class="eyebrow">QUEST COMPLETE · SOMEHOW</p><h1 style="font-size:44px">HELL<span>YEAH.</span></h1><p class="intro-copy">The dragon has been defeated. The princess is free.<br>Hellgate will remember your questionable heroism.</p><button id="finish" class="primary">RETURN TO THE UNDERWORLD</button><p class="micro">YOU CAN KEEP EXPLORING. THE DEAD ARE VERY SOCIABLE.</p></div>`);$('finish').onclick=()=>{ui.screen.classList.add('hidden');state='playing';};}return;}if(battleTurns%2===0){player.hp=Math.max(0,player.hp-1);updateHud();if(player.hp===0){ui.battle.classList.add('hidden');state='defeated';setScreen(`<div class="screen-card"><p class="eyebrow">SOUL TEMPORARILY MISPLACED</p><h1>YOU <span>FELL.</span></h1><p class="intro-copy">The underworld has claimed another volunteer.<br>At least the scenery was nice.</p><button id="retry" class="primary">TRY AGAIN</button></div>`);$('retry').onclick=()=>{player.hp=player.maxHp;potion=false;wizardDone=false;pirateQuest=false;coinPicked=false;pirateDone=false;vikingQuest=false;messageDelivered=false;vikingDone=false;vampireDone=false;monsterDone=false;player.x=160;player.y=390;camera.x=0;camera.y=0;state='playing';ui.screen.classList.add('hidden');ui.hud.classList.remove('hidden');if('ontouchstart' in window)$('touch-controls').classList.remove('hidden');updateHud();};return;}}$('battle-copy').textContent='A hit! It swings back. You are both having a terrible day.';updateEnemyBar();}
  function usePotion(){if(!potion){$('battle-copy').textContent='No potion. The wizard would like to remind you that he said to take it.';return}if(player.hp>=player.maxHp){$('battle-copy').textContent='You are already at full health. Save it for a rainy apocalypse.';return}potion=false;player.hp=Math.min(player.maxHp,player.hp+3);updateHud();$('battle-copy').textContent='The potion tastes like burnt cherries. You feel less doomed.';}
  function closeBattle(){if(activeBattle==='dragon')return;ui.battle.classList.add('hidden');state='playing';player.hp=Math.max(1,player.hp-1);updateHud();showToast('YOU RETREATED. YOUR PRIDE TOOK DAMAGE.');}
  $('close-dialogue').addEventListener('click',closeDialogue);$('attack').addEventListener('click',battleHit);$('use-potion').addEventListener('click',usePotion);$('flee').addEventListener('click',closeBattle);
  document.querySelectorAll('[data-key]').forEach(b=>{const key=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();keys[key]=true});['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,()=>keys[key]=false));});
  $('touch-interact').addEventListener('click',interact);
  canvas.addEventListener('click',()=>{if(state!=='playing')return;const targets=[...npcDefs.map(n=>({x:n.x,y:n.y})),{x:920,y:505},{x:1390,y:500},{x:580,y:475},{x:1125,y:390}];if(targets.some(t=>near(t.x,t.y,128)))interact();else showToast('Move closer to a character or object, then press E.');});
  window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys[e.key]=true;keys[k]=true;if(k==='e')interact();if(k==='escape'){if(state==='dialogue')closeDialogue();else if(state==='battle')closeBattle()}});window.addEventListener('keyup',e=>{keys[e.key]=false;keys[e.key.toLowerCase()]=false});
  const transition=$('transition');
  window.setTimeout(()=>{transition.classList.add('done');window.setTimeout(()=>{transition.classList.add('hidden');startSelection();},420);},1500);
  requestAnimationFrame(loop);
})();
