const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const toast = document.querySelector('#toast');
const icons = {
  logo:'<rect x="2" y="4" width="20" height="18" rx="4"/><path d="M7 2v5m10-5v5M7 14l3 3 7-7"/>',
  home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  stack:'<path d="m12 3 10 6-10 6L2 9zm-10 9 10 6 10-6M2 16l10 6 10-6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v5m10-5v5M3 11h18"/>',
  gear:'<circle cx="12" cy="12" r="4"/><path d="M10 2h4l1 3 3-1 2 3-1 3 3 1v4l-3 1 1 3-3 2-3-1-1 2h-4l-1-2-3 1-2-3 1-3-2-1v-4l2-1-1-3 3-2 3 1z" transform="translate(1 1) scale(.92)"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2z"/>',
  school:'<path d="m2 10 10-5 10 5-10 5zM6 12v5c3 3 9 3 12 0v-5m4-2v7"/>',
  subject:'<rect x="5" y="3" width="14" height="14" rx="2"/><path d="m5 17-3 3h20l-3-3M10 20h4"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  cross:'<path d="m6 6 12 12M18 6 6 18"/>',
  left:'<path d="m15 18-6-6 6-6"/>',
  right:'<path d="m9 18 6-6-6-6"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  arrow:'<path d="m10 6-6 6 6 6m-6-6h16"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 8-8"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"/>',
  file:'<path d="M6 2h8l5 5v15H6zm8 0v6h5M9 12h7m-7 4h7"/>',
  exit:'<path d="M11 3H4v18h7m3-13 4 4-4 4m4-4H8"/>',
  mail:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 7 9 7 9-7"/>',
  lock:'<rect x="4" y="10" width="16" height="12" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v2"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  pencil:'<path d="m15 5 4 4M4 20l1-5L17 3l4 4L9 19z"/>',
  warning:'<path d="m12 3 10 18H2zM12 9v5m0 3h.01"/>',
  wifi:'<path d="M3 9a14 14 0 0 1 18 0M6 13a9 9 0 0 1 12 0m-9 4a4 4 0 0 1 6 0m-3 3h.01"/>',
  shield:'<path d="m12 2 9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6z"/><path d="m8 12 3 3 5-6"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || ''}</svg>`;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const attr = esc;
const brand = `<span class="brand">${icon('logo')}<strong>Attendance<br>Tracker</strong></span>`;
const authArt = `<svg class="auth-art" viewBox="0 0 245 154" role="presentation" aria-hidden="true"><ellipse cx="122" cy="94" rx="115" ry="41" fill="#ece8ff" transform="rotate(-14 122 94)"/><g transform="rotate(-8 115 85)"><rect x="53" y="32" rx="17" width="125" height="111" fill="#b2a3f6"/><rect x="59" y="27" rx="16" width="125" height="111" fill="#fbfaff" stroke="#8977f2" stroke-width="5"/><path d="M61 47a18 18 0 0 1 18-18h87a16 16 0 0 1 16 16v13H61z" fill="#7760ea"/><rect x="80" y="16" rx="6" width="12" height="26" fill="#4529ce"/><rect x="132" y="16" rx="6" width="12" height="26" fill="#4529ce"/><g fill="#e4ddff"><rect x="79" y="71" rx="4" width="22" height="20"/><rect x="108" y="71" rx="4" width="22" height="20"/><rect x="137" y="71" rx="4" width="22" height="20"/><rect x="79" y="99" rx="4" width="22" height="20"/><rect x="108" y="99" rx="4" width="22" height="20"/></g></g><circle cx="181" cy="114" r="33" fill="#6650df"/><path d="m165 114 11 11 20-23" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="m194 31 7-10m5 16 10-4M44 120l-8 6" stroke="#6953ec" stroke-width="4" stroke-linecap="round"/></svg>`;
const key = 'attendance-tracker:v1:trusted';
const tabSync = 'BroadcastChannel' in window ? new BroadcastChannel('attendance-tracker:v1:session') : null;
const emptyData = () => ({semesters:[], subjects:[], entries:[], target:75});
let user = null;
let data = emptyData();
let queue = [];
let trusted = false;
let online = false;
let busy = false;
let mode = 'login';
let activeSemester = '';
let route = null;
let historySemester = '';
let selectedDay = '';
let filterSubject = '';
let month = new Date();
let installPrompt = null;
let adminUsers = null;
let adminError = '';
let adminSearch = '';
let toastTimer;
let processing = null;
let reconnectTimer;
let authError = '';
let bootError = '';
let requestEpoch = 0;
let verifiedAt = 0;
let adminLoading = false;
const allowedTabs = ['today','semesters','history','settings'];
const navLabels = ['Today','Semesters','History','Settings'];
const navIcons = ['home','stack','calendar','gear'];
function ymd(d = new Date()) {
  return [String(d.getFullYear()).padStart(4,'0'), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
}
const validMonth = value => typeof value==='string' && /^[0-9]{4}-(0[1-9]|1[0-2])$/.test(value) && value.slice(0,4)!=='0000';
function monthDate(value) { return new Date(`${value}-01T12:00:00`); }
function monthText(value) { return monthDate(value).toLocaleDateString(undefined,{month:'short',year:'numeric'}); }
function semesterDates(sem) {
  if (!validMonth(sem?.startMonth) || !validMonth(sem?.endMonth)) return 'Dates not set';
  if (sem.startMonth===sem.endMonth) return monthText(sem.startMonth);
  return `${monthText(sem.startMonth)} – ${monthText(sem.endMonth)}`;
}
function setHistorySemester(sem) {
  historySemester=sem?.id||'';
  selectedDay='';filterSubject='';
  const today=ymd().slice(0,7);
  const dated=validMonth(sem?.startMonth)&&validMonth(sem?.endMonth);
  const ids=!dated&&sem?new Set(data.subjects.filter(s=>s.semesterId===sem.id).map(s=>s.id)):null;
  const recent=ids?data.entries.reduce((date,e)=>ids.has(e.subjectId)&&e.date>date?e.date:date,'').slice(0,7):'';
  const initial=dated?(today<sem.startMonth?sem.startMonth:today>sem.endMonth?sem.endMonth:today):(validMonth(recent)?recent:today);
  month=monthDate(initial);
}
function setActiveSemester(id) {
  activeSemester=id;
  historySemester='';
}
function dateText(s) {
  return new Date(`${s}T12:00:00`).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
}
function readSaved() {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function removeSaved(owner) {
  try { if (!owner || readSaved()?.user?.id===owner) localStorage.removeItem(key); } catch { /* browser disabled storage */ }
}
function save() {
  if (!user || !trusted) return false;
  try {
    localStorage.setItem(key, JSON.stringify({ user:{id:user.id,email:user.email,role:'user'}, data, queue, activeSemester, verifiedAt }));
    return true;
  } catch { return false; }
}
async function api(path, method='GET', payload, owner=path==='/api/session'?null:user?.id) {
  const r = await fetch(path, {method, credentials:'same-origin', cache:'no-store', headers:{...(payload===undefined?{}:{'Content-Type':'application/json'}), ...(owner?{'X-Attendance-Account':owner}:{})}, body:payload === undefined ? undefined : JSON.stringify(payload)});
  let b;
  try { b = await r.json(); } catch { b = {}; }
  if (!r.ok) throw Object.assign(new Error(b.error || 'That request could not be completed.'),{status:r.status,code:b.code});
  return b;
}
function alertToast(message, undo) {
  clearTimeout(toastTimer);
  toast.innerHTML = `<div class="toast-inner"><span>${esc(message)}</span>${undo ? '<button type="button" data-action="undo">Undo</button>' : ''}</div>`;
  if (undo) toast.querySelector('button').addEventListener('click', () => {
    toast.replaceChildren();
    Promise.resolve(undo()).catch(showError);
  });
  toastTimer=setTimeout(()=>toast.replaceChildren(),undo?10000:5000);
}
function setRoute(path, replace=false, reset=true) {
  if (location.pathname !== path) history[replace?'replaceState':'pushState']({},'',path);
  render();
  if (reset) { window.scrollTo(0,0); }
}
function routeInfo() {
  const [,a,b] = location.pathname.split('/');
  if (a==='subject' && b) return {name:'subject',id:b};
  if (a==='admin') return {name:'admin'};
  return {name:allowedTabs.includes(a)?a:'today'};
}
function lifecycleReady() {
  return data.semesterLifecycle===true && data.semesters.every(s=>typeof s.isActive==='boolean') && data.semesters.filter(s=>s.isActive).length<=1;
}
function currentSemester() { return lifecycleReady()?data.semesters.find(s=>s.isActive):undefined; }
function semester() { return data.semesters.find(s=>s.id===activeSemester)||currentSemester()||data.semesters[0]; }
function semesterForSubject(id) {
  const subject=data.subjects.find(s=>s.id===id);
  return subject?data.semesters.find(s=>s.id===subject.semesterId):undefined;
}
function dailyRulesReady() { return lifecycleReady()&&data.dailyAttendanceRules===true; }
function subjectWritable(id) { return dailyRulesReady()&&semesterForSubject(id)?.isActive===true; }
function semesterDateBounds(sem) {
  const min=validMonth(sem?.startMonth)?`${sem.startMonth}-01`:'';
  const today=ymd();
  if(!validMonth(sem?.endMonth))return {min,max:today};
  const last=monthDate(sem.endMonth);last.setMonth(last.getMonth()+1,0);
  return {min,max:ymd(last)<today?ymd(last):today};
}
function dateInSemester(id,date) {
  const sem=semesterForSubject(id), month=String(date||'').slice(0,7);
  return !!sem&&(!validMonth(sem.startMonth)||month>=sem.startMonth)&&(!validMonth(sem.endMonth)||month<=sem.endMonth);
}
function hasRecordableDate(id) {
  const {min,max}=semesterDateBounds(semesterForSubject(id));
  return !min||min<=max;
}
function regularEntry(subjectId,date,except) {
  return data.entries.find(e=>e.subjectId===subjectId&&e.date===date&&!e.isExtra&&e.id!==except);
}
const dailyConflictReasons={
  SEMESTER_CLOSED:'Semester closed before this device could sync.',
  OUTSIDE_SEMESTER:'Class date is outside the current semester dates.',
  REGULAR_ATTENDANCE_EXISTS:'A regular class has already been recorded for this date.'
};
function validateAttendance(id,value) {
  if(!value)return;
  const date=value.date, parsed=new Date(`${date}T12:00:00`);
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(parsed.getTime())||ymd(parsed)!==date||date>ymd()){
    throw new Error('Enter a valid class date no later than today.');
  }
  if(!dateInSemester(value.subjectId,date))throw new Error('Choose a date within the semester months.');
  if(!value.isExtra&&regularEntry(value.subjectId,date,id))throw new Error('Regular attendance already exists for this subject and date. Edit the existing entry or explicitly choose Extra class.');
}
function dailyUpdateNotice() {
  return '<div class="notice">Update the backend to use attendance controls. Existing attendance is still available in History.</div>';
}
function assertLifecycle() { if(!lifecycleReady())throw new Error('Update the backend and reload before changing semesters or attendance.'); }
function assertWritable(id) {
  assertLifecycle();
  if(!dailyRulesReady())throw new Error('Update the backend and reload before changing attendance.');
  if(!subjectWritable(id))throw new Error('This semester is closed. Its attendance is read-only.');
}
const isAccountMismatch = e => e.status===409 && (e.code==='ACCOUNT_MISMATCH'||/different account|account changed/i.test(e.message));
const isClosedSemester = e => e.code==='SEMESTER_CLOSED';
function semesterBadge(sem) {
  if(!lifecycleReady())return '';
  return sem.isActive?'<span class="semester-state active">Active</span>':'<span class="semester-state closed">Closed</span>';
}
function updateNotice() { return '<div class="notice">Update the backend to use semester controls. Existing attendance is still available in History.</div>'; }
function tally(entries) {
  const p=entries.reduce((n,e)=>n+Number(e.status==='present'),0), total=entries.length;
  return {p,total,a:total-p,percent:total?Math.round((100*p/total)*10)/10:0};
}
function plainBtn(action, label, style='primary', glyph='') {
  return `<button type="button" class="btn ${style}" data-action="${action}">${glyph?icon(glyph):''}${esc(label)}</button>`;
}
function iconBtn(action,label,glyph,more='') {
  return `<button type="button" class="icon-btn ${more}" data-action="${action}" aria-label="${attr(label)}" title="${attr(label)}">${icon(glyph)}</button>`;
}
function empty(label, detail, button='') { return `<div class="empty">${icon('calendar')}<strong>${esc(label)}</strong><p>${esc(detail)}</p>${button}</div>`; }
function auth() {
  const signup=mode==='signup';
  return `<main class="auth"><div class="auth-visual">${brand}${authArt}<h1>Know where you stand.</h1><p class="lede">A clearer view of every class.</p></div><div class="auth-controls">
    <div class="mode" aria-label="Account options"><button class="tab" type="button" data-action="login-mode" aria-pressed="${!signup}">Log in</button><button class="tab" type="button" data-action="signup-mode" aria-pressed="${signup}">Sign up</button></div>
    <form id="auth-form" class="auth-form">
      <label class="field"><span>${icon('mail')} Email</span><input name="email" type="email" autocomplete="email" maxlength="254" required></label>
      <label class="field" for="password"><span>${icon('lock')} Password</span></label>
      <div class="row"><label class="field"><input id="password" name="password" aria-label="Password" type="password" autocomplete="${signup?'new-password':'current-password'}" maxlength="128" ${signup?'minlength="10"':''} required></label>${iconBtn('show-password','Show password','eye')}</div>
      ${signup?'<p class="small">Use at least 10 characters. You’ll be signed in right away.</p>':''}
      <button type="submit" class="btn primary wide" ${busy?'disabled':''}>${signup?'Create account':'Log in'}</button>
      <p id="auth-error" class="form-error" role="alert">${esc(authError || bootError)}</p>
    </form></div></main>`;
}
function quickAttendance(id) {
  if(!subjectWritable(id))return '';
  const date=ymd(), recorded=regularEntry(id,date), inRange=dateInSemester(id,date);
  if(!inRange)return '<div class="notice info daily-outside">Today is outside this semester’s dates.</div>';
  return `<div class="daily-mark-actions">${recorded?`<div class="daily-recorded row"><span class="pill ${recorded.status==='present'?'present':'absent'}">${recorded.status==='present'?'Present':'Absent'} recorded</span><button type="button" class="btn outline" data-action="edit-entry" data-id="${attr(recorded.id)}">Edit attendance</button></div>`:`<div class="actions"><button class="btn present" type="button" data-action="mark-present" data-id="${attr(id)}">${icon('check')} Present</button><button class="btn absent" type="button" data-action="mark-absent" data-id="${attr(id)}">${icon('cross')} Absent</button></div>`}
    <button type="button" class="btn outline daily-extra-btn" data-action="extra-class" data-id="${attr(id)}">${icon('plus')} Extra class</button></div>`;
}
function today() {
  const sem=currentSemester(), subjects=sem?data.subjects.filter(s=>s.semesterId===sem.id):[];
  const ids=new Set(subjects.map(s=>s.id));
  const {p,total,percent}=tally(data.entries.filter(e=>ids.has(e.subjectId)));
  return `<h1>Today</h1>
    ${sem?`<div class="select-row active-semester-summary"><span class="identity">${icon('school')}<span><strong>${esc(sem.name)}</strong><small class="subtle semester-dates">${esc(semesterDates(sem))}</small></span></span>${semesterBadge(sem)}</div>`:!lifecycleReady()?updateNotice():''}
    ${lifecycleReady()&&!dailyRulesReady()?dailyUpdateNotice():''}
    <div class="hero"><strong>${percent}%</strong><span>${total?`${p} of ${total} ${total===1?"class":"classes"} attended`:'No classes yet'}</span></div>
    <section class="section" aria-labelledby="quick"><div class="section-title"><h2 id="quick">Quick mark</h2><span class="small subtle">${dateText(ymd())}</span></div>
    ${subjects.length?`<div class="quick-grid">${subjects.map(s=>`<article class="card quick-card">${`<a class="quick-name" href="/subject/${attr(s.id)}">${icon('subject')}<span>${esc(s.name)}</span></a>`}${quickAttendance(s.id)}</article>`).join('')}</div>`:empty(sem?'No subjects yet':'No active semester',sem?'Add a subject to start recording classes.':'Your past attendance stays in History.',sem?plainBtn('add-subject','Add subject','primary','plus'):lifecycleReady()?plainBtn('add-semester','Add semester','primary','plus'):'')}</section>`;
}
function semesters() {
  const sem=semester(),active=currentSemester(),subjects=sem?data.subjects.filter(s=>s.semesterId===sem.id):[];
  return `<h1>Semesters</h1><section class="section"><div class="semesters">${data.semesters.map(s=>`<button type="button" class="linkrow ${sem?.id===s.id?'active':''}" data-action="choose-semester" data-id="${attr(s.id)}" aria-pressed="${sem?.id===s.id}"><span class="identity">${icon('school')}<span><strong>${esc(s.name)}</strong><small class="subtle semester-dates">${esc(semesterDates(s))}</small></span></span>${semesterBadge(s)||(sem?.id===s.id?icon('check'):icon('right'))}</button>`).join('')}</div>
    ${!lifecycleReady()?updateNotice():active?'':plainBtn('add-semester','Add semester','primary wide','plus')}</section>
    ${sem?`<section class="section"><div class="section-title"><h2>Subjects</h2>${lifecycleReady()?plainBtn('edit-semester','Edit semester','outline','pencil'):''}</div>${subjects.length?`<div class="subject-list">${subjects.map(s=>{
      const n=tally(data.entries.filter(e=>e.subjectId===s.id));
      return `<a class="card subject-card" href="/subject/${attr(s.id)}"><span class="row"><span class="identity">${icon('subject')}<strong>${esc(s.name)}</strong></span><strong>${n.percent}%</strong></span><meter min="0" max="100" low="${s.target ?? data.target}" optimum="100" value="${n.percent}" aria-label="Attendance percentage"></meter><small class="subtle">${n.total?`${n.p} attended of ${n.total}`:'No classes yet'}</small></a>`;
    }).join('')}</div>`:empty('No subjects yet',sem.id===active?.id?'Keep each subject’s attendance separate.':'No subjects were recorded for this semester.')}${sem.id===active?.id?`${plainBtn('add-subject','Add subject','outline wide','plus')}${plainBtn('close-semester','Close semester','outline danger wide','lock')}`:lifecycleReady()?'<div class="notice info">Closed semester · attendance is read-only.</div>':''}</section>`:''}`;
}
function records(rows, showSubject=true) {
  const grouped=new Map();
  for(const entry of rows) {
    const groupKey=`${entry.subjectId}:${entry.date}`;
    if(!grouped.has(groupKey))grouped.set(groupKey,[]);
    grouped.get(groupKey).push(entry.id);
  }
  return rows.length?`<div class="record-list">${rows.map(e=>{
    const group=grouped.get(`${e.subjectId}:${e.date}`);
    const ordinal=group.length>1?` · Class ${group.length-group.indexOf(e.id)}`:'';
    const name=data.subjects.find(s=>s.id===e.subjectId)?.name || 'Subject';
    const day=`${dateText(e.date)}${ordinal}`;
    return `<div class="record">${icon('calendar')}<div class="record-label">${showSubject?`<strong>${esc(name)}</strong>`:''}<small>${esc(day)}</small>${e.isExtra?'<small class="extra-class-badge">Extra class</small>':''}</div><span class="pill ${e.status==='present'?'present':'absent'}">${e.status==='present'?'Present':'Absent'}</span>${subjectWritable(e.subjectId)?`<button class="icon-btn bare" type="button" data-action="edit-entry" data-id="${attr(e.id)}" aria-label="Edit attendance for ${attr(name)}, ${attr(day)}" title="Edit attendance">${icon('pencil')}</button>`:''}</div>`;
  }).join('')}</div>`:empty('No classes recorded','Entries will appear here after you mark attendance.');
}
const latest=(a,b)=>b.date.localeCompare(a.date);
function subject(id) {
  const s=data.subjects.find(s=>s.id===id);
  if (!s) return `<h1>Subject</h1>${empty('Subject not available','Return to your semesters to choose a subject.', '<a class="btn outline" href="/semesters">View semesters</a>')}`;
  const writable=subjectWritable(id);
  const entries=data.entries.filter(e=>e.subjectId===id).sort(latest);
  const n=tally(entries), target=s.target??data.target, threshold=target*n.total, excess=100*n.p-threshold;
  const warning=!n.total?'No classes yet. Mark one to start tracking.':excess>=0?`Classes you can miss: ${Math.floor(excess/target)}`:target===100?'A 100% target is no longer reachable after an absence.':`Classes to attend to reach target: ${Math.ceil((-excess)/(100-target))}`;
  return `<a class="identity" href="/semesters">${icon('arrow')} <span>Semesters</span></a><h1>${esc(s.name)}</h1>
    <div class="subject-summary"><div class="stats"><div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="ring-color"><stop stop-color="#5938f1"/><stop offset="1" stop-color="#4232d1"/></linearGradient></defs><circle cx="60" cy="60" r="52" fill="none" stroke="#e7eaf4" stroke-width="11"/>${n.percent?`<circle cx="60" cy="60" r="52" pathLength="100" fill="none" stroke="url(#ring-color)" stroke-width="11" stroke-linecap="round" stroke-dasharray="${n.percent} 100"/>`:''}</svg><strong>${n.percent}%</strong></div>
    <div class="legend"><span class="identity"><i class="dot"></i> ${n.p} present</span><span class="identity"><i class="dot miss"></i> ${n.a} absent</span><span class="identity">${icon('target')} ${target}% target</span></div></div>
    ${writable?`<div class="notice">${icon('warning')}<span>${warning}</span></div>
    ${quickAttendance(id)}`:dailyRulesReady()?'<div class="notice info">Closed semester · attendance is read-only.</div>':lifecycleReady()?dailyUpdateNotice():updateNotice()}
    </div><section class="section subject-records"><div class="section-title"><h2>Class history</h2>${writable&&hasRecordableDate(id)?`<button class="btn outline" type="button" data-action="new-entry" data-id="${attr(id)}">Add past class</button>`:''}</div>${records(entries,false)}</section>`;
}
function historyPage() {
  const sem=data.semesters.find(s=>s.id===historySemester)||currentSemester()||semester();
  if((sem?.id||'')!==historySemester) setHistorySemester(sem);
  const subjects=sem?data.subjects.filter(s=>s.semesterId===sem.id):[];
  const subjectIds=new Set(subjects.map(s=>s.id));
  if(filterSubject && !subjectIds.has(filterSubject)) filterSubject='';
  const start=new Date(month);start.setDate(1);
  const mo=start.getMonth(), last=new Date(start);
  last.setMonth(mo+1,0);
  const days=last.getDate(), prefix=ymd(start).slice(0,7);
  const scoped=data.entries.filter(e=>subjectIds.has(e.subjectId)&&e.date.startsWith(prefix)&&(!filterSubject||e.subjectId===filterSubject));
  const rows=scoped.filter(e=>!selectedDay||e.date===selectedDay).sort(latest);
  const monthTally=tally(scoped),visibleTally=tally(rows);
  return `<h1>History</h1><div class="history-calendar"><div class="history-pickers"><div class="history-semester">
  <label class="field"><span>Semester</span><select id="history-semester" aria-label="History semester" ${sem?'':'disabled'}>${sem?data.semesters.map(s=>`<option value="${attr(s.id)}" ${s.id===sem.id?'selected':''}>${esc(s.name)}</option>`).join(''):'<option>No semesters yet</option>'}</select></label>
  ${sem?`<small class="subtle semester-dates">${esc(semesterDates(sem))}</small>${semesterBadge(sem)}`:''}</div>
  <label class="field history-subject"><span>Subject</span><select id="history-filter" aria-label="Filter by subject" ${sem?'':'disabled'}><option value="">All subjects</option>${subjects.map(s=>`<option value="${attr(s.id)}" ${filterSubject===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label></div><div class="select-row">${iconBtn('previous-month','Previous month','left','bare')}<strong class="month">${start.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</strong>${iconBtn('next-month','Next month','right','bare')}</div>
  <div class="calendar card" aria-label="Attendance calendar">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=>`<span class="weekday">${x}</span>`).join('')}${'<span></span>'.repeat(start.getDay())}${Array.from({length:days},(_,i)=>{
    const dayDate=new Date(start);dayDate.setDate(i+1);const day=ymd(dayDate);
    const matches=tally(scoped.filter(e=>e.date===day));
    return `<button type="button" class="day ${matches.p?'has-present':''} ${matches.a?'has-absent':''}" data-action="choose-day" data-date="${day}" aria-label="${dateText(day)}, ${matches.p} present, ${matches.a} absent" aria-pressed="${selectedDay===day}">${i+1}</button>`;
  }).join('')}</div>
  <div class="history-legend" aria-label="Calendar legend and monthly counts"><span class="identity"><i class="dot" aria-hidden="true"></i>Present ${monthTally.p}</span><span class="identity"><i class="dot miss" aria-hidden="true"></i>Absent ${monthTally.a}</span></div></div>
  <div class="history-records"><div class="filters"><strong>${selectedDay?dateText(selectedDay):'This month'}</strong><small class="subtle">${visibleTally.total} ${visibleTally.total===1?'class':'classes'} recorded</small></div>
  ${sem&&lifecycleReady()&&!sem.isActive?'<div class="notice info">Closed semester · attendance is read-only.</div>':''}${records(rows)}</div>`;
}
function setting(action,label,glyph,end='',style='') {
  return `<button type="button" data-action="${action}" class="linkrow ${style}"><span class="identity">${icon(glyph)}<strong>${esc(label)}</strong></span>${end || icon('right')}</button>`;
}
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function settings() {
  return `<h1>Settings</h1><div class="setting-group">${setting('account','Account','user')}
    ${setting('change-target','Attendance target','target',`<span class="identity"><span class="pill neutral">${data.target}%</span>${icon('right')}</span>`)}
    ${setting('trust-device','Offline attendance','wifi',`<span class="pill neutral">${trusted?'On':'Off'}</span>`)}
    ${installed()?'<div class="notice info">Attendance Tracker is installed.</div>':`<div class="install linkrow"><span class="identity">${icon('download')}<span><strong>Install app</strong><br><small>Add Attendance Tracker to your home screen.</small></span></span>${plainBtn('install','Install','outline')}</div>`}
    ${setting('export','Export CSV','file')}
    ${user.role==='admin'&&online?setting('go-admin','Admin controls','shield'):''}
    ${setting('logout','Log out','exit','','danger')}</div>`;
}
function admin() {
  if (user.role!=='admin'||!online) return `<h1>Admin controls</h1>${empty('Admin access required','Open this screen online from an administrator account.', '<a class="btn outline" href="/settings">Back to Settings</a>')}`;
  return `<a class="identity" href="/settings">${icon('arrow')} Settings</a><h1>Admin controls</h1><p>Manage who can sign in. Personal class records stay private.</p>
    ${adminError?`<div class="notice">${icon('warning')} ${esc(adminError)}</div>${plainBtn('admin-refresh','Try again','outline')}`:!adminUsers?'<p>Loading accounts…</p>':`<label class="field">Search accounts<input type="search" id="member-search" autocomplete="off" placeholder="Search by email" value="${attr(adminSearch)}"></label><div id="member-list" class="section member-list">${adminCards()}</div>`}`;
}
function adminCards() {
  const filtered=(adminUsers||[]).filter(m=>m.email.toLowerCase().includes(adminSearch.toLowerCase()));
  return filtered.length?filtered.map(m=>`<article class="card member"><div class="row"><span class="identity">${icon(m.role==='admin'?'shield':'user')}<strong>${esc(m.email)}</strong></span><span class="pill ${m.suspended?'absent':'present'}">${m.suspended?'Suspended':'Active'}</span></div>
    ${m.role==='admin'?'<small class="subtle">Administrator</small>':`<button type="button" class="btn ${m.suspended?'outline':'secondary'}" data-action="toggle-member" data-id="${attr(m.id)}">${m.suspended?'Reactivate':'Suspend'}</button>`}</article>`).join(''):empty('No matching accounts','Try a different email address.');
}
function render() {
  app.removeAttribute('aria-busy');
  if (!user) { app.innerHTML=auth(); return; }
  route=routeInfo();
  const body={today,semesters,history:historyPage,settings,subject:()=>subject(route.id),admin}[route.name]();
  const nav=allowedTabs.map((tab,i)=>`<a href="/${tab}" ${tab===route.name||(tab==='semesters'&&route.name==='subject')||(tab==='settings'&&route.name==='admin')?'aria-current="page"':''}>${icon(navIcons[i])}<span>${navLabels[i]}</span></a>`).join('');
  const blocked=queue.filter(row=>row.blocked).length;
  const n=queue.length-blocked;
  const status=!online?`<div class="notice info" role="status">${icon('wifi')}<span>Offline${n?` · ${n} pending ${n===1?'change':'changes'}`:''}.${trusted?' New class marks sync when you reconnect.':' Enable offline attendance while online to mark without a connection.'}</span></div>`:n?`<div class="notice info" role="status">${icon('wifi')}<span>${n} pending ${n===1?'change':'changes'}.</span>${plainBtn('sync','Sync now','outline')}</div>`:'';
  app.innerHTML=`<div class="shell"><header class="top"><a href="/today" aria-label="Attendance Tracker home">${brand}</a><button class="icon-btn avatar" type="button" data-action="account" aria-label="Account" title="Account">${icon('user')}</button></header><main class="page page--${route.name}">${status}${blocked?`<div class="notice" role="status"><span>${blocked} unsynced ${blocked===1?'change needs':'changes need'} review. ${blocked===1?'It is':'They are'} not included in attendance.</span>${plainBtn('review-conflicts','Review pending changes','outline')}</div>`:''}${body}</main><nav aria-label="Main navigation" class="nav">${nav}</nav></div>`;
  if (route.name==='admin'&&user.role==='admin'&&online&&adminUsers===null&&!adminError) loadAdmin();
}
function resetSession(message='') {
  requestEpoch+=1;
  removeSaved(user?.id);
  user=null; data=emptyData(); queue=[]; trusted=false; online=false; activeSemester=''; adminUsers=null; adminError=''; adminSearch=''; verifiedAt=0; processing=null;
  setHistorySemester(null);
  mode='login'; authError=message;
  toast.replaceChildren();
  if (dialog.open) dialog.close();
  setRoute('/login',true);
}
function isNetwork(e) { return !e.status; }
function showError(e) {
  if(isAccountMismatch(e)&&user){resetSession('Your account changed in another tab. Log in to continue.');return;}
  if (e.status===401 || e.status===403) {
    if (user) {
      if (e.status===403 && route?.name==='admin') { alertToast(e.message);return; }
      resetSession('Your session ended. Log in again to continue.');
      return;
    }
  }
  alertToast(e.message || 'Something went wrong.');
}
function takeCached(cached) {
  if (!cached?.user?.id || !cached?.data || !Array.isArray(cached.queue)) return false;
  user=cached.user; data=cached.data; queue=cached.queue; activeSemester=cached.activeSemester||''; verifiedAt=cached.verifiedAt||0; trusted=true;
  // A cache from before lifecycle support may contain optimistic changes.
  // Keep the queue but show only the last known saved state until reconnected.
  if(!dailyRulesReady()){
    for(const row of [...queue].reverse())if(!row.blocked)patchEntries({id:row.id,value:row.previous||null});
  }
  return true;
}
async function reconnect({initial=false}={}) {
  const epoch=requestEpoch;
  const me=user;
  const saved=readSaved();
  try {
    const session=await api('/api/session');
    if (epoch!==requestEpoch) return;
    if (me&&session.user.id!==me.id) {
      resetSession('Your account changed in another tab. Log in to continue.');
      return;
    }
    const fresh=await api('/api/data','GET',undefined,session.user.id);
    if (epoch!==requestEpoch) return;
    if (!me && saved?.user?.id===session.user.id) takeCached(saved);
    if (saved?.user?.id && saved.user.id!==session.user.id) removeSaved();
    user=session.user; online=true; verifiedAt=Date.now(); bootError=''; authError='';
    adoptFresh(fresh);
    save();
    if (initial&&['/','/login','/signup'].includes(location.pathname)) setRoute('/today',true); else render();
    if (queue.length) processQueue();
  } catch (e) {
    if(epoch!==requestEpoch) return;
    if(e.status===401 || e.status===403 || isAccountMismatch(e)) {
      const message=me?'Your session ended. Log in again to continue.':'';
      resetSession(message);
    } else if (isNetwork(e) || e.status>=500) {
      online=false;
      if (!me && saved && Date.now()-(saved.verifiedAt||0)<=86400000) takeCached(saved);
      if (!user) bootError='Can’t connect right now. Sign-in needs an internet connection.';
      render();
    } else {
      bootError=e.message; render();
    }
  }
}
async function loadAdmin() {
  if (adminLoading) return;
  adminLoading=true;
  const epoch=requestEpoch;
  try { const response=await api('/api/admin/users');if(epoch===requestEpoch) {adminUsers=response.users;adminError='';} }
  catch(e) { if(epoch===requestEpoch){if(isAccountMismatch(e))resetSession("Your account changed in another tab. Log in to continue.");else adminError=e.message;} }
  finally { adminLoading=false;if(epoch===requestEpoch&&route?.name==='admin') render(); }
}
function patchEntries(operation) {
  if (operation.value===null) data.entries=data.entries.filter(e=>e.id!==operation.id);
  else {
    const index=data.entries.findIndex(e=>e.id===operation.id);
    const entry={id:operation.id,...operation.value};
    if(index===-1) data.entries.unshift(entry);else data.entries[index]=entry;
  }
}
function operationSubject(operation) {
  return operation.value?.subjectId||operation.previous?.subjectId||data.entries.find(e=>e.id===operation.id)?.subjectId;
}
function applyLocal(operation) {
  if(!operation.blocked && subjectWritable(operationSubject(operation)))patchEntries(operation);
}
function adoptFresh(fresh) {
  data=fresh;
  if(!dailyRulesReady())return;
  const rejected=new Map(),seen=new Set(),acknowledged=new Set();
  const saved=new Map(fresh.entries.map(entry=>[entry.id,entry]));
  for(const operation of queue){
    const sem=semesterForSubject(operationSubject(operation)),value=operation.value;
    const entry=saved.get(operation.id);
    // Old clients queued edits without a class type. Carry over the
    // migrated type only when this UUID is already stored by the server.
    if(entry&&value&&typeof value.isExtra!=='boolean')value.isExtra=entry.isExtra===true;
    if(entry&&operation.previous&&typeof operation.previous.isExtra!=='boolean')operation.previous.isExtra=entry.isExtra===true;
    if(!operation.blocked&&!seen.has(operation.id)&&(
      value===null?!entry:entry&&entry.subjectId===value.subjectId&&entry.date===value.date&&
        entry.status===value.status&&(entry.isExtra===true)===(value.isExtra===true)
    )){
      acknowledged.add(operation);
      continue;
    }
    seen.add(operation.id);
    if(!operation.blocked) {
      if(sem?.isActive===false)operation.blocked='SEMESTER_CLOSED';
      else if(rejected.has(operation.id))operation.blocked=rejected.get(operation.id);
      else if(value&&!dateInSemester(value.subjectId,value.date))operation.blocked='OUTSIDE_SEMESTER';
      else if(value&&!value.isExtra&&regularEntry(value.subjectId,value.date,operation.id))operation.blocked='REGULAR_ATTENDANCE_EXISTS';
    }
    if(operation.blocked)rejected.set(operation.id,operation.blocked);
    else applyLocal(operation);
  }
  if(acknowledged.size)queue=queue.filter(row=>!acknowledged.has(row));
}
function rejectPending(operation,code) {
  const sem=semesterForSubject(operationSubject(operation));
  if(sem&&code==='SEMESTER_CLOSED')sem.isActive=false;
  // Restore the last known server state, earliest pending change last.
  const related=queue.filter(row=>row.id===operation.id||
    (code==='SEMESTER_CLOSED'&&sem&&semesterForSubject(operationSubject(row))?.id===sem.id));
  for(const row of related.filter(row=>!row.blocked).reverse()) {
    patchEntries({id:row.id,value:row.previous||null});
    row.blocked=code;
  }
}
async function deliver(operation, owner) {
  const path=`/api/entries/${encodeURIComponent(operation.id)}`;
  if (operation.value===null) await api(path,'DELETE',undefined,owner);
  else await api(path,'PUT',{...operation.value,isExtra:operation.value.isExtra===true},owner);
}
async function processQueue() {
  if (processing || !online || !user || !dailyRulesReady() || !queue.some(row=>!row.blocked)) return processing;
  const owner=user.id, epoch=requestEpoch;
  const task=(async()=>{
    while(online && epoch===requestEpoch && user?.id===owner && dailyRulesReady()) {
      const operation=queue.find(row=>!row.blocked);
      if(!operation)break;
      try {
        if (operation.owner && operation.owner!==owner) throw Object.assign(new Error('Account changed. Log in again.'),{status:409});
        await deliver(operation,owner);
        if(epoch!==requestEpoch) return;
        queue=queue.filter(row=>row!==operation); save();
      } catch(e) {
        if(epoch!==requestEpoch) return;
        if(e.status===401 || e.status===403 || isAccountMismatch(e)) { resetSession('Your account session changed. Log in again to continue.'); return; }
        if(isNetwork(e)) {online=false;render();return;}
        if(e.status>=500 || e.status===429) {render();alertToast('Couldn’t sync yet. Your changes are still saved on this device.');return;}
        if(Object.hasOwn(dailyConflictReasons,e.code))rejectPending(operation,e.code);
        else queue=queue.filter(row=>row!==operation);
        try {
          const fresh=await api('/api/data');
          if(epoch!==requestEpoch) return;
          adoptFresh(fresh);
        } catch {
          if(epoch!==requestEpoch) return;
          if(!operation.blocked&&!queue.some(other=>other.id===operation.id)) {
            if(operation.previous) patchEntries({id:operation.id,value:operation.previous});
            else patchEntries({id:operation.id,value:null});
          }
        }
        save(); alertToast(e.message || 'A pending entry could not be saved.');
      }
    }
    if(epoch===requestEpoch) render();
  })();
  processing=task;
  try { await task; } finally { if(processing===task) processing=null; }
}
function onlineOnly() {
  if (!online) throw new Error('This action needs an internet connection.');
}
async function changeEntry(id,value,{message='',undo=false}={}) {
  if (!user) return;
  validateAttendance(id,value);
  assertWritable(value?.subjectId||data.entries.find(e=>e.id===id)?.subjectId);
  if(!online&&!trusted) throw new Error('You’re offline. Enable offline attendance in Settings while connected.');
  if(!online&&Date.now()-verifiedAt>86400000) throw new Error('Reconnect to verify this session before recording more classes.');
  const owner=user.id, epoch=requestEpoch;
  const previous=data.entries.find(e=>e.id===id);
  const operation={id,value,owner,previous:previous?{subjectId:previous.subjectId,date:previous.date,status:previous.status,isExtra:previous.isExtra===true}:null};
  if (trusted) {
    queue.push(operation);
    applyLocal(operation);
    if (!save()) {
      queue.pop();
      patchEntries({id,value:operation.previous});
      if(!online) throw new Error('Device storage is full or unavailable. Nothing was saved.');
      try{await deliver(operation,owner);}
      catch(e){if(Object.hasOwn(dailyConflictReasons,e.code))await refreshData();throw e;}
      if(epoch!==requestEpoch) return;
      applyLocal(operation);
    }
    if (online) processQueue();
  } else {
    try { await deliver(operation,owner); }
    catch(e) {
      if(isNetwork(e)){online=false;render();}
      if(isAccountMismatch(e)){resetSession('Your account changed in another tab. Log in to continue.');return;}
      if(isClosedSemester(e)){
        const sem=semesterForSubject(operationSubject(operation));
        if(sem)sem.isActive=false;
        save();render();
      }
      if(Object.hasOwn(dailyConflictReasons,e.code))await refreshData();
      throw e;
    }
    if(epoch!==requestEpoch) return;
    applyLocal(operation);
  }
  if(epoch!==requestEpoch)return;
  render();
  if(message) alertToast(online?message:`${message} Pending sync.`,undo?()=>changeEntry(id,operation.previous,{message:'Change undone.'}):null);
}
function openModal(title,markup,listener) {
  const form=listener?'<form id="modal-form" class="form">':'';
  dialog.innerHTML=`<div class="dialog-body"><div class="head"><h2 id="dialog-title">${esc(title)}</h2>${iconBtn('close-dialog','Close','cross','bare')}</div>${form}${markup}${listener?'<p class="form-error" role="alert"></p></form>':''}</div>`;
  if (!dialog.open) dialog.showModal();
  if(listener) dialog.querySelector('form').addEventListener('submit',async event=>{
    event.preventDefault();
    const form=event.currentTarget;
    const error=form.querySelector('.form-error');
    const button=event.submitter;
    if(button?.disabled)return;
    if(button)button.disabled=true;
    error.textContent='';
    try { await listener(new FormData(form),button); if(dialog.open)dialog.close(); }
    catch(e) {
      if(isAccountMismatch(e)) resetSession('Your account changed in another tab. Log in to continue.');
      else if (e.status===401) resetSession('Your session ended. Log in again to continue.');
      else if (dialog.open) error.textContent=e.message;
    } finally { if(button)button.disabled=false; }
  });
}
const submit=(label)=>`<button type="submit" class="btn primary wide">${esc(label)}</button>`;
async function refreshData() {
  const epoch=requestEpoch;
  const fresh=await api('/api/data');
  if(epoch!==requestEpoch)return;
  adoptFresh(fresh);save();render();
}
async function mark(id,status) {
  assertWritable(id);
  const date=ymd();
  if(regularEntry(id,date)){render();throw new Error('Regular attendance is already recorded for today. Edit attendance or choose Extra class.');}
  await changeEntry(crypto.randomUUID(),{subjectId:id,date,status,isExtra:false},{message:`Marked ${status}.`,undo:true});
}
function entryEditor(subjectId, entry=null, extra=false) {
  assertWritable(subjectId);
  const {min,max}=semesterDateBounds(semesterForSubject(subjectId));
  if(!entry&&!hasRecordableDate(subjectId))throw new Error('There are no recordable dates in this semester yet.');
  openModal(entry?'Edit attendance':extra?'Extra class':'Add a class',`<label class="field">Class date<input type="date" name="date" aria-label="Class date" required ${min?`min="${attr(min)}"`:''} max="${attr(max)}" value="${attr(entry?.date||max)}"></label>
    <label class="field">Attendance<select name="status" aria-label="Attendance"><option value="present">Present</option><option value="absent" ${entry?.status==='absent'?'selected':''}>Absent</option></select></label>
    <label class="extra-class-option"><input type="checkbox" name="isExtra" ${(entry?.isExtra||extra)?'checked':''}> <span>Extra class</span></label>
    ${submit('Save attendance')}${entry?plainBtn('delete-entry','Remove entry','outline danger'):''}`, async fields=>{
      await changeEntry(entry?.id||crypto.randomUUID(),{subjectId,date:fields.get('date'),status:fields.get('status'),isExtra:fields.has('isExtra')},{message:'Attendance saved.',undo:true});
  });
  if(entry)dialog.querySelector('[data-action="delete-entry"]').addEventListener('click',()=>openModal('Remove class?',`<p>This class will no longer count toward your attendance.</p>${submit('Remove class')}`,async()=>{
    await changeEntry(entry.id,null,{message:'Class removed.',undo:true});
  }));
}
function install() {
  if (installPrompt) {
    const event=installPrompt;
    installPrompt=null;
    event.prompt().then(()=>event.userChoice).catch(()=>installHelp());
  } else installHelp();
}
function installHelp() {
  openModal('Install Attendance Tracker', '<p><strong>Android:</strong> Open this site in Chrome. Tap Chrome’s menu, then <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p><p><strong>iPhone:</strong> Open this site in Safari. Tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.</p>');
}
function exportCSV() {
  const cell=value=>{
    const s=String(value ?? '');
    const safe=/^[\s\u0000-\u001f]*[=+@-]|^[\r\n\t]/u.test(s)?`'${s}`:s;
    return '"'+safe.replaceAll('"','""')+'"';
  };
  const rows=[['Semester','Subject','Date','Attendance'],...[...data.entries].sort(latest).map(e=>{
    const s=data.subjects.find(s=>s.id===e.subjectId);
    const sem=data.semesters.find(s2=>s2.id===s?.semesterId);
    return [sem?.name,s?.name,e.date,e.status];
  })];
  const url=URL.createObjectURL(new Blob([rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='attendance.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function act(action,button) {
  switch(action) {
    case 'login-mode': case 'signup-mode': {
      const email=app.querySelector('[name=email]')?.value;
      mode=action==='login-mode'?'login':'signup';authError='';render();
      if(email)app.querySelector('[name=email]').value=email;
      break;
    }
    case 'show-password': {
      const field=app.querySelector('#password'), hidden=field.type==='password';
      field.type=hidden?'text':'password';button.setAttribute('aria-label',hidden?'Hide password':'Show password');button.title=hidden?'Hide password':'Show password';break;
    }
    case 'close-dialog': dialog.close();break;
    case 'account': openModal('Account',`<p><strong>Email</strong><br>${esc(user.email)}</p><p class="small">Your semesters and attendance are private to this account.</p>`);break;
    case 'add-semester': case 'edit-semester': {
      onlineOnly();
      assertLifecycle();
      const edit=action==='edit-semester';
      if(!edit&&currentSemester())throw new Error('Close the active semester before starting a new one.');
      const selected=edit?semester():null;
      if(edit&&!selected)break;
      const id=selected?.id||crypto.randomUUID();
      openModal(edit?'Edit semester':'Add semester',`<label class="field">Semester name<input name="name" required maxlength="80" placeholder="e.g. Semester 3" value="${attr(selected?.name)}"></label>
        <div class="semester-months"><label class="field">Start month<input name="startMonth" aria-label="Start month" type="month" placeholder="YYYY-MM" pattern="[0-9]{4}-(0[1-9]|1[0-2])" required value="${attr(selected?.startMonth)}"></label>
        <label class="field">End month<input name="endMonth" aria-label="End month" type="month" placeholder="YYYY-MM" pattern="[0-9]{4}-(0[1-9]|1[0-2])" required value="${attr(selected?.endMonth)}"></label></div>
        <p class="small subtle">Start and end months are inclusive.</p>${submit('Save semester')}`,async fields=>{
        const name=String(fields.get('name')).trim(),startMonth=fields.get('startMonth'),endMonth=fields.get('endMonth');
        if(!name)throw new Error('Enter a semester name.');
        if(!validMonth(startMonth)||!validMonth(endMonth))throw new Error('Enter a valid start and end month (YYYY-MM).');
        if(endMonth<startMonth)throw new Error('End month must be the same as or after start month.');
        try{await api(`/api/semesters/${encodeURIComponent(id)}`,'PUT',{name,startMonth,endMonth});}
        catch(e){
          if(e.status===404&&e.message==='Not found.')throw new Error('The server hasn’t received the semester dates update yet. Try again after the deployment finishes.');
          if(e.code==='ACTIVE_SEMESTER_EXISTS')await refreshData();
          throw e;
        }
        setActiveSemester(id);await refreshData();setRoute('/semesters');
      });break;
    }
    case 'close-semester': {
      if(!online)throw new Error('Reconnect to the internet before closing the semester.');
      assertLifecycle();
      const active=currentSemester();
      if(!active||semester()?.id!==active.id)throw new Error('Only the active semester can be closed.');
      if(queue.length)throw new Error('Sync or resolve your pending attendance changes before closing the semester.');
      openModal('Close semester?',`<p><strong>${esc(active.name)}</strong> will become read-only. Its subjects and attendance will stay in History. You can then start a new semester.</p>${submit('Confirm close')}`,async()=>{
        if(!online)throw new Error('Reconnect to the internet before closing the semester.');
        if(queue.length)throw new Error('Sync or resolve your pending attendance changes before closing the semester.');
        if(currentSemester()?.id!==active.id)throw new Error('This semester is no longer active.');
        const epoch=requestEpoch;
        await api(`/api/semesters/${encodeURIComponent(active.id)}/close`,'POST',{});
        if(epoch!==requestEpoch)return;
        const updated=data.semesters.find(s=>s.id===active.id);
        if(updated)updated.isActive=false;
        setActiveSemester(active.id);save();render();
        await refreshData();alertToast('Semester closed. Its attendance is saved in History.');
      });break;
    }
    case 'review-conflicts': {
      const conflicts=queue.filter(row=>row.blocked);
      if(!conflicts.length)return;
      const details=conflicts.map(row=>{
        const value=row.value||row.previous;
        const subject=data.subjects.find(s=>s.id===value?.subjectId);
        return `<li>${esc(subject?.name||'Class')} · ${esc(value?.date||'Date unavailable')} · ${esc(row.value?.status||'Removal')}. ${esc(dailyConflictReasons[row.blocked]||dailyConflictReasons.SEMESTER_CLOSED)}</li>`;
      }).join('');
      openModal('Review pending changes',`<p>These changes couldn’t sync and were not included in attendance.</p><ul>${details}</ul><p>Discard only these unsynced changes? Saved attendance will not be changed.</p>${submit('Discard rejected changes')}`,async()=>{
        const previousQueue=queue;
        queue=queue.filter(row=>!conflicts.includes(row));
        if(!save()){queue=previousQueue;throw new Error('Couldn’t update this device’s saved changes.');}
        render();alertToast('Rejected changes discarded. Saved attendance is unchanged.');
      });break;
    }
    case 'add-subject': {
      onlineOnly();
      assertLifecycle();
      // Today is always active, even after browsing a closed semester.
      const active=currentSemester();
      if(!active||(route?.name!=='today'&&semester()?.id!==active.id))throw new Error('Add subjects from the active semester.');
      openModal('Add subject',`<label class="field">Subject name<input name="name" required maxlength="80" placeholder="e.g. Data Structures"></label><label class="field">Subject target (%) <span class="small subtle">Optional. Leave blank to use your account target.</span><input type="number" name="target" min="1" max="100" step="1" placeholder="${data.target}"></label>${submit('Save subject')}`,async fields=>{
        if(currentSemester()?.id!==active.id)throw new Error('This semester is no longer active.');
        const target=fields.get('target');
        try{await api('/api/subjects','POST',{id:crypto.randomUUID(),semesterId:active.id,name:fields.get('name').trim(),...(target?{target:Number(target)}:{})});}
        catch(e){if(isClosedSemester(e))await refreshData();throw e;}
        await refreshData();
      });break;
    }
    case 'choose-semester': setActiveSemester(button.dataset.id);save();render();break;
    case 'mark-present': case 'mark-absent':
      button.disabled=true;try{await mark(button.dataset.id,action.slice(5));}finally{button.disabled=false;}break;
    case 'choose-day': {const day=button.dataset.date;selectedDay=day===selectedDay?'':day;render();break;}
    case 'previous-month': case 'next-month':
      {const next=new Date(month);next.setMonth(next.getMonth()+(action==='previous-month'?-1:1),1);if(next.getFullYear()<1||next.getFullYear()>9999)break;month=next;selectedDay='';render();break;}
    case 'new-entry': entryEditor(button.dataset.id);break;
    case 'extra-class': entryEditor(button.dataset.id,null,true);break;
    case 'edit-entry': {const e=data.entries.find(e=>e.id===button.dataset.id);if(e)entryEditor(e.subjectId,e);break;}
    case 'change-target':
      onlineOnly();
      openModal('Attendance target',`<label class="field">Default target (%)<input name="target" type="number" min="1" max="100" step="1" required value="${data.target}"></label><p class="small">Applies to subjects without their own target.</p>${submit('Save target')}`,async fields=>{
        await api('/api/settings','PATCH',{target:Number(fields.get('target'))});await refreshData();
      });break;
    case 'trust-device':
      onlineOnly();
      if(trusted&&queue.length)throw new Error('Sync your pending changes before turning offline attendance off.');
      openModal(trusted?'Turn off offline attendance?':'Use offline attendance?',trusted?`<p>Remove cached attendance from this device. Your account records stay saved online.</p>${submit('Turn off')}`:`<p>Save attendance on this device so you can mark classes without internet and sync later. Only enable this on a device you trust, not a shared computer.</p>${submit('Enable on this device')}`,async()=>{
        trusted=!trusted;
        if(trusted&&!save()){trusted=false;throw new Error('This browser is not allowing offline storage.');}
        if(!trusted)removeSaved();render();
      });break;
    case 'install': install();break;
    case 'export': exportCSV();break;
    case 'sync': if(online)await processQueue();else await reconnect();break;
    case 'go-admin': setRoute('/admin');break;
    case 'admin-refresh': await loadAdmin();break;
    case 'toggle-member': {
      const member=adminUsers?.find(m=>m.id===button.dataset.id);
      if(!member || member.role==='admin') return;
      const suspended=!member.suspended;
      openModal(suspended?'Suspend account?':'Reactivate account?',`<p>${suspended?'Sign this user out and prevent future sign-in. Their attendance stays saved.':'Allow this user to sign in again.'}</p><p><strong>${esc(member.email)}</strong></p>${submit(suspended?'Suspend account':'Reactivate account')}`,async()=>{
        await api(`/api/admin/users/${encodeURIComponent(member.id)}`,'PATCH',{suspended});await loadAdmin();
      });break;
    }
    case 'logout':
      onlineOnly();
      if(queue.length){await processQueue(); if(queue.length)throw new Error('Some changes haven’t synced. Sync them before logging out.');}
      {const owner=user.id;await api('/api/logout','POST');tabSync?.postMessage({type:'logout',owner});resetSession();break;}
  }
}
document.addEventListener('click',event=>{
  const button=event.target.closest('button[data-action]');
  if(button) {act(button.dataset.action,button).catch(showError); return;}
  const link=event.target.closest('a[href]');
  if(link && link.origin===location.origin && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button===0 && !link.target) {
    event.preventDefault();setRoute(link.pathname);
  }
});
app.addEventListener('submit',async event=>{
  if(event.target.id!=='auth-form')return;
  event.preventDefault();
  if(busy)return;
  const form=event.target, fields=new FormData(form), button=form.querySelector('button[type=submit]'), error=form.querySelector('#auth-error');
  busy=true;button.disabled=true;error.textContent='';
  const signup=mode==='signup';
  try {
    const response=await api(signup?'/api/signup':'/api/login','POST',{email:fields.get('email').trim(),password:fields.get('password')},null);
    requestEpoch+=1;
    const saved=readSaved();
    if(saved && saved.user?.id===response.user.id)takeCached(saved);
    else {removeSaved();trusted=false;queue=[];activeSemester='';}
    user=response.user;tabSync?.postMessage({type:'login',owner:user.id});data=emptyData();for(const pending of queue)applyLocal(pending);
    online=true;verifiedAt=Date.now();authError='';bootError='';
    setRoute('/today',true);await refreshData();if(queue.length)processQueue();
    if(signup)alertToast('Account created. Add a semester to get started.');
  } catch(e) {
    if(user){showError(e);return;}
    authError=isNetwork(e)?'Can’t connect. Check your internet connection and try again.':e.message;
    error.textContent=authError;
  } finally {
    busy=false;button.disabled=false;
  }
});
app.addEventListener('change',event=>{
  if(event.target.id==='history-semester'){setHistorySemester(data.semesters.find(s=>s.id===event.target.value));render();app.querySelector('#history-semester')?.focus();}
  if(event.target.id==='history-filter'){filterSubject=event.target.value;render();app.querySelector('#history-filter')?.focus();}
});
app.addEventListener('input',event=>{
  if(event.target.id==='member-search'){adminSearch=event.target.value;app.querySelector('#member-list').innerHTML=adminCards();}
});
tabSync?.addEventListener('message',event=>{
  const {type,owner}=event.data||{};
  if(!user || typeof owner!=='string')return;
  if((type==='login'&&owner!==user.id)||(type==='logout'&&owner===user.id)) {
    resetSession(type==='logout'?'You logged out in another tab.':'Your account changed in another tab. Log in to continue.');
  }
});
window.addEventListener('popstate',render);
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;});
window.addEventListener('appinstalled',()=>{installPrompt=null;if(dialog.open)dialog.close();render();});
window.addEventListener('offline',()=>{online=false;render();});
window.addEventListener('online',()=>reconnect());
window.addEventListener('pageshow',event=>{if(event.persisted)reconnect();});
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible' && user && navigator.onLine && !dialog.open) {
    clearTimeout(reconnectTimer);reconnectTimer=setTimeout(()=>{if(!dialog.open)reconnect();},200);
  }
});
if('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(()=>{});
reconnect({initial:true});
