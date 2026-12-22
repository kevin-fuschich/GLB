(()=>{
 const scene=document.querySelector('#scene'),panel=document.querySelector('#panel'),list=document.querySelector('#list'),toggle=document.querySelector('#toggle');
 const points=[
 ['woman','Woman beside Darlene',73,38,'92,16 109,16 117,50 125,68 112,98 83,95 83,60 85,33 92,30'],
 ['darlene','Darlene Pruitt',26,39,'37,14 58,13 59,30 70,41 79,65 75,97 35,98 31,59 31,37','Darlene works for Hertz Donuts at the Section 114 fry station. She’s been at this counter since 2019.','pruitt'],
 ['cup','Summer drink',38,64,'46,48 56,48 56,67 46,67'],
 ['box','Hertz Donuts',13,68,'1,56 31,56 31,68 1,70','The box on the wall carries the same name as the ballpark. Darlene sometimes picks up shifts at the Maumee shop.','counter'],
 ['truck','Delivery truck',87,25,'117,17 149,17 150,43 117,41'],
 ['man','Man by the door',48,34,'75,26 83,26 83,42 75,42'],
 ['sign','Parking sign',15,19,'6,5 26,5 26,22 6,22']
 ].map(([key,title,x,y,shape,story,anchor],i)=>({key,title,x,y,shape,story,anchor,n:i+1,id:'TOL-0718-'+key.toUpperCase(),state:story?'story':'loading'}));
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
   const status=el('small',p.n+' / 7   ·   '+labels[p.state]);status.className='tag';
   panel.replaceChildren(status,el('h2',p.title));
   const link=(label,href)=>{const a=el('a',label+' →');a.className='cta';a.href=href;panel.append(a)};
   if(p.story){panel.append(el('p',p.story));link(p.key==='box'?'Visit the counter':'Meet Darlene','#'+p.anchor)}
   else if(p.state==='approved')link('Read the approved entry',GLBRecords.href(p.id));
   else if(p.state==='open'){
     panel.append(el('p',p.row.prompt));link('Claim this artifact','contribute.html?artifact_id='+p.id+'#contribute');
     panel.append(el('p','Sign in to submit your entry for Board review.'));
   }else if(p.state==='pending')panel.append(el('p','The GLB Board is reviewing an entry for this detail.'));
   else if(p.state==='unknown'){panel.append(el('p','We couldn’t check this claim.'));const b=el('button','Retry ↻');b.onclick=refresh;panel.append(b)}
 }
 function select(p){
   history.replaceState(null,'','#'+p.key);show(p);
   if(panel.getBoundingClientRect().bottom>innerHeight || scene.getBoundingClientRect().top<70)
     window.scrollBy(0,Math.min(scene.getBoundingClientRect().top-42,Math.max(0,panel.getBoundingClientRect().bottom-innerHeight+10)));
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
     const [states,data]=await Promise.all([GLBRecords.read('rpc/glb_toledo_photo',{}),fetch('data/artifacts/creative-artifacts.json',{cache:'no-store'}).then(r=>r.json())]);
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
