/* Each printed ticket has a permanent issue number and its own foil pattern. */
window.GLBBirthdayCard=function(edition){
 const make=(tag,cls,txt)=>{const n=document.createElement(tag);n.className=cls;if(txt)n.textContent=txt;return n;};
 const {birthday_issue:issue,issue_year:year,design}=edition.facts;
 const wrapper=make('div','birthday-print'),button=make('button','birthday-ticket');
 button.type='button';const front=make('span','birthday-face'),back=make('span','birthday-face birthday-back');
 const serial='Ticket '+String(issue).padStart(5,'0');
 const accent=parseInt(design.slice(0,4),16)%360;
 button.style.setProperty('--ticket-ink','hsl('+accent+' 35% 23%)');
 const photo=make('img','birthday-photo');photo.src=edition.front_image;photo.alt='OGWA Stadium, home of the Spokane Alloys';
 const stripes=make('span','birthday-foil');stripes.setAttribute('aria-hidden','true');
 const colors=['#ecc878','#b8d8c6','#b79166','#eadfbe'];
 let offset=0;const stops=[];
 for(const digit of design){const n=parseInt(digit,16);stops.push(colors[n%4]+' '+offset+'px '+(offset+2+(n>>2))+'px');offset+=2+(n>>2);}
 stripes.style.backgroundImage='repeating-linear-gradient(68deg,'+stops.join(',')+')';
 front.append(make('span','birthday-brand','FIELDSTOCK'),photo,stripes,make('strong','birthday-head','Birthday at OGWA'),make('span','birthday-sub','Spokane Alloys · '+year),make('span','birthday-stub',serial+'   •   1/1'));
 back.append(make('span','birthday-brand','FIELDSTOCK'),make('strong','birthday-head','Birthday admission'),make('span','birthday-text','A seat at OGWA Stadium for your birthday. This ticket’s foil pattern and issue number belong to a single FIELDSTOCK insert.'),make('span','birthday-stub',serial+'   •   1/1'));
 const flip=shown=>{front.hidden=shown;back.hidden=!shown;button.setAttribute('aria-pressed',String(shown));button.setAttribute('aria-label',serial+' · Birthday at OGWA · '+(shown?'back':'front')+'. Flip card');};
 button.append(front,back);flip(false);button.onclick=()=>flip(!front.hidden);
 wrapper.append(button);return wrapper;
};