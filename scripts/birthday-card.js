/* Each printed ticket has a permanent issue number and its own foil pattern. */
window.GLBBirthdayCard=function(edition){
 const make=(tag,cls,txt)=>{const n=document.createElement(tag);n.className=cls;if(txt)n.textContent=txt;return n;};
 const {birthday_issue:issue,issue_year:year,design}=edition.facts;
 const title=edition.facts.insert_title||'Birthday at OGWA';
 const wrapper=make('div','birthday-print'),button=make('button','birthday-ticket');
 if(edition.facts.insert_title)button.classList.add('birthday-player');
 button.type='button';const front=make('span','birthday-face'),back=make('span','birthday-face birthday-back');
 const serial='Ticket '+String(issue).padStart(5,'0');
 const accent=parseInt(design.slice(0,4),16)%360;
 button.style.setProperty('--ticket-ink','hsl('+accent+' 35% 23%)');
 const photo=make('img','birthday-photo');photo.src=edition.front_image;photo.alt=edition.facts.caption||'OGWA Stadium, home of the Spokane Alloys';
 const stripes=make('span','birthday-foil');stripes.setAttribute('aria-hidden','true');
 const colors=['#ecc878','#b8d8c6','#b79166','#eadfbe'];
 let offset=0;const stops=[];
 for(const digit of design){const n=parseInt(digit,16);stops.push(colors[n%4]+' '+offset+'px '+(offset+2+(n>>2))+'px');offset+=2+(n>>2);}
 stripes.style.backgroundImage='repeating-linear-gradient(68deg,'+stops.join(',')+')';
 front.append(make('span','birthday-brand','FIELDSTOCK'),photo,stripes,make('strong','birthday-head',title),make('span','birthday-sub',(edition.facts.club||'Spokane Alloys')+' · '+year),make('span','birthday-stub',serial+'   •   1/1'));
 back.append(make('span','birthday-brand','FIELDSTOCK'),make('strong','birthday-head',title),make('span','birthday-text',edition.facts.caption||'A seat at OGWA Stadium for your birthday. This ticket’s foil pattern and issue number belong to a single FIELDSTOCK insert.'),make('span','birthday-stub',serial+'   •   1/1'));
 if(edition.front_image.endsWith('-table.webp')){
  front.replaceChildren(photo);
  front.style.cssText='aspect-ratio:auto;border:0;display:block';
  photo.style.cssText='width:100%;height:auto;display:block';
  back.append(stripes);
 }
 const flip=shown=>{front.hidden=shown;if(edition.front_image.endsWith("-table.webp"))front.style.display=shown?"none":"block";back.hidden=!shown;button.setAttribute('aria-pressed',String(shown));button.setAttribute('aria-label',serial+' · '+title+' · '+(shown?'back':'front')+'. Flip card');};
 button.append(front,back);flip(false);button.onclick=()=>flip(!front.hidden);
 wrapper.append(button);return wrapper;
};