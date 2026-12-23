(()=>{
 const scene=document.querySelector('#scene'),panel=document.querySelector('#panel'),list=document.querySelector('#list'),toggle=document.querySelector('#toggle');
 const points=[["trophy","The trophy on the cooler",84,56,"87,48 100,48 100,60 87,60"],["lenny","Lenny Bell",46,53,"46,13 66,12 75,32 85,65 65,92 20,96 26,51 0,45 0,35 44,28","Lenny can tell from the way a driver slows down that they’re about to ask for a closer spot.","lenny-story"]].map(([key,title,x,y,shape,story,anchor],i)=>({key,title,x,y,shape,story,anchor,n:i+1,id:'BIR-LENNY-TROPHY',state:story?'story':'loading'}));
 const labels={story:'Story',open:'Open to claim',approved:'Published',pending:'Under review',loading:'Checking…',unknown:'Status unavailable'};
 const el=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
 let active;
 function mark(p){
   for(const b of [p.pin,p.item]){
     b.dataset.state=p.state;b.setAttribute('aria-pressed',String(p===active));
     b.setAttribute('aria-label',p.n+'. '+p.title+' · '+labels[p.state]);
   }
   p.label.textContent=labels[p.state];
 }
 function show(p){
   active=p;points.forEach(mark);
   const status=el('small',p.n+' / '+points.length+'   ·   '+labels[p.state]);status.className='tag';
   panel.replaceChildren(status,el('h2',p.title));
   const link=(label,href)=>{const a=el('a',label+' →');a.className='cta';a.href=href;panel.append(a)};
   if(p.story){panel.append(el('p',p.story));link('Meet Lenny','#'+p.anchor)}
   else if(p.state==='approved')link('Read the approved entry',GLBRecords.href(p.id));
   else if(p.state==='open'){
     panel.append(el('p',p.row.prompt));link('Claim the trophy','contribute.html?artifact_id='+p.id+'#contribute');
     panel.append(el('p','Sign in to submit your entry for Board review.'));
   }else if(p.state==='pending')panel.append(el('p','The GLB Board is reviewing an entry for this detail.'));
   else if(p.state==='unknown'){panel.append(el('p','We couldn’t check this claim.'));const b=el('button','Retry ↻');b.onclick=refresh;panel.append(b)}
 }
 function select(p){
   history.replaceState(null,'','#'+p.key);show(p);
   if(panel.getBoundingClientRect().bottom>innerHeight || panel.getBoundingClientRect().top<0)panel.scrollIntoView({block:"nearest"});
 }
 for(const p of points){
   const shape=document.createElementNS('http://www.w3.org/2000/svg','polygon');
   shape.setAttribute('points',p.shape);shape.onclick=()=>select(p);scene.querySelector('svg').append(shape);
   p.pin=el('button','');p.pin.className='pin';p.pin.style.left=p.x+'%';p.pin.style.top=p.y+'%';p.pin.append(el('span',p.n));scene.append(p.pin);
   p.item=el('button','');const num=el('b',p.n);num.className='num';const name=el('strong',p.title);p.label=el('small','');name.append(p.label);p.item.append(num,name);list.append(p.item);
   p.pin.onclick=p.item.onclick=()=>select(p);mark(p);
 }
 toggle.onclick=()=>{const clean=scene.classList.toggle('clean');toggle.textContent=clean?'Show markers':'Hide markers';toggle.setAttribute('aria-pressed',String(clean));};
 function route(){const point=points.find(p=>'#'+p.key===location.hash);if(point){if(scene.classList.contains('clean'))toggle.click();select(point)}}
 addEventListener('hashchange',route);route();
 async function refresh(){
   try{
     const [states,data]=await Promise.all([GLBRecords.read('rpc/glb_photo_claims',{}),fetch('data/artifacts/creative-artifacts.json',{cache:'no-store'}).then(r=>r.json())]);
     for(const p of points.filter(p=>!p.story)){
       p.row=data.artifacts.find(a=>a.artifact_id===p.id);
       p.state=states.find(s=>s.artifact_id===p.id)?.state||'unknown';
       if(p.state==='open'&&!p.row?.claim_open)p.state='unknown';
     }
   }catch{for(const p of points)if(!p.story)p.state='unknown'}
   points.forEach(mark);if(active&&!active.story)show(active);
 }
 refresh();addEventListener('pageshow',e=>{if(e.persisted)refresh()});
})();
