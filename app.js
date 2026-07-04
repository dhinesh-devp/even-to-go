/* ============================================================
   EVENTO — app.js
   Vanilla JS SPA. Hash-based routing. Supabase Auth + Postgres.
   Roles: host (full control) > moderator (runs rounds/results,
   news, gallery) > participant (browse + register teams).
   ============================================================ */

const root = document.getElementById('route-root');
let CURRENT_USER = null;      // supabase auth user
let CURRENT_PROFILE = null;   // { username, role, dept }
let CATEGORIES = ["Tech","Non-Tech","Sports","Hackathon","Cooking","Singing","Dance","Innovation","Science Project","Presentation","Gaming","Art"];
let SEARCH_TERM = "";
let ACTIVE_CATEGORY = "All";

/* ---------------- helpers ---------------- */
function toast(msg, type="success"){
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  document.getElementById('toast-wrap').appendChild(t);
  setTimeout(()=>t.remove(), 3600);
}
function esc(s){ return (s||"").toString().replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function fmtDate(d){ if(!d) return "TBA"; const dt = new Date(d); return dt.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}); }
function genCode(prefix){ return prefix + '-' + Math.random().toString(36).slice(2,7).toUpperCase(); }
function go(hash){ location.hash = hash; }
function openModal(html){
  const ov = document.createElement('div');
  ov.className='overlay'; ov.id='overlay';
  ov.innerHTML = `<div class="modal">${html}</div>`;
  ov.addEventListener('click', e=>{ if(e.target===ov) closeModal(); });
  document.body.appendChild(ov);
}
function closeModal(){ const ov=document.getElementById('overlay'); if(ov) ov.remove(); }
function confetti(){
  const colors=['#7C5CFF','#00E5C7','#FFB800','#FF5470'];
  for(let i=0;i<60;i++){
    const p=document.createElement('div');
    p.className='confetti-piece';
    p.style.left = Math.random()*100+'vw';
    p.style.background = colors[Math.floor(Math.random()*colors.length)];
    p.style.animationDuration = (2+Math.random()*2)+'s';
    p.style.transform = `rotate(${Math.random()*360}deg)`;
    document.body.appendChild(p);
    setTimeout(()=>p.remove(), 4200);
  }
}
function roleBadge(role){ return `<span class="pill ${role}">${role}</span>`; }
function isHost(){ return CURRENT_PROFILE && CURRENT_PROFILE.role==='host'; }
function isModOrHost(){ return CURRENT_PROFILE && (CURRENT_PROFILE.role==='host' || CURRENT_PROFILE.role==='moderator'); }
function copyText(str){ navigator.clipboard.writeText(str).then(()=>toast('Link copied!')); }
function showErr(err){ toast((err && err.message) ? err.message : 'Something went wrong', 'error'); console.error(err); }

/* ---------------- auth ---------------- */
async function loadProfile(userId){
  const { data, error } = await sb.from('profiles').select('*').eq('id', userId).single();
  if(error){ console.warn(error); return null; }
  return data;
}
async function initAuth(){
  const { data:{ session } } = await sb.auth.getSession();
  CURRENT_USER = session ? session.user : null;
  CURRENT_PROFILE = CURRENT_USER ? await loadProfile(CURRENT_USER.id) : null;
  render();
}
sb.auth.onAuthStateChange(async (event, session)=>{
  CURRENT_USER = session ? session.user : null;
  CURRENT_PROFILE = CURRENT_USER ? await loadProfile(CURRENT_USER.id) : null;
  render();
});

async function signup(e){
  e.preventDefault();
  const f = e.target;
  const username = f.username.value.trim();
  const email = f.email.value.trim();
  const pass = f.password.value;
  const dept = f.dept.value.trim();
  const code = f.code.value.trim();
  let role = 'participant';
  if(code && code === SIGNUP_CODES.HOST) role='host';
  else if(code && code === SIGNUP_CODES.MODERATOR) role='moderator';
  else if(code) { toast('Invalid signup code — check with your host', 'error'); return; }
  try{
    const { data, error } = await sb.auth.signUp({ email, password: pass });
    if(error) throw error;
    if(!data.user){ toast('Check your email to confirm, then log in.'); switchAuthTab('login'); return; }
    const { error: pErr } = await sb.from('profiles').insert({ id: data.user.id, username, role, dept: dept||'—' });
    if(pErr) throw pErr;
    toast(`Welcome ${username}! Signed up as ${role}.`);
    if(!data.session){ switchAuthTab('login'); }
  }catch(err){ showErr(err); }
}
async function login(e){
  e.preventDefault();
  const f = e.target;
  try{
    const { error } = await sb.auth.signInWithPassword({ email:f.email.value.trim(), password:f.password.value });
    if(error) throw error;
    toast('Logged in!');
    go('#/home');
  }catch(err){ showErr(err); }
}
function logout(){ sb.auth.signOut(); go('#/login'); }

/* ---------------- shell ---------------- */
function shell(inner){
  const path = location.hash.replace('#','') || '/home';
  const links = [
    ['/home','Home'], ['/events','Events'], ['/departments','Departments'],
    ['/news','News'], ['/gallery','Gallery']
  ];
  if(isModOrHost()) links.push(['/admin','Admin']);
  root.innerHTML = `
  <div class="topbar">
    <a class="brand" href="#/home">
      <span class="ticket">E</span> Evento
    </a>
    <nav class="navlinks">
      ${links.map(([h,l])=>`<a href="#${h}" class="${path===h?'active':''}">${l}</a>`).join('')}
    </nav>
    <div class="searchbar">
      <span>🔎</span>
      <input id="globalSearch" placeholder="Search events, departments..." value="${esc(SEARCH_TERM)}">
    </div>
    <div class="userbox">
      ${CURRENT_PROFILE ? `
        ${roleBadge(CURRENT_PROFILE.role)}
        <span class="mono" style="font-size:13px;color:var(--muted)">${esc(CURRENT_PROFILE.username)}</span>
        <button class="btn btn-ghost btn-sm" onclick="logout()">Logout</button>
      ` : `<a class="btn btn-primary btn-sm" href="#/login">Login</a>`}
    </div>
  </div>
  <main>${inner}</main>
  <footer>Built with Evento · ${new Date().getFullYear()} · a live college event hub</footer>
  `;
  const s = document.getElementById('globalSearch');
  if(s){ s.addEventListener('input', e=>{ SEARCH_TERM = e.target.value; if(path!=='/events') go('#/events'); else renderEvents(); }); }
}

/* ---------------- router ---------------- */
window.addEventListener('hashchange', render);
window.addEventListener('DOMContentLoaded', initAuth);

function render(){
  const path = location.hash.replace('#','') || '/home';
  if(!CURRENT_USER && path !== '/login'){ return renderLogin(); }
  if(CURRENT_USER && path === '/login'){ return go('#/home'); }
  if(path === '/login') return renderLogin();
  if(path === '/home') return renderHome();
  if(path === '/events') return renderEvents();
  if(path.startsWith('/event/')) return renderEventDetail(path.split('/')[2]);
  if(path === '/departments') return renderDepartments();
  if(path === '/news') return renderNews();
  if(path === '/gallery') return renderGallery();
  if(path === '/admin') return renderAdmin();
  return renderHome();
}

/* ---------------- LOGIN / SIGNUP ---------------- */
function renderLogin(){
  root.innerHTML = `
  <div class="auth-wrap">
    <div class="auth-card">
      <div style="text-align:center;margin-bottom:26px;">
        <div class="ticket" style="width:52px;height:52px;font-size:26px;margin:0 auto 14px;">E</div>
        <h1 class="display" style="font-size:28px;">Evento</h1>
        <p style="color:var(--muted);font-size:13px;margin-top:6px;">Your college's live event hub</p>
      </div>
      <div class="card">
        <div class="auth-toggle">
          <button id="tabLogin" class="active" onclick="switchAuthTab('login')">Log in</button>
          <button id="tabSignup" onclick="switchAuthTab('signup')">Sign up</button>
        </div>
        <div id="authFormWrap"></div>
      </div>
    </div>
  </div>`;
  switchAuthTab('login');
}
function switchAuthTab(tab){
  document.getElementById('tabLogin').classList.toggle('active', tab==='login');
  document.getElementById('tabSignup').classList.toggle('active', tab==='signup');
  const wrap = document.getElementById('authFormWrap');
  if(tab==='login'){
    wrap.innerHTML = `
    <form onsubmit="login(event)">
      <div class="field"><label>Email</label><input name="email" type="email" required></div>
      <div class="field"><label>Password</label><input name="password" type="password" required></div>
      <button class="btn btn-primary" style="width:100%;justify-content:center;" type="submit">Log in</button>
    </form>`;
  } else {
    wrap.innerHTML = `
    <form onsubmit="signup(event)">
      <div class="field"><label>Full name / Username</label><input name="username" required></div>
      <div class="field"><label>Email</label><input name="email" type="email" required></div>
      <div class="field"><label>Password</label><input name="password" type="password" minlength="6" required></div>
      <div class="field"><label>Department</label><input name="dept" placeholder="e.g. CSE, ECE, MBA..."></div>
      <div class="field"><label>Host / Moderator code (optional — leave blank to join as participant)</label><input name="code" placeholder="Only if your event host gave you one"></div>
      <button class="btn btn-primary" style="width:100%;justify-content:center;" type="submit">Create account</button>
    </form>`;
  }
}

/* ---------------- HOME ---------------- */
async function renderHome(){
  shell(`<div class="empty"><div class="big">⏳</div>Loading dashboard...</div>`);
  const [{data:events, error:e1}, {data:depts, error:e2}] = await Promise.all([
    sb.from('events').select('*').order('date'),
    sb.from('departments').select('*')
  ]);
  if(e1||e2){ shell(emptyState('⚠️','Could not load data', (e1||e2).message)); return; }
  const live = events.filter(e=>e.status==='live').length;
  const upcoming = events.filter(e=>e.status!=='completed').length;
  const featured = events.slice(0,3);

  shell(`
    <section class="hero">
      <h1>Every event.<br>Live, in one place.</h1>
      <p>Departments, competitions, teams, rounds and results — tracked live, from registration to the winners' photo. Scan a QR, join a team, and watch the leaderboard update in real time.</p>
      <div class="stats">
        <div class="stat"><b>${events.length}</b><span>Total events</span></div>
        <div class="stat"><b>${live}</b><span>Live now</span></div>
        <div class="stat"><b>${depts.length}</b><span>Departments</span></div>
        <div class="stat"><b>${upcoming}</b><span>Upcoming</span></div>
      </div>
      <div style="margin-top:26px;position:relative;">
        <a href="#/events" class="btn btn-primary">Browse events</a>
        ${isModOrHost() ? `<a href="#/admin" class="btn btn-ghost" style="margin-left:10px;">Manage events</a>` : ''}
      </div>
    </section>

    <div class="panel-title"><h2 style="font-size:20px;">Featured events</h2><a href="#/events" style="color:var(--primary);font-size:13px;font-weight:600;">See all →</a></div>
    ${featured.length ? `<div class="grid">${featured.map(eventCard).join('')}</div>` : emptyState('🎪','No events yet','Ask your host to add the first event from the Admin panel.')}
  `);
}

function emptyState(icon, title, sub){
  return `<div class="empty"><div class="big">${icon}</div><h3 style="margin-bottom:6px;">${title}</h3><p style="font-size:13px;">${sub}</p></div>`;
}

function eventCard(e){
  const statusClass = e.status==='live' ? 'status-live' : e.status==='completed' ? 'status-completed' : 'status-upcoming';
  return `
  <div class="ticket" onclick="go('#/event/${e.id}')" style="cursor:pointer;">
    <span class="cat">${esc(e.category||'General')}</span>
    <span class="status-badge ${statusClass}" style="float:right;">${e.status==='live'?'<span class="live-dot"></span>':''}${(e.status||'upcoming').toUpperCase()}</span>
    <h3>${esc(e.name)}</h3>
    <div class="meta">
      <span>🏛 ${esc(e.dept||'All depts')}</span>
      <span>📅 ${fmtDate(e.date)} ${e.time?('· '+esc(e.time)):''}</span>
      <span>💰 ${e.fee ? '₹'+esc(e.fee) : 'Free'}</span>
    </div>
    <div class="foot">
      <span class="mono" style="font-size:12px;color:var(--muted);">${(e.team_count||0)}${e.max_teams?('/'+e.max_teams):''} teams</span>
      <span style="color:var(--primary);font-weight:600;font-size:13px;">View →</span>
    </div>
  </div>`;
}

/* ---------------- EVENTS LIST ---------------- */
async function renderEvents(){
  shell(`<div class="empty"><div class="big">⏳</div>Loading events...</div>`);
  const { data, error } = await sb.from('events').select('*').order('date');
  if(error){ shell(emptyState('⚠️','Could not load events', error.message)); return; }
  let events = data || [];
  if(SEARCH_TERM){
    const t = SEARCH_TERM.toLowerCase();
    events = events.filter(e => (e.name||'').toLowerCase().includes(t) || (e.dept||'').toLowerCase().includes(t) || (e.category||'').toLowerCase().includes(t));
  }
  if(ACTIVE_CATEGORY !== 'All') events = events.filter(e=>e.category===ACTIVE_CATEGORY);

  shell(`
    <h1 class="display" style="font-size:26px;margin-bottom:4px;">All events</h1>
    <p style="color:var(--muted);font-size:14px;margin-bottom:18px;">${events.length} event${events.length!==1?'s':''} found${SEARCH_TERM?` for "${esc(SEARCH_TERM)}"`:''}</p>
    <div class="chips">
      <button class="chip ${ACTIVE_CATEGORY==='All'?'active':''}" onclick="filterCat('All')">All</button>
      ${CATEGORIES.map(c=>`<button class="chip ${ACTIVE_CATEGORY===c?'active':''}" onclick="filterCat('${c}')">${c}</button>`).join('')}
    </div>
    ${events.length ? `<div class="grid">${events.map(eventCard).join('')}</div>` : emptyState('🔍','No events match','Try a different search or category.')}
  `);
}
function filterCat(c){ ACTIVE_CATEGORY = c; renderEvents(); }

/* ---------------- EVENT DETAIL ---------------- */
async function renderEventDetail(id){
  shell(`<div class="empty"><div class="big">⏳</div>Loading event...</div>`);
  const { data:e, error } = await sb.from('events').select('*').eq('id', id).single();
  if(error || !e){ shell(emptyState('🚫','Event not found','It may have been removed.')); return; }
  const { data:teams } = await sb.from('teams').select('*').eq('event_id', id).order('points', { ascending:false });
  const shareUrl = location.href;

  const rounds = ['registered','quarter','semi','final'];
  const roundLabel = {registered:'Registered', quarter:'Quarterfinal', semi:'Semifinal', final:'Final'};

  const myTeam = (teams||[]).find(t => t.leader_id === (CURRENT_USER&&CURRENT_USER.id));

  shell(`
    <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:16px;margin-bottom:22px;">
      <div>
        <span class="cat">${esc(e.category||'General')}</span>
        <h1 class="display" style="font-size:30px;margin-top:8px;">${esc(e.name)}</h1>
        <p style="color:var(--muted);margin-top:6px;">🏛 ${esc(e.dept||'All depts')} · Head: ${esc(e.head||'TBA')}</p>
      </div>
      <div style="display:flex;gap:10px;">
        <button class="btn btn-ghost btn-sm" onclick="copyText('${shareUrl}')">🔗 Share event</button>
        ${isModOrHost() ? `<button class="btn btn-primary btn-sm" onclick="go('#/admin')">Manage</button>` : ''}
      </div>
    </div>

    <div style="display:grid;grid-template-columns:2fr 1fr;gap:22px;" class="detail-grid">
      <div>
        <div class="card" style="margin-bottom:18px;">
          <div class="panel-title"><h3 style="font-size:16px;">📋 Rules & regulations</h3></div>
          <p style="color:var(--muted);font-size:14px;line-height:1.7;white-space:pre-line;">${esc(e.rules)||'Rules will be shared soon.'}</p>
        </div>

        <div class="card" style="margin-bottom:18px;">
          <div class="panel-title"><h3 style="font-size:16px;">🏆 Round status ${e.status==='live'?'<span class="live-dot"></span>':''}</h3></div>
          <div class="round-track">
            ${rounds.map(r=>`<div class="round-step ${e.current_round===r?'current':(rounds.indexOf(r)<rounds.indexOf(e.current_round||'registered')?'done':'')}">${roundLabel[r]}</div>`).join('')}
          </div>
          ${e.winner_team ? `<div style="background:rgba(255,184,0,.1);border:1px solid rgba(255,184,0,.3);border-radius:12px;padding:14px;margin-top:10px;text-align:center;">
            <div style="font-size:26px;">🏅</div>
            <b style="color:var(--gold);font-size:16px;">${esc(e.winner_team)}</b>
            <div style="color:var(--muted);font-size:12px;">Winning team</div>
          </div>` : ''}
        </div>

        <div class="card">
          <div class="panel-title"><h3 style="font-size:16px;">📊 Live leaderboard</h3></div>
          ${(teams&&teams.length) ? `<table>
            <tr><th>#</th><th>Team</th><th>Round</th><th>Points</th></tr>
            ${teams.map((t,i)=>`<tr class="${e.winner_team===t.team_name?'winner-row':''}">
              <td>${i+1}</td><td>${esc(t.team_name)} ${e.winner_team===t.team_name?'🏆':''}</td>
              <td><span class="status-badge status-upcoming">${roundLabel[t.round]||'Registered'}</span></td>
              <td class="mono">${t.points||0}</td>
            </tr>`).join('')}
          </table>` : emptyState('👥','No teams yet','Be the first to register below.')}
        </div>
      </div>

      <div>
        <div class="card" style="margin-bottom:18px;">
          <h3 style="font-size:16px;margin-bottom:14px;">Event info</h3>
          <div class="meta" style="display:flex;flex-direction:column;gap:10px;font-size:14px;color:var(--text);">
            <div>📅 ${fmtDate(e.date)} ${e.time?('· '+esc(e.time)):''}</div>
            <div>📍 ${esc(e.venue)||'TBA'}</div>
            <div>💰 Fee: ${e.fee ? '₹'+esc(e.fee) : 'Free'}</div>
            <div>👥 Teams: ${(e.team_count||0)}${e.max_teams?(' / '+e.max_teams):''}</div>
            <div>🎯 Type: ${e.team_event ? 'Group participation' : 'Single participant'}</div>
          </div>
        </div>

        <div class="card" style="text-align:center;margin-bottom:18px;">
          <h3 style="font-size:16px;margin-bottom:12px;">Entry QR</h3>
          <div class="qrbox" id="qr-${e.id}"></div>
          <p class="mono" style="margin-top:10px;font-size:13px;color:var(--muted);">${esc(e.code)}</p>
          <p style="font-size:11px;color:var(--muted);margin-top:4px;">Scan or enter this code at check-in to confirm you're a registered participant.</p>
        </div>

        ${CURRENT_PROFILE && CURRENT_PROFILE.role==='participant' ? (
          myTeam ? `<div class="card"><h3 style="font-size:15px;">✅ You're in!</h3><p style="color:var(--muted);font-size:13px;margin-top:6px;">Team: <b style="color:var(--text)">${esc(myTeam.team_name)}</b><br>Code: <span class="mono">${esc(myTeam.code)}</span></p></div>`
          : `<button class="btn btn-primary" style="width:100%;justify-content:center;" onclick="openRegisterModal('${e.id}', ${!!e.team_event})">📝 Register${e.team_event?' your team':''}</button>`
        ) : ''}
      </div>
    </div>
  `);
  new QRCode(document.getElementById(`qr-${e.id}`), { text: e.code || e.id, width:140, height:140, colorDark:"#0B0E1A", colorLight:"#ffffff" });
}

function openRegisterModal(eventId, teamEvent){
  openModal(`
    <button class="modal-close" onclick="closeModal()">✕</button>
    <h2 style="margin-bottom:16px;font-size:20px;">Register for this event</h2>
    <form onsubmit="submitRegistration(event,'${eventId}')">
      <div class="field"><label>${teamEvent?'Team name':'Your name'}</label><input name="teamName" required></div>
      ${teamEvent ? `<div class="field"><label>Team members (comma separated)</label><textarea name="members" placeholder="e.g. Arun, Divya, Kabilan"></textarea></div>` : ''}
      <button class="btn btn-primary" style="width:100%;justify-content:center;" type="submit">Confirm registration</button>
    </form>
  `);
}
async function submitRegistration(e, eventId){
  e.preventDefault();
  const f = e.target;
  const teamName = f.teamName.value.trim();
  const members = f.members ? f.members.value.split(',').map(s=>s.trim()).filter(Boolean) : [CURRENT_PROFILE.username];
  const code = genCode('TEAM');
  try{
    const { error: tErr } = await sb.from('teams').insert({
      event_id: eventId, team_name: teamName, members, code, leader_id: CURRENT_USER.id, round:'registered', points:0
    });
    if(tErr) throw tErr;
    const { data: ev } = await sb.from('events').select('team_count').eq('id', eventId).single();
    await sb.from('events').update({ team_count: (ev.team_count||0) + 1 }).eq('id', eventId);
    closeModal();
    toast('Registered! Your entry QR/code is on the event page.');
    renderEventDetail(eventId);
  }catch(err){ showErr(err); }
}

/* ---------------- DEPARTMENTS ---------------- */
async function renderDepartments(){
  shell(`<div class="empty"><div class="big">⏳</div>Loading departments...</div>`);
  const { data, error } = await sb.from('departments').select('*');
  if(error){ shell(emptyState('⚠️','Could not load departments', error.message)); return; }
  const depts = (data||[]).sort((a,b)=>(b.points||0)-(a.points||0));
  shell(`
    <div class="panel-title">
      <h1 class="display" style="font-size:26px;">Departments</h1>
      ${isHost() ? `<button class="btn btn-primary btn-sm" onclick="openDeptModal()">+ Add department</button>` : ''}
    </div>
    ${depts.length ? `<div class="grid">${depts.map((d,i)=>`
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h3 style="font-size:17px;">${i===0&&d.points?'🥇 ':''}${esc(d.name)}</h3>
          <span class="qrbox" style="padding:4px;" id="dqr-${d.id}"></span>
        </div>
        <p style="color:var(--muted);font-size:13px;margin-top:8px;">Head: ${esc(d.head)||'—'}</p>
        <p style="color:var(--muted);font-size:13px;">Total points: <span class="mono" style="color:var(--text)">${d.points||0}</span></p>
      </div>
    `).join('')}</div>` : emptyState('🏛','No departments yet','Add your college departments from here.')}
  `);
  depts.forEach(d=>{ const el=document.getElementById(`dqr-${d.id}`); if(el) new QRCode(el, {text:`DEPT-${d.id}`, width:56, height:56}); });
}
function openDeptModal(){
  openModal(`
    <button class="modal-close" onclick="closeModal()">✕</button>
    <h2 style="margin-bottom:16px;font-size:20px;">Add department</h2>
    <form onsubmit="submitDept(event)">
      <div class="field"><label>Department name</label><input name="name" required></div>
      <div class="field"><label>Head of department</label><input name="head" required></div>
      <button class="btn btn-primary" style="width:100%;justify-content:center;" type="submit">Add</button>
    </form>
  `);
}
async function submitDept(e){
  e.preventDefault();
  const f=e.target;
  try{
    const { error } = await sb.from('departments').insert({ name:f.name.value.trim(), head:f.head.value.trim(), points:0 });
    if(error) throw error;
    closeModal(); toast('Department added'); renderDepartments();
  }catch(err){ showErr(err); }
}

/* ---------------- NEWS ---------------- */
async function renderNews(){
  shell(`<div class="empty"><div class="big">⏳</div>Loading news...</div>`);
  const { data, error } = await sb.from('news').select('*').order('date', { ascending:false });
  if(error){ shell(emptyState('⚠️','Could not load news', error.message)); return; }
  const news = data || [];
  shell(`
    <div class="panel-title">
      <h1 class="display" style="font-size:26px;">News of events</h1>
      ${isModOrHost() ? `<button class="btn btn-primary btn-sm" onclick="openNewsModal()">+ Post update</button>` : ''}
    </div>
    <div class="card" style="padding:0;">
      ${news.length ? news.map(n=>`
        <div class="news-card">
          ${n.image_url ? `<img src="${esc(n.image_url)}">` : ''}
          <div>
            <time>${fmtDate(n.date)}</time>
            <h4>${esc(n.title)}</h4>
            <p>${esc(n.content)}</p>
          </div>
        </div>
      `).join('') : emptyState('📰','No articles yet','Event wrap-ups and announcements will show up here.')}
    </div>
  `);
}
function openNewsModal(){
  openModal(`
    <button class="modal-close" onclick="closeModal()">✕</button>
    <h2 style="margin-bottom:16px;font-size:20px;">Post a news update</h2>
    <form onsubmit="submitNews(event)">
      <div class="field"><label>Title</label><input name="title" required></div>
      <div class="field"><label>Content</label><textarea name="content" required></textarea></div>
      <div class="field"><label>Image URL (optional)</label><input name="imageUrl" placeholder="https://..."></div>
      <button class="btn btn-primary" style="width:100%;justify-content:center;" type="submit">Publish</button>
    </form>
  `);
}
async function submitNews(e){
  e.preventDefault();
  const f=e.target;
  try{
    const { error } = await sb.from('news').insert({ title:f.title.value.trim(), content:f.content.value.trim(), image_url:f.imageUrl.value.trim(), date:new Date().toISOString() });
    if(error) throw error;
    closeModal(); toast('Published!'); renderNews();
  }catch(err){ showErr(err); }
}

/* ---------------- GALLERY / MAGAZINE ---------------- */
async function renderGallery(){
  shell(`<div class="empty"><div class="big">⏳</div>Loading gallery...</div>`);
  const { data, error } = await sb.from('gallery').select('*').order('date', { ascending:false });
  if(error){ shell(emptyState('⚠️','Could not load gallery', error.message)); return; }
  const items = data || [];
  shell(`
    <div class="panel-title">
      <h1 class="display" style="font-size:26px;">Memories & awards</h1>
      ${isModOrHost() ? `<button class="btn btn-primary btn-sm" onclick="openGalleryModal()">+ Add photo</button>` : ''}
    </div>
    ${items.length ? `<div class="gallery-grid">${items.map(g=>`
      <div class="gallery-item">
        <img src="${esc(g.image_url)}">
        <div class="cap">${esc(g.caption)}</div>
      </div>
    `).join('')}</div>` : emptyState('📸','No photos yet','Award moments and event memories will appear here.')}
  `);
}
function openGalleryModal(){
  openModal(`
    <button class="modal-close" onclick="closeModal()">✕</button>
    <h2 style="margin-bottom:16px;font-size:20px;">Add a memory</h2>
    <form onsubmit="submitGallery(event)">
      <div class="field"><label>Image URL</label><input name="imageUrl" placeholder="https://..." required></div>
      <div class="field"><label>Caption</label><input name="caption" placeholder="e.g. CSE wins Hack-A-Thon 2026" required></div>
      <button class="btn btn-primary" style="width:100%;justify-content:center;" type="submit">Add to gallery</button>
    </form>
  `);
}
async function submitGallery(e){
  e.preventDefault();
  const f=e.target;
  try{
    const { error } = await sb.from('gallery').insert({ image_url:f.imageUrl.value.trim(), caption:f.caption.value.trim(), date:new Date().toISOString() });
    if(error) throw error;
    closeModal(); toast('Added to gallery'); renderGallery();
  }catch(err){ showErr(err); }
}

/* ---------------- ADMIN ---------------- */
async function renderAdmin(){
  if(!isModOrHost()){ go('#/home'); return; }
  shell(`<div class="empty"><div class="big">⏳</div>Loading admin panel...</div>`);
  const { data, error } = await sb.from('events').select('*').order('date');
  if(error){ shell(emptyState('⚠️','Could not load events', error.message)); return; }
  const events = data || [];
  shell(`
    <div class="panel-title">
      <h1 class="display" style="font-size:26px;">Admin panel</h1>
      ${isHost() ? `<button class="btn btn-primary btn-sm" onclick="openEventModal()">+ Add event</button>` : ''}
    </div>
    <div class="card" style="padding:0;overflow-x:auto;">
      <table>
        <tr><th>Event</th><th>Dept</th><th>Status</th><th>Round</th><th>Teams</th><th></th></tr>
        ${events.map(e=>`
          <tr>
            <td>${esc(e.name)}</td>
            <td>${esc(e.dept)||'—'}</td>
            <td><span class="status-badge ${e.status==='live'?'status-live':e.status==='completed'?'status-completed':'status-upcoming'}">${(e.status||'upcoming')}</span></td>
            <td class="mono">${e.current_round||'registered'}</td>
            <td>${e.team_count||0}</td>
            <td><button class="btn btn-ghost btn-sm" onclick="openManageEvent('${e.id}')">Manage</button></td>
          </tr>
        `).join('')}
      </table>
    </div>
    ${!events.length ? emptyState('🗂','No events to manage yet','Add your first event to get started.') : ''}
  `);
}
function openEventModal(){
  openModal(`
    <button class="modal-close" onclick="closeModal()">✕</button>
    <h2 style="margin-bottom:16px;font-size:20px;">Add event</h2>
    <form onsubmit="submitEvent(event)">
      <div class="field"><label>Event name</label><input name="name" required></div>
      <div class="form-row">
        <div class="field"><label>Category</label>
          <select name="category">${CATEGORIES.map(c=>`<option>${c}</option>`).join('')}</select>
        </div>
        <div class="field"><label>Department</label><input name="dept" placeholder="e.g. CSE or 'All'"></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Date</label><input name="date" type="date" required></div>
        <div class="field"><label>Time</label><input name="time" type="time"></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Venue</label><input name="venue"></div>
        <div class="field"><label>Entry fee (₹, 0 = free)</label><input name="fee" type="number" value="0"></div>
      </div>
      <div class="form-row">
        <div class="field"><label>Max teams</label><input name="maxTeams" type="number"></div>
        <div class="field"><label>Participation type</label>
          <select name="teamEvent"><option value="1">Group / team</option><option value="0">Single participant</option></select>
        </div>
      </div>
      <div class="field"><label>Rules & regulations</label><textarea name="rules" placeholder="One rule per line..."></textarea></div>
      <button class="btn btn-primary" style="width:100%;justify-content:center;" type="submit">Create event</button>
    </form>
  `);
}
async function submitEvent(e){
  e.preventDefault();
  const f=e.target;
  try{
    const { error } = await sb.from('events').insert({
      name:f.name.value.trim(), category:f.category.value, dept:f.dept.value.trim(),
      date:f.date.value, time:f.time.value, venue:f.venue.value.trim(),
      fee:Number(f.fee.value)||0, max_teams:Number(f.maxTeams.value)||null,
      team_event: f.teamEvent.value==='1', rules:f.rules.value.trim(),
      code: genCode('EVT'), status:'upcoming', current_round:'registered', team_count:0
    });
    if(error) throw error;
    closeModal(); toast('Event created'); renderAdmin();
  }catch(err){ showErr(err); }
}

async function openManageEvent(id){
  const { data:e } = await sb.from('events').select('*').eq('id', id).single();
  const { data:teams } = await sb.from('teams').select('*').eq('event_id', id).order('points', { ascending:false });
  openModal(`
    <button class="modal-close" onclick="closeModal()">✕</button>
    <h2 style="margin-bottom:6px;font-size:20px;">${esc(e.name)}</h2>
    <p style="color:var(--muted);font-size:13px;margin-bottom:16px;">Entry code: <span class="mono">${esc(e.code)}</span></p>

    <div class="field"><label>Event status</label>
      <select id="statusSel">
        <option value="upcoming" ${e.status==='upcoming'?'selected':''}>Upcoming</option>
        <option value="live" ${e.status==='live'?'selected':''}>Live</option>
        <option value="completed" ${e.status==='completed'?'selected':''}>Completed</option>
      </select>
    </div>
    <div class="field"><label>Current round (publishes to all viewers)</label>
      <select id="roundSel">
        <option value="registered" ${e.current_round==='registered'?'selected':''}>Registered</option>
        <option value="quarter" ${e.current_round==='quarter'?'selected':''}>Quarterfinal</option>
        <option value="semi" ${e.current_round==='semi'?'selected':''}>Semifinal</option>
        <option value="final" ${e.current_round==='final'?'selected':''}>Final</option>
      </select>
    </div>
    <button class="btn btn-ghost btn-sm" style="margin-bottom:16px;" onclick="saveEventStatus('${id}')">Save status</button>

    <h3 style="font-size:15px;margin:16px 0 8px;">Teams (${(teams||[]).length})</h3>
    <div style="max-height:220px;overflow-y:auto;">
    ${(teams||[]).map(t=>`
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid var(--border);">
        <div style="font-size:13px;">${esc(t.team_name)} <span class="mono" style="color:var(--muted);font-size:11px;">${esc(t.code)}</span></div>
        <div style="display:flex;gap:6px;align-items:center;">
          <input type="number" value="${t.points||0}" style="width:56px;background:var(--surface2);border:1px solid var(--border);border-radius:6px;color:var(--text);padding:4px;" id="pts-${t.id}">
          <button class="btn btn-ghost btn-sm" onclick="saveTeamPoints('${id}','${t.id}')">Save</button>
          <button class="btn btn-ghost btn-sm" onclick="declareWinner('${id}','${esc(t.team_name)}')">🏆</button>
        </div>
      </div>
    `).join('') || '<p style="color:var(--muted);font-size:13px;">No teams registered yet.</p>'}
    </div>
  `);
}
async function saveEventStatus(id){
  const status = document.getElementById('statusSel').value;
  const current_round = document.getElementById('roundSel').value;
  try{
    const { error } = await sb.from('events').update({ status, current_round }).eq('id', id);
    if(error) throw error;
    toast('Event updated — now live for everyone'); closeModal(); renderAdmin();
  }catch(err){ showErr(err); }
}
async function saveTeamPoints(eventId, teamId){
  const pts = Number(document.getElementById(`pts-${teamId}`).value)||0;
  try{
    const { error } = await sb.from('teams').update({ points: pts }).eq('id', teamId);
    if(error) throw error;
    toast('Points updated');
  }catch(err){ showErr(err); }
}
async function declareWinner(eventId, teamName){
  try{
    const { error } = await sb.from('events').update({ winner_team: teamName, status:'completed', current_round:'final' }).eq('id', eventId);
    if(error) throw error;
    toast(`🏆 ${teamName} declared winner!`);
    confetti();
    closeModal(); renderAdmin();
  }catch(err){ showErr(err); }
}
