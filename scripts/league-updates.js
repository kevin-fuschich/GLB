(() => {
  // Keep the newest update first. Use the public User ID for credited member entries.
  const updates = [
    {date: '2026-11-27', hideDate: true, title: 'Seven drivers named to the 2027 DONK field', copy: 'Toi Boi Roi returns for Taipei in a VELLO-backed Nissan Cefiro. Five spots in the field are still to be determined.', image: 'assets/events/road-to-tijuana/toi-boi-roi-2026-victory.webp', alt: 'Toi Boi Roi celebrates the 2026 title', link: 'events/donk_championship.html#next-season', action: 'See the field'},
    {date: '2026-11-26', title: 'Meet Larry the Lightning Bug', copy: 'Toledo’s mascot is a middle-aged tradesman. Look for his Assembly jersey and the glow of his tail at Hertz Donuts Park.', image: 'assets/mascots/larry-toledo.svg', alt: 'Larry in his Toledo Assembly jersey', link: 'team-toledo-assembly.html#mascot', action: 'Meet Larry', portrait: true},
    {date: '2026-11-23', title: 'A ride above the Sultans’ ballpark', copy: 'Watch the Magixo Spin Cycle’s washer-drum gondolas rise above the concourse in Mayagüez.', image: 'assets/teams/mayaguez-sultans/video/spin-cycle-poster.webp', alt: 'The Magixo Ferris wheel at the Salt Court', link: 'team-mayaguez-sultans.html#wheel-toggle', action: 'Watch the clip'}
  ];
  for (const section of document.querySelectorAll('.league-updates')) {
    const track = section.querySelector('.updates-track');
    for (const item of updates) {
      const card = document.createElement('article');
      card.className = 'update-card';
      const photo = document.createElement('img');
      photo.src = item.image;
      photo.alt = item.alt;
      if (item.portrait) photo.className = 'update-portrait';
      const body = document.createElement('div');
      const date = document.createElement('time');
      date.dateTime = item.date;
      date.textContent = new Date(item.date + 'T12:00:00Z').toLocaleDateString('en-US', {month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
      const title = document.createElement('h3');
      title.textContent = item.title;
      const copy = document.createElement('p');
      copy.textContent = item.copy;
      const link = document.createElement('a');
      link.href = item.link;
      link.textContent = item.action + ' →';
      if (!item.hideDate) body.append(date);
      body.append(title, copy);
      if (item.credit) {
        const credit = document.createElement('p');
        credit.textContent = 'Entry by ' + item.credit;
        body.append(credit);
      }
      body.append(link);
      card.append(photo, body);
      track.append(card);
    }
    const current = () => Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
    const buttons = section.querySelectorAll('button');
    function sync() {
      buttons[0].disabled = current() <= 0;
      buttons[1].disabled = current() >= updates.length - 1;
    }
    buttons.forEach((button, i) => button.addEventListener('click', () => {
      track.scrollTo({left: (current() + (i ? 1 : -1)) * track.clientWidth});
    }));
    track.addEventListener('scroll', sync, {passive:true});
    window.addEventListener('resize', sync);
    section.hidden = false;
    sync();
  }
})();