import express from 'express';
import pg from 'pg';
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const duration = 14 * 24 * 60 * 60;
const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const failure = (status, message) => Object.assign(new Error(message), { status });
const digest = token => createHash('sha256').update(token).digest('hex');
const now = () => Math.floor(Date.now() / 1000);
const userView = user => ({ id: user.id, email: user.email, role: user.role });
const passwordValid = p => typeof p === 'string' && [...p].length >= 10 && Buffer.byteLength(p) <= 512;
const passwordInput = p => typeof p === 'string' && Buffer.byteLength(p) <= 512;
const emailOf = email => typeof email === 'string' && email.trim().length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? email.trim().toLowerCase() : '';
function validateId(id) {
  if (typeof id !== 'string' || !idPattern.test(id)) throw failure(400, 'Invalid record ID.');
  return id;
}
function validateName(name) {
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) throw failure(400, 'Enter a name between 1 and 100 characters.');
  return name.trim();
}
function validateSemesterRange(startMonth, endMonth, optional = false) {
  if (optional && startMonth == null && endMonth == null) return [null,null];
  const valid = month => typeof month === 'string' && month.length === 7 &&
    /^[0-9]{4}-(0[1-9]|1[0-2])$/.test(month) && !month.startsWith('0000-');
  if (!valid(startMonth) || !valid(endMonth)) throw failure(400,'Enter both a valid start month and a valid end month.');
  if (startMonth > endMonth) throw failure(400,'The end month cannot be before the start month.');
  return [startMonth,endMonth];
}
function validateTarget(target) {
  if (!Number.isInteger(target) || target < 1 || target > 100) throw failure(400, 'Enter an attendance target between 1 and 100.');
  return target;
}
function validateDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000-')) throw failure(400, 'Enter a valid class date.');
  const dateObject = new Date(date + 'T00:00:00.000Z');
  if (!Number.isFinite(+dateObject) || dateObject.toISOString().slice(0, 10) !== date) throw failure(400, 'Enter a valid class date.');
  return date;
}
async function passwordHash(password, salt = randomBytes(16).toString('hex')) {
  return salt + ':' + (await scryptAsync(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })).toString('hex');
}
async function matchPassword(password, stored) {
  const actual = await passwordHash(password, stored.split(':')[0]);
  return timingSafeEqual(Buffer.from(actual), Buffer.from(stored));
}


const dbSql = new URL('./db/001_attendance.sql', import.meta.url);
const row = async (db, sql, ...args) => (await db.query(sql, args)).rows[0];
const rows = async (db, sql, ...args) => (await db.query(sql, args)).rows;

export function databaseAdapter({ databaseUrl = process.env.DATABASE_URL, caBase64 = process.env.SUPABASE_CA_BASE64 } = {}) {
  if (!databaseUrl) throw Error('DATABASE_URL is required. Use the Supabase session pooler URL.');
  const uri = new URL(databaseUrl);
  if (!['postgres:', 'postgresql:'].includes(uri.protocol)) throw Error('DATABASE_URL must be a PostgreSQL connection string.');
  // node-postgres would let query-string ssl parameters override the verified TLS config.
  for (const key of [...uri.searchParams.keys()]) if (key.toLowerCase().startsWith('ssl')) uri.searchParams.delete(key);
  const ca = caBase64 ? Buffer.from(caBase64, 'base64').toString('utf8') : undefined;
  if (caBase64 && !ca.includes('-----BEGIN CERTIFICATE-----')) throw Error('SUPABASE_CA_BASE64 must contain a base64-encoded PEM CA certificate.');
  const pool = new pg.Pool({
    connectionString: uri.toString(), ssl: { rejectUnauthorized: true, ...(ca ? { ca } : {}) },
    max: 8, connectionTimeoutMillis: 8_000, statement_timeout: 10_000, idleTimeoutMillis: 30_000,
  });
  pool.on('error', error => console.error('Attendance database idle client error:', error.code || error.name));
  return {
    query: (sql,args) => pool.query(sql,args),
    transaction: async callback => {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await callback({
          query: (sql,args) => client.query(sql,args),
          exec: sql => client.query(sql),
        });
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
      } finally { client.release(); }
    },
    close: () => pool.end(),
  };
}

export async function createApp(options = {}) {
  const secure = options.secure ?? (process.env.NODE_ENV === 'production');
  const origin = options.origin ?? process.env.APP_ORIGIN ?? '';
  if (origin && new URL(origin).origin !== origin) throw Error('APP_ORIGIN must be the exact origin without a trailing slash.');
  const adminEmailInput = options.adminEmail ?? process.env.ADMIN_EMAIL;
  const adminPassword = options.adminPassword ?? process.env.ADMIN_PASSWORD;
  const adminEmail = emailOf(adminEmailInput);
  if ((adminEmailInput || adminPassword) && (!adminEmail || !passwordValid(adminPassword))) {
    throw Error('ADMIN_EMAIL and ADMIN_PASSWORD (at least 10 characters) must both be valid.');
  }
  const db = options.db ?? databaseAdapter(options);
  try {
    const schema = await readFile(dbSql, 'utf8');
    await db.transaction(async tx => {
      await tx.query('SELECT pg_advisory_xact_lock(667476122857091)');
      await tx.exec(schema);
    });
    if (adminEmail) {
      const known = await row(db, 'SELECT role FROM attendance_private.users WHERE email=$1', adminEmail);
      if (!known) {
        await db.query("INSERT INTO attendance_private.users (id,email,password,role) VALUES ($1,$2,$3,'admin') ON CONFLICT(email) DO NOTHING",
          [randomUUID(),adminEmail,await passwordHash(adminPassword)]);
      }
      const configured = known ?? await row(db,'SELECT role FROM attendance_private.users WHERE email=$1',adminEmail);
      if (configured?.role !== 'admin') throw Error('ADMIN_EMAIL belongs to an existing non-admin account; select a different email.');
    }
  } catch (error) {
    if (!options.db) await db.close();
    throw error;
  }

  const dummyHash = await passwordHash(randomBytes(32).toString('hex'));
  const app = express();
  app.disable('x-powered-by');
  const rl = new Map();
  const cleanup = setInterval(() => {
    const t = now();
    for (const [k,v] of rl) if (v.until < t) rl.delete(k);
    db.query('DELETE FROM attendance_private.sessions WHERE expires<=$1', [t])
      .catch(error => console.error('Expired session cleanup failed:', error.code || error.name));
  }, 60_000).unref();
  app.locals.closeAttendance = async () => { clearInterval(cleanup); if (!options.db) await db.close(); };
  function limit(key, max, seconds) {
    const current = now();
    const existing = rl.get(key);
    if (!existing || existing.until < current) {
      if (rl.size >= 10000) throw failure(429, 'Too many requests. Try again shortly.');
      rl.set(key, { count: 1, until: current + seconds });
    } else if (++existing.count > max) throw failure(429, 'Too many attempts. Try again later.');
  }
  const cookieName = secure ? '__Host-attendance_session' : 'attendance_session';
  const cookie = (value,maxAge) => `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
  function tokenOf(req) {
    const v = (req.headers.cookie || '').split(';').map(c=>c.trim()).find(c=>c.startsWith(cookieName+'='))?.slice(cookieName.length+1);
    return /^[a-f0-9]{64}$/.test(v || '') ? digest(v) : '';
  }
  async function startSession(tx,user,req) {
    const token = randomBytes(32).toString('hex');
    await tx.query('DELETE FROM attendance_private.sessions WHERE token_hash=$1',[tokenOf(req)]);
    await tx.query('INSERT INTO attendance_private.sessions (token_hash,user_id,expires) VALUES ($1,$2,$3)',[digest(token),user.id,now()+duration]);
    return token;
  }
  function checkOrigin(req) {
    const expected = origin || (secure ? 'https://' : 'http://') + req.headers.host;
    if (['cross-site','same-site'].includes(req.headers['sec-fetch-site']) || (req.headers.origin && req.headers.origin !== expected)) throw failure(403,'Request origin not allowed.');
  }
  async function signedIn(req, conn=db, write=false) {
    const token=tokenOf(req);
    if (!token) throw failure(401,'Please log in.');
    const user = await row(conn,`SELECT u.id,u.email,u.role,u.target FROM attendance_private.users u
      JOIN attendance_private.sessions s ON s.user_id=u.id WHERE s.token_hash=$1 AND s.expires>$2 AND NOT u.suspended
      ${write ? 'FOR UPDATE OF u FOR SHARE OF s' : ''}`, token,now());
    if (!user) throw failure(401,'Please log in.');
    if (req.headers['x-attendance-account'] !== undefined && req.headers['x-attendance-account'] !== user.id) {
      throw failure(409,'This request belongs to a different account. Switch back to continue.');
    }
    return user;
  }
  function readBody(req) {
    const value=req.body;
    if (!req.is('application/json')) throw failure(415,'Send a JSON request.');
    if (!value || Array.isArray(value) || typeof value !== 'object') throw failure(400,'Invalid JSON request.');
    return value;
  }
  const api = express.Router();
  app.use('/api', api);
  api.use((req,res,next)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'");
    if (!['GET','HEAD'].includes(req.method)) checkOrigin(req);
    next();
  });
  api.use(express.json({limit:'16kb',strict:true}));
  api.get('/health', async (_req,res)=>{ await db.query('SELECT 1'); res.json({ok:true}); });

  for (const path of ['/signup','/login']) {
    api.post(path, async (req,res)=>{
      const signup=path==='/signup';
      limit('auth:'+(req.socket.remoteAddress || 'local'),100,300);
      const b=readBody(req),email=emailOf(b.email);
      if (!email || !passwordInput(b.password) || (signup && !passwordValid(b.password))) {
        throw failure(400,signup ? 'Enter a valid email and a password of at least 10 characters.' : 'Enter a valid email and password.');
      }
      limit('auth-email:'+email,10,600);
      let token,user;
      if (signup) {
        const password=await passwordHash(b.password);
        ({token,user}=await db.transaction(async tx=>{
          const user = await row(tx,`INSERT INTO attendance_private.users (id,email,password,role)
            VALUES ($1,$2,$3,'user') ON CONFLICT(email) DO NOTHING RETURNING id,email,role`,randomUUID(),email,password);
          if (!user) throw failure(409,'Account could not be created. Try logging in or use a different email.');
          return {user,token:await startSession(tx,user,req)};
        }));
      } else {
        const known=await row(db,'SELECT id,email,role,password FROM attendance_private.users WHERE email=$1',email);
        const matches=await matchPassword(b.password,known?.password || dummyHash);
        if (!matches || !known) throw failure(401,'Email or password incorrect.');
        ({token,user}=await db.transaction(async tx=>{
          const user=await row(tx,'SELECT id,email,role,suspended FROM attendance_private.users WHERE id=$1 FOR SHARE',known.id);
          if (!user || user.suspended) throw failure(403,'This account is suspended.');
          return {user,token:await startSession(tx,user,req)};
        }));
      }
      res.setHeader('Set-Cookie',cookie(token,duration));
      res.status(signup?201:200).json({user:userView(user)});
    });
  }
  api.post('/logout', async (req,res)=>{
    if (req.headers['x-attendance-account'] !== undefined && tokenOf(req)) {
      const session = await row(db,'SELECT user_id FROM attendance_private.sessions WHERE token_hash=$1',tokenOf(req));
      if (session && session.user_id !== req.headers['x-attendance-account']) throw failure(409,'This request belongs to a different account. Switch back to continue.');
    }
    await db.query('DELETE FROM attendance_private.sessions WHERE token_hash=$1',[tokenOf(req)]);
    res.setHeader('Set-Cookie',cookie('',0));
    res.json({ok:true});
  });
  api.get('/session', async (req,res)=>res.json({user:userView(await signedIn(req))}));
  api.get('/data', async (req,res)=>{
    const user=await signedIn(req);
    const [semesters,subjects,entries]=await Promise.all([
      rows(db,'SELECT id,name,start_month AS "startMonth",end_month AS "endMonth",is_active AS "isActive" FROM attendance_private.semesters WHERE owner=$1 ORDER BY created_at DESC,id',user.id),
      rows(db,'SELECT id,semester_id AS "semesterId",name,target FROM attendance_private.subjects WHERE owner=$1 ORDER BY name,id',user.id),
      rows(db,`SELECT id,subject_id AS "subjectId", to_char(lesson_date,'YYYY-MM-DD') AS date,status,is_extra AS "isExtra"
         FROM attendance_private.entries WHERE owner=$1 ORDER BY lesson_date DESC,created_at DESC,id`,user.id),
    ]);
    res.json({semesters,subjects,entries,target:user.target,semesterLifecycle:true,dailyAttendanceRules:true});
  });
  const adminCheck = user => { if (user.role !== 'admin') throw failure(403,'Admin access required.'); };
  const mutation = (action,{status=200,admin=false,withBody=true}={}) => async (req,res)=>{
    const data = await db.transaction(async tx=>{
      const user=await signedIn(req,tx,true);
      if(admin)adminCheck(user);
      return action(tx,user,withBody ? readBody(req) : null,req);
    });
    res.status(status).json(data ?? {ok:true});
  };
  const closedSemester=()=>Object.assign(failure(409,'This semester is closed. Its subjects and attendance are read-only.'),{apiCode:'SEMESTER_CLOSED'});
  async function createSemester(tx,user,id,name,months) {
    // signedIn(...,true) holds the owner's row lock until commit. The partial
    // unique index separately enforces the invariant for other SQL writers.
    if (await row(tx,'SELECT 1 FROM attendance_private.semesters WHERE owner=$1 AND is_active',user.id)) {
      throw Object.assign(failure(409,'Close your active semester before creating another.'),{apiCode:'ACTIVE_SEMESTER_EXISTS'});
    }
    try {
      await tx.query(`INSERT INTO attendance_private.semesters (owner,id,name,start_month,end_month,is_active)
        VALUES ($1,$2,$3,$4,$5,true)`,[user.id,id,name,...months]);
    } catch (error) {
      if (error.code==='23505' && error.constraint==='attendance_semesters_one_active') {
        throw Object.assign(failure(409,'Close your active semester before creating another.'),{apiCode:'ACTIVE_SEMESTER_EXISTS'});
      }
      throw error;
    }
  }
  api.post('/semesters',mutation(async (tx,user,b)=>{
    const id=validateId(b.id), name=validateName(b.name), months=validateSemesterRange(b.startMonth,b.endMonth,true);
    if (!await row(tx,'SELECT 1 FROM attendance_private.semesters WHERE owner=$1 AND id=$2',user.id,id)) {
      await createSemester(tx,user,id,name,months);
    }
  },{status:201}));
  api.put('/semesters/:id',mutation(async (tx,user,b,req)=>{
    const id=validateId(req.params.id),name=validateName(b.name),months=validateSemesterRange(b.startMonth,b.endMonth);
    const updated=await row(tx,`UPDATE attendance_private.semesters SET name=$3,start_month=$4,end_month=$5
      WHERE owner=$1 AND id=$2 RETURNING id`,user.id,id,name,...months);
    if (!updated) await createSemester(tx,user,id,name,months);
  }));
  api.post('/semesters/:id/close',mutation(async (tx,user,_b,req)=>{
    const closed=await row(tx,`UPDATE attendance_private.semesters SET is_active=false
      WHERE owner=$1 AND id=$2 RETURNING id`,user.id,validateId(req.params.id));
    if (!closed) throw failure(404,'Semester not found.');
  }));
  api.post('/subjects',mutation(async (tx,user,b)=>{
    const id=validateId(b.id),semesterId=validateId(b.semesterId),name=validateName(b.name);
    const target=b.target==null ? null : validateTarget(b.target);
    const semester=await row(tx,'SELECT is_active FROM attendance_private.semesters WHERE owner=$1 AND id=$2',user.id,semesterId);
    if (!semester) throw failure(404,'Semester not found.');
    if (!semester.is_active) throw closedSemester();
    await tx.query(`INSERT INTO attendance_private.subjects (owner,id,semester_id,name,target) VALUES ($1,$2,$3,$4,$5)
      ON CONFLICT(owner,id) DO NOTHING`,[user.id,id,semesterId,name,target]);
  },{status:201}));
  const subjectSemester=(tx,user,subjectId)=>row(tx,`SELECT m.is_active,m.start_month,m.end_month
    FROM attendance_private.subjects s JOIN attendance_private.semesters m ON (m.owner,m.id)=(s.owner,s.semester_id)
    WHERE s.owner=$1 AND s.id=$2`,user.id,subjectId);
  const entrySemester=(tx,user,entryId)=>row(tx,`SELECT m.is_active,e.is_extra
    FROM attendance_private.entries e JOIN attendance_private.subjects s ON (s.owner,s.id)=(e.owner,e.subject_id)
    JOIN attendance_private.semesters m ON (m.owner,m.id)=(s.owner,s.semester_id)
    WHERE e.owner=$1 AND e.id=$2`,user.id,entryId);
  const regularExists=()=>Object.assign(failure(409,'This subject already has a regular class marked for this date. Select Extra class to add another.'),{apiCode:'REGULAR_ATTENDANCE_EXISTS'});
  api.put('/entries/:id',mutation(async (tx,user,b,req)=>{
    const id=validateId(req.params.id),subjectId=validateId(b.subjectId),date=validateDate(b.date),status=b.status;
    if (status!=='present' && status!=='absent') throw failure(400,'Choose Present or Absent.');
    if (b.isExtra!==undefined && typeof b.isExtra!=='boolean') throw failure(400,'Extra class must be true or false.');
    const destination=await subjectSemester(tx,user,subjectId);
    if (!destination) throw failure(404,'Subject not found.');
    const original=await entrySemester(tx,user,id);
    if (!destination.is_active || original?.is_active===false) throw closedSemester();
    const month=date.slice(0,7);
    if (destination.start_month && destination.end_month &&
      (month < destination.start_month || month > destination.end_month)) {
      throw Object.assign(failure(409,'Choose a class date within this semester’s dates.'),{apiCode:'OUTSIDE_SEMESTER'});
    }
    const isExtra=b.isExtra ?? original?.is_extra ?? false;
    if (!isExtra && await row(tx,`SELECT 1 FROM attendance_private.entries
      WHERE owner=$1 AND subject_id=$2 AND lesson_date=$3 AND NOT is_extra AND id<>$4`,user.id,subjectId,date,id)) {
      throw regularExists();
    }
    try {
      await tx.query(`INSERT INTO attendance_private.entries (owner,id,subject_id,lesson_date,status,is_extra)
        VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT(owner,id) DO UPDATE SET subject_id=excluded.subject_id,
        lesson_date=excluded.lesson_date,status=excluded.status,is_extra=excluded.is_extra`,
        [user.id,id,subjectId,date,status,isExtra]);
    } catch (error) {
      if (error.code==='23505' && error.constraint==='attendance_entries_one_regular') throw regularExists();
      throw error;
    }
  }));
  api.delete('/entries/:id',mutation(async (tx,user,_b,req)=>{
    const id=validateId(req.params.id);
    const original=await entrySemester(tx,user,id);
    if (!original) return; // Idempotent and does not disclose another account's entries.
    if (!original.is_active) throw closedSemester();
    await tx.query('DELETE FROM attendance_private.entries WHERE owner=$1 AND id=$2',[user.id,id]);
  },{withBody:false}));
  api.patch('/settings',mutation(async (tx,user,b)=>{
    const target=validateTarget(b.target);
    await tx.query('UPDATE attendance_private.users SET target=$1 WHERE id=$2',[target,user.id]);
    return {ok:true,target};
  }));
  api.get('/admin/users', async (req,res)=>{
    adminCheck(await signedIn(req));
    return res.json({users:await rows(db,`SELECT id,email,role,suspended,created_at AS "createdAt"
       FROM attendance_private.users ORDER BY created_at DESC,id`)});
  });
  api.patch('/admin/users/:id',mutation(async (tx,_user,b,req)=>{
    const id=validateId(req.params.id);
    if (typeof b.suspended!=='boolean') throw failure(400,'Choose whether the account is suspended.');
    const account=await row(tx,'SELECT role FROM attendance_private.users WHERE id=$1',id);
    if (!account) throw failure(404,'User not found.');
    if(account.role==='admin')throw failure(400,'Admin accounts cannot be suspended here.');
    await tx.query('UPDATE attendance_private.users SET suspended=$1 WHERE id=$2',[b.suspended,id]);
    if(b.suspended)await tx.query('DELETE FROM attendance_private.sessions WHERE user_id=$1',[id]);
  },{admin:true}));
  api.use((_req,_res,next)=>next(failure(404,'Not found.')));
  api.use((error,_req,res,_next)=>{
    const status=error.type==='entity.too.large' ? 413 : error.type==='entity.parse.failed' ? 400 : error.status || 500;
    if (status===500) console.error('Attendance API request failed:',error.code || error.name);
    res.status(status).json({error:status===500 ? 'Unexpected server error.' : status===413 ? 'Request too large.' : error.type==='entity.parse.failed' ? 'Invalid JSON request.' : error.message,...(error.apiCode ? {code:error.apiCode} : {})});
  });
  if (options.fallback) app.use((req, res) => {
    // Express may trim the mount path; Next needs the untouched URL, including /.
    req.url = req.originalUrl || req.url || '/';
    return options.fallback(req, res);
  });
  return app;
}
