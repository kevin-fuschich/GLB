/* Player records and reusable baseball cards. Years come only from the season index. */
(() => {
  const battingKeys = ['G', 'AB', 'R', 'H', '2B', '3B', 'HR', 'RBI', 'BB', 'K', 'SB'];
  const pitchingKeys = ['G', 'OUTS', 'H', 'R', 'ER', 'BB', 'K', 'HR', 'W', 'L', 'SV'];
  const rate3 = value => value.toFixed(3).replace(/^0/, '');

  async function loadSeasons() {
    const get = async path => {
      const response = await fetch(path, { cache: 'no-store' });
      if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
      return response.json();
    };
    const index = await get('data/season/seasons.json');
    if (index.schema !== 'glb.season-index.v1' || !Array.isArray(index.seasons) || !index.seasons.length)
      throw new Error('Season index unavailable');
    const seasons = await Promise.all(index.seasons.map(async entry => ({
      year: entry.year, players: await get(entry.player_stats_path)
    })));
    return seasons.sort((a, b) => a.year - b.year);
  }

  function careerFor(slug, seasons) {
    const rows = seasons.flatMap(({ year, players }) => players
      .filter(row => row.player === slug)
      .map(row => ({ year, ...row })));
    if (!rows.length) return null;
    const first = rows[rows.length - 1];
    const batting = Object.fromEntries(battingKeys.map(key => [key, 0]));
    const pitching = Object.fromEntries(pitchingKeys.map(key => [key, 0]));
    for (const row of rows) {
      for (const key of battingKeys) batting[key] += Number(row.batting?.[key] || 0);
      for (const key of pitchingKeys) pitching[key] += Number(row.pitching?.[key] || 0);
    }
    const singles = batting.H - batting['2B'] - batting['3B'] - batting.HR;
    const bases = singles + 2 * batting['2B'] + 3 * batting['3B'] + 4 * batting.HR;
    const obp = batting.AB + batting.BB ? (batting.H + batting.BB) / (batting.AB + batting.BB) : 0;
    batting.AVG = batting.AB ? rate3(batting.H / batting.AB) : '.000';
    batting.OPS = batting.AB ? (obp + bases / batting.AB).toFixed(3) : '.000';
    pitching.IP = `${Math.floor(pitching.OUTS / 3)}.${pitching.OUTS % 3}`;
    pitching.ERA = pitching.OUTS ? (27 * pitching.ER / pitching.OUTS).toFixed(2) : null;
    pitching.WHIP = pitching.OUTS ? (3 * (pitching.H + pitching.BB) / pitching.OUTS).toFixed(2) : null;
    return { player: slug, name: first.name, team: first.team, team_slug: first.team_slug,
      position: first.position, seasons: rows, batting, pitching };
  }

  const taipeiCards = {"kaito-ueda":1,"adebayo-olumide":2,"han-wei-tseng":3,"martin-echevarria":4,"dariusz-wierzbik":5,"owen-rasmusson":6,"eric-lawson":7,"jose-ramirez-tpe":8,"david-morales-tpe":9,"hiroto-kuzumi":10,"joaquin-iturriaga":11,"eitan-ben-sasson":12,"tsai-ming-hao":13,"idris-el-amin":14,"miguel-santos-tpe":15};
  const vancouverPortraits = {
    'nico-penfold': {crop:[0,280/1536,1,1200/1536]},
    'silas-boudreau': {},
    'eamon-kerr': {},
    'alejo-santillan': {crop:[0,300/1536,1,1200/1536]}
  };
  function photoPath(player) {
    if (player.teamSlug === 'taipei-neon' && ['kaito-ueda','adebayo-olumide'].includes(player.slug)) return `assets/teams/taipei-neon/images/players/${player.slug}.webp`;
    const expansionSpokanePortraits = new Set(['jonah-sato','rene-bouchard','malachi-boone','tesfaye-mebrahtu','hamza-qureshi','ellis-wren','branislav-vukovic']);
    if (player.teamSlug === 'spokane-alloys' && expansionSpokanePortraits.has(player.slug))
      return `assets/images/players/spokane-alloys/${player.slug}.jpg`;
    const pendingSpokanePortraits = new Set(['dae-hyun-park','miguel-angel-serrano']);
    if (player.teamSlug === 'spokane-alloys' && pendingSpokanePortraits.has(player.slug))
      return 'assets/images/players/spokane-alloys/portrait-pending.svg';
    if (player.teamSlug === 'spokane-alloys' && player.slug === 'benoit-leduc')
      return 'assets/images/players/spokane-alloys/spokane-benoit-leduc.jpg';
    if (player.teamSlug === 'spokane-alloys')
      return `assets/images/players/spokane-alloys/spokane-${player.slug}.png`;
    if (player.teamSlug === 'albuquerque-aeros')
      return `assets/teams/albuquerque-aeros/images/players/albuquerque-${player.slug}${player.slug === 'carmine-sforza' ? '.pthinnng' : ''}.png`;
    if (player.teamSlug === 'durham-gold')
      return `assets/images/players/durham-gold/durham-${player.slug}.jpg`;
    if (player.teamSlug === 'vancouver-current' && vancouverPortraits[player.slug]) return `assets/images/players/vancouver-current/${player.slug}-v2.webp`;
    return null;
  }
  // Display original recovered artwork without altering the source image.
  const recoveredVancouver = {'nico-penfold':47,'silas-boudreau':418,'eamon-kerr':797,'alejo-santillan':1185};
  function recoveredPortrait(player, {photoOnly=false}={}) {
    if (player.teamSlug === 'vancouver-current' && vancouverPortraits[player.slug]) return null;
    const x = player.teamSlug === 'vancouver-current' ? recoveredVancouver[player.slug] : undefined;
    if (x === undefined) return null;
    if (photoOnly) {
      // Exclude the old printed wordmark and nameplate from the shared card face.
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.classList.add('fs-photo-image');
      svg.setAttribute('viewBox',`${x} 84 300 283`);
      svg.setAttribute('preserveAspectRatio','xMidYMid slice');
      svg.setAttribute('role','img');svg.setAttribute('aria-label',player.name || player.slug);
      const image=document.createElementNS(svg.namespaceURI,'image');
      image.setAttribute('href','assets/images/players/vancouver-current/restored-fieldstock-sheet.png');
      image.setAttribute('width','1536');image.setAttribute('height','1024');
      svg.append(image);return svg;
    }
    const frame = document.createElement('span');
    frame.style.cssText = 'display:block;position:relative;overflow:hidden;width:100%;aspect-ratio:300/335;';
    frame.setAttribute('role','img'); frame.setAttribute('aria-label',player.name || player.slug);
    const image=document.createElement('img');
    image.src='assets/images/players/vancouver-current/restored-fieldstock-sheet.png';
    image.alt='';
    image.style.cssText=`position:absolute!important;width:512%!important;max-width:none!important;height:auto!important;left:${-x/3}%;top:${-40/3.35}%;`;
    frame.append(image);return frame;
  }
  const tijuanaCards = {"rafael-montoya":1,"diego-verdugo":2,"esteban-arce":3,"tomas-zepeda":4,"mauricio-cota":5,"ivan-lizarraga":6,"julian-ochoa":7,"sergio-hinojosa":8,"bruno-valdes":9,"matias-camarena":10,"nicolas-paredes":11,"adrian-fierro":12,"emilio-barron":13,"gael-marrufo":14,"cristobal-saucedo":15,"hector-belmonte":16};
  const monterreyCards = {'emilio-zendejas':1,'masato-yanagisawa':2,'kofi-mensah':12,'andres-cazares':15};
  const tijuanaCardArt = {"rafael-montoya": "assets/images/cards/fieldstock/tij-01-rafael-montoya-front-photo.webp", "diego-verdugo": "assets/images/cards/fieldstock/tij-02-diego-verdugo-front-photo.webp", "esteban-arce": "assets/images/cards/fieldstock/tij-03-esteban-arce-front-photo.webp", "tomas-zepeda": "assets/images/cards/fieldstock/tij-04-tomas-zepeda-front-photo.webp", "mauricio-cota": "assets/images/cards/fieldstock/tij-05-mauricio-cota-front-photo.webp", "ivan-lizarraga": "assets/images/cards/fieldstock/tij-06-ivan-lizarraga-front-photo.webp", "julian-ochoa": "assets/images/cards/fieldstock/tij-07-julian-ochoa-front-photo.webp", "sergio-hinojosa": "assets/images/cards/fieldstock/tij-08-sergio-hinojosa-front-photo.webp", "bruno-valdes": "assets/images/cards/fieldstock/tij-09-bruno-valdes-front-photo.webp", "matias-camarena": "assets/images/cards/fieldstock/tij-10-matias-camarena-front-photo.webp", "nicolas-paredes": "assets/images/cards/fieldstock/tij-11-nicolas-paredes-front-photo.webp", "adrian-fierro": "assets/images/cards/fieldstock/tij-12-adrian-fierro-front-photo.webp", "emilio-barron": "assets/images/cards/fieldstock/tij-13-emilio-barron-front-photo.webp", "gael-marrufo": "assets/images/cards/fieldstock/tij-14-gael-marrufo-front-photo.webp", "cristobal-saucedo": "assets/images/cards/fieldstock/tij-15-cristobal-saucedo-front-photo.webp", "hector-belmonte": "assets/images/cards/fieldstock/tij-16-hector-belmonte-front-photo.webp"};
  // Full photographic prints include their own paper edges and surroundings.
  const photographedCards = new Map([
    ['spokane-alloys/kellan-brynden', 'spk-01-kellan-brynden-front.webp'],
    ['spokane-alloys/oskar-svanholm', 'spk-02-oskar-svanholm-front.webp'],
    ['spokane-alloys/mateusz-kasprowicz', 'spk-03-mateusz-kasprowicz-front.webp'],
    ['spokane-alloys/diego-alvarez-mora', 'spk-04-diego-alvarez-mora-front.webp'],
    ['spokane-alloys/lukas-havel', 'spk-05-lukas-havel-front.webp'],
    ['spokane-alloys/caleb-reidman', 'spk-06-caleb-reidman-front.webp'],
    ['spokane-alloys/sergio-ibarra-lugo', 'spk-07-sergio-ibarra-lugo-front.webp'],
    ['spokane-alloys/yaw-mensah', 'spk-08-yaw-mensah-front.webp'],
    ['spokane-alloys/nikolai-dobrynin', 'spk-09-nikolai-dobrynin-front.webp'],
    ['spokane-alloys/evan-carroll-iv', 'spk-10-evan-carroll-iv-front.webp'],
    ['spokane-alloys/marco-delvecchio', 'spk-11-marco-delvecchio-front.webp'],
    ['spokane-alloys/tomasz-kubas', 'spk-12-tomasz-kubas-front.webp'],
    ['spokane-alloys/andres-mireles', 'spk-13-andres-mireles-front.webp'],
    ['spokane-alloys/wyatt-hollander', 'spk-14-wyatt-hollander-front.webp'],
    ['spokane-alloys/luis-quinones', 'spk-15-luis-quinones-front.webp'],
    ['spokane-alloys/pieter-van-wyk', 'spk-16-pieter-van-wyk-front.webp'],
    ['spokane-alloys/jonah-sato', 'spk-17-jonah-sato-front.webp'],
    ['spokane-alloys/rene-bouchard', 'spk-18-rene-bouchard-front.webp'],
    ['spokane-alloys/malachi-boone', 'spk-19-malachi-boone-front.webp'],
    ['spokane-alloys/dae-hyun-park', 'spk-20-dae-hyun-park-front.webp'],
    ['spokane-alloys/tesfaye-mebrahtu', 'spk-21-tesfaye-mebrahtu-front.webp'],
    ['spokane-alloys/benoit-leduc', 'spk-22-benoit-leduc-front.webp'],
    ['spokane-alloys/hamza-qureshi', 'spk-23-hamza-qureshi-front.webp'],
    ['spokane-alloys/ellis-wren', 'spk-24-ellis-wren-front.webp'],
    ['spokane-alloys/miguel-angel-serrano', 'spk-25-miguel-angel-serrano-front.webp'],
    ['spokane-alloys/branislav-vukovic', 'spk-26-branislav-vukovic-front.webp'],
    ['tijuana-tecnicos/rafael-montoya', 'tij-01-rafael-montoya-front-photo.webp'],
    ['tijuana-tecnicos/diego-verdugo', 'tij-02-diego-verdugo-front-photo.webp'],
    ['tijuana-tecnicos/esteban-arce', 'tij-03-esteban-arce-front-photo.webp'],
    ['tijuana-tecnicos/tomas-zepeda', 'tij-04-tomas-zepeda-front-photo.webp'],
    ['tijuana-tecnicos/mauricio-cota', 'tij-05-mauricio-cota-front-photo.webp'],
    ['tijuana-tecnicos/ivan-lizarraga', 'tij-06-ivan-lizarraga-front-photo.webp'],
    ['tijuana-tecnicos/julian-ochoa', 'tij-07-julian-ochoa-front-photo.webp'],
    ['tijuana-tecnicos/sergio-hinojosa', 'tij-08-sergio-hinojosa-front-photo.webp'],
    ['tijuana-tecnicos/bruno-valdes', 'tij-09-bruno-valdes-front-photo.webp'],
    ['tijuana-tecnicos/matias-camarena', 'tij-10-matias-camarena-front-photo.webp'],
    ['tijuana-tecnicos/nicolas-paredes', 'tij-11-nicolas-paredes-front-photo.webp'],
    ['tijuana-tecnicos/adrian-fierro', 'tij-12-adrian-fierro-front-photo.webp'],
    ['tijuana-tecnicos/emilio-barron', 'tij-13-emilio-barron-front-photo.webp'],
    ['tijuana-tecnicos/gael-marrufo', 'tij-14-gael-marrufo-front-photo.webp'],
    ['tijuana-tecnicos/cristobal-saucedo', 'tij-15-cristobal-saucedo-front-photo.webp'],
    ['tijuana-tecnicos/hector-belmonte', 'tij-16-hector-belmonte-front-photo.webp'],
    ['monterrey-cementeros/emilio-zendejas', 'mty-01-emilio-zendejas-front-photo.webp'],
    ['monterrey-cementeros/masato-yanagisawa', 'mty-02-masato-yanagisawa-front-photo.webp'],
    ['monterrey-cementeros/kofi-mensah', 'mty-12-kofi-mensah-front-photo.webp'],
    ['monterrey-cementeros/andres-cazares', 'mty-15-andres-cazares-front-photo.webp']
  ]);
  function cardFront(player) {
    if (player.teamSlug === 'spokane-alloys' && player.card_id) return `assets/images/cards/fieldstock/${player.card_id.toLowerCase()}-${player.slug}-front.webp`;
    if (player.teamSlug === 'osaka-spirits') return player.card_front || null;
    if (player.teamSlug === 'taipei-neon' && taipeiCards[player.slug]) return player.card_front || 'assets/images/cards/fieldstock/tpe-'+String(taipeiCards[player.slug]).padStart(2,'0')+'-'+player.slug+'-front.webp';
    if(player.teamSlug === 'tijuana-tecnicos' && tijuanaCards[player.slug]) return player.card_front || tijuanaCardArt[player.slug] || 'assets/images/cards/fieldstock/tij-'+String(tijuanaCards[player.slug]).padStart(2,'0')+'-'+player.slug+'-front.webp';
    return player.teamSlug === 'monterrey-cementeros' && monterreyCards[player.slug]
      ? player.card_front || 'assets/images/cards/fieldstock/mty-'+String(monterreyCards[player.slug]).padStart(2,'0')+'-'+player.slug+'-front-photo.webp' : null;
  }
  function text(tag, value, className) {
    const element = document.createElement(tag);
    element.textContent = String(value ?? '—');
    if (className) element.className = className;
    return element;
  }
  const brandRoot = new URL('../assets/fieldstock/', document.currentScript.src).href;
  const teamAccents = {
    'louisville-naturals':'#bca36a', 'santiago-caballeros':'#b67d60', 'mayaguez-sultans':'#e88975', 'san-pedro-cocolos':'#ad873e', 'durham-gold':'#d9ad65', 'spokane-alloys':'#8bbfc0', 'vancouver-current':'#65b1bf',
    'taipei-neon':'#a594d9', 'osaka-spirits':'#9175b3',
    'monterrey-cementeros':'#df81a1', 'tijuana-tecnicos':'#a5b95e'
  };
  const prefixes = {'spokane-alloys':'SPK','vancouver-current':'VAN','taipei-neon':'TPE',
    'osaka-spirits':'OSA','tijuana-tecnicos':'TIJ','monterrey-cementeros':'MTY','durham-gold':'TRI','albuquerque-aeros':'ABQ',
    'fresno-yield':'FRE','st-paul-frost':'STP','birmingham-vulcans':'BIR','toledo-assembly':'TOL',
    'louisville-naturals':'LOU','san-pedro-cocolos':'SPD','santiago-caballeros':'SAN','mayaguez-sultans':'MAY'};
  const rosterRequests = new Map();
  let seasonRequest;
  let designRequest;
  async function readRoster(slug) {
    if (!rosterRequests.has(slug)) rosterRequests.set(slug, fetch(`data/rosters/${slug}.json`)
      .then(response => { if (!response.ok) throw Error('Roster unavailable'); return response.json(); }));
    return rosterRequests.get(slug);
  }
  function brand() {
    const lockup = text('span', '', 'fs-brand');
    for (const [file, className] of [['symbol.svg','fs-symbol'],['wordmark.svg','fs-wordmark']]) {
      const image = document.createElement('img');
      image.src = brandRoot + file; image.alt = ''; image.className = className;
      lockup.append(image);
    }
    lockup.setAttribute('aria-label', 'FIELDSTOCK');
    return lockup;
  }
  // Crop only the photograph out of older printed artwork at display time.
  // Source files and their original card designs remain archival assets.
  const hasWall=p=>p.teamSlug==='taipei-neon'&&p.slug==='kaito-ueda'&&!p.skip_photograph;
  function wallLink(){
    const a=text('a','1','fs-wall-link');
    a.href=new URL('../../obsidian-wall.html#wall',brandRoot).href;
    a.title='Explore the obsidian wall';a.setAttribute('aria-label',a.title);
    a.style.cssText='position:absolute;top:18%;left:4%;width:25%;height:32%;display:grid;place-items:center;z-index:5;text-decoration:none';
    const dot=text('span','1');dot.style.cssText='display:grid;place-items:center;border-radius:50%;background:#ffcf52;color:#10263d;border:2px solid #10263d;box-shadow:0 0 0 2px white;font:bold 14px Arial;width:25px;height:25px';
    a.replaceChildren(dot);a.onclick=e=>e.stopPropagation();return a;
  }
  function photograph(player) {
    if(hasWall(player)){
      const img=document.createElement('img');img.src=new URL('../taipei/obsidian.webp',brandRoot).href;img.alt='Kaito Ueda tracks a fly ball by the obsidian wall';img.className='fs-photo-image';return img;
    }
    if(player.skip_photograph)return text('span','','fs-initials');
    const vancouver = !player.frozen_artwork && player.teamSlug === 'vancouver-current' && vancouverPortraits[player.slug];
    if (vancouver?.crop) player={...player,photo_crop:vancouver.crop};
    const recovered = player.frozen_artwork ? null : recoveredPortrait(player, {photoOnly:true});
    if (recovered) return recovered;
    const art = cardFront(player);
    const portrait = photoPath(player);
    const source = player.photo_source || (portrait?.endsWith('portrait-pending.svg') ? art : portrait || art);
    if (!source) return text('span', player.name.split(/\s+/).map(part => part[0]).slice(0,2).join(''), 'fs-initials');
    const image = document.createElement('img');
    image.src = source; image.loading = 'lazy'; image.alt = player.card_front_alt || player.name;
    image.className = 'fs-photo-image';
    image.addEventListener('error', () => image.replaceWith(text('span', 'Photo pending', 'fs-initials')), {once:true});
    if (source !== art && !player.photo_crop) return image;
    const crops = {'spokane-alloys':[.15,.21,.70,.51], 'osaka-spirits':[.044,.083,.912,.728], 'taipei-neon':[.05,.10,.90,.68],
      'tijuana-tecnicos':[.14,.17,.75,.62], 'monterrey-cementeros':[.135,.135,.73,.64]};
    const crop = player.photo_crop || crops[player.teamSlug];
    if (!crop) return image;
    // This sizing image stays detached; lazy loading would never intersect the viewport.
    image.loading = 'eager';
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.classList.add('fs-photo-image'); svg.setAttribute('preserveAspectRatio',['san-pedro-cocolos','mayaguez-sultans','santiago-caballeros','louisville-naturals'].includes(player.teamSlug)?'xMidYMin slice':'xMidYMid slice');
    svg.setAttribute('role','img'); svg.setAttribute('aria-label', image.alt);
    const photo = document.createElementNS(svg.namespaceURI,'image');
    photo.setAttribute('href',source);
    image.addEventListener('load', () => {
      const w=image.naturalWidth, h=image.naturalHeight;
      svg.setAttribute('viewBox',`${crop[0]*w} ${crop[1]*h} ${crop[2]*w} ${crop[3]*h}`);
      photo.setAttribute('width',w);photo.setAttribute('height',h);
      svg.append(photo);
    }, {once:true});
    image.addEventListener('error', () => svg.replaceWith(text('span','Photo pending','fs-initials')), {once:true});
    return svg;
  }
  function seasonTable(player, record) {
    const pitcher = ['P','SP','RP','CL'].includes(player.position);
    const keys = pitcher ? ['G','IP','W','L','SV','K','ERA','WHIP'] : ['G','AB','H','HR','RBI','SB','AVG','OPS'];
    const table = document.createElement('table');table.className='fs-stats';
    const caption=text('caption','2026 Season');table.append(caption);
    const head=document.createElement('thead'), headings=document.createElement('tr');
    for (const label of ['CLUB',...keys]) {const th=text('th',label);th.scope='col';headings.append(th);}
    head.append(headings);table.append(head);
    const body=document.createElement('tbody'), row=document.createElement('tr');
    const season=record?.seasons?.find(row => Number(row.year)===2026);
    const stats=season?.[pitcher?'pitching':'batting'];
    row.append(text('td',prefixes[player.teamSlug] || player.teamSlug.slice(0,3).toUpperCase()));
    for (const key of keys) {
      let value=stats?.[key];
      if (key==='IP' && value===undefined && stats?.OUTS!==undefined) value=`${Math.floor(stats.OUTS/3)}.${stats.OUTS%3}`;
      row.append(text('td',value));
    }
    body.append(row);table.append(body);return table;
  }
  function reverse(player, record, code) {
    const back=text('div','','fs-face fs-back');
    const header=text('div','','fs-back-header');header.append(brand(),text('span',code));
    back.append(header,text('strong',player.name,'fs-back-name'),
      text('div',`${player.teamName} / ${player.position}`,'fs-back-club'));
    const facts=text('dl','','fs-facts');
    for (const [label,value] of [['BORN',player.dob],['BIRTHPLACE',player.birthplace],
      ['HT',player.height],['WT',player.weight ? `${player.weight} lb` : null],['BATS',player.bats],['THROWS',player.throws]]) {
      const item=text('div','');item.append(text('dt',label),text('dd',value));facts.append(item);
    }
    back.append(facts,seasonTable(player,record));
    const report=text('section','','fs-report');
    report.append(text('h4','PLAYER RECORD'),text('p',player.scouting_report || player.bio ||
      `${player.position} · ${player.teamName}. Bats ${player.bats || '—'}, throws ${player.throws || '—'}.`));
    const note=text('section','','fs-record');
    note.append(text('h4','FROM THE RECORD'),text('p',player.factoid || player.field_note || 'Additional player details await contribution.'));
    const footer=text('div','','fs-back-footer');footer.append(text('span','GLB'),text('span','◆'),text('span','FIELDSTOCK 2026'));
    back.append(report,note,footer);return back;
  }
  let playerAvailability;
  function addRosterClaim(host, player) {
    if (!/^\/(?:team|club)(?:-|\.html)/.test(location.pathname)) return;
    playerAvailability ||= (window.GLBArtifacts ? Promise.resolve() : import('./artifact-catalog.js'))
      .then(() => window.GLBArtifacts.load())
      .then(({artifacts,claims}) => new Map(artifacts.filter(a => a.type === 'player' && a.claim_open && !claims[a.id])
        .map(a => [a.team_slug+'/'+a.player_slug,a]))).catch(() => new Map());
    playerAvailability.then(open => {
      const item=open.get(player.teamSlug+'/'+player.slug);
      if (!item) return;
      const action=text('a','Claim now','glb-claim-now');
      action.setAttribute('aria-label','Claim now: '+item.name);
      action.href='contribute.html?'+new URLSearchParams({artifact_id:item.id,team:item.team_slug,type:'player',artifact:item.name})+'#contribute';
      const controls=text('div','','glb-card-claim');
      controls.append(text('span','Artifact open','glb-open-flag'),action);
      host.append(controls);
    });
  }
  let publicClaimsRequest;
  function createPlayerProfile(player,record,{link=true}={}) {
    const profile=text('article','','glb-player-profile');
    const paint=(data,stats,claim)=>{
      const photo=text('div','','glb-player-photo');photo.append(photograph(data));if(hasWall(data)){photo.style.position="relative";photo.append(wallLink());}
      const content=text('div','','glb-player-copy');content.append(text('p',data.position||'Player','glb-player-position'),text('h3',data.name));
      const details=[data.birthplace,data.height,data.weight ? data.weight+' lb' : null].filter(Boolean);
      if(details.length)content.append(text('p',details.join(' · '),'glb-player-vitals'));
      content.append(text('p',data.bio||data.biography||data.factoid||data.field_note||'This player’s story is open for contributions.','glb-player-bio'));
      if(claim?.body)content.append(text('p',claim.body,'glb-player-contribution'),text('small','Contribution by '+claim.user_id));
      if(stats)content.append(seasonTable(data,stats));
      if(link){const file=text('a','Full player record →');file.href=`player.html?team=${encodeURIComponent(data.teamSlug)}&player=${encodeURIComponent(data.slug)}`;content.append(file);}
      profile.replaceChildren(photo,content);
      if(link)addRosterClaim(content,data);
    };
    paint(player,record);
    seasonRequest ||= loadSeasons().catch(()=>null);
    designRequest ||= fetch('data/cards/fieldstock-2026.json').then(r=>r.ok?r.json():null).catch(()=>null);
    publicClaimsRequest ||= window.GLBRecords ? GLBRecords.claims().catch(()=>[]) : Promise.resolve([]);
    Promise.all([readRoster(player.teamSlug).catch(()=>null),seasonRequest,designRequest,publicClaimsRequest]).then(([roster,seasons,design,claims])=>{
      const canonical=roster?.players.find(p=>p.slug===player.slug)||{};
      const data={...design?.players?.[player.teamSlug+'/'+player.slug],...player,...canonical};
      paint(data,seasons?careerFor(player.slug,seasons):record,claims.find(c=>c.artifact_id===player.card_id));
    });
    return profile;
  }
  function createCard(player, record, {link=true,physical=true,frozen=false,basePrint=!frozen}={}) {
    if(!physical && !location.pathname.endsWith('/album.html')) return createPlayerProfile(player,record,{link});
    const card=text('article','','fs-card');
    const button=document.createElement('button');button.type='button';button.className='fs-flipper';
    const inner=text('span','','fs-inner');
    let flipped=false;
    const hotspot=hasWall(player)?wallLink():null;
    const update=()=>{
      if(hotspot)hotspot.style.display=flipped?'none':'grid';
      button.classList.toggle('is-flipped',flipped);button.setAttribute('aria-pressed',String(flipped));
      button.setAttribute('aria-label',`${player.name} FIELDSTOCK card. ${flipped?'Back':'Front'} shown. Activate to flip.`);
      inner.children[0]?.setAttribute('aria-hidden',String(flipped));
      inner.children[1]?.setAttribute('aria-hidden',String(!flipped));
    };
    const paint=(data,stats)=>{
      const name=data.teamName || data.teamSlug.split('-').map(word=>word[0].toUpperCase()+word.slice(1)).join(' ');
      data={...data,teamName:name};
      const code=data.card_id || `${prefixes[data.teamSlug] || data.teamSlug.slice(0,3).toUpperCase()} · ${data.position}`;
      card.style.setProperty('--fs-accent',teamAccents[data.teamSlug] || '#dfb65d');
      const front=text('span','','fs-face fs-front');
      const photo=text('span','','fs-photo');photo.append(photograph(data));
      const mark=brand();mark.classList.add('fs-front-brand');
      const plate=text('span','','fs-nameplate');
      plate.append(text('strong',data.name,'fs-name'),text('span',`${name} • ${data.position}`,'fs-club'),text('span','2026','fs-year'));
      front.append(photo,mark,plate);
      const back = reverse(data,stats,code);
      const subject = data.teamSlug+'/'+data.slug;
      const master = {
        'spokane-alloys/kellan-brynden':'kellan-brynden-base-52',
        'albuquerque-aeros/idris-kourouma':'idris-kourouma-base-317'
      }[subject];
      // Canonical roster artwork takes precedence over legacy filename mappings.
      const rosterFront = typeof data.card_front === 'string' && /^assets\/images\/cards\/fieldstock\/[a-z0-9-]+\.webp$/i.test(data.card_front) ? data.card_front : null;
      const file = basePrint && !hasWall(data) && (master || rosterFront || photographedCards.get(subject));
      if (file) {
        // Older backs contain prior-season statistics and obsolete issue numbers.
        const faces = [[front,'front']];
        for (const [face,side] of faces) {
          const image = document.createElement('img');
          image.alt = side === 'front' ? data.name+' · '+name+' · FIELDSTOCK' : '';
          image.src = new URL(master ? 'proofs/'+master+'-'+side+'.webp' : rosterFront ? '../../'+rosterFront : '../images/cards/fieldstock/'+file,brandRoot).href;
          image.className = 'fs-complete-print';
          image.onload = () => face.classList.add('fs-print-loaded');
          image.onerror = () => image.remove();
          face.append(image);
        }
      }
      inner.replaceChildren(front,back);
      update();
    };
    button.addEventListener('click',()=>{flipped=!flipped;update();});
    const cue=text('span','Flip','fs-flip-cue');cue.setAttribute('aria-hidden','true');
    button.append(inner,cue);card.append(button);
    if(hotspot){card.style.position='relative';card.append(hotspot);hotspot.style.top='24%';hotspot.style.height='auto';hotspot.style.aspectRatio='0.7';}
    if(link){const file=text('a','Player file →','fs-file');file.href=`player.html?team=${encodeURIComponent(player.teamSlug)}&player=${encodeURIComponent(player.slug)}`;card.append(file);}
    paint(player,record);
    if(frozen)return card;
    const circulation=document.createElement('fieldstock-circulation');
    circulation.dataset.key='player/'+player.teamSlug+'/'+player.slug;
    card.append(circulation);
    if(link)addRosterClaim(card,player);
    // Read canonical roster details and one shared season request for all cards on the page.
    const roster=readRoster(player.teamSlug).catch(()=>null);
    seasonRequest ||= loadSeasons().catch(()=>null);
    designRequest ||= fetch('data/cards/fieldstock-2026.json')
      .then(response=>{if(!response.ok)throw Error('Design records unavailable');return response.json();}).catch(()=>null);
    Promise.all([roster,seasonRequest,designRequest]).then(([roster,seasons,design])=>{
      const index=roster?.players.findIndex(row=>row.slug===player.slug) ?? -1;
      const canonical=index>=0 ? roster.players[index] : {};
      const data={...design?.players?.[player.teamSlug+'/'+player.slug],...player,...canonical,teamName:roster?.team || player.teamName};
      const numbered = player.teamSlug==='spokane-alloys' ||
        (player.teamSlug==='vancouver-current' && index<8) ||
        (player.teamSlug==='tijuana-tecnicos' && tijuanaCards[player.slug]) ||
        (player.teamSlug==='monterrey-cementeros' && monterreyCards[player.slug]);
      data.card_id ||= numbered && index>=0
        ? `${prefixes[player.teamSlug]}-${String(index+1).padStart(2,'0')}`
        : player.teamSlug.slice(0,3).toUpperCase()+'-'+player.slug.toUpperCase();
      paint(data,seasons ? careerFor(player.slug,seasons) : record);
    });
    return card;
  }
  function createPhysicalCard(player,options) { return createCard(player,null,options); }
  window.GLBPlayerCards = {loadSeasons,careerFor,createCard,photoPath,recoveredPortrait,cardFront,createPhysicalCard,photograph};
})();
