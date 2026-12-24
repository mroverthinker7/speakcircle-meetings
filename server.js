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

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'uz', label: 'Oʻzbekcha (Uzbek)' },
  { code: 'ru', label: 'Русский (Russian)' },
  { code: 'zh', label: '中文 (Chinese)' },
  { code: 'tr', label: 'Türkçe (Turkish)' },
  { code: 'es', label: 'Español (Spanish)' },
  { code: 'fr', label: 'Français (French)' },
  { code: 'de', label: 'Deutsch (German)' },
  { code: 'ar', label: 'العربية (Arabic)' }
];

const VALID_LANG_CODES = new Set(LANGUAGES.map((l) => l.code));

const AVATAR_COLORS = [
  '#4F46E5', '#0EA5E9', '#10B981', '#F59E0B',
  '#EC4899', '#8B5CF6', '#14B8A6', '#F97316'
];

const DEFAULT_RULES = [
  'Treat every member with dignity, empathy, and respect—harassment, hate speech, personal attacks, or demeaning language are never acceptable.',
  'Debate ideas, not people: listen actively, welcome different perspectives, and disagree constructively with curiosity rather than hostility.',
  'Respect speaking etiquette in community meetings: press "Request to Talk", wait for the leader\'s approval, and avoid interrupting others.',
  'Honor your language section: communicate clearly in the language you selected so every member of your circle feels included.',
  'Share honestly and helpfully: never post spam, misleading links, malicious files, or take credit for another community\'s work.',
  'Protect everyone\'s privacy: never record meetings, screenshot private conversations, or share another member\'s personal details without clear consent.',
  'Participate in good faith when requesting to join a community or collaborating across communities—respect leaders\' decisions and shared goals.'
];

const DEFAULT_RULES_QUIZ = [
  {
    id: 'q1',
    question: 'When you strongly disagree with someone\'s opinion in a community discussion, what is the right approach?',
    options: [
      'Attack their character until they stop talking',
      'Focus on the idea respectfully, listen actively, and respond constructively',
      'Leave angry messages in the community chat'
    ],
    correctIndex: 1
  },
  {
    id: 'q2',
    question: 'How should you ask to speak during a live community voice meeting?',
    options: [
      'Interrupt whoever is currently talking',
      'Press "Request to Talk" and wait for the leader to accept you onto the stage',
      'Spam reactions and files in the chat until noticed'
    ],
    correctIndex: 1
  },
  {
    id: 'q3',
    question: 'Is it acceptable to record a meeting or share another member\'s personal details without permission?',
    options: [
      'No—everyone\'s privacy and consent must always be respected',
      'Yes, as long as you share it only with friends',
      'Yes, if the meeting is about an interesting topic'
    ],
    correctIndex: 0
  },
  {
    id: 'q4',
    question: 'What kind of files and messages are allowed in community chats?',
    options: [
      'Any promotional spam links or unverified executables',
      'Helpful, safe, relevant messages, pictures, and files shared honestly',
      'Copying another community\'s project and claiming it as your own'
    ],
    correctIndex: 1
  },
  {
    id: 'q5',
    question: 'How does joining a community work on Gather & Build?',
    options: [
      'You demand immediate leader access without introducing yourself',
      'You request to join, have a respectful conversation with the community leader, and respect their decision',
      'You bypass the language section to enter communities in other languages'
    ],
    correctIndex: 1
  }
];

const DEFAULT_SETTINGS = {
  siteName: 'Gather & Build',
  tagline: 'Build focused communities, share ideas, and grow together in your language.',
  announcement: '',
  allowRegistrations: true,
  allowUserRooms: true,
  maintenanceMode: false,
  emptyRoomTimeoutMinutes: 10,
  topics: ['IT & Tech', 'Business', 'Study & Science', 'Books & Ideas', 'Creative & Art', 'Languages', 'General'],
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

function createMailTransport() {
  const user = String(process.env.SMTP_USER || '').trim();
  const pass = String(process.env.SMTP_PASS || '').trim();
  if (!user || !pass) return null;

  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      connectionTimeout: 10000,
      socketTimeout: 12000,
      auth: { user, pass }
    });
  }

  return nodemailer.createTransport({
    service: 'gmail',
    connectionTimeout: 10000,
    socketTimeout: 12000,
    auth: { user, pass }
  });
}

const mailTransport = createMailTransport();
const ENV_GMAIL_BRIDGE_URL = String(process.env.GMAIL_BRIDGE_URL || '').trim();
const ENV_BREVO_API_KEY = String(process.env.BREVO_API_KEY || '').trim();
const ENV_BREVO_SENDER_EMAIL = String(process.env.BREVO_SENDER_EMAIL || process.env.SMTP_USER || process.env.ADMIN_EMAIL || 'jasurbekeshmominov67@gmail.com').trim();
const ENV_RESEND_API_KEY = String(process.env.RESEND_API_KEY || '').trim();
const RESEND_FROM = String(process.env.RESEND_FROM || 'Gather & Build <onboarding@resend.dev>').trim();

function getEffectiveGmailBridgeUrl() {
  const fromDb = db && db.emailSecrets && typeof db.emailSecrets.gmailBridgeUrl === 'string'
    ? db.emailSecrets.gmailBridgeUrl.trim()
    : '';
  return fromDb || ENV_GMAIL_BRIDGE_URL;
}

function getEffectiveBrevoKey() {
  const fromDb = db && db.emailSecrets && typeof db.emailSecrets.brevoApiKey === 'string'
    ? db.emailSecrets.brevoApiKey.trim()
    : '';
  return fromDb || ENV_BREVO_API_KEY;
}

function getEffectiveBrevoSender() {
  const fromDb = db && db.emailSecrets && typeof db.emailSecrets.brevoSenderEmail === 'string'
    ? db.emailSecrets.brevoSenderEmail.trim()
    : '';
  return fromDb || ENV_BREVO_SENDER_EMAIL;
}

function getEffectiveResendKey() {
  const fromDb = db && db.emailSecrets && typeof db.emailSecrets.resendApiKey === 'string'
    ? db.emailSecrets.resendApiKey.trim()
    : '';
  return fromDb || ENV_RESEND_API_KEY;
}

function getEmailProvider() {
  if (getEffectiveGmailBridgeUrl()) return 'gmail-bridge';
  if (getEffectiveBrevoKey()) return 'brevo';
  if (getEffectiveResendKey()) return 'resend';
  if (mailTransport) return 'smtp';
  return 'none';
}

function isRealEmailConfigured() {
  return getEmailProvider() !== 'none';
}

// Optional Google Drive Backup (uses your 4 TB Google One / Drive storage via Drive API v3)
const GDRIVE_CONFIG = {
  clientId: String(process.env.GDRIVE_CLIENT_ID || '').trim(),
  clientSecret: String(process.env.GDRIVE_CLIENT_SECRET || '').trim(),
  refreshToken: String(process.env.GDRIVE_REFRESH_TOKEN || '').trim(),
  folderId: String(process.env.GDRIVE_FOLDER_ID || '').trim(),
  fileName: String(process.env.GDRIVE_BACKUP_FILE || 'gather-and-build-backup.json').trim()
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
    const boundary = 'gather_and_build_gdrive_boundary_' + crypto.randomBytes(8).toString('hex');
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
  return { restored: true, usersCount: db.users.length, communitiesCount: db.communities.length };
}

function scheduleGoogleDriveAutoBackup() {
  if (!isGoogleDriveConfigured() || gdriveSyncTimer) return;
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
      const question = String((q && q.question) || '').trim().slice(0, 240);
      const options = Array.isArray(q && q.options)
        ? q.options.map((o) => String(o || '').trim().slice(0, 160)).filter(Boolean)
        : [];
      const correctIndex = Number.isInteger(Number(q && q.correctIndex))
        ? Math.max(0, Math.min(options.length - 1, Number(q.correctIndex)))
        : 0;
      if (!question || options.length < 2) return null;
      return { id: String((q && q.id) || `q${idx + 1}`), question, options, correctIndex };
    })
    .filter(Boolean);

  return cleaned.length > 0
    ? cleaned
    : DEFAULT_RULES_QUIZ.map((q) => ({ ...q, options: q.options.slice() }));
}

function normalizeSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const topics = Array.isArray(s.topics) && s.topics.length > 0
    ? s.topics.map((t) => String(t).trim().slice(0, 28)).filter(Boolean)
    : DEFAULT_SETTINGS.topics.slice();

  const rules = Array.isArray(s.rules) && s.rules.length > 0
    ? s.rules.map((r) => String(r).trim().slice(0, 360)).filter(Boolean)
    : DEFAULT_RULES.slice();

  return {
    siteName: String(s.siteName || DEFAULT_SETTINGS.siteName).trim().slice(0, 40) || DEFAULT_SETTINGS.siteName,
    tagline: String(s.tagline || DEFAULT_SETTINGS.tagline).trim().slice(0, 140) || DEFAULT_SETTINGS.tagline,
    announcement: String(s.announcement || '').trim().slice(0, 240),
    allowRegistrations: typeof s.allowRegistrations === 'boolean' ? s.allowRegistrations : true,
    allowUserRooms: typeof s.allowUserRooms === 'boolean' ? s.allowUserRooms : true,
    maintenanceMode: typeof s.maintenanceMode === 'boolean' ? s.maintenanceMode : false,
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
    communities: [],
    communityMessages: {},
    joinRequests: [],
    posts: [],
    leaderChats: [],
    notifications: {},
    settings: normalizeSettings(DEFAULT_SETTINGS),
    emailSecrets: { gmailBridgeUrl: '', brevoApiKey: '', brevoSenderEmail: '', resendApiKey: '' },
    activityLog: []
  };
}

function normalizeDbObject(parsed) {
  if (!parsed || typeof parsed !== 'object') return createEmptyDb();
  const users = Array.isArray(parsed.users)
    ? parsed.users.map((u) => ({
        ...u,
        email: String(u.email || '').trim().toLowerCase(),
        language: VALID_LANG_CODES.has(u.language) ? u.language : 'en',
        bio: String(u.bio || '').trim().slice(0, 280),
        avatarImage: typeof u.avatarImage === 'string' ? u.avatarImage : '',
        role: u.role === 'admin' ? 'admin' : 'user',
        banned: Boolean(u.banned),
        rulesPassed: typeof u.rulesPassed === 'boolean' ? u.rulesPassed : true
      }))
    : [];

  const communities = Array.isArray(parsed.communities)
    ? parsed.communities.map((c) => ({
        ...c,
        language: VALID_LANG_CODES.has(c.language) ? c.language : 'en',
        memberIds: Array.isArray(c.memberIds) ? Array.from(new Set([c.leaderId, ...c.memberIds])) : [c.leaderId],
        streakDays: Number.isFinite(Number(c.streakDays)) ? Number(c.streakDays) : 0,
        lastMeetingDate: c.lastMeetingDate || null,
        goals: Array.isArray(c.goals) ? c.goals : [],
        voiceStatus: c.voiceStatus === 'open' || c.voiceStatus === 'scheduled' ? c.voiceStatus : 'idle',
        voiceScheduledFor: c.voiceScheduledFor ? Number(c.voiceScheduledFor) : null,
        voiceOpenedAt: c.voiceOpenedAt ? Number(c.voiceOpenedAt) : null,
        voiceEmptySince: c.voiceStatus === 'open' ? (c.voiceEmptySince || Date.now()) : null,
        openStageIfHostAway: Boolean(c.openStageIfHostAway),
        reminders: Array.isArray(c.reminders) ? c.reminders : []
      }))
    : [];

  return {
    users,
    sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
    communities,
    communityMessages: parsed.communityMessages && typeof parsed.communityMessages === 'object' ? parsed.communityMessages : {},
    joinRequests: Array.isArray(parsed.joinRequests) ? parsed.joinRequests : [],
    posts: Array.isArray(parsed.posts) ? parsed.posts : [],
    leaderChats: Array.isArray(parsed.leaderChats) ? parsed.leaderChats : [],
    notifications: parsed.notifications && typeof parsed.notifications === 'object' ? parsed.notifications : {},
    settings: normalizeSettings(parsed.settings),
    emailSecrets: {
      gmailBridgeUrl: parsed.emailSecrets && typeof parsed.emailSecrets.gmailBridgeUrl === 'string' ? parsed.emailSecrets.gmailBridgeUrl.trim() : '',
      brevoApiKey: parsed.emailSecrets && typeof parsed.emailSecrets.brevoApiKey === 'string' ? parsed.emailSecrets.brevoApiKey.trim() : '',
      brevoSenderEmail: parsed.emailSecrets && typeof parsed.emailSecrets.brevoSenderEmail === 'string' ? parsed.emailSecrets.brevoSenderEmail.trim() : '',
      resendApiKey: parsed.emailSecrets && typeof parsed.emailSecrets.resendApiKey === 'string' ? parsed.emailSecrets.resendApiKey.trim() : ''
    },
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

  if (isGoogleDriveConfigured() && db.users.length === 0) {
    try {
      const result = await restoreFromGoogleDrive();
      if (result.restored) {
        console.log(`Restored ${result.usersCount} user(s) and ${result.communitiesCount} community(ies) from Google Drive.`);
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

function getLanguageLabel(code) {
  const found = LANGUAGES.find((l) => l.code === code);
  return found ? found.label : 'English';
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
    return { ok: false, error: 'Image must be a JPG, PNG, or WebP photo.' };
  }
  if (img.length > 600000) {
    return { ok: false, error: 'Image is too large. Please choose a smaller photo.' };
  }
  return { ok: true, value: img };
}

function validateAttachment(att) {
  if (!att) return { ok: true, value: null };
  if (typeof att !== 'object') return { ok: false, error: 'Invalid attachment.' };
  const name = String(att.name || 'file').trim().slice(0, 120);
  const mimeType = String(att.mimeType || 'application/octet-stream').trim().slice(0, 80);
  const dataUrl = String(att.dataUrl || '');
  const size = Number(att.size) || 0;

  if (!dataUrl.startsWith('data:') || !dataUrl.includes(';base64,')) {
    return { ok: false, error: 'Invalid file encoding.' };
  }
  // Reject executable/script files for safety
  if (/\.(exe|bat|cmd|msi|ps1|sh|vbs|js|scr)$/i.test(name)) {
    return { ok: false, error: 'Executable script files are not permitted for safety.' };
  }
  if (dataUrl.length > 2600000) {
    return { ok: false, error: 'File is too large (maximum ~1.8 MB per attachment).' };
  }
  const isImage = /^data:image\/(jpeg|jpg|png|webp|gif);base64,/.test(dataUrl);
  return {
    ok: true,
    value: { name, mimeType, size, dataUrl, isImage }
  };
}

function isUsernameTaken(username, excludeUserId = null) {
  const normalized = String(username || '').trim().toLowerCase();
  return db.users.some((u) => u.username === normalized && u.id !== excludeUserId);
}

function getLedCommunities(userId) {
  return db.communities.filter((c) => c.leaderId === userId);
}

function getUserCommunity(userId) {
  return db.communities.find((c) => c.leaderId === userId || (Array.isArray(c.memberIds) && c.memberIds.includes(userId))) || null;
}

function isAnyCommunityLeader(userId) {
  return db.communities.some((c) => c.leaderId === userId);
}

function sanitizeUser(user, includePrivate = true) {
  const ledCount = getLedCommunities(user.id).length;
  const myComm = getUserCommunity(user.id);
  const base = {
    id: user.id,
    name: user.name,
    username: user.username,
    language: user.language || 'en',
    languageLabel: getLanguageLabel(user.language || 'en'),
    bio: user.bio || '',
    role: user.role === 'admin' ? 'admin' : 'user',
    isLeader: ledCount > 0,
    ledCommunityCount: ledCount,
    currentCommunityId: myComm ? myComm.id : null,
    currentCommunityName: myComm ? myComm.name : null,
    banned: Boolean(user.banned),
    rulesPassed: Boolean(user.rulesPassed),
    avatarColor: user.avatarColor,
    avatarImage: user.avatarImage || '',
    createdAt: user.createdAt
  };
  if (includePrivate) {
    base.email = user.email || '';
    base.lastSeenAt = user.lastSeenAt || user.createdAt;
    base.isOnline = Array.from(allClients).some((c) => c.user && c.user.id === user.id);
  }
  return base;
}

const OWNER_ADMIN_EMAIL = String(process.env.ADMIN_EMAIL || 'jasurbekeshmominov67@gmail.com').trim().toLowerCase();

function bootstrapEnvAdmin() {
  const envUsername = String(process.env.ADMIN_USERNAME || '').trim().toLowerCase();
  const envPassword = String(process.env.ADMIN_PASSWORD || '');
  const envName = String(process.env.ADMIN_NAME || 'Site Admin').trim();
  const envEmail = OWNER_ADMIN_EMAIL;
  const envLang = VALID_LANG_CODES.has(process.env.ADMIN_LANGUAGE) ? process.env.ADMIN_LANGUAGE : 'en';

  // Ensure owner email always has admin role if already registered
  const ownerAccount = db.users.find((u) => u.email === envEmail);
  if (ownerAccount) {
    let changed = false;
    if (ownerAccount.role !== 'admin') { ownerAccount.role = 'admin'; changed = true; }
    if (ownerAccount.banned) { ownerAccount.banned = false; changed = true; }
    if (changed) saveDb();
  }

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
      language: envLang,
      bio: 'Site Administrator',
      role: 'admin',
      banned: false,
      rulesPassed: true,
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

const pendingGmailCodes = new Map();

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
  if (!user) return res.status(401).json({ error: 'Please log in to continue.' });
  if (user.banned) return res.status(403).json({ error: 'Your account has been suspended by an administrator.' });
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
      error: 'Please read the website rules and pass the 5-question quiz first.',
      requiresRules: true
    });
  }
  next();
}

function requireAdmin(req, res, next) {
  const token = extractToken(req);
  const user = getUserFromToken(token);
  if (!user) return res.status(401).json({ error: 'Please log in to continue.' });
  if (user.banned || user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  req.user = user;
  req.token = token;
  next();
}

// =========================================================
// Notifications Helper
// =========================================================
function getUserNotifications(userId) {
  if (!Array.isArray(db.notifications[userId])) {
    db.notifications[userId] = [];
  }
  return db.notifications[userId];
}

function pushUserNotification(userId, { type = 'info', title, message, communityId = null, collabId = null }) {
  const list = getUserNotifications(userId);
  const item = {
    id: crypto.randomUUID(),
    type,
    title: String(title || 'Notification'),
    message: String(message || ''),
    communityId,
    collabId,
    read: false,
    createdAt: Date.now()
  };
  list.unshift(item);
  if (list.length > 50) list.length = 50;
  saveDb();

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
// Live Voice Rooms & WebSockets (scoped per Community & Language)
// =========================================================
const liveRooms = new Map(); // communityId -> { participants: Map<userId, state> }
const allClients = new Set();

function getOrCreateLiveRoom(communityId) {
  if (!liveRooms.has(communityId)) {
    liveRooms.set(communityId, { participants: new Map() });
  }
  return liveRooms.get(communityId);
}

function getCommunityMessages(communityId) {
  if (!Array.isArray(db.communityMessages[communityId])) {
    db.communityMessages[communityId] = [];
  }
  return db.communityMessages[communityId];
}

function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayDateString() {
  const d = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

function recordCommunityMeetingStreak(comm) {
  const today = getTodayDateString();
  if (comm.lastMeetingDate === today) return false;
  const yesterday = getYesterdayDateString();
  if (comm.lastMeetingDate === yesterday) {
    comm.streakDays = (comm.streakDays || 0) + 1;
  } else {
    comm.streakDays = 1;
  }
  comm.lastMeetingDate = today;
  saveDb();
  return true;
}

function getLeaderInfo(comm) {
  const leader = db.users.find((u) => u.id === comm.leaderId);
  return {
    leaderName: leader ? leader.name : comm.leaderName,
    leaderUsername: leader ? leader.username : (comm.leaderUsername || ''),
    leaderAvatarColor: leader ? leader.avatarColor : comm.leaderAvatarColor,
    leaderAvatarImage: leader ? (leader.avatarImage || '') : (comm.leaderAvatarImage || '')
  };
}

function serializeCommunitySummary(comm, viewerUser = null) {
  const live = liveRooms.get(comm.id);
  const participants = live ? Array.from(live.participants.values()) : [];
  const speakerCount = participants.filter((p) => p.role === 'host' || p.role === 'speaker').length;
  const requestCount = participants.filter((p) => p.role === 'listener' && p.wantsToTalk).length;
  const leaderInfo = getLeaderInfo(comm);
  const uid = viewerUser ? viewerUser.id : null;
  const isMember = uid ? (comm.memberIds.includes(uid) || comm.leaderId === uid) : false;
  const isLeader = uid ? comm.leaderId === uid : false;
  const canModerate = Boolean(isLeader || (viewerUser && viewerUser.role === 'admin'));
  const myPendingRequest = uid
    ? db.joinRequests.find((jr) => jr.communityId === comm.id && jr.applicantId === uid && jr.status === 'pending')
    : null;
  const pendingJoinCount = db.joinRequests.filter((jr) => jr.communityId === comm.id && jr.status === 'pending').length;

  return {
    id: comm.id,
    code: comm.code,
    name: comm.name,
    purpose: comm.purpose || '',
    description: comm.description || '',
    topic: comm.topic,
    language: comm.language,
    languageLabel: getLanguageLabel(comm.language),
    leaderId: comm.leaderId,
    ...leaderInfo,
    memberCount: comm.memberIds.length,
    streakDays: comm.streakDays || 0,
    lastMeetingDate: comm.lastMeetingDate,
    goals: comm.goals || [],
    voiceStatus: comm.voiceStatus || 'idle',
    voiceScheduledFor: comm.voiceScheduledFor || null,
    voiceOpenedAt: comm.voiceOpenedAt || null,
    openStageIfHostAway: Boolean(comm.openStageIfHostAway),
    reminderCount: (comm.reminders || []).length,
    isReminded: uid ? (comm.reminders || []).includes(uid) : false,
    participantCount: participants.length,
    speakerCount,
    speakRequestCount: requestCount,
    isMember,
    isLeader,
    canModerate,
    myPendingRequestId: myPendingRequest ? myPendingRequest.id : null,
    pendingJoinCount: canModerate ? pendingJoinCount : 0,
    createdAt: comm.createdAt,
    participantsPreview: participants.slice(0, 5).map((p) => ({
      userId: p.userId,
      name: p.name,
      username: p.username,
      avatarColor: p.avatarColor,
      avatarImage: p.avatarImage || ''
    }))
  };
}

function serializeCommunityDetail(comm, viewerUser) {
  const summary = serializeCommunitySummary(comm, viewerUser);
  const members = comm.memberIds
    .map((mid) => db.users.find((u) => u.id === mid && !u.banned))
    .filter(Boolean)
    .map((u) => ({
      id: u.id,
      name: u.name,
      username: u.username,
      avatarColor: u.avatarColor,
      avatarImage: u.avatarImage || '',
      isLeader: u.id === comm.leaderId,
      role: u.role
    }));

  const isMod = viewerUser && (comm.leaderId === viewerUser.id || viewerUser.role === 'admin');
  const joinRequests = isMod
    ? db.joinRequests.filter((jr) => jr.communityId === comm.id && jr.status === 'pending')
    : db.joinRequests.filter((jr) => jr.communityId === comm.id && jr.applicantId === viewerUser.id && jr.status === 'pending');

  const messages = summary.isMember || isMod ? getCommunityMessages(comm.id) : [];

  return {
    community: summary,
    members,
    joinRequests,
    messages
  };
}

function serializeVoiceRoomDetail(comm) {
  const live = getOrCreateLiveRoom(comm.id);
  const hostPresent = live.participants.has(comm.leaderId);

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
    community: serializeCommunitySummary(comm),
    hostPresent,
    participants,
    speakRequests,
    chat: getCommunityMessages(comm.id)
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

function broadcastLanguageCommunities(language) {
  for (const client of allClients) {
    if (!client.user) continue;
    if (client.user.language === language || client.user.role === 'admin') {
      const list = db.communities
        .filter((c) => c.language === client.user.language)
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((c) => serializeCommunitySummary(c, client.user));
      sendWs(client, { type: 'communities_updated', communities: list });
    }
  }
}

function broadcastCommunityEvent(communityId, payload, excludeUserId = null) {
  const comm = db.communities.find((c) => c.id === communityId);
  if (!comm) return;
  for (const client of allClients) {
    if (!client.user) continue;
    if (excludeUserId && client.user.id === excludeUserId) continue;
    const allowed = comm.memberIds.includes(client.user.id) || comm.leaderId === client.user.id || client.user.role === 'admin';
    if (allowed) {
      sendWs(client, payload);
    }
  }
}

function broadcastToVoiceRoom(communityId, payload, excludeUserId = null) {
  const live = liveRooms.get(communityId);
  if (!live) return;
  for (const [uid, participant] of live.participants.entries()) {
    if (excludeUserId && uid === excludeUserId) continue;
    sendWs(participant.ws, payload);
  }
}

function broadcastVoiceRoomState(communityId) {
  const comm = db.communities.find((c) => c.id === communityId);
  if (!comm) return;
  const detail = serializeVoiceRoomDetail(comm);
  broadcastToVoiceRoom(communityId, {
    type: 'room_state',
    ...detail
  });
}

function getPublicSettings() {
  return {
    ...db.settings,
    languages: LANGUAGES,
    smtpConfigured: isRealEmailConfigured(),
    storageMode: pgPool ? 'postgres' : (isGoogleDriveConfigured() ? 'google-drive-backup' : 'local-json'),
    googleDriveConfigured: isGoogleDriveConfigured(),
    lastGDriveBackupAt,
    lastGDriveError
  };
}

function broadcastSiteConfig() {
  broadcastAllClients({
    type: 'site_config_updated',
    settings: getPublicSettings()
  });
}

function removeUserFromCurrentVoiceRoom(ws) {
  const commId = ws.currentRoomId;
  if (!commId) return;
  ws.currentRoomId = null;

  const live = liveRooms.get(commId);
  if (!live) return;

  const existing = live.participants.get(ws.user.id);
  if (existing && existing.ws === ws) {
    live.participants.delete(ws.user.id);
    const comm = db.communities.find((c) => c.id === commId);
    if (comm && live.participants.size === 0 && comm.voiceStatus === 'open') {
      comm.voiceEmptySince = Date.now();
      saveDb();
    }
    broadcastToVoiceRoom(commId, {
      type: 'peer_left',
      userId: ws.user.id,
      name: ws.user.name
    });
    broadcastVoiceRoomState(commId);
    if (comm) broadcastLanguageCommunities(comm.language);
  }
}

function closeCommunityVoiceRoom(comm, actorName = 'Leader', reason = null) {
  broadcastToVoiceRoom(comm.id, {
    type: 'room_ended',
    communityId: comm.id,
    title: comm.name,
    byName: actorName,
    reason
  });
  const live = liveRooms.get(comm.id);
  if (live) {
    for (const p of live.participants.values()) {
      if (p.ws) p.ws.currentRoomId = null;
    }
    liveRooms.delete(comm.id);
  }
  comm.voiceStatus = 'idle';
  comm.voiceScheduledFor = null;
  comm.voiceOpenedAt = null;
  comm.voiceEmptySince = null;
  saveDb();
  broadcastLanguageCommunities(comm.language);
}

function deleteCommunityById(commId, actorName = 'Leader') {
  const idx = db.communities.findIndex((c) => c.id === commId);
  if (idx === -1) return null;
  const comm = db.communities[idx];
  closeCommunityVoiceRoom(comm, actorName, `Community "${comm.name}" was closed by ${actorName}.`);
  delete db.communityMessages[comm.id];
  db.joinRequests = db.joinRequests.filter((jr) => jr.communityId !== comm.id);
  db.posts = db.posts.filter((p) => p.communityId !== comm.id);
  db.communities.splice(idx, 1);
  saveDb();
  broadcastLanguageCommunities(comm.language);
  return comm;
}

function isCommunityModerator(comm, user) {
  return Boolean(comm && user && (comm.leaderId === user.id || user.role === 'admin'));
}

function canUserAccessLanguage(user, language) {
  return Boolean(user && (user.language === language || user.role === 'admin'));
}

function revokeAllUserSessions(userId) {
  for (const [token, uid] of Object.entries(db.sessions)) {
    if (uid === userId) delete db.sessions[token];
  }
}

function disconnectUserSockets(userId, reasonMessage = 'Your session was ended by an administrator.') {
  for (const client of Array.from(allClients)) {
    if (client.user && client.user.id === userId) {
      sendWs(client, { type: 'force_logout', message: reasonMessage });
      removeUserFromCurrentVoiceRoom(client);
      client.close(4003, 'Session terminated');
    }
  }
}

// =========================================================
// Background Scheduler: Auto-Open Scheduled Community Meetings & 10-Min Auto-Close
// =========================================================
function runLifecycleTick() {
  const now = Date.now();
  const timeoutMs = (db.settings.emptyRoomTimeoutMinutes || 10) * 60 * 1000;
  const touchedLanguages = new Set();

  for (const comm of db.communities) {
    // 1. Auto-open scheduled meeting even if leader hasn't joined yet
    if (comm.voiceStatus === 'scheduled' && comm.voiceScheduledFor && comm.voiceScheduledFor <= now) {
      comm.voiceStatus = 'open';
      comm.voiceOpenedAt = now;
      comm.voiceEmptySince = now;
      getOrCreateLiveRoom(comm.id);
      touchedLanguages.add(comm.language);

      logActivity('meeting_auto_opened', `Scheduled meeting for "${comm.name}" opened automatically.`, 'Scheduler');

      const recipients = new Set([comm.leaderId, ...comm.memberIds, ...(comm.reminders || [])]);
      for (const uid of recipients) {
        if (!db.users.some((u) => u.id === uid)) continue;
        pushUserNotification(uid, {
          type: 'event_started',
          title: 'Community Meeting Started!',
          message: `The scheduled meeting for "${comm.name}" is now live.`,
          communityId: comm.id
        });
      }
    }

    // 2. Auto-close empty open voice meeting after 10 continuous minutes
    if (comm.voiceStatus === 'open') {
      const live = liveRooms.get(comm.id);
      const count = live ? live.participants.size : 0;
      if (count > 0) {
        if (comm.voiceEmptySince !== null) {
          comm.voiceEmptySince = null;
          touchedLanguages.add(comm.language);
        }
      } else {
        if (!comm.voiceEmptySince) {
          comm.voiceEmptySince = now;
          touchedLanguages.add(comm.language);
        } else if (now - comm.voiceEmptySince >= timeoutMs) {
          const mins = db.settings.emptyRoomTimeoutMinutes || 10;
          closeCommunityVoiceRoom(comm, 'System', `Meeting auto-closed after ${mins} minutes with no visitors.`);
          logActivity('meeting_auto_closed', `Meeting for "${comm.name}" auto-closed after ${mins} min empty.`, 'Scheduler');
          if (db.users.some((u) => u.id === comm.leaderId)) {
            pushUserNotification(comm.leaderId, {
              type: 'event_auto_closed',
              title: 'Community Meeting Auto-Closed',
              message: `Your community "${comm.name}" voice room closed automatically because no one visited for ${mins} minutes.`,
              communityId: comm.id
            });
          }
          touchedLanguages.add(comm.language);
        }
      }
    }
  }

  if (touchedLanguages.size > 0) {
    saveDb();
    for (const lang of touchedLanguages) {
      broadcastLanguageCommunities(lang);
    }
  }

  for (const [email, entry] of pendingGmailCodes.entries()) {
    if (entry.expiresAt <= now) pendingGmailCodes.delete(email);
  }
}

setInterval(runLifecycleTick, 10000);

// =========================================================
// Email Sender (Real Gmail SMTP or Resend API)
// =========================================================
async function sendVerificationEmail(toEmail, name, code) {
  const subject = `Your ${db.settings.siteName} Verification Code: ${code}`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;">
      <h2 style="color:#4F46E5;margin-top:0;">${db.settings.siteName}</h2>
      <p>Hi <strong>${name}</strong>,</p>
      <p>Enter this 5-digit verification code to verify your Gmail address and join ${db.settings.siteName}:</p>
      <div style="font-size:32px;font-weight:800;letter-spacing:8px;text-align:center;padding:16px;background:#f5f7ff;border-radius:12px;color:#0f172a;margin:20px 0;">
        ${code}
      </div>
      <p style="color:#64748b;font-size:13px;">This code expires in 10 minutes. If you didn't request this, you can safely ignore this email.</p>
    </div>
  `;

  // 1. Google Apps Script HTTPS Gmail Bridge (port 443 — $0, no domain, no phone SMS, sends to ANY Gmail!)
  const gmailBridgeUrl = getEffectiveGmailBridgeUrl();
  if (gmailBridgeUrl) {
    const resp = await fetch(gmailBridgeUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        to: toEmail,
        name,
        code,
        subject,
        html
      })
    });
    const txt = await resp.text();
    let parsedResp = null;
    try { parsedResp = JSON.parse(txt); } catch {}
    if (!resp.ok || (parsedResp && parsedResp.ok === false)) {
      throw new Error(`Gmail Bridge error (${resp.status}): ${(parsedResp && parsedResp.error) || txt.slice(0, 160)}`);
    }
    return 'email';
  }

  // 2. Brevo HTTPS Email API (port 443 — works on Render Free Tier, sends to any Gmail!)
  const brevoKey = getEffectiveBrevoKey();
  if (brevoKey) {
    const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': brevoKey,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({
        sender: { name: db.settings.siteName, email: getEffectiveBrevoSender() },
        to: [{ email: toEmail, name }],
        subject,
        htmlContent: html
      })
    });
    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(`Brevo API error (${resp.status}): ${txt.slice(0, 180)}`);
    }
    return 'email';
  }

  // 3. Resend HTTPS Email API (port 443)
  const resendKey = getEffectiveResendKey();
  if (resendKey) {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: RESEND_FROM,
        to: [toEmail],
        subject,
        html
      })
    });
    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(`Resend API error (${resp.status}): ${txt.slice(0, 180)}`);
    }
    return 'email';
  }

  // 3. Direct SMTP fallback (note: blocked on Render free tier, works on local/VPS)
  if (mailTransport) {
    await mailTransport.sendMail({
      from: `"${db.settings.siteName}" <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject,
      text: `Hi ${name}, your 5-digit verification code for ${db.settings.siteName} is ${code}. It expires in 10 minutes.`,
      html
    });
    return 'email';
  }

  return 'none';
}

// =========================================================
// Express App
// =========================================================
const app = express();
app.use(express.json({ limit: '4mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const KEEP_ALIVE_TARGET = String(process.env.KEEP_ALIVE_URL || process.env.RENDER_EXTERNAL_URL || '').trim().replace(/\/+$/, '');

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    uptime: Math.floor(process.uptime()),
    communities: db.communities.length,
    liveMeetings: db.communities.filter((c) => c.voiceStatus === 'open').length,
    onlineClients: allClients.size,
    storage: pgPool ? 'postgres' : (isGoogleDriveConfigured() ? 'google-drive-backup' : 'local-json'),
    smtpConfigured: isRealEmailConfigured(),
    emailProvider: getEmailProvider(),
    keepAliveActive: Boolean(KEEP_ALIVE_TARGET)
  });
});

app.get('/api/public/config', (req, res) => {
  res.json({
    settings: getPublicSettings()
  });
});

app.get('/api/auth/check-username', (req, res) => {
  const username = String(req.query.username || '').trim().toLowerCase();
  const token = extractToken(req);
  const currentUser = getUserFromToken(token);

  if (!validateUsernameFormat(username)) {
    return res.json({ available: false, reason: 'Use 3–24 lowercase letters, numbers, or underscores.' });
  }
  const taken = isUsernameTaken(username, currentUser ? currentUser.id : null);
  return res.json({
    available: !taken,
    reason: taken ? 'This username is already taken.' : 'Username is available!'
  });
});

// Gmail 5-Digit Verification Code Registration
app.post('/api/auth/request-gmail-code', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const isOwnerEmail = email === OWNER_ADMIN_EMAIL;
  if (!isOwnerEmail && db.settings.maintenanceMode) {
    return res.status(503).json({ error: 'The site is currently in maintenance mode.' });
  }
  if (!isOwnerEmail && !db.settings.allowRegistrations) {
    return res.status(403).json({ error: 'New registrations are currently closed by the administrator.' });
  }

  const name = String(req.body.name || '').trim();
  const username = String(req.body.username || '').trim().toLowerCase();
  const language = String(req.body.language || '').trim().toLowerCase();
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
  if (!VALID_LANG_CODES.has(language)) {
    return res.status(400).json({ error: 'Please select your community language.' });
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
    language,
    passwordHash: hashPassword(password),
    expiresAt: Date.now() + 10 * 60 * 1000
  });

  if (isRealEmailConfigured()) {
    try {
      await sendVerificationEmail(email, name, code);
      return res.json({ ok: true, email, deliveryMode: 'email', expiresInMinutes: 10 });
    } catch (err) {
      console.error('Email send error:', err.message);
      const isResendSandbox = /only send testing emails to your own email/i.test(err.message);
      return res.status(502).json({
        error: isResendSandbox
          ? 'Resend free tier without a domain only delivers to the site admin email. Connect the free Gmail Bridge or Brevo in Admin Panel → Site Settings to email all Gmail users.'
          : 'Could not send verification email to this Gmail right now. Please check email provider settings in the Admin Panel.'
      });
    }
  }

  // Strict real email in production unless ALLOW_DEMO_EMAIL=true
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_EMAIL !== 'true') {
    pendingGmailCodes.delete(email);
    return res.status(503).json({
      error: 'Real Gmail delivery is not configured on the server yet. Please add SMTP_USER (your Gmail) and SMTP_PASS (16-char Gmail App Password) in Render Environment.'
    });
  }

  return res.json({
    ok: true,
    email,
    deliveryMode: 'preview',
    previewCode: code,
    expiresInMinutes: 10
  });
});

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
    return res.status(400).json({ error: 'Incorrect 5-digit verification code. Please check your Gmail and try again.' });
  }
  if (isUsernameTaken(pending.username)) {
    return res.status(409).json({ error: 'That username was just claimed. Please go back and pick another.' });
  }
  if (db.users.some((u) => u.email === email)) {
    return res.status(409).json({ error: 'This Gmail address is already registered.' });
  }

  const isOwnerAdmin = email === OWNER_ADMIN_EMAIL;
  const user = {
    id: crypto.randomUUID(),
    name: pending.name,
    username: pending.username,
    email,
    language: pending.language,
    bio: '',
    role: isOwnerAdmin ? 'admin' : 'user',
    banned: false,
    rulesPassed: false,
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
    isOwnerAdmin ? 'admin_created' : 'user_registered',
    `${user.name} (@${user.username}) verified Gmail [${getLanguageLabel(user.language)}]${isOwnerAdmin ? ' as Site Admin' : ''}.`,
    user.name
  );

  return res.status(201).json({
    token,
    user: sanitizeUser(user)
  });
});

app.post('/api/auth/login', (req, res) => {
  const identifier = String(req.body.identifier || req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  const user = db.users.find((u) => u.username === identifier || (u.email && u.email === identifier));
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid Gmail/username or password.' });
  }
  if (user.banned) return res.status(403).json({ error: 'Your account has been suspended by an administrator.' });
  if (db.settings.maintenanceMode && user.role !== 'admin') {
    return res.status(503).json({ error: 'The site is currently in maintenance mode.' });
  }

  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = user.id;
  user.lastSeenAt = Date.now();
  saveDb();

  return res.json({ token, user: sanitizeUser(user) });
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
  logActivity('rules_passed', `${req.user.name} (@${req.user.username}) passed the 5-question rules quiz.`, req.user.name);
  return res.json({ ok: true, user: sanitizeUser(req.user) });
});

// =========================================================
// Profile & Public User Pages (Language-Scoped)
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
    if (!imgCheck.ok) return res.status(400).json({ error: imgCheck.error });
    nextAvatarImage = imgCheck.value;
  }

  let nextLanguage = req.user.language || 'en';
  if (req.body.language !== undefined) {
    const requestedLang = String(req.body.language || '').trim().toLowerCase();
    if (!VALID_LANG_CODES.has(requestedLang)) {
      return res.status(400).json({ error: 'Invalid language selection.' });
    }
    if (requestedLang !== nextLanguage) {
      const currentComm = getUserCommunity(req.user.id);
      if (currentComm) {
        return res.status(400).json({
          error: `Leave or delete your current community "${currentComm.name}" first before switching to another language section.`
        });
      }
      nextLanguage = requestedLang;
    }
  }

  req.user.name = name;
  req.user.username = username;
  req.user.language = nextLanguage;
  req.user.bio = bio;
  if (/^#[0-9a-fA-F]{6}$/.test(avatarColor)) req.user.avatarColor = avatarColor;
  req.user.avatarImage = nextAvatarImage;

  for (const c of db.communities) {
    if (c.leaderId === req.user.id) {
      c.leaderName = req.user.name;
      c.leaderUsername = req.user.username;
      c.leaderAvatarColor = req.user.avatarColor;
      c.leaderAvatarImage = req.user.avatarImage;
    }
  }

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
          broadcastVoiceRoomState(client.currentRoomId);
        }
      }
    }
  }

  saveDb();
  broadcastLanguageCommunities(req.user.language);
  return res.json({ user: sanitizeUser(req.user) });
});

app.get('/api/users/:username', requireAuth, requireRulesPassed, (req, res) => {
  const uname = String(req.params.username || '').trim().toLowerCase();
  const target = db.users.find((u) => u.username === uname && !u.banned);
  if (!target || !canUserAccessLanguage(req.user, target.language)) {
    return res.status(404).json({ error: 'Member profile not found in your language section.' });
  }

  const communities = db.communities
    .filter((c) => c.language === target.language && (c.leaderId === target.id || c.memberIds.includes(target.id)))
    .map((c) => serializeCommunitySummary(c, req.user));

  return res.json({
    profile: sanitizeUser(target, false),
    communities
  });
});

// =========================================================
// Notifications API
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
// Communities API (Strictly Language-Isolated!)
// =========================================================
app.get('/api/communities', requireAuth, requireRulesPassed, (req, res) => {
  const list = db.communities
    .filter((c) => c.language === req.user.language)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((c) => serializeCommunitySummary(c, req.user));

  return res.json({
    language: req.user.language,
    languageLabel: getLanguageLabel(req.user.language),
    communities: list
  });
});

app.post('/api/communities', requireAuth, requireRulesPassed, (req, res) => {
  if (!db.settings.allowUserRooms && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Creating communities is currently limited to administrators.' });
  }

  // Strict 1-community-per-person rule: anyone already in a community cannot open a new one
  const existingComm = getUserCommunity(req.user.id);
  if (existingComm) {
    return res.status(400).json({
      error: `You already belong to "${existingComm.name}". Each person can only be in one community at a time.`
    });
  }

  const name = String(req.body.name || '').trim();
  const purpose = String(req.body.purpose || '').trim().slice(0, 140);
  const description = String(req.body.description || '').trim().slice(0, 320);
  const topic = String(req.body.topic || db.settings.topics[0] || 'General').trim().slice(0, 28);
  const firstGoal = String(req.body.firstGoal || 'Hold a daily voice meeting to keep our streak alive!').trim().slice(0, 160);

  if (name.length < 2 || name.length > 70) {
    return res.status(400).json({ error: 'Community name must be between 2 and 70 characters.' });
  }

  const now = Date.now();
  const comm = {
    id: crypto.randomUUID(),
    code: crypto.randomBytes(3).toString('hex').toUpperCase(),
    name,
    purpose,
    description,
    topic,
    language: req.user.language,
    leaderId: req.user.id,
    leaderName: req.user.name,
    leaderUsername: req.user.username,
    leaderAvatarColor: req.user.avatarColor,
    leaderAvatarImage: req.user.avatarImage || '',
    memberIds: [req.user.id],
    streakDays: 0,
    lastMeetingDate: null,
    goals: firstGoal ? [{ id: crypto.randomUUID(), text: firstGoal, completed: false, createdAt: now }] : [],
    voiceStatus: 'idle',
    voiceScheduledFor: null,
    voiceOpenedAt: null,
    voiceEmptySince: null,
    openStageIfHostAway: true,
    reminders: [],
    createdAt: now
  };

  // Cancel any pending join requests the new leader had to other communities
  db.joinRequests.forEach((jr) => {
    if (jr.applicantId === req.user.id && jr.status === 'pending') {
      jr.status = 'declined';
    }
  });

  db.communities.push(comm);
  saveDb();
  broadcastLanguageCommunities(comm.language);

  logActivity('community_created', `Created [${getLanguageLabel(comm.language)}] community "${comm.name}".`, req.user.name);

  return res.status(201).json({
    community: serializeCommunitySummary(comm, req.user),
    user: sanitizeUser(req.user)
  });
});

app.get('/api/communities/:id', requireAuth, requireRulesPassed, (req, res) => {
  const comm = db.communities.find((c) => c.id === req.params.id || c.code === req.params.id);
  if (!comm || !canUserAccessLanguage(req.user, comm.language)) {
    return res.status(404).json({ error: 'Community not found in your language section.' });
  }
  return res.json(serializeCommunityDetail(comm, req.user));
});

app.delete('/api/communities/:id', requireAuth, requireRulesPassed, (req, res) => {
  const comm = db.communities.find((c) => c.id === req.params.id);
  if (!comm) return res.status(404).json({ error: 'Community not found.' });
  if (!isCommunityModerator(comm, req.user)) {
    return res.status(403).json({ error: 'Only the community leader or an admin can delete this community.' });
  }
  deleteCommunityById(comm.id, req.user.name);
  logActivity('community_deleted', `Deleted community "${comm.name}".`, req.user.name);
  return res.json({ ok: true, user: sanitizeUser(req.user) });
});

// Leave a community (for regular members so they can join or create another community)
app.post('/api/communities/:id/leave', requireAuth, requireRulesPassed, (req, res) => {
  const comm = db.communities.find((c) => c.id === req.params.id);
  if (!comm) return res.status(404).json({ error: 'Community not found.' });
  if (comm.leaderId === req.user.id) {
    return res.status(400).json({ error: 'As the community leader, delete the community if you want to leave it.' });
  }
  comm.memberIds = comm.memberIds.filter((id) => id !== req.user.id);
  saveDb();
  broadcastLanguageCommunities(comm.language);
  return res.json({ ok: true, user: sanitizeUser(req.user) });
});

// Community Join Requests + Pre-Join Leader Conversation
app.post('/api/communities/:id/join-request', requireAuth, requireRulesPassed, (req, res) => {
  const comm = db.communities.find((c) => c.id === req.params.id);
  if (!comm || !canUserAccessLanguage(req.user, comm.language)) {
    return res.status(404).json({ error: 'Community not found in your language section.' });
  }
  const currentMembership = getUserCommunity(req.user.id);
  if (currentMembership) {
    if (currentMembership.id === comm.id) {
      return res.status(400).json({ error: 'You are already a member of this community.' });
    }
    return res.status(400).json({
      error: `You are already a member of "${currentMembership.name}". Leave your current community first to join another.`
    });
  }
  const existing = db.joinRequests.find(
    (jr) => jr.communityId === comm.id && jr.applicantId === req.user.id && jr.status === 'pending'
  );
  if (existing) {
    return res.json({ request: existing });
  }

  const intro = String(req.body.message || '').trim().slice(0, 500) || `Hi! I would love to join ${comm.name}.`;
  const jr = {
    id: crypto.randomUUID(),
    communityId: comm.id,
    language: comm.language,
    applicantId: req.user.id,
    applicantName: req.user.name,
    applicantUsername: req.user.username,
    applicantAvatarColor: req.user.avatarColor,
    applicantAvatarImage: req.user.avatarImage || '',
    status: 'pending',
    createdAt: Date.now(),
    messages: [
      {
        id: crypto.randomUUID(),
        senderId: req.user.id,
        senderName: req.user.name,
        text: intro,
        createdAt: Date.now()
      }
    ]
  };

  db.joinRequests.push(jr);
  saveDb();

  pushUserNotification(comm.leaderId, {
    type: 'join_request',
    title: `New Join Request for ${comm.name}`,
    message: `${req.user.name} (@${req.user.username}) wants to join. Chat with them and decide!`,
    communityId: comm.id
  });

  broadcastLanguageCommunities(comm.language);
  return res.status(201).json({ request: jr });
});

// Send a message inside a Join Request conversation (Applicant <-> Leader)
app.post('/api/join-requests/:requestId/messages', requireAuth, requireRulesPassed, (req, res) => {
  const jr = db.joinRequests.find((r) => r.id === req.params.requestId && r.status === 'pending');
  if (!jr) return res.status(404).json({ error: 'Join request not found or already closed.' });
  const comm = db.communities.find((c) => c.id === jr.communityId);
  if (!comm) return res.status(404).json({ error: 'Community not found.' });

  const isApplicant = jr.applicantId === req.user.id;
  const isLeaderOrAdmin = isCommunityModerator(comm, req.user);
  if (!isApplicant && !isLeaderOrAdmin) {
    return res.status(403).json({ error: 'Only the applicant and community leader can message here.' });
  }

  const text = String(req.body.text || '').trim().slice(0, 500);
  if (!text) return res.status(400).json({ error: 'Message cannot be empty.' });

  const msg = {
    id: crypto.randomUUID(),
    senderId: req.user.id,
    senderName: req.user.name,
    text,
    createdAt: Date.now()
  };
  jr.messages.push(msg);
  saveDb();

  const otherUserId = isApplicant ? comm.leaderId : jr.applicantId;
  for (const client of allClients) {
    if (client.user && (client.user.id === otherUserId || client.user.id === req.user.id)) {
      sendWs(client, {
        type: 'join_request_updated',
        communityId: comm.id,
        requestId: jr.id,
        message: msg
      });
    }
  }

  return res.status(201).json({ message: msg, request: jr });
});

// Leader Accepts or Cancels/Declines a Join Request
app.post('/api/join-requests/:requestId/decision', requireAuth, requireRulesPassed, (req, res) => {
  const jr = db.joinRequests.find((r) => r.id === req.params.requestId && r.status === 'pending');
  if (!jr) return res.status(404).json({ error: 'Join request not found.' });
  const comm = db.communities.find((c) => c.id === jr.communityId);
  if (!comm) return res.status(404).json({ error: 'Community not found.' });

  const decision = req.body.decision === 'accept' ? 'accept' : 'decline';
  const isApplicantCancelling = decision === 'decline' && jr.applicantId === req.user.id;
  if (!isCommunityModerator(comm, req.user) && !isApplicantCancelling) {
    return res.status(403).json({ error: 'Only the community leader can accept or decline requests.' });
  }

  if (decision === 'accept') {
    const alreadyIn = getUserCommunity(jr.applicantId);
    if (alreadyIn && alreadyIn.id !== comm.id) {
      jr.status = 'declined';
      saveDb();
      return res.status(400).json({
        error: `This user already joined "${alreadyIn.name}". Each member can only belong to one community.`
      });
    }
    jr.status = 'accepted';
    if (!comm.memberIds.includes(jr.applicantId)) {
      comm.memberIds.push(jr.applicantId);
    }
    // Cancel any other pending join requests from this applicant
    db.joinRequests.forEach((other) => {
      if (other.id !== jr.id && other.applicantId === jr.applicantId && other.status === 'pending') {
        other.status = 'declined';
      }
    });
    pushUserNotification(jr.applicantId, {
      type: 'join_accepted',
      title: `Welcome to ${comm.name}!`,
      message: `${req.user.name} accepted your request to join "${comm.name}". You can now chat and join meetings!`,
      communityId: comm.id
    });
    // Sync updated membership to applicant's live socket
    const applicantUser = db.users.find((u) => u.id === jr.applicantId);
    if (applicantUser) {
      for (const client of allClients) {
        if (client.user && client.user.id === applicantUser.id) {
          client.user = sanitizeUser(applicantUser);
          sendWs(client, { type: 'user_updated', user: client.user });
        }
      }
    }
  } else {
    jr.status = 'declined';
    if (!isApplicantCancelling) {
      pushUserNotification(jr.applicantId, {
        type: 'join_declined',
        title: `Join Request Update — ${comm.name}`,
        message: `Your request to join "${comm.name}" was cancelled by the leader.`
      });
    }
  }

  saveDb();
  broadcastLanguageCommunities(comm.language);
  for (const client of allClients) {
    if (client.user && (client.user.id === jr.applicantId || client.user.id === comm.leaderId)) {
      sendWs(client, {
        type: 'join_request_resolved',
        communityId: comm.id,
        requestId: jr.id,
        decision
      });
    }
  }

  return res.json({ ok: true, decision });
});

// Community Chat with Text, Pictures & Files (Members Only)
app.post('/api/communities/:id/messages', requireAuth, requireRulesPassed, (req, res) => {
  const comm = db.communities.find((c) => c.id === req.params.id);
  if (!comm || !canUserAccessLanguage(req.user, comm.language)) {
    return res.status(404).json({ error: 'Community not found.' });
  }
  const isMember = comm.memberIds.includes(req.user.id) || comm.leaderId === req.user.id || req.user.role === 'admin';
  if (!isMember) {
    return res.status(403).json({ error: 'Join this community first to send messages or files.' });
  }

  const text = String(req.body.text || '').trim().slice(0, 1000);
  const attCheck = validateAttachment(req.body.attachment);
  if (!attCheck.ok) return res.status(400).json({ error: attCheck.error });
  if (!text && !attCheck.value) {
    return res.status(400).json({ error: 'Write a message or attach a picture/file.' });
  }

  const entry = {
    id: crypto.randomUUID(),
    communityId: comm.id,
    userId: req.user.id,
    name: req.user.name,
    username: req.user.username,
    avatarColor: req.user.avatarColor,
    avatarImage: req.user.avatarImage || '',
    text,
    attachment: attCheck.value,
    createdAt: Date.now()
  };

  const list = getCommunityMessages(comm.id);
  list.push(entry);
  if (list.length > 120) list.shift();
  saveDb();

  broadcastCommunityEvent(comm.id, {
    type: 'community_chat_message',
    communityId: comm.id,
    message: entry
  });

  return res.status(201).json({ message: entry });
});

// Community Goals (Leader can add/toggle/delete goals)
app.post('/api/communities/:id/goals', requireAuth, requireRulesPassed, (req, res) => {
  const comm = db.communities.find((c) => c.id === req.params.id);
  if (!comm || !isCommunityModerator(comm, req.user)) {
    return res.status(403).json({ error: 'Only the community leader can manage goals.' });
  }
  const text = String(req.body.text || '').trim().slice(0, 160);
  if (text.length < 2) return res.status(400).json({ error: 'Goal text is too short.' });

  const goal = { id: crypto.randomUUID(), text, completed: false, createdAt: Date.now() };
  comm.goals.push(goal);
  saveDb();
  broadcastLanguageCommunities(comm.language);
  return res.status(201).json({ goal, goals: comm.goals });
});

app.patch('/api/communities/:id/goals/:goalId', requireAuth, requireRulesPassed, (req, res) => {
  const comm = db.communities.find((c) => c.id === req.params.id);
  if (!comm || !isCommunityModerator(comm, req.user)) {
    return res.status(403).json({ error: 'Only the community leader can update goals.' });
  }
  const goal = comm.goals.find((g) => g.id === req.params.goalId);
  if (!goal) return res.status(404).json({ error: 'Goal not found.' });
  goal.completed = Boolean(req.body.completed);
  saveDb();
  return res.json({ goal, goals: comm.goals });
});

app.delete('/api/communities/:id/goals/:goalId', requireAuth, requireRulesPassed, (req, res) => {
  const comm = db.communities.find((c) => c.id === req.params.id);
  if (!comm || !isCommunityModerator(comm, req.user)) {
    return res.status(403).json({ error: 'Only the community leader can remove goals.' });
  }
  comm.goals = comm.goals.filter((g) => g.id !== req.params.goalId);
  saveDb();
  return res.json({ goals: comm.goals });
});

// Start or Schedule a Community Voice/Video Meeting
app.post('/api/communities/:id/meeting', requireAuth, requireRulesPassed, (req, res) => {
  const comm = db.communities.find((c) => c.id === req.params.id);
  if (!comm || !canUserAccessLanguage(req.user, comm.language)) {
    return res.status(404).json({ error: 'Community not found.' });
  }
  const isMember = comm.memberIds.includes(req.user.id) || comm.leaderId === req.user.id || req.user.role === 'admin';
  if (!isMember) {
    return res.status(403).json({ error: 'Join this community first to start or join meetings.' });
  }

  const mode = req.body.mode === 'scheduled' ? 'scheduled' : 'open';
  const openStageIfHostAway = req.body.openStageIfHostAway !== undefined ? Boolean(req.body.openStageIfHostAway) : true;

  if (mode === 'scheduled') {
    if (!isCommunityModerator(comm, req.user)) {
      return res.status(403).json({ error: 'Only the community leader can schedule meetings.' });
    }
    const parsedTime = Number(req.body.scheduledFor) || Date.parse(String(req.body.scheduledFor || ''));
    if (!Number.isFinite(parsedTime) || parsedTime <= Date.now() + 15000) {
      return res.status(400).json({ error: 'Please pick a future date and time.' });
    }
    comm.voiceStatus = 'scheduled';
    comm.voiceScheduledFor = parsedTime;
    comm.openStageIfHostAway = openStageIfHostAway;
    comm.reminders = [req.user.id];
    saveDb();
    broadcastLanguageCommunities(comm.language);
    return res.json({ community: serializeCommunitySummary(comm, req.user) });
  }

  // Open meeting now!
  if (comm.voiceStatus !== 'open') {
    comm.voiceStatus = 'open';
    comm.voiceOpenedAt = Date.now();
    comm.voiceEmptySince = Date.now();
    comm.voiceScheduledFor = null;
    comm.openStageIfHostAway = openStageIfHostAway;
    getOrCreateLiveRoom(comm.id);
    saveDb();
    broadcastLanguageCommunities(comm.language);
  }
  return res.json({ community: serializeCommunitySummary(comm, req.user) });
});

app.post('/api/communities/:id/meeting/end', requireAuth, requireRulesPassed, (req, res) => {
  const comm = db.communities.find((c) => c.id === req.params.id);
  if (!comm || !isCommunityModerator(comm, req.user)) {
    return res.status(403).json({ error: 'Only the community leader or admin can end the meeting.' });
  }
  closeCommunityVoiceRoom(comm, req.user.name);
  return res.json({ ok: true });
});

app.post('/api/communities/:id/remind', requireAuth, requireRulesPassed, (req, res) => {
  const comm = db.communities.find((c) => c.id === req.params.id && c.voiceStatus === 'scheduled');
  if (!comm || !canUserAccessLanguage(req.user, comm.language)) {
    return res.status(404).json({ error: 'Scheduled meeting not found.' });
  }
  if (!Array.isArray(comm.reminders)) comm.reminders = [];
  const idx = comm.reminders.indexOf(req.user.id);
  let reminded;
  if (idx === -1) {
    comm.reminders.push(req.user.id);
    reminded = true;
  } else {
    comm.reminders.splice(idx, 1);
    reminded = false;
  }
  saveDb();
  broadcastLanguageCommunities(comm.language);
  return res.json({ ok: true, reminded });
});

// =========================================================
// Community Posts Feed (Leaders Publish; Language-Isolated!)
// =========================================================
app.get('/api/posts', requireAuth, requireRulesPassed, (req, res) => {
  const posts = db.posts
    .filter((p) => p.language === req.user.language)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((p) => {
      const author = db.users.find((u) => u.id === p.authorId);
      return {
        ...p,
        authorName: author ? author.name : p.authorName,
        authorUsername: author ? author.username : p.authorUsername,
        authorAvatarColor: author ? author.avatarColor : p.authorAvatarColor,
        authorAvatarImage: author ? (author.avatarImage || '') : (p.authorAvatarImage || ''),
        likeCount: (p.likes || []).length,
        isLiked: (p.likes || []).includes(req.user.id)
      };
    });

  return res.json({ posts });
});

app.post('/api/posts', requireAuth, requireRulesPassed, (req, res) => {
  const communityId = String(req.body.communityId || '');
  const comm = db.communities.find((c) => c.id === communityId);
  if (!comm || comm.language !== req.user.language) {
    return res.status(404).json({ error: 'Community not found in your language section.' });
  }
  if (comm.leaderId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only community leaders can publish community posts.' });
  }

  const title = String(req.body.title || '').trim().slice(0, 100);
  const body = String(req.body.body || '').trim().slice(0, 1200);
  const projectStatus = ['Update', 'Milestone', 'Looking for Collaborators'].includes(req.body.projectStatus)
    ? req.body.projectStatus
    : 'Update';

  if (title.length < 2 || body.length < 4) {
    return res.status(400).json({ error: 'Please include both a title and post content.' });
  }

  let image = '';
  if (req.body.image) {
    const imgCheck = validateAvatarImage(req.body.image);
    if (!imgCheck.ok) return res.status(400).json({ error: imgCheck.error });
    image = imgCheck.value;
  }

  const post = {
    id: crypto.randomUUID(),
    language: comm.language,
    communityId: comm.id,
    communityName: comm.name,
    authorId: req.user.id,
    authorName: req.user.name,
    authorUsername: req.user.username,
    authorAvatarColor: req.user.avatarColor,
    authorAvatarImage: req.user.avatarImage || '',
    title,
    body,
    image,
    projectStatus,
    likes: [],
    createdAt: Date.now()
  };

  db.posts.unshift(post);
  saveDb();

  for (const client of allClients) {
    if (client.user && client.user.language === comm.language) {
      sendWs(client, { type: 'posts_updated' });
    }
  }

  logActivity('post_published', `Published post "${post.title}" for "${comm.name}".`, req.user.name);
  return res.status(201).json({ post });
});

app.post('/api/posts/:id/like', requireAuth, requireRulesPassed, (req, res) => {
  const post = db.posts.find((p) => p.id === req.params.id && canUserAccessLanguage(req.user, p.language));
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  if (!Array.isArray(post.likes)) post.likes = [];
  const idx = post.likes.indexOf(req.user.id);
  if (idx === -1) post.likes.push(req.user.id);
  else post.likes.splice(idx, 1);
  saveDb();
  return res.json({ likeCount: post.likes.length, isLiked: idx === -1 });
});

app.delete('/api/posts/:id', requireAuth, requireRulesPassed, (req, res) => {
  const idx = db.posts.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Post not found.' });
  const post = db.posts[idx];
  if (post.authorId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only the post author or an admin can delete this post.' });
  }
  db.posts.splice(idx, 1);
  saveDb();
  return res.json({ ok: true });
});

// =========================================================
// Leader-to-Leader Collaboration Chat (STRICTLY Leaders Only!)
// =========================================================
function requireLeader(req, res, next) {
  if (!isAnyCommunityLeader(req.user.id)) {
    return res.status(403).json({
      error: 'Community Collaboration is exclusively for Community Leaders. Create a community first to collaborate with other leaders!'
    });
  }
  next();
}

app.get('/api/collaborations', requireAuth, requireRulesPassed, requireLeader, (req, res) => {
  const myThreads = db.leaderChats
    .filter((t) => t.language === req.user.language && t.participantLeaderIds.includes(req.user.id))
    .sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt))
    .map((t) => {
      const otherLeaderId = t.participantLeaderIds.find((id) => id !== req.user.id);
      const otherLeader = db.users.find((u) => u.id === otherLeaderId);
      const otherComms = getLedCommunities(otherLeaderId).map((c) => c.name);
      return {
        ...t,
        otherLeader: otherLeader
          ? {
              id: otherLeader.id,
              name: otherLeader.name,
              username: otherLeader.username,
              avatarColor: otherLeader.avatarColor,
              avatarImage: otherLeader.avatarImage || '',
              communityNames: otherComms
            }
          : { id: otherLeaderId, name: 'Former Leader', username: '', avatarColor: '#64748b', avatarImage: '', communityNames: [] }
      };
    });

  // Also list other community leaders in the SAME language section so leaders can start new collabs anytime
  const otherLeadersMap = new Map();
  for (const comm of db.communities) {
    if (comm.language !== req.user.language || comm.leaderId === req.user.id) continue;
    const u = db.users.find((usr) => usr.id === comm.leaderId && !usr.banned);
    if (!u) continue;
    if (!otherLeadersMap.has(u.id)) {
      otherLeadersMap.set(u.id, {
        id: u.id,
        name: u.name,
        username: u.username,
        avatarColor: u.avatarColor,
        avatarImage: u.avatarImage || '',
        communities: []
      });
    }
    otherLeadersMap.get(u.id).communities.push({ id: comm.id, name: comm.name, topic: comm.topic });
  }

  return res.json({
    threads: myThreads,
    availableLeaders: Array.from(otherLeadersMap.values())
  });
});

app.post('/api/collaborations/start', requireAuth, requireRulesPassed, requireLeader, (req, res) => {
  const targetLeaderId = String(req.body.targetLeaderId || '');
  const topicTitle = String(req.body.topicTitle || '').trim().slice(0, 120);
  const initialMessage = String(req.body.message || '').trim().slice(0, 600);

  if (!targetLeaderId || targetLeaderId === req.user.id) {
    return res.status(400).json({ error: 'Please select another community leader to collaborate with.' });
  }

  const targetUser = db.users.find((u) => u.id === targetLeaderId && !u.banned);
  if (!targetUser || targetUser.language !== req.user.language || !isAnyCommunityLeader(targetUser.id)) {
    return res.status(404).json({ error: 'That community leader is not available in your language section.' });
  }

  // Reuse existing thread between these two leaders if one exists
  let thread = db.leaderChats.find(
    (t) =>
      t.language === req.user.language &&
      t.participantLeaderIds.includes(req.user.id) &&
      t.participantLeaderIds.includes(targetLeaderId)
  );

  const myFirstComm = getLedCommunities(req.user.id)[0];

  if (!thread) {
    thread = {
      id: crypto.randomUUID(),
      language: req.user.language,
      participantLeaderIds: [req.user.id, targetLeaderId],
      topicTitle: topicTitle || 'Community Collaboration',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: []
    };
    db.leaderChats.push(thread);
  } else if (topicTitle) {
    thread.topicTitle = topicTitle;
  }

  if (initialMessage) {
    const msg = {
      id: crypto.randomUUID(),
      senderId: req.user.id,
      senderName: req.user.name,
      senderCommunityName: myFirstComm ? myFirstComm.name : 'Leader',
      text: initialMessage,
      createdAt: Date.now()
    };
    thread.messages.push(msg);
    thread.updatedAt = Date.now();

    pushUserNotification(targetLeaderId, {
      type: 'leader_collab',
      title: `🤝 Leader Collaboration from ${req.user.name}`,
      message: initialMessage.slice(0, 140),
      collabId: thread.id
    });
  }

  saveDb();
  for (const client of allClients) {
    if (client.user && thread.participantLeaderIds.includes(client.user.id)) {
      sendWs(client, { type: 'collab_updated', threadId: thread.id });
    }
  }

  return res.status(201).json({ thread });
});

app.post('/api/collaborations/:threadId/messages', requireAuth, requireRulesPassed, requireLeader, (req, res) => {
  const thread = db.leaderChats.find(
    (t) => t.id === req.params.threadId && t.participantLeaderIds.includes(req.user.id)
  );
  if (!thread) return res.status(404).json({ error: 'Collaboration chat not found.' });

  const text = String(req.body.text || '').trim().slice(0, 800);
  if (!text) return res.status(400).json({ error: 'Message cannot be empty.' });

  const myFirstComm = getLedCommunities(req.user.id)[0];
  const msg = {
    id: crypto.randomUUID(),
    senderId: req.user.id,
    senderName: req.user.name,
    senderCommunityName: myFirstComm ? myFirstComm.name : 'Leader',
    text,
    createdAt: Date.now()
  };

  thread.messages.push(msg);
  if (thread.messages.length > 150) thread.messages.shift();
  thread.updatedAt = Date.now();
  saveDb();

  const otherId = thread.participantLeaderIds.find((id) => id !== req.user.id);
  for (const client of allClients) {
    if (client.user && thread.participantLeaderIds.includes(client.user.id)) {
      sendWs(client, { type: 'collab_message', threadId: thread.id, message: msg });
    }
  }
  if (otherId) {
    pushUserNotification(otherId, {
      type: 'leader_collab',
      title: `🤝 Message from Leader ${req.user.name}`,
      message: text.slice(0, 120),
      collabId: thread.id
    });
  }

  return res.status(201).json({ message: msg });
});

// =========================================================
// Admin Panel Routes (requireAdmin)
// =========================================================
app.get('/api/admin/overview', requireAdmin, (req, res) => {
  const communities = db.communities
    .slice()
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((c) => serializeCommunitySummary(c, req.user));

  const users = db.users
    .slice()
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((u) => sanitizeUser(u, true));

  res.json({
    stats: {
      totalUsers: users.length,
      adminCount: users.filter((u) => u.role === 'admin').length,
      bannedCount: users.filter((u) => u.banned).length,
      totalCommunities: communities.length,
      liveMeetings: communities.filter((c) => c.voiceStatus === 'open').length,
      scheduledMeetings: communities.filter((c) => c.voiceStatus === 'scheduled').length,
      onlineConnections: allClients.size
    },
    settings: getPublicSettings(),
    emailStatus: {
      provider: getEmailProvider(),
      hasGmailBridge: Boolean(getEffectiveGmailBridgeUrl()),
      hasBrevoKey: Boolean(getEffectiveBrevoKey()),
      hasResendKey: Boolean(getEffectiveResendKey()),
      brevoSenderEmail: getEffectiveBrevoSender()
    },
    users,
    communities,
    activityLog: db.activityLog.slice(0, 40)
  });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const prevMaintenance = db.settings.maintenanceMode;
  db.settings = normalizeSettings({ ...db.settings, ...req.body });
  if (!db.emailSecrets || typeof db.emailSecrets !== 'object') {
    db.emailSecrets = { gmailBridgeUrl: '', brevoApiKey: '', brevoSenderEmail: '', resendApiKey: '' };
  }
  if (typeof req.body.gmailBridgeUrl === 'string' && req.body.gmailBridgeUrl.trim()) {
    const val = req.body.gmailBridgeUrl.trim();
    db.emailSecrets.gmailBridgeUrl = val.toUpperCase() === 'CLEAR' ? '' : val;
  }
  if (typeof req.body.brevoApiKey === 'string' && req.body.brevoApiKey.trim()) {
    const val = req.body.brevoApiKey.trim();
    db.emailSecrets.brevoApiKey = val.toUpperCase() === 'CLEAR' ? '' : val;
  }
  if (typeof req.body.resendApiKey === 'string' && req.body.resendApiKey.trim()) {
    const val = req.body.resendApiKey.trim();
    db.emailSecrets.resendApiKey = val.toUpperCase() === 'CLEAR' ? '' : val;
  }
  saveDb();
  broadcastSiteConfig();

  if (!prevMaintenance && db.settings.maintenanceMode) {
    for (const client of Array.from(allClients)) {
      if (client.user && client.user.role !== 'admin') {
        sendWs(client, { type: 'force_logout', message: 'The site entered maintenance mode. Please check back soon!' });
        removeUserFromCurrentVoiceRoom(client);
        client.close(4003, 'Maintenance mode');
      }
    }
  }

  logActivity('settings_updated', `Updated site settings (${db.settings.siteName}).`, req.user.name);
  res.json({ settings: getPublicSettings() });
});

app.post('/api/admin/broadcast', requireAdmin, (req, res) => {
  const message = String(req.body.message || '').trim().slice(0, 240);
  if (!message) return res.status(400).json({ error: 'Broadcast message cannot be empty.' });

  broadcastAllClients({ type: 'admin_broadcast', message, fromName: req.user.name });
  for (const u of db.users) {
    if (!u.banned) {
      pushUserNotification(u.id, {
        type: 'announcement',
        title: `Announcement from ${req.user.name}`,
        message
      });
    }
  }
  logActivity('global_broadcast', `Broadcasted to all members: ${message}`, req.user.name);
  res.json({ ok: true });
});

app.post('/api/admin/users', requireAdmin, (req, res) => {
  const name = String(req.body.name || '').trim();
  const username = String(req.body.username || '').trim().toLowerCase();
  const email = String(req.body.email || `${username}@gmail.com`).trim().toLowerCase();
  const language = VALID_LANG_CODES.has(req.body.language) ? req.body.language : 'en';
  const password = String(req.body.password || '');
  const role = req.body.role === 'admin' ? 'admin' : 'user';

  if (name.length < 2 || name.length > 40) return res.status(400).json({ error: 'Display name must be 2–40 chars.' });
  if (!validateUsernameFormat(username)) return res.status(400).json({ error: 'Invalid username format.' });
  if (!validateGmailFormat(email)) return res.status(400).json({ error: 'Email must be a valid @gmail.com address.' });
  if (password.length < 4) return res.status(400).json({ error: 'Password must be at least 4 characters.' });
  if (isUsernameTaken(username)) return res.status(409).json({ error: 'Username already exists.' });
  if (db.users.some((u) => u.email === email)) return res.status(409).json({ error: 'Gmail already registered.' });

  const user = {
    id: crypto.randomUUID(),
    name,
    username,
    email,
    language,
    bio: '',
    role,
    banned: false,
    rulesPassed: true,
    passwordHash: hashPassword(password),
    avatarColor: pickAvatarColor(username),
    avatarImage: '',
    createdAt: Date.now()
  };

  db.users.push(user);
  saveDb();
  logActivity('admin_user_created', `Created ${role} account @${username} [${getLanguageLabel(language)}].`, req.user.name);
  res.status(201).json({ user: sanitizeUser(user) });
});

app.patch('/api/admin/users/:id', requireAdmin, (req, res) => {
  const target = db.users.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'User not found.' });

  const isSelf = target.id === req.user.id;
  const changes = [];

  if (typeof req.body.role === 'string' && (req.body.role === 'admin' || req.body.role === 'user')) {
    if (isSelf && req.body.role !== 'admin') return res.status(400).json({ error: 'Cannot remove your own admin role.' });
    if (target.role !== req.body.role) { target.role = req.body.role; changes.push(`role → ${target.role}`); }
  }
  if (typeof req.body.banned === 'boolean') {
    if (isSelf && req.body.banned) return res.status(400).json({ error: 'Cannot ban your own account.' });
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
    if (req.body.newPassword.length < 4) return res.status(400).json({ error: 'Password must be at least 4 chars.' });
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
  if (changes.length > 0) logActivity('user_updated', `Updated @${target.username}: ${changes.join(', ')}.`, req.user.name);
  res.json({ user: sanitizeUser(target) });
});

app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
  const idx = db.users.findIndex((u) => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found.' });
  const target = db.users[idx];
  if (target.id === req.user.id) return res.status(400).json({ error: 'Cannot delete your own account.' });

  revokeAllUserSessions(target.id);
  disconnectUserSockets(target.id, 'Your account was removed by an administrator.');
  db.communities.filter((c) => c.leaderId === target.id).forEach((c) => deleteCommunityById(c.id, req.user.name));
  delete db.notifications[target.id];
  db.users.splice(idx, 1);
  saveDb();
  logActivity('user_deleted', `Deleted user @${target.username}.`, req.user.name);
  res.json({ ok: true });
});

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
    if (!result.restored) return res.status(404).json({ error: result.reason });
    logActivity('gdrive_restore', 'Restored site data from Google Drive.', req.user.name);
    broadcastSiteConfig();
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/admin/backup/download', requireAdmin, (req, res) => {
  const safeCopy = { ...db, emailSecrets: undefined };
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="gather-and-build-backup.json"');
  res.send(JSON.stringify(safeCopy, null, 2));
});

app.post('/api/admin/backup/import', requireAdmin, (req, res) => {
  if (!req.body || !Array.isArray(req.body.users)) {
    return res.status(400).json({ error: 'Invalid backup file format.' });
  }
  const currentAdmin = db.users.find((u) => u.id === req.user.id);
  const currentToken = req.token;
  const prevEmailSecrets = db.emailSecrets;
  db = normalizeDbObject(req.body);
  if (!req.body.emailSecrets && prevEmailSecrets) db.emailSecrets = prevEmailSecrets;
  if (currentAdmin && !db.users.some((u) => u.id === currentAdmin.id)) db.users.push(currentAdmin);
  if (currentToken && currentAdmin) db.sessions[currentToken] = currentAdmin.id;
  saveDb();
  broadcastSiteConfig();
  logActivity('backup_imported', 'Imported backup JSON into database.', req.user.name);
  res.json({ ok: true, usersCount: db.users.length, communitiesCount: db.communities.length });
});

// Fallback to index.html for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// =========================================================
// HTTP + WebSocket Server (Community Voice Rooms + Signaling)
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
    try { msg = JSON.parse(String(raw)); } catch { return; }

    switch (msg.type) {
      case 'join_room': {
        const latestUser = db.users.find((u) => u.id === ws.user.id);
        if (!latestUser || !latestUser.rulesPassed) {
          sendWs(ws, { type: 'error', message: 'Please complete the website rules quiz first.' });
          return;
        }
        ws.user = sanitizeUser(latestUser);

        const comm = db.communities.find((c) => c.id === msg.roomId || c.code === msg.roomId);
        if (!comm || !canUserAccessLanguage(latestUser, comm.language)) {
          sendWs(ws, { type: 'error', message: 'This community is not available in your language section.' });
          return;
        }
        const isMember = comm.memberIds.includes(latestUser.id) || comm.leaderId === latestUser.id || latestUser.role === 'admin';
        if (!isMember) {
          sendWs(ws, { type: 'error', message: 'Request to join this community and wait for leader approval first.' });
          return;
        }

        if (comm.voiceStatus !== 'open') {
          comm.voiceStatus = 'open';
          comm.voiceOpenedAt = Date.now();
          comm.voiceEmptySince = null;
          comm.voiceScheduledFor = null;
        }

        if (ws.currentRoomId && ws.currentRoomId !== comm.id) {
          removeUserFromCurrentVoiceRoom(ws);
        }

        const live = getOrCreateLiveRoom(comm.id);
        const existing = live.participants.get(ws.user.id);
        const isHost = comm.leaderId === ws.user.id;
        const isAdmin = ws.user.role === 'admin';
        const hostPresent = isHost || live.participants.has(comm.leaderId);

        if (existing && existing.ws !== ws) {
          sendWs(existing.ws, { type: 'notice', message: 'You joined this meeting from another tab.' });
          existing.ws.currentRoomId = null;
        }

        comm.voiceEmptySince = null;
        recordCommunityMeetingStreak(comm);
        saveDb();

        const autoSpeaker = isAdmin || (comm.openStageIfHostAway && !hostPresent);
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
        ws.currentRoomId = comm.id;

        broadcastToVoiceRoom(comm.id, {
          type: 'peer_joined',
          userId: participant.userId,
          name: participant.name,
          role: participant.role
        }, ws.user.id);

        broadcastVoiceRoomState(comm.id);
        broadcastLanguageCommunities(comm.language);
        break;
      }

      case 'leave_room':
        removeUserFromCurrentVoiceRoom(ws);
        break;

      case 'request_to_talk': {
        const commId = ws.currentRoomId;
        if (!commId) return;
        const live = liveRooms.get(commId);
        const comm = db.communities.find((c) => c.id === commId);
        if (!live || !comm) return;

        const me = live.participants.get(ws.user.id);
        if (!me || me.role !== 'listener') return;

        me.wantsToTalk = true;
        me.requestedAt = Date.now();

        for (const p of live.participants.values()) {
          if (p.userId === comm.leaderId || p.isAdmin) {
            sendWs(p.ws, {
              type: 'talk_request_received',
              userId: me.userId,
              name: me.name,
              username: me.username
            });
          }
        }
        broadcastVoiceRoomState(commId);
        break;
      }

      case 'cancel_talk_request': {
        const commId = ws.currentRoomId;
        if (!commId) return;
        const live = liveRooms.get(commId);
        const me = live && live.participants.get(ws.user.id);
        if (!me) return;
        me.wantsToTalk = false;
        me.requestedAt = null;
        broadcastVoiceRoomState(commId);
        break;
      }

      case 'accept_talk_request': {
        const commId = ws.currentRoomId;
        if (!commId) return;
        const comm = db.communities.find((c) => c.id === commId);
        const live = liveRooms.get(commId);
        if (!comm || !live || !isCommunityModerator(comm, ws.user)) return;

        const target = live.participants.get(msg.targetUserId);
        if (!target || target.role === 'host') return;
        target.role = 'speaker';
        target.wantsToTalk = false;
        target.requestedAt = null;

        sendWs(target.ws, { type: 'promoted_to_speaker', byName: ws.user.name });
        broadcastVoiceRoomState(commId);
        break;
      }

      case 'decline_talk_request': {
        const commId = ws.currentRoomId;
        if (!commId) return;
        const comm = db.communities.find((c) => c.id === commId);
        const live = liveRooms.get(commId);
        if (!comm || !live || !isCommunityModerator(comm, ws.user)) return;

        const target = live.participants.get(msg.targetUserId);
        if (!target) return;
        target.wantsToTalk = false;
        target.requestedAt = null;

        sendWs(target.ws, { type: 'talk_request_declined', byName: ws.user.name });
        broadcastVoiceRoomState(commId);
        break;
      }

      case 'revoke_speaker': {
        const commId = ws.currentRoomId;
        if (!commId) return;
        const comm = db.communities.find((c) => c.id === commId);
        const live = liveRooms.get(commId);
        if (!comm || !live || !isCommunityModerator(comm, ws.user)) return;

        const target = live.participants.get(msg.targetUserId);
        if (!target || target.role !== 'speaker') return;
        target.role = 'listener';
        target.micOn = false;
        target.camOn = false;
        target.speaking = false;
        sendWs(target.ws, { type: 'moved_to_audience', byName: ws.user.name });
        broadcastVoiceRoomState(commId);
        break;
      }

      case 'mute_speaker': {
        const commId = ws.currentRoomId;
        if (!commId) return;
        const comm = db.communities.find((c) => c.id === commId);
        const live = liveRooms.get(commId);
        if (!comm || !live || !isCommunityModerator(comm, ws.user)) return;

        const target = live.participants.get(msg.targetUserId);
        if (!target) return;
        target.micOn = false;
        target.speaking = false;
        sendWs(target.ws, { type: 'force_muted', byName: ws.user.name });
        broadcastVoiceRoomState(commId);
        break;
      }

      case 'step_down': {
        const commId = ws.currentRoomId;
        if (!commId) return;
        const live = liveRooms.get(commId);
        const me = live && live.participants.get(ws.user.id);
        if (!me || me.role !== 'speaker') return;
        me.role = 'listener';
        me.micOn = false;
        me.camOn = false;
        me.speaking = false;
        broadcastVoiceRoomState(commId);
        break;
      }

      case 'media_state': {
        const commId = ws.currentRoomId;
        if (!commId) return;
        const live = liveRooms.get(commId);
        const me = live && live.participants.get(ws.user.id);
        if (!me) return;

        const canSpeak = me.role === 'host' || me.role === 'speaker';
        if (!canSpeak) {
          me.micOn = false; me.camOn = false; me.speaking = false;
        } else {
          if (typeof msg.micOn === 'boolean') me.micOn = msg.micOn;
          if (typeof msg.camOn === 'boolean') me.camOn = msg.camOn;
          if (typeof msg.speaking === 'boolean') me.speaking = msg.speaking && me.micOn;
        }
        broadcastToVoiceRoom(commId, {
          type: 'participant_media_updated',
          userId: me.userId,
          micOn: me.micOn,
          camOn: me.camOn,
          speaking: me.speaking
        });
        break;
      }

      case 'webrtc_signal': {
        const commId = ws.currentRoomId;
        if (!commId) return;
        const live = liveRooms.get(commId);
        const target = live && live.participants.get(msg.targetUserId);
        if (!target) return;
        sendWs(target.ws, {
          type: 'webrtc_signal',
          fromUserId: ws.user.id,
          data: msg.data
        });
        break;
      }

      case 'reaction': {
        const commId = ws.currentRoomId;
        if (!commId) return;
        const allowed = ['👋', '👏', '❤️', '🔥', '🎉', '😂'];
        if (!allowed.includes(msg.emoji)) return;
        broadcastToVoiceRoom(commId, {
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
    removeUserFromCurrentVoiceRoom(ws);
  });
});

function startKeepAliveLoop() {
  if (!KEEP_ALIVE_TARGET) return;
  const healthUrl = `${KEEP_ALIVE_TARGET}/api/health`;
  setInterval(() => {
    fetch(healthUrl).catch(() => {});
  }, 10 * 60 * 1000);
}

(async () => {
  await initPersistence();
  bootstrapEnvAdmin();
  server.listen(PORT, () => {
    console.log(`${db.settings.siteName} server running at http://localhost:${PORT}`);
    startKeepAliveLoop();
  });
})();
