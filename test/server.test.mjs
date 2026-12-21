import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { PGlite } from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../server.mjs';

const password='password-only-for-tests';
async function setup(t,options={}) {
  const db=new PGlite();
  const app=await createApp({db,secure:false,adminEmail:'admin@example.com',adminPassword:password,...options});
  const server=app.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(async()=>{await new Promise(resolve=>server.close(resolve));await app.locals.closeAttendance();await db.close();});
  const origin='http://127.0.0.1:'+server.address().port;
  return function client() {
    let cookie='';
    return async function request(path,{method='GET',data,headers={}}={}) {
      const r=await fetch(origin+'/api'+path,{method,headers:{...(cookie?{cookie}:{}),...(data?{'content-type':'application/json'}:{}),...headers},body:JSON.stringify(data)});
      const incoming=r.headers.get('set-cookie');
      if(incoming)cookie=incoming.split(';')[0];
      return {status:r.status,body:await r.json(),setCookie:incoming,cache:r.headers.get('cache-control')};
    };
  };
}
const method=(method,data)=>({method,data});
const createUser=(c,email,extra={})=>c('/signup',method('POST',{email,password,...extra}));
const login=(c,email)=>c('/login',method('POST',{email,password}));
test('email/password signup immediately starts a private user session; no self-selected admin',async t=>{
  const c=(await setup(t))();
  assert.equal((await c('/session')).status,401);
  assert.equal((await c('/signup',method('POST',{email:'a@b.com',password:'short'}))).status,400);
  const signup=await createUser(c,' Student@example.com ',{role:'admin'});
  assert.equal(signup.status,201);
  assert.equal(signup.body.user.email,'student@example.com');
  assert.equal(signup.body.user.role,'user');
  assert.match(signup.setCookie,/HttpOnly; SameSite=Strict/);
  assert.equal(signup.cache,'no-store');
  assert.equal((await c('/session')).body.user.id,signup.body.user.id);
  assert.equal((await c('/admin/users')).status,403);
  assert.equal((await c('/logout',method('POST'))).status,200);
  assert.equal((await c('/session')).status,401);
  assert.equal((await login(c,'STUDENT@example.com')).status,200);
});
test('attendance is scoped; retrying writes is safe; separate lessons on a single date remain separate',async t=>{
  const client=await setup(t), a=client(),b=client();
  await createUser(a,'a@example.com');await createUser(b,'b@example.com');
  const semesterId=randomUUID(),subjectId=randomUUID(),first=randomUUID(),second=randomUUID();
  assert.deepEqual((await a('/data')).body,{semesters:[],subjects:[],entries:[],target:75});
  assert.equal((await a('/semesters',method('POST',{id:semesterId,name:'Semester 3'}))).status,201);
  assert.equal((await b('/subjects',method('POST',{id:subjectId,semesterId,name:'Math'}))).status,404);
  assert.equal((await a('/subjects',method('POST',{id:subjectId,semesterId,name:'Math',target:80}))).status,201);
  assert.equal((await a('/data')).body.subjects[0].target,80);
  const row={subjectId,date:'2026-12-21',status:'present'};
  assert.equal((await a('/entries/'+first,method('PUT',{...row,date:'2026-02-31'}))).status,400);
  for(const id of [first,first,second]) assert.equal((await a('/entries/'+id,method('PUT',row))).status,200);
  assert.equal((await a('/entries/'+second,method('PUT',{...row,status:'absent'}))).status,200);
  assert.equal((await b('/entries/'+first,method('PUT',row))).status,404);
  assert.equal((await b('/entries/'+first,method('DELETE'))).status,200);
  assert.equal((await a('/data')).body.entries.length,2);
  assert.deepEqual((await b('/data')).body.entries,[]);
  assert.equal((await a('/settings',method('PATCH',{target:70}))).body.target,70);
  assert.equal((await b('/data')).body.target,75);
  for(let i=0;i<2;i++) assert.equal((await a('/entries/'+first,method('DELETE'))).status,200);
  assert.equal((await a('/data')).body.entries[0].status,'absent');
});
test('semester month range is required for new clients, editable in place, and scoped to the account',async t=>{
  const client=await setup(t), a=client(), b=client();
  await createUser(a,'semester-a@example.com'); await createUser(b,'semester-b@example.com');
  const id=randomUUID(),subjectId=randomUUID(),entryId=randomUUID();
  const name='Spring semester';
  const url='/semesters/'+id;
  const valid={name,startMonth:'2027-01',endMonth:'2027-06'};
  for(const invalid of [
    {name},
    {...valid,endMonth:null},
    {...valid,startMonth:'2027-00'},
    {...valid,startMonth:'0000-01'},
    {...valid,endMonth:'2027-13'},
    {...valid,endMonth:'2027-6'},
    {...valid,startMonth:'2028-01'},
  ]) {
    assert.equal((await a(url,method('PUT',invalid))).status,400);
  }
  assert.equal((await a('/semesters',method('POST',{id,name,startMonth:valid.startMonth}))).status,400);
  assert.equal((await a(url,method('PUT',valid))).status,200);
  assert.equal((await a('/subjects',method('POST',{id:subjectId,semesterId:id,name:'Math'}))).status,201);
  assert.equal((await a('/entries/'+entryId,method('PUT',{subjectId,date:'2027-02-01',status:'present'}))).status,200);

  // It is safe if offline clients independently generate the same record ID.
  const bRange={name:'Other account',startMonth:'2027-07',endMonth:'2027-09'};
  assert.equal((await b(url,method('PUT',bRange))).status,200);
  assert.deepEqual((await a('/data')).body.semesters,[{id,...valid}]);
  const edit={name:'Shortened semester',startMonth:'2027-04',endMonth:'2027-04'};
  assert.equal((await a(url,method('PUT',edit))).status,200);
  const updated=(await a('/data')).body;
  assert.deepEqual(updated.semesters,[{id,...edit}]);
  assert.deepEqual(updated.entries,[{id:entryId,subjectId,date:'2027-02-01',status:'present'}]);
  assert.deepEqual((await b('/data')).body.semesters,[{id,...bRange}]);
});

test('admin can suspend and reactivate members, revokes older sessions, has no user attendance access',async t=>{
  const client=await setup(t), adm=client(), member=client(), second=client();
  const memberId=(await createUser(member,'a@example.com')).body.user.id;
  const adminId=(await login(adm,'admin@example.com')).body.user.id;
  await login(second,'a@example.com');
  await member('/semesters',method('POST',{id:randomUUID(),name:'Private Semester'}));
  const list=(await adm('/admin/users')).body.users;
  assert.equal(list.length,2);
  assert.deepEqual(Object.keys(list.find(x=>x.id===memberId)).sort(),['createdAt','email','id','role','suspended']);
  assert.equal((await adm('/data')).body.semesters.length,0);
  assert.equal((await adm('/admin/users/'+adminId,method('PATCH',{suspended:true}))).status,400);
  assert.equal((await member('/admin/users/'+memberId,method('PATCH',{suspended:true}))).status,403);
  assert.equal((await adm('/admin/users/'+memberId,method('PATCH',{suspended:true}))).status,200);
  assert.equal((await member('/session')).status,401);
  assert.equal((await second('/session')).status,401);
  assert.equal((await login(member,'a@example.com')).status,403);
  assert.equal((await adm('/admin/users/'+memberId,method('PATCH',{suspended:false}))).status,200);
  assert.equal((await second('/session')).status,401);
  assert.equal((await login(member,'a@example.com')).status,200);
});
test('rejects cross-origin mutations and uses a secure host-only session cookie in production',async t=>{
  const c=(await setup(t,{secure:true,origin:'https://attendance.example.com'}))();
  assert.equal((await c('/signup',{...method('POST',{email:'x@example.com',password}),headers:{origin:'https://evil.example.com'}})).status,403);
  assert.equal((await c('/logout',{method:'POST',headers:{'sec-fetch-site':'same-site'}})).status,403);
  const result=await c('/signup',{...method('POST',{email:'x@example.com',password}),headers:{origin:'https://attendance.example.com'}});
  assert.match(result.setCookie,/^__Host-attendance_session=.*; Path=\/; HttpOnly; SameSite=Strict; Max-Age=\d+; Secure$/);
});

test('a pending write from another account cannot mutate the currently signed-in account', async t=>{
  const clients=await setup(t), a=clients(), b=clients();
  const oldId=(await createUser(a,'offline-a@example.com')).body.user.id;
  const currentId=(await createUser(b,'offline-b@example.com')).body.user.id;
  const data={id:randomUUID(),name:'My semester'};
  const mismatched=await b('/semesters',{...method('POST',data),headers:{'X-Attendance-Account':oldId}});
  assert.equal(mismatched.status,409);
  assert.match(mismatched.body.error,/different account/);
  assert.equal((await b('/data')).body.semesters.length,0);
  assert.equal((await b('/data',{headers:{'X-Attendance-Account':oldId}})).status,409);
  assert.equal((await b('/logout',{method:'POST',headers:{'X-Attendance-Account':oldId}})).status,409);
  assert.equal((await b('/session')).body.user.id,currentId);
  assert.equal((await b('/semesters',{...method('POST',data),headers:{'X-Attendance-Account':currentId}})).status,201);
});
test('rerunning migrations preserves data and bootstrap never promotes an existing student',async ()=>{
  const db=new PGlite();
  const app=await createApp({db,secure:false,adminEmail:'',adminPassword:''});
  const server=app.listen(0,'127.0.0.1');
  await once(server,'listening');
  try {
    await fetch('http://127.0.0.1:'+server.address().port+'/api/signup',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:'x@example.com',password})}).then(async res=>{assert.equal(res.status,201);await res.text();});
    const user=(await db.query("SELECT id FROM attendance_private.users WHERE email='x@example.com'")).rows[0];
    const semesterId=randomUUID();
    // Simulate a database from before month ranges existed.
    await db.exec('ALTER TABLE attendance_private.semesters DROP COLUMN start_month, DROP COLUMN end_month');
    await db.query('INSERT INTO attendance_private.semesters (owner,id,name) VALUES ($1,$2,$3)',[user.id,semesterId,'Legacy semester']);
    await assert.rejects(createApp({db,adminEmail:'x@example.com',adminPassword:password}),/existing non-admin/);
    assert.deepEqual((await db.query('SELECT name,start_month,end_month FROM attendance_private.semesters WHERE owner=$1 AND id=$2',[user.id,semesterId])).rows,
      [{name:'Legacy semester',start_month:null,end_month:null}]);
    assert.equal((await db.query("SELECT role FROM attendance_private.users WHERE email='x@example.com'")).rows[0].role,'user');
  } finally { await new Promise(resolve=>server.close(resolve));await app.locals.closeAttendance();await db.close(); }
});

test('migration removes public/client-role visibility from the attendance schema',async ()=>{
  const db=new PGlite();
  await db.exec('CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;');
  const app=await createApp({db,secure:false,adminEmail:'',adminPassword:''});
  try {
    const roles=await db.query(`SELECT role, has_schema_privilege(role, 'attendance_private', 'USAGE') AS schema_access,
      has_table_privilege(role, 'attendance_private.users', 'SELECT') AS table_access
      FROM unnest(ARRAY['anon','authenticated','service_role']) AS role`);
    assert.deepEqual(roles.rows.map(({schema_access,table_access})=>[schema_access,table_access]),[[false,false],[false,false],[false,false]]);
  } finally { await app.locals.closeAttendance();await db.close(); }
});

test('the Next.js fallback receives the intact browser request URL', async t => {
  const db = new PGlite();
  const app = await createApp({db, secure:false, fallback(req,res) { res.end(req.url); }});
  const listener = app.listen(0,'127.0.0.1');
  await once(listener,'listening');
  t.after(async () => {
    await new Promise(resolve => listener.close(resolve));
    await app.locals.closeAttendance();
    await db.close();
  });
  const url = 'http://127.0.0.1:'+listener.address().port;
  for (const path of ['/', '/subject/example?from=today', '/manifest.webmanifest']) {
    assert.equal(await (await fetch(url+path)).text(), path);
  }
});
