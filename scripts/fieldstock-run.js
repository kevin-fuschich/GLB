(() => {
 const host = document.querySelector('[data-fieldstock-run]');
 if (!host) return;
 const status = host.querySelector('[role="status"]');
 const format = new Intl.NumberFormat('en-US');
 async function refresh() {
  try {
   const run = await GLBRecords.read('rpc/glb_fieldstock_run',{});
   if (!run) throw Error('Missing release');
   status.textContent = run.printed === 0 && !run.released
    ? 'Coming release · Print run to be announced.'
    : format.format(run.unpulled) + ' of ' + format.format(run.printed) + ' cards still unpulled · ' + (run.released ? format.format(run.packs) + ' packs available' : 'Packs open at release');
   const list = host.querySelector('ul');
   if (list) {
    list.replaceChildren(...run.editions.map(e => {
     const li = document.createElement('li');
     li.textContent = (e.series && e.series !== 'Players' ? e.series + ' · ' : '') + e.name + ' · ' + e.variant + ' · ' + format.format(e.unpulled) + ' unpulled of ' + format.format(e.printed) + ' printed (edition of ' + format.format(e.size) + ')';
     return li;
    }));
    host.querySelector('details').hidden = !list.children.length;
   }
  } catch {
   status.textContent = 'Release counts are temporarily unavailable.';
   const details = host.querySelector('details');
   if (details) details.hidden = true;
  }
 }
 refresh();
 window.addEventListener('pageshow',event => { if (event.persisted) refresh(); });
 document.addEventListener('visibilitychange',()=>{if(!document.hidden) refresh();});
})();