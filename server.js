const http = require('http');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const { WebSocketServer } = require('ws');
const nodemailer = require('nodemailer');
const { Pool } = require('pg');

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const AVATAR_COLORS = [
  '#4F46E5', '#0EA5E9', '#10B981', '#F59E0B',
  '#EC4899', '#8B5CF6', '#14B8A6', '#F97316'
];

const DEFAULT_RULES = [
  'Treat every member with respect, kindness, and courtesy—no insults, hate speech, or harassment.',
  'Wait your turn to speak by pressing "Request to Talk" and respecting the host and moderators.',
  'Keep discussions thoughtful, honest, and constructive—avoid spam or intentional disruption.',
  'Respect everyone\'s privacy: never record or share private conversations or personal details without consent.',
  'Use a friendly profile photo, bio, and username that reflect a welcoming community.'
];

const DEFAULT_RULES_QUIZ = [
  {
    id: 'q1',
    question: 'How should you ask to speak during an event?',
    options: [
      'Interrupt the speaker loudly',
      'Press "Request to Talk" and wait for host approval',
      'Spam messages in the chat repeatedly'
    ],
    correctIndex: 1
  },
  {
    id: 'q2',
    question: 'How should members treat one another in SpeakCircle?',
    options: [
      'With respect, kindness, and courtesy',
      'Only be polite to people you already know',
      'Argue aggressively whenever you disagree'
    ],
    correctIndex: 0
  },
  {
    id: 'q3',
    question: 'Is it allowed to share someone\'s private information without permission?',
    options: [
      'Yes, if it makes the conversation interesting',
      'No—everyone\'s privacy must be respected',
      'Only inside scheduled events'
    ],
    correctIndex: 1
  }
];

const DEFAULT_SETTINGS = {
  siteName: 'SpeakCircle',
  tagline: 'Gather, talk, and share the stage together.',
  announcement: '',
  allowRegistrations: true,
  allowUserRooms: true,
  maintenanceMode: false,
  maxRoomsPerUser: 5,
  emptyRoomTimeoutMinutes: 10,
  topics: ['General', 'Tech', 'Study', 'Hangout', 'Creative', 'Music'],
  welcomeRulesMessage:
    "We are very happy that you wish to join our circle of cultured and knowledgeable people. However, before entering, please read our website's rules and pass a simple quiz to confirm that you have understood them.",
  rules: DEFAULT_RULES.slice(),
  rulesQuiz: DEFAULT_RULES_QUIZ.map((q) => ({ ...q, options: q.options.slice() }))
};

// Optional PostgreSQL persistence (enabled automatically when DATABASE_URL is set)
const pgPool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false }
    })
  : null;

// Optional SMTP mailer for real 5-digit Gmail verification emails
function createMailTransport() {
  const user = String(process.env.SMTP_USER || '').trim();
  const pass = String(process.env.SMTP_PASS || '').trim();
  if (!user || !pass) return null;

  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user, pass }
    });
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass }
  });
}

const mailTransport = createMailTransport();
const GOOGLE_CLIENT_ID = String(process.env.GOOGLE_CLIENT_ID || '').trim();

// Optional Google Drive Backup (uses your 4 TB Google One / Drive storage via Drive API v3)
const GDRIVE_CONFIG = {
  clientId: String(process.env.GDRIVE_CLIENT_ID || '').trim(),
  clientSecret: String(process.env.GDRIVE_CLIENT_SECRET || '').trim(),
  refreshToken: String(process.env.GDRIVE_REFRESH_TOKEN || '').trim(),
  folderId: String(process.env.GDRIVE_FOLDER_ID || '').trim(),
  fileName: String(process.env.GDRIVE_BACKUP_FILE || 'speakcircle-backup.json').trim()
};

function isGoogleDriveConfigured() {
  return Boolean(GDRIVE_CONFIG.clientId && GDRIVE_CONFIG.clientSecret && GDRIVE_CONFIG.refreshToken);
}

let lastGDriveBackupAt = null;
let lastGDriveError = null;
let gdriveSyncTimer = null;

async function getGoogleDriveAccessToken() {
  const params = new URLSearchParams({
    client_id: GDRIVE_CONFIG.clientId,
    client_secret: GDRIVE_CONFIG.clientSecret,
    refresh_token: GDRIVE_CONFIG.refreshToken,
    grant_type: 'refresh_token'
  });
  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString()
  });
  const data = await resp.json();
  if (!resp.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || 'Failed to obtain Google Drive access token.');
  }
  return data.access_token;
}

async function findGoogleDriveBackupFileId(accessToken) {
  const safeName = GDRIVE_CONFIG.fileName.replace(/'/g, "\\'");
  let q = `name='${safeName}' and trashed=false`;
  if (GDRIVE_CONFIG.folderId) {
    q += ` and '${GDRIVE_CONFIG.folderId}' in parents`;
  }
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,modifiedTime)&pageSize=1`;
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  const data = await resp.json();
  if (!resp.ok) {
    throw new Error((data.error && data.error.message) || 'Google Drive search failed.');
  }
  return data.files && data.files.length > 0 ? data.files[0].id : null;
}

async function backupToGoogleDrive() {
  if (!isGoogleDriveConfigured()) {
    throw new Error('Google Drive backup is not configured yet. Add GDRIVE_CLIENT_ID, GDRIVE_CLIENT_SECRET, and GDRIVE_REFRESH_TOKEN in Render Environment.');
  }
  const accessToken = await getGoogleDriveAccessToken();
  const existingId = await findGoogleDriveBackupFileId(accessToken);
  const bodyJson = JSON.stringify(db, null, 2);

  if (existingId) {
    const resp = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existingId)}?uploadType=media`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: bodyJson
      }
    );
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`Google Drive update failed: ${errText.slice(0, 180)}`);
    }
  } else {
    const metadata = {
      name: GDRIVE_CONFIG.fileName,
      mimeType: 'application/json',
      ...(GDRIVE_CONFIG.folderId ? { parents: [GDRIVE_CONFIG.folderId] } : {})
    };
    const boundary = 'speakcircle_gdrive_boundary_' + crypto.randomBytes(8).toString('hex');
    const multipartBody = [
      `--${boundary}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      JSON.stringify(metadata),
      `--${boundary}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      bodyJson,
      `--${boundary}--`
    ].join('\r\n');

    const resp = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`
        },
        body: multipartBody
      }
    );
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`Google Drive upload failed: ${errText.slice(0, 180)}`);
    }
  }

  lastGDriveBackupAt = Date.now();
  lastGDriveError = null;
  return { ok: true, backedUpAt: lastGDriveBackupAt, fileName: GDRIVE_CONFIG.fileName };
}

async function restoreFromGoogleDrive() {
  if (!isGoogleDriveConfigured()) {
    throw new Error('Google Drive backup is not configured yet.');
  }
  const accessToken = await getGoogleDriveAccessToken();
  const fileId = await findGoogleDriveBackupFileId(accessToken);
  if (!fileId) {
    return { restored: false, reason: 'No backup file found in Google Drive yet.' };
  }
  const resp = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!resp.ok) {
    throw new Error('Failed to download backup file from Google Drive.');
  }
  const parsed = await resp.json();
  db = normalizeDbObject(parsed);
  ensureDataDir();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  return { restored: true, usersCount: db.users.length, roomsCount: db.rooms.length };
}

function scheduleGoogleDriveAutoBackup() {
  if (!isGoogleDriveConfigured()) return;
  if (gdriveSyncTimer) return;
  // Batch Google Drive writes every 2 minutes to avoid API rate limits
  gdriveSyncTimer = setTimeout(async () => {
    gdriveSyncTimer = null;
    try {
      await backupToGoogleDrive();
    } catch (err) {
      lastGDriveError = err.message;
      console.error('Google Drive auto-backup error:', err.message);
    }
  }, 120000);
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function normalizeQuiz(rawQuiz) {
  if (!Array.isArray(rawQuiz) || rawQuiz.length === 0) {
    return DEFAULT_RULES_QUIZ.map((q) => ({ ...q, options: q.options.slice() }));
  }
  const cleaned = rawQuiz
    .map((q, idx) => {
      const question = String(q && q.question || '').trim().slice(0, 220);
      const options = Array.isArray(q && q.options)
        ? q.options.map((o) => String(o || '').trim().slice(0, 140)).filter(Boolean)
        : [];
      const correctIndex = Number.isInteger(Number(q && q.correctIndex))
        ? Math.max(0, Math.min(options.length - 1, Number(q.correctIndex)))
        : 0;
      if (!question || options.length < 2) return null;
      return {
        id: String((q && q.id) || `q${idx + 1}`),
        question,
        options,
        correctIndex
      };
    })
    .filter(Boolean);

  return cleaned.length > 0
    ? cleaned
    : DEFAULT_RULES_QUIZ.map((q) => ({ ...q, options: q.options.slice() }));
}

function normalizeSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const topics = Array.isArray(s.topics) && s.topics.length > 0
    ? s.topics.map((t) => String(t).trim().slice(0, 24)).filter(Boolean)
    : DEFAULT_SETTINGS.topics.slice();

  const rules = Array.isArray(s.rules) && s.rules.length > 0
    ? s.rules.map((r) => String(r).trim().slice(0, 300)).filter(Boolean)
    : DEFAULT_RULES.slice();

  return {
    siteName: String(s.siteName || DEFAULT_SETTINGS.siteName).trim().slice(0, 40) || DEFAULT_SETTINGS.siteName,
    tagline: String(s.tagline || DEFAULT_SETTINGS.tagline).trim().slice(0, 140) || DEFAULT_SETTINGS.tagline,
    announcement: String(s.announcement || '').trim().slice(0, 240),
    allowRegistrations: typeof s.allowRegistrations === 'boolean' ? s.allowRegistrations : true,
    allowUserRooms: typeof s.allowUserRooms === 'boolean' ? s.allowUserRooms : true,
    maintenanceMode: typeof s.maintenanceMode === 'boolean' ? s.maintenanceMode : false,
    maxRoomsPerUser: Number.isFinite(Number(s.maxRoomsPerUser))
      ? Math.max(1, Math.min(50, Math.floor(Number(s.maxRoomsPerUser))))
      : 5,
    emptyRoomTimeoutMinutes: Number.isFinite(Number(s.emptyRoomTimeoutMinutes))
      ? Math.max(1, Math.min(180, Math.floor(Number(s.emptyRoomTimeoutMinutes))))
      : 10,
    topics: topics.length > 0 ? topics : ['General'],
    welcomeRulesMessage: String(s.welcomeRulesMessage || DEFAULT_SETTINGS.welcomeRulesMessage).trim().slice(0, 500) || DEFAULT_SETTINGS.welcomeRulesMessage,
    rules: rules.length > 0 ? rules : DEFAULT_RULES.slice(),
    rulesQuiz: normalizeQuiz(s.rulesQuiz)
  };
}

function createEmptyDb() {
  return {
    users: [],
    sessions: {},
    rooms: [],
    notifications: {},
    settings: normalizeSettings(DEFAULT_SETTINGS),
    activityLog: []
  };
}

function normalizeDbObject(parsed) {
  if (!parsed || typeof parsed !== 'object') return createEmptyDb();
  const users = Array.isArray(parsed.users)
    ? parsed.users.map((u) => ({
        ...u,
        email: String(u.email || '').trim().toLowerCase(),
        bio: String(u.bio || '').trim().slice(0, 280),
        avatarImage: typeof u.avatarImage === 'string' ? u.avatarImage : '',
        role: u.role === 'admin' ? 'admin' : 'user',
        banned: Boolean(u.banned),
        rulesPassed: typeof u.rulesPassed === 'boolean' ? u.rulesPassed : true,
        authProvider: u.authProvider || 'gmail'
      }))
    : [];

  const rooms = Array.isArray(parsed.rooms)
    ? parsed.rooms.map((r) => ({
        ...r,
        status: r.status === 'scheduled' ? 'scheduled' : 'open',
        scheduledFor: r.scheduledFor ? Number(r.scheduledFor) : null,
        openStageIfHostAway: Boolean(r.openStageIfHostAway),
        reminders: Array.isArray(r.reminders) ? r.reminders : [],
        openedAt: r.openedAt || r.createdAt || Date.now(),
        emptySince: r.status === 'scheduled' ? null : (r.emptySince || Date.now())
      }))
    : [];

  return {
    users,
    sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
    rooms,
    notifications: parsed.notifications && typeof parsed.notifications === 'object' ? parsed.notifications : {},
    settings: normalizeSettings(parsed.settings),
    activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : []
  };
}

function loadLocalDb() {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    const initial = createEmptyDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    return normalizeDbObject(parsed);
  } catch {
    return createEmptyDb();
  }
}

let db = loadLocalDb();
let pgSaveTimer = null;

function saveDb() {
  ensureDataDir();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');

  if (pgPool) {
    if (pgSaveTimer) clearTimeout(pgSaveTimer);
    pgSaveTimer = setTimeout(async () => {
      try {
        await pgPool.query(
          `INSERT INTO app_state (id, payload, updated_at)
           VALUES (1, $1::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
          [JSON.stringify(db)]
        );
      } catch (err) {
        console.error('Postgres save error:', err.message);
      }
    }, 250);
  }

  scheduleGoogleDriveAutoBackup();
}

async function initPersistence() {
  if (pgPool) {
    try {
      await pgPool.query(`
        CREATE TABLE IF NOT EXISTS app_state (
          id INTEGER PRIMARY KEY,
          payload JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      const res = await pgPool.query('SELECT payload FROM app_state WHERE id = 1');
      if (res.rows.length > 0 && res.rows[0].payload) {
        db = normalizeDbObject(res.rows[0].payload);
        console.log('Loaded persisted state from PostgreSQL.');
        return;
      } else {
        await pgPool.query('INSERT INTO app_state (id, payload) VALUES (1, $1::jsonb)', [JSON.stringify(db)]);
        console.log('Initialized PostgreSQL state table.');
      }
    } catch (err) {
      console.error('PostgreSQL init failed (falling back to local JSON):', err.message);
    }
  }

  // If no Postgres and local DB is empty, automatically restore from Google Drive if configured!
  if (isGoogleDriveConfigured() && db.users.length === 0) {
    try {
      const result = await restoreFromGoogleDrive();
      if (result.restored) {
        console.log(`Restored ${result.usersCount} user(s) and ${result.roomsCount} event(s) from Google Drive.`);
      }
    } catch (err) {
      lastGDriveError = err.message;
      console.error('Google Drive startup restore skipped:', err.message);
    }
  }
}

function logActivity(action, detail, actorName = 'System') {
  db.activityLog.unshift({
    id: crypto.randomUUID(),
    action,
    detail,
    actorName,
    createdAt: Date.now()
  });
  if (db.activityLog.length > 100) {
    db.activityLog.length = 100;
  }
  saveDb();
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, key] = String(stored || '').split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function pickAvatarColor(seedStr) {
  let sum = 0;
  for (let i = 0; i < seedStr.length; i++) {
    sum = (sum + seedStr.charCodeAt(i)) % AVATAR_COLORS.length;
  }
  return AVATAR_COLORS[sum];
}

function validateUsernameFormat(username) {
  return /^[a-z0-9_]{3,24}$/.test(username);
}

function validateGmailFormat(email) {
  return /^[a-z0-9._%+-]+@gmail\.com$/i.test(email);
}

function validateAvatarImage(img) {
  if (img === '' || img === null || img === undefined) return { ok: true, value: '' };
  if (typeof img !== 'string') return { ok: false, error: 'Invalid image format.' };
  if (!/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img)) {
    return { ok: false, error: 'Profile image must be a JPG, PNG, or WebP photo.' };
  }
  if (img.length > 420000) {
    return { ok: false, error: 'Profile image is too large. Please choose a smaller photo.' };
  }
  return { ok: true, value: img };
}

function isUsernameTaken(username, excludeUserId = null) {
  const normalized = String(username || '').trim().toLowerCase();
  return db.users.some((u) => u.username === normalized && u.id !== excludeUserId);
}

function sanitizeUser(user, includePrivate = true) {
  const base = {
    id: user.id,
    name: user.name,
    username: user.username,
    bio: user.bio || '',
    role: user.role === 'admin' ? 'admin' : 'user',
    banned: Boolean(user.banned),
    rulesPassed: Boolean(user.rulesPassed),
    avatarColor: user.avatarColor,
    avatarImage: user.avatarImage || '',
    authProvider: user.authProvider || 'gmail',
    createdAt: user.createdAt
  };
  if (includePrivate) {
    base.email = user.email || '';
  }
  return base;
}

function bootstrapEnvAdmin() {
  const envUsername = String(process.env.ADMIN_USERNAME || '').trim().toLowerCase();
  const envPassword = String(process.env.ADMIN_PASSWORD || '');
  const envName = String(process.env.ADMIN_NAME || 'Site Admin').trim();
  const envEmail = String(process.env.ADMIN_EMAIL || `${envUsername}@gmail.com`).trim().toLowerCase();

  if (!envUsername) return;

  const existing = db.users.find((u) => u.username === envUsername);
  if (existing) {
    let changed = false;
    if (existing.role !== 'admin') { existing.role = 'admin'; changed = true; }
    if (existing.banned) { existing.banned = false; changed = true; }
    if (!existing.rulesPassed) { existing.rulesPassed = true; changed = true; }
    if (changed) saveDb();
    return;
  }

  if (envPassword.length >= 4) {
    const adminUser = {
      id: crypto.randomUUID(),
      name: envName || 'Site Admin',
      username: envUsername,
      email: envEmail,
      bio: 'Site Administrator',
      role: 'admin',
      banned: false,
      rulesPassed: true,
      authProvider: 'gmail',
      passwordHash: hashPassword(envPassword),
      avatarColor: pickAvatarColor(envUsername),
      avatarImage: '',
      createdAt: Date.now()
    };
    db.users.push(adminUser);
    saveDb();
    console.log(`Bootstrapped admin account "@${envUsername}" from environment variables.`);
  }
}

// Temporary in-memory auth verification stores
const pendingGmailCodes = new Map();    // email -> { code, name, username, passwordHash, expiresAt }
const pendingGoogleSignups = new Map(); // tempToken -> { email, name, googleSub, picture, expiresAt }

function extractToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return null;
}

function getUserFromToken(token) {
  if (!token) return null;
  const userId = db.sessions[token];
  if (!userId) return null;
  return db.users.find((u) => u.id === userId) || null;
}

function requireAuth(req, res, next) {
  const token = extractToken(req);
  const user = getUserFromToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }
  if (user.banned) {
    return res.status(403).json({ error: 'Your account has been suspended by an administrator.' });
  }
  if (db.settings.maintenanceMode && user.role !== 'admin') {
    return res.status(503).json({
      error: 'The site is currently in maintenance mode. Please check back shortly.',
      maintenanceMode: true
    });
  }
  req.user = user;
  req.token = token;
  next();
}

function requireRulesPassed(req, res, next) {
  if (!req.user.rulesPassed) {
    return res.status(403).json({
      error: 'Please read the website rules and pass the simple quiz before accessing events.',
      requiresRules: true
    });
  }
  next();
}

function requireAdmin(req, res, next) {
  const token = extractToken(req);
  const user = getUserFromToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }
  if (user.banned || user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  req.user = user;
  req.token = token;
  next();
}

// =========================================================
// Notifications Helper (Main Bell — NOT for speak requests)
// =========================================================
function getUserNotifications(userId) {
  if (!Array.isArray(db.notifications[userId])) {
    db.notifications[userId] = [];
  }
  return db.notifications[userId];
}

function pushUserNotification(userId, { type = 'info', title, message, roomId = null }) {
  const list = getUserNotifications(userId);
  const item = {
    id: crypto.randomUUID(),
    type,
    title: String(title || 'Notification'),
    message: String(message || ''),
    roomId,
    read: false,
    createdAt: Date.now()
  };
  list.unshift(item);
  if (list.length > 50) list.length = 50;
  saveDb();

  // Push live over WebSocket if user is connected
  for (const client of allClients) {
    if (client.user && client.user.id === userId) {
      sendWs(client, {
        type: 'notification_received',
        notification: item,
        unreadCount: list.filter((n) => !n.read).length
      });
    }
  }
  return item;
}

// =========================================================
// Live Room State & WebSockets
// =========================================================
const liveRooms = new Map();
const allClients = new Set();

function getOrCreateLiveRoom(roomId) {
  if (!liveRooms.has(roomId)) {
    liveRooms.set(roomId, {
      participants: new Map(),
      chat: []
    });
  }
  return liveRooms.get(roomId);
}

function getHostInfoForRoom(room) {
  const host = db.users.find((u) => u.id === room.hostId);
  return {
    hostName: host ? host.name : room.hostName,
    hostUsername: host ? host.username : (room.hostUsername || ''),
    hostAvatarColor: host ? host.avatarColor : room.hostAvatarColor,
    hostAvatarImage: host ? (host.avatarImage || '') : (room.hostAvatarImage || '')
  };
}

function serializeRoomSummary(room, viewerUserId = null) {
  const live = liveRooms.get(room.id);
  const participants = live ? Array.from(live.participants.values()) : [];
  const speakerCount = participants.filter((p) => p.role === 'host' || p.role === 'speaker').length;
  const requestCount = participants.filter((p) => p.role === 'listener' && p.wantsToTalk).length;
  const hostInfo = getHostInfoForRoom(room);
  const reminders = Array.isArray(room.reminders) ? room.reminders : [];

  return {
    id: room.id,
    code: room.code,
    title: room.title,
    description: room.description,
    topic: room.topic,
    status: room.status === 'scheduled' ? 'scheduled' : 'open',
    scheduledFor: room.scheduledFor || null,
    openStageIfHostAway: Boolean(room.openStageIfHostAway),
    openedAt: room.openedAt || room.createdAt,
    emptySince: participants.length === 0 && room.status === 'open' ? (room.emptySince || Date.now()) : null,
    hostId: room.hostId,
    ...hostInfo,
    createdAt: room.createdAt,
    participantCount: participants.length,
    speakerCount,
    requestCount,
    reminderCount: reminders.length,
    isReminded: viewerUserId ? reminders.includes(viewerUserId) : false,
    participantsPreview: participants.slice(0, 5).map((p) => ({
      userId: p.userId,
      name: p.name,
      username: p.username,
      avatarColor: p.avatarColor,
      avatarImage: p.avatarImage || '',
      role: p.role
    }))
  };
}

function serializeRoomDetail(room) {
  const live = getOrCreateLiveRoom(room.id);
  const hostPresent = live.participants.has(room.hostId);

  const participants = Array.from(live.participants.values()).map((p) => ({
    userId: p.userId,
    name: p.name,
    username: p.username,
    isAdmin: Boolean(p.isAdmin),
    avatarColor: p.avatarColor,
    avatarImage: p.avatarImage || '',
    role: p.role,
    wantsToTalk: p.wantsToTalk,
    requestedAt: p.requestedAt,
    micOn: p.micOn,
    camOn: p.camOn,
    speaking: p.speaking,
    joinedAt: p.joinedAt
  }));

  const speakRequests = participants
    .filter((p) => p.role === 'listener' && p.wantsToTalk)
    .sort((a, b) => (a.requestedAt || 0) - (b.requestedAt || 0));

  return {
    room: serializeRoomSummary(room),
    hostPresent,
    participants,
    speakRequests,
    chat: live.chat
  };
}

function sendWs(ws, payload) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastAllClients(payload) {
  for (const client of allClients) {
    sendWs(client, payload);
  }
}

function getRoomsListsForUser(userId = null) {
  const openEvents = db.rooms
    .filter((r) => r.status !== 'scheduled')
    .sort((a, b) => (b.openedAt || b.createdAt) - (a.openedAt || a.createdAt))
    .map((r) => serializeRoomSummary(r, userId));

  const scheduledEvents = db.rooms
    .filter((r) => r.status === 'scheduled')
    .sort((a, b) => (a.scheduledFor || 0) - (b.scheduledFor || 0))
    .map((r) => serializeRoomSummary(r, userId));

  return { openEvents, scheduledEvents, rooms: openEvents };
}

function broadcastLobbyRooms() {
  for (const client of allClients) {
    const uid = client.user ? client.user.id : null;
    sendWs(client, {
      type: 'rooms_updated',
      ...getRoomsListsForUser(uid)
    });
  }
}

function broadcastSiteConfig() {
  broadcastAllClients({
    type: 'site_config_updated',
    settings: getPublicSettings()
  });
}

function getPublicSettings() {
  return {
    ...db.settings,
    googleClientId: GOOGLE_CLIENT_ID || null,
    smtpConfigured: Boolean(mailTransport),
    storageMode: pgPool ? 'postgres' : (isGoogleDriveConfigured() ? 'google-drive-backup' : 'local-json'),
    googleDriveConfigured: isGoogleDriveConfigured(),
    lastGDriveBackupAt,
    lastGDriveError
  };
}

function broadcastToRoom(roomId, payload, excludeUserId = null) {
  const live = liveRooms.get(roomId);
  if (!live) return;
  for (const [uid, participant] of live.participants.entries()) {
    if (excludeUserId && uid === excludeUserId) continue;
    sendWs(participant.ws, payload);
  }
}

function broadcastRoomState(roomId) {
  const room = db.rooms.find((r) => r.id === roomId);
  if (!room) return;
  const detail = serializeRoomDetail(room);
  broadcastToRoom(roomId, {
    type: 'room_state',
    ...detail
  });
}

function removeUserFromCurrentRoom(ws) {
  const roomId = ws.currentRoomId;
  if (!roomId) return;
  ws.currentRoomId = null;

  const live = liveRooms.get(roomId);
  if (!live) return;

  const existing = live.participants.get(ws.user.id);
  if (existing && existing.ws === ws) {
    live.participants.delete(ws.user.id);
    const room = db.rooms.find((r) => r.id === roomId);
    if (room && live.participants.size === 0 && room.status === 'open') {
      room.emptySince = Date.now();
      saveDb();
    }
    broadcastToRoom(roomId, {
      type: 'peer_left',
      userId: ws.user.id,
      name: ws.user.name
    });
    broadcastRoomState(roomId);
    broadcastLobbyRooms();
  }
}

function revokeAllUserSessions(userId) {
  for (const [token, uid] of Object.entries(db.sessions)) {
    if (uid === userId) {
      delete db.sessions[token];
    }
  }
}

function disconnectUserSockets(userId, reasonMessage = 'Your session was ended by an administrator.') {
  for (const client of Array.from(allClients)) {
    if (client.user && client.user.id === userId) {
      sendWs(client, { type: 'force_logout', message: reasonMessage });
      removeUserFromCurrentRoom(client);
      client.close(4003, 'Session terminated');
    }
  }
}

function forceCloseRoom(roomId, actorName = 'Host', reason = null) {
  const idx = db.rooms.findIndex((r) => r.id === roomId);
  if (idx === -1) return null;
  const room = db.rooms[idx];

  broadcastToRoom(room.id, {
    type: 'room_ended',
    roomId: room.id,
    title: room.title,
    byName: actorName,
    reason
  });

  const live = liveRooms.get(room.id);
  if (live) {
    for (const p of live.participants.values()) {
      if (p.ws) p.ws.currentRoomId = null;
    }
    liveRooms.delete(room.id);
  }

  db.rooms.splice(idx, 1);
  saveDb();
  broadcastLobbyRooms();
  return room;
}

function isRoomModerator(room, user) {
  return Boolean(room && user && (room.hostId === user.id || user.role === 'admin'));
}

// =========================================================
// Background Scheduler: Auto-Open Scheduled Events & 10-Min Auto-Close
// =========================================================
function runEventLifecycleTick() {
  const now = Date.now();
  const timeoutMs = (db.settings.emptyRoomTimeoutMinutes || 10) * 60 * 1000;
  let changed = false;

  // 1. Auto-open Scheduled Events when their start time arrives (even if host is away!)
  for (const room of db.rooms) {
    if (room.status === 'scheduled' && room.scheduledFor && room.scheduledFor <= now) {
      room.status = 'open';
      room.openedAt = now;
      room.emptySince = now;
      getOrCreateLiveRoom(room.id);
      changed = true;

      logActivity('event_auto_opened', `Scheduled event "${room.title}" opened automatically.`, 'Scheduler');

      // Notify host and all reminded subscribers
      const recipients = new Set([room.hostId, ...(room.reminders || [])]);
      for (const uid of recipients) {
        if (!db.users.some((u) => u.id === uid)) continue;
        pushUserNotification(uid, {
          type: 'event_started',
          title: 'Scheduled Event Started!',
          message: `"${room.title}" is now open—you can join right away!`,
          roomId: room.id
        });
      }
    }
  }

  // 2. Auto-close Open Events that have had 0 visitors for 10 continuous minutes
  const toClose = [];
  for (const room of db.rooms) {
    if (room.status !== 'open') continue;
    const live = liveRooms.get(room.id);
    const count = live ? live.participants.size : 0;

    if (count > 0) {
      if (room.emptySince !== null) {
        room.emptySince = null;
        changed = true;
      }
    } else {
      if (!room.emptySince) {
        room.emptySince = now;
        changed = true;
      } else if (now - room.emptySince >= timeoutMs) {
        toClose.push(room);
      }
    }
  }

  for (const room of toClose) {
    const mins = db.settings.emptyRoomTimeoutMinutes || 10;
    forceCloseRoom(room.id, 'System', `Closed automatically after ${mins} minutes with no visitors.`);
    logActivity(
      'event_auto_closed',
      `Event "${room.title}" auto-closed after ${mins} minutes with no visitors.`,
      'Scheduler'
    );
    if (db.users.some((u) => u.id === room.hostId)) {
      pushUserNotification(room.hostId, {
        type: 'event_auto_closed',
        title: 'Event Closed Automatically',
        message: `Your event "${room.title}" was automatically closed because no one visited for ${mins} minutes.`
      });
    }
  }

  if (changed) {
    saveDb();
    broadcastLobbyRooms();
  }

  // 3. Clean up expired temporary verification codes
  for (const [email, entry] of pendingGmailCodes.entries()) {
    if (entry.expiresAt <= now) pendingGmailCodes.delete(email);
  }
  for (const [tok, entry] of pendingGoogleSignups.entries()) {
    if (entry.expiresAt <= now) pendingGoogleSignups.delete(tok);
  }
}

setInterval(runEventLifecycleTick, 10000);

// =========================================================
// Express App
// =========================================================
const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    uptime: Math.floor(process.uptime()),
    openEvents: db.rooms.filter((r) => r.status !== 'scheduled').length,
    scheduledEvents: db.rooms.filter((r) => r.status === 'scheduled').length,
    onlineClients: allClients.size,
    storage: pgPool ? 'postgres' : 'local-json'
  });
});

// Public Site Config
app.get('/api/public/config', (req, res) => {
  res.json({
    settings: getPublicSettings(),
    hasUsers: db.users.length > 0
  });
});

// Username Availability Check
app.get('/api/auth/check-username', (req, res) => {
  const username = String(req.query.username || '').trim().toLowerCase();
  const token = extractToken(req);
  const currentUser = getUserFromToken(token);

  if (!validateUsernameFormat(username)) {
    return res.json({
      available: false,
      reason: 'Use 3–24 lowercase letters, numbers, or underscores.'
    });
  }

  const taken = isUsernameTaken(username, currentUser ? currentUser.id : null);
  return res.json({
    available: !taken,
    reason: taken ? 'This username is already taken.' : 'Username is available!'
  });
});

// Step 1 of Gmail Registration: Request 5-Digit Verification Code
app.post('/api/auth/request-gmail-code', async (req, res) => {
  const isFirstUser = db.users.length === 0;

  if (!isFirstUser && db.settings.maintenanceMode) {
    return res.status(503).json({ error: 'The site is currently in maintenance mode.' });
  }
  if (!isFirstUser && !db.settings.allowRegistrations) {
    return res.status(403).json({ error: 'New registrations are currently closed by the administrator.' });
  }

  const name = String(req.body.name || '').trim();
  const username = String(req.body.username || '').trim().toLowerCase();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (name.length < 2 || name.length > 40) {
    return res.status(400).json({ error: 'Display name must be between 2 and 40 characters.' });
  }
  if (!validateUsernameFormat(username)) {
    return res.status(400).json({ error: 'Username must be 3–24 characters using letters, numbers, or underscores.' });
  }
  if (!validateGmailFormat(email)) {
    return res.status(400).json({ error: 'Please register with a valid @gmail.com email address.' });
  }
  if (password.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters.' });
  }
  if (isUsernameTaken(username)) {
    return res.status(409).json({ error: 'That username is already taken. Please choose another unique username.' });
  }
  if (db.users.some((u) => u.email === email)) {
    return res.status(409).json({ error: 'An account with this Gmail address already exists. Try logging in!' });
  }

  const code = String(crypto.randomInt(10000, 100000));
  pendingGmailCodes.set(email, {
    code,
    name,
    username,
    email,
    passwordHash: hashPassword(password),
    expiresAt: Date.now() + 10 * 60 * 1000
  });

  if (mailTransport) {
    try {
      await mailTransport.sendMail({
        from: `"${db.settings.siteName}" <${process.env.SMTP_USER}>`,
        to: email,
        subject: `Your ${db.settings.siteName} Verification Code: ${code}`,
        text: `Hi ${name},\n\nYour 5-digit verification code for ${db.settings.siteName} is: ${code}\n\nThis code expires in 10 minutes.\n\nWelcome!`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;">
            <h2 style="color:#4F46E5;margin-top:0;">${db.settings.siteName}</h2>
            <p>Hi <strong>${name}</strong>,</p>
            <p>Enter this one-time 5-digit verification code to confirm your Gmail address:</p>
            <div style="font-size:32px;font-weight:800;letter-spacing:8px;text-align:center;padding:16px;background:#f5f7ff;border-radius:12px;color:#0f172a;margin:20px 0;">
              ${code}
            </div>
            <p style="color:#64748b;font-size:13px;">This code expires in 10 minutes. If you didn't request this, you can safely ignore this email.</p>
          </div>
        `
      });
      return res.json({
        ok: true,
        email,
        deliveryMode: 'email',
        expiresInMinutes: 10
      });
    } catch (err) {
      console.error('SMTP email send failed:', err.message);
      return res.status(502).json({
        error: 'Failed to send verification email. Please check the server SMTP settings.'
      });
    }
  }

  // Fallback preview mode when SMTP_USER / SMTP_PASS are not configured yet
  return res.json({
    ok: true,
    email,
    deliveryMode: 'preview',
    previewCode: code,
    expiresInMinutes: 10
  });
});

// Step 2 of Gmail Registration: Verify 5-Digit Code & Create Account
app.post('/api/auth/verify-gmail-register', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const code = String(req.body.code || '').trim();

  const pending = pendingGmailCodes.get(email);
  if (!pending) {
    return res.status(400).json({ error: 'No pending verification code for this Gmail. Please request a new code.' });
  }
  if (pending.expiresAt <= Date.now()) {
    pendingGmailCodes.delete(email);
    return res.status(400).json({ error: 'Your 5-digit code expired. Please request a fresh code.' });
  }
  if (pending.code !== code) {
    return res.status(400).json({ error: 'Incorrect 5-digit verification code. Please check and try again.' });
  }
  if (isUsernameTaken(pending.username)) {
    return res.status(409).json({ error: 'That username was just claimed by someone else. Please go back and pick another.' });
  }
  if (db.users.some((u) => u.email === email)) {
    return res.status(409).json({ error: 'This Gmail address is already registered.' });
  }

  const isFirstUser = db.users.length === 0;
  const user = {
    id: crypto.randomUUID(),
    name: pending.name,
    username: pending.username,
    email,
    bio: '',
    role: isFirstUser ? 'admin' : 'user',
    banned: false,
    rulesPassed: false,
    authProvider: 'gmail',
    passwordHash: pending.passwordHash,
    avatarColor: pickAvatarColor(pending.username),
    avatarImage: '',
    createdAt: Date.now()
  };

  pendingGmailCodes.delete(email);
  db.users.push(user);
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = user.id;
  saveDb();

  logActivity(
    isFirstUser ? 'admin_created' : 'user_registered',
    `${user.name} (@${user.username}) verified Gmail and registered${isFirstUser ? ' as initial Site Admin' : ''}.`,
    user.name
  );

  return res.status(201).json({
    token,
    user: sanitizeUser(user),
    isFirstAdmin: isFirstUser
  });
});

// Sign In / Sign Up with Google (ID Token verified against Google)
app.post('/api/auth/google', async (req, res) => {
  if (!GOOGLE_CLIENT_ID) {
    return res.status(503).json({
      error: 'Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID in the server environment settings.'
    });
  }

  const idToken = String(req.body.idToken || '').trim();
  if (!idToken) {
    return res.status(400).json({ error: 'Missing Google sign-in token.' });
  }

  let payload;
  try {
    const resp = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
    if (!resp.ok) {
      return res.status(401).json({ error: 'Google token verification failed. Please try again.' });
    }
    payload = await resp.json();
  } catch {
    return res.status(502).json({ error: 'Could not reach Google to verify sign-in.' });
  }

  if (payload.aud !== GOOGLE_CLIENT_ID) {
    return res.status(401).json({ error: 'Invalid Google client configuration.' });
  }

  const email = String(payload.email || '').trim().toLowerCase();
  const googleSub = String(payload.sub || '');
  const name = String(payload.name || email.split('@')[0] || 'Member').trim().slice(0, 40);

  if (!email) {
    return res.status(400).json({ error: 'Google account did not return an email address.' });
  }

  // Existing user -> Sign in directly!
  const existing = db.users.find((u) => u.googleSub === googleSub || u.email === email);
  if (existing) {
    if (existing.banned) {
      return res.status(403).json({ error: 'Your account has been suspended by an administrator.' });
    }
    if (db.settings.maintenanceMode && existing.role !== 'admin') {
      return res.status(503).json({ error: 'The site is currently in maintenance mode.' });
    }
    if (!existing.googleSub) {
      existing.googleSub = googleSub;
      saveDb();
    }

    const token = crypto.randomBytes(32).toString('hex');
    db.sessions[token] = existing.id;
    saveDb();

    return res.json({
      needsUsername: false,
      token,
      user: sanitizeUser(existing)
    });
  }

  // New user via Google -> No 5-digit code needed! Ask them to pick their unique username.
  const isFirstUser = db.users.length === 0;
  if (!isFirstUser && db.settings.maintenanceMode) {
    return res.status(503).json({ error: 'The site is currently in maintenance mode.' });
  }
  if (!isFirstUser && !db.settings.allowRegistrations) {
    return res.status(403).json({ error: 'New registrations are currently closed by the administrator.' });
  }

  const baseSuggested = email
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .slice(0, 18) || 'member';
  let suggestedUsername = baseSuggested.length >= 3 ? baseSuggested : `${baseSuggested}_user`;
  let suffix = 1;
  while (isUsernameTaken(suggestedUsername)) {
    suggestedUsername = `${baseSuggested.slice(0, 18)}_${suffix++}`;
  }

  const googleSignupToken = crypto.randomBytes(24).toString('hex');
  pendingGoogleSignups.set(googleSignupToken, {
    email,
    name,
    googleSub,
    expiresAt: Date.now() + 15 * 60 * 1000
  });

  return res.json({
    needsUsername: true,
    googleSignupToken,
    name,
    email,
    suggestedUsername
  });
});

// Complete Google Sign-Up by choosing unique username (no 5-digit code needed!)
app.post('/api/auth/google/complete', (req, res) => {
  const googleSignupToken = String(req.body.googleSignupToken || '').trim();
  const name = String(req.body.name || '').trim();
  const username = String(req.body.username || '').trim().toLowerCase();

  const pending = pendingGoogleSignups.get(googleSignupToken);
  if (!pending || pending.expiresAt <= Date.now()) {
    pendingGoogleSignups.delete(googleSignupToken);
    return res.status(400).json({ error: 'Google sign-up session expired. Please click Sign up with Google again.' });
  }

  if (name.length < 2 || name.length > 40) {
    return res.status(400).json({ error: 'Display name must be between 2 and 40 characters.' });
  }
  if (!validateUsernameFormat(username)) {
    return res.status(400).json({ error: 'Username must be 3–24 characters using letters, numbers, or underscores.' });
  }
  if (isUsernameTaken(username)) {
    return res.status(409).json({ error: 'That username is already taken. Please choose another.' });
  }

  const isFirstUser = db.users.length === 0;
  const user = {
    id: crypto.randomUUID(),
    name,
    username,
    email: pending.email,
    bio: '',
    role: isFirstUser ? 'admin' : 'user',
    banned: false,
    rulesPassed: false,
    authProvider: 'google',
    googleSub: pending.googleSub,
    passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
    avatarColor: pickAvatarColor(username),
    avatarImage: '',
    createdAt: Date.now()
  };

  pendingGoogleSignups.delete(googleSignupToken);
  db.users.push(user);
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = user.id;
  saveDb();

  logActivity(
    isFirstUser ? 'admin_created' : 'user_registered',
    `${user.name} (@${user.username}) signed up with Google${isFirstUser ? ' as initial Site Admin' : ''}.`,
    user.name
  );

  return res.status(201).json({
    token,
    user: sanitizeUser(user),
    isFirstAdmin: isFirstUser
  });
});

// Standard Login (accepts Gmail OR Username + Password)
app.post('/api/auth/login', (req, res) => {
  const identifier = String(req.body.identifier || req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  const user = db.users.find((u) => u.username === identifier || (u.email && u.email === identifier));
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid Gmail/username or password.' });
  }
  if (user.banned) {
    return res.status(403).json({ error: 'Your account has been suspended by an administrator.' });
  }
  if (db.settings.maintenanceMode && user.role !== 'admin') {
    return res.status(503).json({
      error: 'The site is currently in maintenance mode. Only administrators can log in right now.'
    });
  }

  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = user.id;
  saveDb();

  return res.json({
    token,
    user: sanitizeUser(user)
  });
});

app.post('/api/auth/logout', (req, res) => {
  const token = extractToken(req);
  if (token && db.sessions[token]) {
    delete db.sessions[token];
    saveDb();
  }
  return res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const notes = getUserNotifications(req.user.id);
  return res.json({
    user: sanitizeUser(req.user),
    settings: getPublicSettings(),
    unreadNotifications: notes.filter((n) => !n.read).length
  });
});

// Complete Onboarding Rules Quiz
app.post('/api/auth/complete-rules', requireAuth, (req, res) => {
  const answers = Array.isArray(req.body.answers) ? req.body.answers : [];
  const quiz = db.settings.rulesQuiz || [];
  const wrongIndices = [];

  quiz.forEach((q, idx) => {
    if (Number(answers[idx]) !== Number(q.correctIndex)) {
      wrongIndices.push(idx);
    }
  });

  if (wrongIndices.length > 0) {
    return res.status(400).json({
      error: 'Some answers were incorrect. Please review the rules and try again!',
      wrongIndices
    });
  }

  req.user.rulesPassed = true;
  saveDb();
  logActivity('rules_passed', `${req.user.name} (@${req.user.username}) read the rules and passed the quiz.`, req.user.name);

  return res.json({
    ok: true,
    user: sanitizeUser(req.user)
  });
});

// =========================================================
// Profile & Public User Pages
// =========================================================
app.patch('/api/profile', requireAuth, (req, res) => {
  const name = req.body.name !== undefined ? String(req.body.name).trim() : req.user.name;
  const username = req.body.username !== undefined
    ? String(req.body.username).trim().toLowerCase()
    : req.user.username;
  const bio = req.body.bio !== undefined ? String(req.body.bio).trim().slice(0, 280) : (req.user.bio || '');
  const avatarColor = req.body.avatarColor !== undefined
    ? String(req.body.avatarColor).trim()
    : req.user.avatarColor;

  if (name.length < 2 || name.length > 40) {
    return res.status(400).json({ error: 'Display name must be between 2 and 40 characters.' });
  }
  if (!validateUsernameFormat(username)) {
    return res.status(400).json({ error: 'Username must be 3–24 characters using letters, numbers, or underscores.' });
  }
  if (isUsernameTaken(username, req.user.id)) {
    return res.status(409).json({ error: 'That username is already taken by another member.' });
  }

  let nextAvatarImage = req.user.avatarImage || '';
  if (req.body.avatarImage !== undefined) {
    const imgCheck = validateAvatarImage(req.body.avatarImage);
    if (!imgCheck.ok) {
      return res.status(400).json({ error: imgCheck.error });
    }
    nextAvatarImage = imgCheck.value;
  }

  req.user.name = name;
  req.user.username = username;
  req.user.bio = bio;
  if (/^#[0-9a-fA-F]{6}$/.test(avatarColor)) {
    req.user.avatarColor = avatarColor;
  }
  req.user.avatarImage = nextAvatarImage;

  // Keep hosted rooms metadata in sync
  for (const room of db.rooms) {
    if (room.hostId === req.user.id) {
      room.hostName = req.user.name;
      room.hostUsername = req.user.username;
      room.hostAvatarColor = req.user.avatarColor;
      room.hostAvatarImage = req.user.avatarImage;
    }
  }

  // Keep live sockets and room participant entries in sync
  for (const client of allClients) {
    if (client.user && client.user.id === req.user.id) {
      client.user = sanitizeUser(req.user);
      if (client.currentRoomId) {
        const live = liveRooms.get(client.currentRoomId);
        const p = live && live.participants.get(req.user.id);
        if (p) {
          p.name = req.user.name;
          p.username = req.user.username;
          p.avatarColor = req.user.avatarColor;
          p.avatarImage = req.user.avatarImage;
          broadcastRoomState(client.currentRoomId);
        }
      }
    }
  }

  saveDb();
  broadcastLobbyRooms();

  return res.json({ user: sanitizeUser(req.user) });
});

app.get('/api/users/:username', requireAuth, requireRulesPassed, (req, res) => {
  const uname = String(req.params.username || '').trim().toLowerCase();
  const target = db.users.find((u) => u.username === uname && !u.banned);
  if (!target) {
    return res.status(404).json({ error: 'User profile not found.' });
  }

  const openEvents = db.rooms
    .filter((r) => r.hostId === target.id && r.status !== 'scheduled')
    .map((r) => serializeRoomSummary(r, req.user.id));

  const scheduledEvents = db.rooms
    .filter((r) => r.hostId === target.id && r.status === 'scheduled')
    .sort((a, b) => (a.scheduledFor || 0) - (b.scheduledFor || 0))
    .map((r) => serializeRoomSummary(r, req.user.id));

  return res.json({
    profile: sanitizeUser(target, false),
    openEvents,
    scheduledEvents
  });
});

// =========================================================
// Main User Notifications API
// =========================================================
app.get('/api/notifications', requireAuth, (req, res) => {
  const notifications = getUserNotifications(req.user.id);
  return res.json({
    notifications,
    unreadCount: notifications.filter((n) => !n.read).length
  });
});

app.post('/api/notifications/read-all', requireAuth, (req, res) => {
  const notifications = getUserNotifications(req.user.id);
  notifications.forEach((n) => { n.read = true; });
  saveDb();
  return res.json({ ok: true, unreadCount: 0 });
});

app.post('/api/notifications/:id/read', requireAuth, (req, res) => {
  const notifications = getUserNotifications(req.user.id);
  const item = notifications.find((n) => n.id === req.params.id);
  if (item) {
    item.read = true;
    saveDb();
  }
  return res.json({ ok: true, unreadCount: notifications.filter((n) => !n.read).length });
});

// =========================================================
// Open Events & Scheduled Events Routes
// =========================================================
app.get('/api/rooms', requireAuth, requireRulesPassed, (req, res) => {
  return res.json(getRoomsListsForUser(req.user.id));
});

app.post('/api/rooms', requireAuth, requireRulesPassed, (req, res) => {
  if (!db.settings.allowUserRooms && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Creating events is currently limited to administrators.' });
  }

  const myActiveRooms = db.rooms.filter((r) => r.hostId === req.user.id).length;
  if (req.user.role !== 'admin' && myActiveRooms >= db.settings.maxRoomsPerUser) {
    return res.status(400).json({
      error: `You can have up to ${db.settings.maxRoomsPerUser} active or scheduled events at a time.`
    });
  }

  const title = String(req.body.title || '').trim();
  const description = String(req.body.description || '').trim().slice(0, 220);
  const requestedTopic = String(req.body.topic || '').trim().slice(0, 24);
  const topic = requestedTopic || db.settings.topics[0] || 'General';
  const mode = req.body.mode === 'scheduled' ? 'scheduled' : 'open';
  const openStageIfHostAway = Boolean(req.body.openStageIfHostAway);

  if (title.length < 2 || title.length > 80) {
    return res.status(400).json({ error: 'Event title must be between 2 and 80 characters.' });
  }

  let scheduledFor = null;
  if (mode === 'scheduled') {
    const parsedTime = Number(req.body.scheduledFor) || Date.parse(String(req.body.scheduledFor || ''));
    if (!Number.isFinite(parsedTime) || parsedTime <= Date.now() + 15000) {
      return res.status(400).json({ error: 'Please pick a future date and time for your scheduled event.' });
    }
    scheduledFor = parsedTime;
  }

  const now = Date.now();
  const code = crypto.randomBytes(3).toString('hex').toUpperCase();
  const room = {
    id: crypto.randomUUID(),
    code,
    title,
    description,
    topic,
    status: mode,
    scheduledFor,
    openStageIfHostAway,
    reminders: mode === 'scheduled' ? [req.user.id] : [],
    hostId: req.user.id,
    hostName: req.user.name,
    hostUsername: req.user.username,
    hostAvatarColor: req.user.avatarColor,
    hostAvatarImage: req.user.avatarImage || '',
    createdAt: now,
    openedAt: mode === 'open' ? now : null,
    emptySince: mode === 'open' ? now : null
  };

  db.rooms.push(room);
  saveDb();
  if (mode === 'open') {
    getOrCreateLiveRoom(room.id);
  }
  broadcastLobbyRooms();

  logActivity(
    mode === 'scheduled' ? 'event_scheduled' : 'room_created',
    `${mode === 'scheduled' ? 'Scheduled' : 'Opened'} event "${room.title}" (#${room.code}).`,
    req.user.name
  );

  return res.status(201).json({
    room: serializeRoomSummary(room, req.user.id)
  });
});

app.post('/api/rooms/:id/remind', requireAuth, requireRulesPassed, (req, res) => {
  const room = db.rooms.find((r) => r.id === req.params.id && r.status === 'scheduled');
  if (!room) {
    return res.status(404).json({ error: 'Scheduled event not found.' });
  }
  if (!Array.isArray(room.reminders)) room.reminders = [];
  const idx = room.reminders.indexOf(req.user.id);
  let reminded;
  if (idx === -1) {
    room.reminders.push(req.user.id);
    reminded = true;
  } else {
    room.reminders.splice(idx, 1);
    reminded = false;
  }
  saveDb();
  broadcastLobbyRooms();
  return res.json({ ok: true, reminded, reminderCount: room.reminders.length });
});

app.delete('/api/rooms/:id', requireAuth, (req, res) => {
  const room = db.rooms.find((r) => r.id === req.params.id);
  if (!room) {
    return res.status(404).json({ error: 'Event not found.' });
  }
  if (!isRoomModerator(room, req.user)) {
    return res.status(403).json({ error: 'Only the host or an admin can end this event.' });
  }

  forceCloseRoom(room.id, req.user.name);
  logActivity('room_ended', `Ended event "${room.title}" (#${room.code}).`, req.user.name);

  return res.json({ ok: true });
});

// =========================================================
// Admin Panel Routes (requireAdmin)
// =========================================================
app.get('/api/admin/overview', requireAdmin, (req, res) => {
  const rooms = db.rooms
    .slice()
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((r) => serializeRoomSummary(r, req.user.id));

  const users = db.users
    .slice()
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((u) => sanitizeUser(u, true));

  let totalParticipants = 0;
  let totalRequests = 0;
  for (const r of rooms) {
    totalParticipants += r.participantCount;
    totalRequests += r.requestCount;
  }

  res.json({
    stats: {
      totalUsers: users.length,
      adminCount: users.filter((u) => u.role === 'admin').length,
      bannedCount: users.filter((u) => u.banned).length,
      activeRooms: rooms.filter((r) => r.status === 'open').length,
      scheduledRooms: rooms.filter((r) => r.status === 'scheduled').length,
      onlineConnections: allClients.size,
      inRoomsCount: totalParticipants,
      pendingRequests: totalRequests
    },
    settings: getPublicSettings(),
    users,
    rooms,
    activityLog: db.activityLog.slice(0, 40)
  });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const prevMaintenance = db.settings.maintenanceMode;
  db.settings = normalizeSettings({
    ...db.settings,
    ...req.body
  });
  saveDb();
  broadcastSiteConfig();

  if (!prevMaintenance && db.settings.maintenanceMode) {
    for (const client of Array.from(allClients)) {
      if (client.user && client.user.role !== 'admin') {
        sendWs(client, {
          type: 'force_logout',
          message: 'The site entered maintenance mode. Please check back soon!'
        });
        removeUserFromCurrentRoom(client);
        client.close(4003, 'Maintenance mode');
      }
    }
  }

  logActivity('settings_updated', `Updated site settings (${db.settings.siteName}).`, req.user.name);
  res.json({ settings: getPublicSettings() });
});

app.post('/api/admin/broadcast', requireAdmin, (req, res) => {
  const message = String(req.body.message || '').trim().slice(0, 240);
  const roomId = req.body.roomId ? String(req.body.roomId) : null;

  if (!message) {
    return res.status(400).json({ error: 'Broadcast message cannot be empty.' });
  }

  if (roomId) {
    const room = db.rooms.find((r) => r.id === roomId);
    if (!room) {
      return res.status(404).json({ error: 'Target event not found.' });
    }
    const live = getOrCreateLiveRoom(room.id);
    const entry = {
      id: crypto.randomUUID(),
      userId: req.user.id,
      name: `${req.user.name} (Admin)`,
      username: req.user.username,
      avatarColor: req.user.avatarColor,
      avatarImage: req.user.avatarImage || '',
      text: `📢 ${message}`,
      createdAt: Date.now()
    };
    live.chat.push(entry);
    if (live.chat.length > 100) live.chat.shift();

    broadcastToRoom(room.id, { type: 'chat_message', message: entry });
    broadcastToRoom(room.id, { type: 'admin_broadcast', message, fromName: req.user.name });
    logActivity('room_broadcast', `Sent announcement to "${room.title}": ${message}`, req.user.name);
    return res.json({ ok: true });
  }

  // Send live toast + persistent notification to all active users
  broadcastAllClients({
    type: 'admin_broadcast',
    message,
    fromName: req.user.name
  });
  for (const u of db.users) {
    if (!u.banned) {
      pushUserNotification(u.id, {
        type: 'announcement',
        title: `Announcement from ${req.user.name}`,
        message
      });
    }
  }
  logActivity('global_broadcast', `Broadcasted to all users: ${message}`, req.user.name);
  return res.json({ ok: true });
});

app.post('/api/admin/users', requireAdmin, (req, res) => {
  const name = String(req.body.name || '').trim();
  const username = String(req.body.username || '').trim().toLowerCase();
  const email = String(req.body.email || `${username}@gmail.com`).trim().toLowerCase();
  const password = String(req.body.password || '');
  const role = req.body.role === 'admin' ? 'admin' : 'user';

  if (name.length < 2 || name.length > 40) {
    return res.status(400).json({ error: 'Display name must be 2–40 characters.' });
  }
  if (!validateUsernameFormat(username)) {
    return res.status(400).json({ error: 'Username must be 3–24 characters (letters, numbers, underscores).' });
  }
  if (!validateGmailFormat(email)) {
    return res.status(400).json({ error: 'Email must be a valid @gmail.com address.' });
  }
  if (password.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters.' });
  }
  if (isUsernameTaken(username)) {
    return res.status(409).json({ error: 'Username already exists.' });
  }
  if (db.users.some((u) => u.email === email)) {
    return res.status(409).json({ error: 'That Gmail address is already registered.' });
  }

  const user = {
    id: crypto.randomUUID(),
    name,
    username,
    email,
    bio: '',
    role,
    banned: false,
    rulesPassed: true,
    authProvider: 'gmail',
    passwordHash: hashPassword(password),
    avatarColor: pickAvatarColor(username),
    avatarImage: '',
    createdAt: Date.now()
  };

  db.users.push(user);
  saveDb();
  logActivity('admin_user_created', `Created ${role} account @${username}.`, req.user.name);
  return res.status(201).json({ user: sanitizeUser(user) });
});

app.patch('/api/admin/users/:id', requireAdmin, (req, res) => {
  const target = db.users.find((u) => u.id === req.params.id);
  if (!target) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const isSelf = target.id === req.user.id;
  const changes = [];

  if (typeof req.body.role === 'string' && (req.body.role === 'admin' || req.body.role === 'user')) {
    if (isSelf && req.body.role !== 'admin') {
      return res.status(400).json({ error: 'You cannot remove your own admin role.' });
    }
    if (target.role !== req.body.role) {
      target.role = req.body.role;
      changes.push(`role → ${target.role}`);
    }
  }

  if (typeof req.body.banned === 'boolean') {
    if (isSelf && req.body.banned) {
      return res.status(400).json({ error: 'You cannot ban your own account.' });
    }
    if (target.banned !== req.body.banned) {
      target.banned = req.body.banned;
      changes.push(target.banned ? 'banned' : 'unbanned');
      if (target.banned) {
        revokeAllUserSessions(target.id);
        disconnectUserSockets(target.id, 'Your account has been suspended by an administrator.');
      }
    }
  }

  if (typeof req.body.newPassword === 'string' && req.body.newPassword.length > 0) {
    if (req.body.newPassword.length < 4) {
      return res.status(400).json({ error: 'New password must be at least 4 characters.' });
    }
    target.passwordHash = hashPassword(req.body.newPassword);
    changes.push('password reset');
  }

  saveDb();

  for (const client of allClients) {
    if (client.user && client.user.id === target.id) {
      client.user = sanitizeUser(target);
      sendWs(client, { type: 'user_updated', user: client.user });
    }
  }

  if (changes.length > 0) {
    logActivity('user_updated', `Updated @${target.username}: ${changes.join(', ')}.`, req.user.name);
  }

  res.json({ user: sanitizeUser(target) });
});

app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
  const idx = db.users.findIndex((u) => u.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'User not found.' });
  }
  const target = db.users[idx];
  if (target.id === req.user.id) {
    return res.status(400).json({ error: 'You cannot delete your own account.' });
  }

  revokeAllUserSessions(target.id);
  disconnectUserSockets(target.id, 'Your account was removed by an administrator.');

  const hostedRoomIds = db.rooms.filter((r) => r.hostId === target.id).map((r) => r.id);
  hostedRoomIds.forEach((rid) => forceCloseRoom(rid, req.user.name));

  delete db.notifications[target.id];
  db.users.splice(idx, 1);
  saveDb();
  logActivity('user_deleted', `Deleted user @${target.username} (${target.name}).`, req.user.name);

  res.json({ ok: true });
});

app.post('/api/admin/rooms/end-all', requireAdmin, (req, res) => {
  const count = db.rooms.length;
  const ids = db.rooms.map((r) => r.id);
  ids.forEach((rid) => forceCloseRoom(rid, req.user.name));
  logActivity('all_rooms_ended', `Ended all ${count} events.`, req.user.name);
  res.json({ ok: true, endedCount: count });
});

// Admin Backup & Restore (Google Drive + Local JSON Export/Import)
app.post('/api/admin/backup/gdrive', requireAdmin, async (req, res) => {
  try {
    const result = await backupToGoogleDrive();
    logActivity('gdrive_backup', `Backed up site data to Google Drive (${result.fileName}).`, req.user.name);
    res.json(result);
  } catch (err) {
    lastGDriveError = err.message;
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/admin/restore/gdrive', requireAdmin, async (req, res) => {
  try {
    const result = await restoreFromGoogleDrive();
    if (!result.restored) {
      return res.status(404).json({ error: result.reason });
    }
    logActivity('gdrive_restore', `Restored site data from Google Drive.`, req.user.name);
    broadcastSiteConfig();
    broadcastLobbyRooms();
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/admin/backup/download', requireAdmin, (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="speakcircle-backup.json"');
  res.send(JSON.stringify(db, null, 2));
});

app.post('/api/admin/backup/import', requireAdmin, (req, res) => {
  if (!req.body || !Array.isArray(req.body.users)) {
    return res.status(400).json({ error: 'Invalid backup file format.' });
  }
  const currentAdmin = db.users.find((u) => u.id === req.user.id);
  const currentToken = req.token;
  db = normalizeDbObject(req.body);
  // Keep current admin logged in after import
  if (currentAdmin && !db.users.some((u) => u.id === currentAdmin.id)) {
    db.users.push(currentAdmin);
  }
  if (currentToken && currentAdmin) {
    db.sessions[currentToken] = currentAdmin.id;
  }
  saveDb();
  broadcastSiteConfig();
  broadcastLobbyRooms();
  logActivity('backup_imported', 'Imported backup JSON into site database.', req.user.name);
  res.json({ ok: true, usersCount: db.users.length, roomsCount: db.rooms.length });
});

// Fallback to index.html for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// =========================================================
// HTTP + WebSocket Server
// =========================================================
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const token = url.searchParams.get('token');
  const user = getUserFromToken(token);

  if (!user || user.banned || (db.settings.maintenanceMode && user.role !== 'admin')) {
    ws.close(4001, 'Unauthorized');
    return;
  }

  ws.user = sanitizeUser(user);
  ws.currentRoomId = null;
  allClients.add(ws);

  const notes = getUserNotifications(user.id);
  sendWs(ws, {
    type: 'connected',
    user: ws.user,
    settings: getPublicSettings(),
    unreadNotifications: notes.filter((n) => !n.read).length
  });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }

    switch (msg.type) {
      case 'join_room': {
        const latestUser = db.users.find((u) => u.id === ws.user.id);
        if (!latestUser || !latestUser.rulesPassed) {
          sendWs(ws, { type: 'error', message: 'Please complete the community rules quiz first.' });
          return;
        }
        ws.user = sanitizeUser(latestUser);

        const room = db.rooms.find((r) => r.id === msg.roomId || r.code === msg.roomId);
        if (!room) {
          sendWs(ws, { type: 'error', message: 'This event no longer exists.' });
          return;
        }
        if (room.status === 'scheduled') {
          sendWs(ws, { type: 'error', message: 'This scheduled event has not started yet.' });
          return;
        }

        if (ws.currentRoomId && ws.currentRoomId !== room.id) {
          removeUserFromCurrentRoom(ws);
        }

        const live = getOrCreateLiveRoom(room.id);
        const existing = live.participants.get(ws.user.id);
        const isHost = room.hostId === ws.user.id;
        const isAdmin = ws.user.role === 'admin';
        const hostPresent = isHost || live.participants.has(room.hostId);

        if (existing && existing.ws !== ws) {
          sendWs(existing.ws, {
            type: 'notice',
            message: 'You joined this event from another tab.'
          });
          existing.ws.currentRoomId = null;
        }

        // Room now has a visitor -> clear 10-minute empty timer!
        if (room.emptySince !== null) {
          room.emptySince = null;
          saveDb();
        }

        const autoSpeaker = isAdmin || (room.openStageIfHostAway && !hostPresent);
        const defaultRole = isHost ? 'host' : (autoSpeaker ? 'speaker' : 'listener');

        const participant = {
          userId: ws.user.id,
          name: ws.user.name,
          username: ws.user.username,
          isAdmin,
          avatarColor: ws.user.avatarColor,
          avatarImage: ws.user.avatarImage || '',
          role: isHost ? 'host' : (existing ? existing.role : defaultRole),
          wantsToTalk: existing ? existing.wantsToTalk : false,
          requestedAt: existing ? existing.requestedAt : null,
          micOn: false,
          camOn: false,
          speaking: false,
          joinedAt: existing ? existing.joinedAt : Date.now(),
          ws
        };

        live.participants.set(ws.user.id, participant);
        ws.currentRoomId = room.id;

        broadcastToRoom(
          room.id,
          {
            type: 'peer_joined',
            userId: participant.userId,
            name: participant.name,
            role: participant.role
          },
          ws.user.id
        );

        broadcastRoomState(room.id);
        broadcastLobbyRooms();
        break;
      }

      case 'leave_room': {
        removeUserFromCurrentRoom(ws);
        break;
      }

      case 'request_to_talk': {
        const roomId = ws.currentRoomId;
        if (!roomId) return;
        const live = liveRooms.get(roomId);
        const room = db.rooms.find((r) => r.id === roomId);
        if (!live || !room) return;

        const me = live.participants.get(ws.user.id);
        if (!me || me.role !== 'listener') return;

        me.wantsToTalk = true;
        me.requestedAt = Date.now();

        // Notify ONLY host & moderators inside this event room (triggers the in-room bell!)
        for (const p of live.participants.values()) {
          if (p.userId === room.hostId || p.isAdmin) {
            sendWs(p.ws, {
              type: 'talk_request_received',
              userId: me.userId,
              name: me.name,
              username: me.username
            });
          }
        }

        broadcastRoomState(roomId);
        broadcastLobbyRooms();
        break;
      }

      case 'cancel_talk_request': {
        const roomId = ws.currentRoomId;
        if (!roomId) return;
        const live = liveRooms.get(roomId);
        if (!live) return;

        const me = live.participants.get(ws.user.id);
        if (!me) return;

        me.wantsToTalk = false;
        me.requestedAt = null;
        broadcastRoomState(roomId);
        broadcastLobbyRooms();
        break;
      }

      case 'accept_talk_request': {
        const roomId = ws.currentRoomId;
        if (!roomId) return;
        const room = db.rooms.find((r) => r.id === roomId);
        const live = liveRooms.get(roomId);
        if (!room || !live || !isRoomModerator(room, ws.user)) return;

        const target = live.participants.get(msg.targetUserId);
        if (!target || target.role === 'host') return;

        target.role = 'speaker';
        target.wantsToTalk = false;
        target.requestedAt = null;

        sendWs(target.ws, {
          type: 'promoted_to_speaker',
          byName: ws.user.name
        });

        broadcastRoomState(roomId);
        broadcastLobbyRooms();
        break;
      }

      case 'decline_talk_request': {
        const roomId = ws.currentRoomId;
        if (!roomId) return;
        const room = db.rooms.find((r) => r.id === roomId);
        const live = liveRooms.get(roomId);
        if (!room || !live || !isRoomModerator(room, ws.user)) return;

        const target = live.participants.get(msg.targetUserId);
        if (!target) return;

        target.wantsToTalk = false;
        target.requestedAt = null;

        sendWs(target.ws, {
          type: 'talk_request_declined',
          byName: ws.user.name
        });

        broadcastRoomState(roomId);
        broadcastLobbyRooms();
        break;
      }

      case 'revoke_speaker': {
        const roomId = ws.currentRoomId;
        if (!roomId) return;
        const room = db.rooms.find((r) => r.id === roomId);
        const live = liveRooms.get(roomId);
        if (!room || !live || !isRoomModerator(room, ws.user)) return;

        const target = live.participants.get(msg.targetUserId);
        if (!target || target.role !== 'speaker') return;

        target.role = 'listener';
        target.micOn = false;
        target.camOn = false;
        target.speaking = false;
        target.wantsToTalk = false;
        target.requestedAt = null;

        sendWs(target.ws, {
          type: 'moved_to_audience',
          byName: ws.user.name
        });

        broadcastRoomState(roomId);
        broadcastLobbyRooms();
        break;
      }

      case 'mute_speaker': {
        const roomId = ws.currentRoomId;
        if (!roomId) return;
        const room = db.rooms.find((r) => r.id === roomId);
        const live = liveRooms.get(roomId);
        if (!room || !live || !isRoomModerator(room, ws.user)) return;

        const target = live.participants.get(msg.targetUserId);
        if (!target || (target.role !== 'speaker' && target.role !== 'host')) return;

        target.micOn = false;
        target.speaking = false;

        sendWs(target.ws, {
          type: 'force_muted',
          byName: ws.user.name
        });

        broadcastRoomState(roomId);
        break;
      }

      case 'step_down': {
        const roomId = ws.currentRoomId;
        if (!roomId) return;
        const live = liveRooms.get(roomId);
        if (!live) return;

        const me = live.participants.get(ws.user.id);
        if (!me || me.role !== 'speaker') return;

        me.role = 'listener';
        me.micOn = false;
        me.camOn = false;
        me.speaking = false;
        broadcastRoomState(roomId);
        broadcastLobbyRooms();
        break;
      }

      case 'media_state': {
        const roomId = ws.currentRoomId;
        if (!roomId) return;
        const live = liveRooms.get(roomId);
        if (!live) return;

        const me = live.participants.get(ws.user.id);
        if (!me) return;

        const canSpeak = me.role === 'host' || me.role === 'speaker';
        if (!canSpeak) {
          me.micOn = false;
          me.camOn = false;
          me.speaking = false;
        } else {
          if (typeof msg.micOn === 'boolean') me.micOn = msg.micOn;
          if (typeof msg.camOn === 'boolean') me.camOn = msg.camOn;
          if (typeof msg.speaking === 'boolean') me.speaking = msg.speaking && me.micOn;
        }

        broadcastToRoom(roomId, {
          type: 'participant_media_updated',
          userId: me.userId,
          micOn: me.micOn,
          camOn: me.camOn,
          speaking: me.speaking
        });
        break;
      }

      case 'webrtc_signal': {
        const roomId = ws.currentRoomId;
        if (!roomId) return;
        const live = liveRooms.get(roomId);
        if (!live) return;

        const target = live.participants.get(msg.targetUserId);
        if (!target) return;

        sendWs(target.ws, {
          type: 'webrtc_signal',
          fromUserId: ws.user.id,
          data: msg.data
        });
        break;
      }

      case 'chat_message': {
        const roomId = ws.currentRoomId;
        if (!roomId) return;
        const live = liveRooms.get(roomId);
        if (!live) return;

        const text = String(msg.text || '').trim().slice(0, 500);
        if (!text) return;

        const entry = {
          id: crypto.randomUUID(),
          userId: ws.user.id,
          name: ws.user.name,
          username: ws.user.username,
          avatarColor: ws.user.avatarColor,
          avatarImage: ws.user.avatarImage || '',
          text,
          createdAt: Date.now()
        };

        live.chat.push(entry);
        if (live.chat.length > 100) {
          live.chat.shift();
        }

        broadcastToRoom(roomId, {
          type: 'chat_message',
          message: entry
        });
        break;
      }

      case 'reaction': {
        const roomId = ws.currentRoomId;
        if (!roomId) return;
        const allowed = ['👋', '👏', '❤️', '🔥', '🎉', '😂'];
        if (!allowed.includes(msg.emoji)) return;

        broadcastToRoom(roomId, {
          type: 'reaction',
          userId: ws.user.id,
          name: ws.user.name,
          emoji: msg.emoji
        });
        break;
      }

      default:
        break;
    }
  });

  ws.on('close', () => {
    allClients.delete(ws);
    removeUserFromCurrentRoom(ws);
  });
});

// Boot Server
(async () => {
  await initPersistence();
  bootstrapEnvAdmin();
  server.listen(PORT, () => {
    console.log(`${db.settings.siteName} server running at http://localhost:${PORT}`);
  });
})();
