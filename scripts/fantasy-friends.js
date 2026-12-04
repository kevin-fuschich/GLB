(() => {
 const panel = document.getElementById('fantasyFriends');
 const groupsList = document.getElementById('friendTables');
 const scorecard = document.getElementById('myScorecard');
 const message = document.getElementById('friendStatus');
 let revision = 0;
 const node = (tag, text) => Object.assign(document.createElement(tag), {textContent:text});
 async function call(name, args) {
   const result = await GLBAuth.client.rpc(name, args);
   if (result.error) throw result.error;
   return result.data;
 }
 async function show(week, handle) {
   const version = ++revision;
   groupsList.replaceChildren();
   scorecard.replaceChildren();
   message.textContent = '';
   panel.hidden = !handle;
   if (!handle) return;
   const locked = week && Date.parse(week.server_now) >= Date.parse(week.lock_at);
   try {
     const [groups, results] = await Promise.all([
       call('fantasy_my_groups'), locked && week.my_lineup ? call('fantasy_week_scores',{p_week:week.id}) : {}
     ]);
     if (version !== revision) return;
     for (const group of groups) {
       const card = node('section','');
       card.append(node('h3',group.name));
       if (group.invite) card.append(node('p','Invite code: ' + group.invite));
       const members = new Set(group.handles);
       const rows = (week?.leaderboard || []).filter(row => members.has(row.user_id));
       const names = node('ol','');
       let rank = 0;
       rows.forEach((row,i) => {
         if (!i || row.points !== rows[i-1].points) rank = i+1;
         const item = node('li','@'+row.user_id+' · '+(locked ? row.points+' pts' : 'Entered'));
         item.value = rank;
         names.append(item);
       });
       card.append(rows.length ? names : node('p','No weekly entries to rank yet.'));
       card.append(node('small',group.handles.length+' members'));
       groupsList.append(card);
     }
     if (!locked || !week.my_lineup) return;
     scorecard.append(node('h3','Your weekly scorecard'));
     for (const id of week.my_lineup) {
       const player = week.pool.find(p => p.id === id);
       const games = week.games.filter(g => Object.hasOwn(results[g.id] || {},id));
       const points = games.reduce((sum,g) => sum+results[g.id][id],0);
       const item = node('details','');
       item.append(node('summary',(player?.name || id)+' · '+points+' pts'));
       for (const game of games) item.append(node('p',game.date+' · '+game.id.split('_').pop()+' · '+results[game.id][id]+' pts'));
       if (!games.length) item.append(node('p','No scored appearances yet.'));
       scorecard.append(item);
     }
   } catch(error) { if(version===revision) message.textContent=error.message; }
 }
 for (const [formId,field,rpc,arg] of [
   ['createFriendGroup','groupName','fantasy_create_group','p_name'],
   ['joinFriendGroup','inviteCode','fantasy_join_group','p_invite']
 ]) {
   document.getElementById(formId).onsubmit=async event=>{
     event.preventDefault();
     const form=event.currentTarget, button=form.querySelector('button');
     button.disabled=true;
     try {
       await call(rpc,{[arg]:form.elements[field].value.trim()});
       form.reset();
       document.getElementById('refreshWeek').click();
     } catch(error) { message.textContent=error.message; }
     finally { button.disabled=false; }
   };
 }
 window.GLBFantasyFriends={show};
})();