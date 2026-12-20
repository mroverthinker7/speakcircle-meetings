const http = require('http');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const AVATAR_COLORS = [
  '#4F46E5', '#0EA5E9', '#10B981', '#F59E0B',
  '#EC4899', '#8B5CF6', '#14B8A6', '#F97316'
];

const DEFAULT_SETTINGS = {
  siteName: 'SpeakCircle',
  tagline: 'Gather, talk, and share the stage together.',
  announcement: '',
  allowRegistrations: true,
  allowUserRooms: true,
  maintenanceMode: false,
  maxRoomsPerUser: 5,
  topics: ['General', 'Tech', 'Study', 'Hangout', 'Creative', 'Music']
};

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function normalizeSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const topics = Array.isArray(s.topics) && s.topics.length > 0
    ? s.topics.map((t) => String(t).trim().slice(0, 24)).filter(Boolean)
    : DEFAULT_SETTINGS.topics.slice();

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
    topics: topics.length > 0 ? topics : ['General']
  };
}

function loadDb() {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    const initial = {
      users: [],
      sessions: {},
      rooms: [],
      settings: { ...DEFAULT_SETTINGS },
      activityLog: []
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    const users = Array.isArray(parsed.users)
      ? parsed.users.map((u) => ({
          ...u,
          role: u.role === 'admin' ? 'admin' : 'user',
          banned: Boolean(u.banned)
        }))
      : [];
    return {
      users,
      sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
      rooms: Array.isArray(parsed.rooms) ? parsed.rooms : [],
      settings: normalizeSettings(parsed.settings),
      activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : []
    };
  } catch {
    return {
      users: [],
      sessions: {},
      rooms: [],
      settings: { ...DEFAULT_SETTINGS },
      activityLog: []
    };
  }
}

const db = loadDb();

function saveDb() {
  ensureDataDir();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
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

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role === 'admin' ? 'admin' : 'user',
    banned: Boolean(user.banned),
    avatarColor: user.avatarColor,
    createdAt: user.createdAt
  };
}

// Optional Admin bootstrap from environment variables (great for Render / cloud deployments)
function bootstrapEnvAdmin() {
  const envUsername = String(process.env.ADMIN_USERNAME || '').trim().toLowerCase();
  const envPassword = String(process.env.ADMIN_PASSWORD || '');
  const envName = String(process.env.ADMIN_NAME || 'Site Admin').trim();

  if (!envUsername) return;

  const existing = db.users.find((u) => u.username === envUsername);
  if (existing) {
    let changed = false;
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      changed = true;
    }
    if (existing.banned) {
      existing.banned = false;
      changed = true;
    }
    if (changed) saveDb();
    return;
  }

  if (envPassword.length >= 4) {
    const adminUser = {
      id: crypto.randomUUID(),
      name: envName || 'Site Admin',
      username: envUsername,
      role: 'admin',
      banned: false,
      passwordHash: hashPassword(envPassword),
      avatarColor: pickAvatarColor(envUsername),
      createdAt: Date.now()
    };
    db.users.push(adminUser);
    saveDb();
    console.log(`Bootstrapped admin account "@${envUsername}" from environment variables.`);
  }
}

bootstrapEnvAdmin();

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

// Live in-memory room state (participants, speak requests, chat, ws connections)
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

function serializeRoomSummary(room) {
  const live = liveRooms.get(room.id);
  const participants = live ? Array.from(live.participants.values()) : [];
  const speakerCount = participants.filter((p) => p.role === 'host' || p.role === 'speaker').length;
  const requestCount = participants.filter((p) => p.role === 'listener' && p.wantsToTalk).length;

  return {
    id: room.id,
    code: room.code,
    title: room.title,
    description: room.description,
    topic: room.topic,
    hostId: room.hostId,
    hostName: room.hostName,
    hostAvatarColor: room.hostAvatarColor,
    createdAt: room.createdAt,
    participantCount: participants.length,
    speakerCount,
    requestCount,
    participantsPreview: participants.slice(0, 5).map((p) => ({
      userId: p.userId,
      name: p.name,
      avatarColor: p.avatarColor,
      role: p.role
    }))
  };
}

function serializeRoomDetail(room) {
  const live = getOrCreateLiveRoom(room.id);
  const participants = Array.from(live.participants.values()).map((p) => ({
    userId: p.userId,
    name: p.name,
    username: p.username,
    isAdmin: Boolean(p.isAdmin),
    avatarColor: p.avatarColor,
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

function broadcastLobbyRooms() {
  const rooms = db.rooms
    .slice()
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(serializeRoomSummary);

  broadcastAllClients({ type: 'rooms_updated', rooms });
}

function broadcastSiteConfig() {
  broadcastAllClients({
    type: 'site_config_updated',
    settings: db.settings
  });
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

function forceCloseRoom(roomId, actorName = 'Host') {
  const idx = db.rooms.findIndex((r) => r.id === roomId);
  if (idx === -1) return null;
  const room = db.rooms[idx];

  broadcastToRoom(room.id, {
    type: 'room_ended',
    roomId: room.id,
    title: room.title,
    byName: actorName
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
// Express App
// =========================================================
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Health Check (used by Render / cloud hosting)
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    uptime: Math.floor(process.uptime()),
    rooms: db.rooms.length,
    onlineClients: allClients.size
  });
});

// Public Site Config (for branding, announcements, registration/maintenance flags)
app.get('/api/public/config', (req, res) => {
  res.json({
    settings: db.settings,
    hasUsers: db.users.length > 0
  });
});

// Auth Routes
app.post('/api/auth/register', (req, res) => {
  const isFirstUser = db.users.length === 0;

  if (!isFirstUser && db.settings.maintenanceMode) {
    return res.status(503).json({
      error: 'The site is currently in maintenance mode. Registrations are temporarily paused.'
    });
  }
  if (!isFirstUser && !db.settings.allowRegistrations) {
    return res.status(403).json({
      error: 'New registrations are currently closed by the site administrator.'
    });
  }

  const name = String(req.body.name || '').trim();
  const username = String(req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (name.length < 2 || name.length > 40) {
    return res.status(400).json({ error: 'Display name must be between 2 and 40 characters.' });
  }
  if (!/^[a-z0-9_]{3,24}$/.test(username)) {
    return res.status(400).json({
      error: 'Username must be 3–24 characters using letters, numbers, or underscores.'
    });
  }
  if (password.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters.' });
  }
  if (db.users.some((u) => u.username === username)) {
    return res.status(409).json({ error: 'That username is already taken. Try another one!' });
  }

  const user = {
    id: crypto.randomUUID(),
    name,
    username,
    role: isFirstUser ? 'admin' : 'user',
    banned: false,
    passwordHash: hashPassword(password),
    avatarColor: pickAvatarColor(username),
    createdAt: Date.now()
  };

  db.users.push(user);
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = user.id;
  saveDb();

  logActivity(
    isFirstUser ? 'admin_created' : 'user_registered',
    `${user.name} (@${user.username}) registered${isFirstUser ? ' as initial Site Admin' : ''}.`,
    user.name
  );

  return res.status(201).json({
    token,
    user: sanitizeUser(user),
    isFirstAdmin: isFirstUser
  });
});

app.post('/api/auth/login', (req, res) => {
  const username = String(req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  const user = db.users.find((u) => u.username === username);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid username or password.' });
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
  return res.json({
    user: sanitizeUser(req.user),
    settings: db.settings
  });
});

// Rooms Routes
app.get('/api/rooms', requireAuth, (req, res) => {
  const rooms = db.rooms
    .slice()
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(serializeRoomSummary);
  return res.json({ rooms });
});

app.post('/api/rooms', requireAuth, (req, res) => {
  if (!db.settings.allowUserRooms && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Room creation is currently limited to administrators.' });
  }

  const myActiveRooms = db.rooms.filter((r) => r.hostId === req.user.id).length;
  if (req.user.role !== 'admin' && myActiveRooms >= db.settings.maxRoomsPerUser) {
    return res.status(400).json({
      error: `You can host up to ${db.settings.maxRoomsPerUser} active rooms at a time.`
    });
  }

  const title = String(req.body.title || '').trim();
  const description = String(req.body.description || '').trim().slice(0, 220);
  const requestedTopic = String(req.body.topic || '').trim().slice(0, 24);
  const topic = requestedTopic || db.settings.topics[0] || 'General';

  if (title.length < 2 || title.length > 80) {
    return res.status(400).json({ error: 'Room title must be between 2 and 80 characters.' });
  }

  const code = crypto.randomBytes(3).toString('hex').toUpperCase();
  const room = {
    id: crypto.randomUUID(),
    code,
    title,
    description,
    topic,
    hostId: req.user.id,
    hostName: req.user.name,
    hostAvatarColor: req.user.avatarColor,
    createdAt: Date.now()
  };

  db.rooms.push(room);
  saveDb();
  getOrCreateLiveRoom(room.id);
  broadcastLobbyRooms();

  logActivity('room_created', `Created meeting room "${room.title}" (#${room.code}).`, req.user.name);

  return res.status(201).json({
    room: serializeRoomSummary(room)
  });
});

app.delete('/api/rooms/:id', requireAuth, (req, res) => {
  const room = db.rooms.find((r) => r.id === req.params.id);
  if (!room) {
    return res.status(404).json({ error: 'Meeting room not found.' });
  }
  if (!isRoomModerator(room, req.user)) {
    return res.status(403).json({ error: 'Only the host or an admin can end this meeting room.' });
  }

  forceCloseRoom(room.id, req.user.name);
  logActivity('room_ended', `Ended meeting room "${room.title}" (#${room.code}).`, req.user.name);

  return res.json({ ok: true });
});

// =========================================================
// Admin Panel Routes (requireAdmin)
// =========================================================
app.get('/api/admin/overview', requireAdmin, (req, res) => {
  const rooms = db.rooms
    .slice()
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(serializeRoomSummary);

  const users = db.users
    .slice()
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(sanitizeUser);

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
      activeRooms: rooms.length,
      onlineConnections: allClients.size,
      inRoomsCount: totalParticipants,
      pendingRequests: totalRequests
    },
    settings: db.settings,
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

  // If maintenance mode was just turned ON, gently disconnect non-admin users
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
  res.json({ settings: db.settings });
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
      return res.status(404).json({ error: 'Target room not found.' });
    }
    const live = getOrCreateLiveRoom(room.id);
    const entry = {
      id: crypto.randomUUID(),
      userId: req.user.id,
      name: `${req.user.name} (Admin)`,
      avatarColor: req.user.avatarColor,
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

  broadcastAllClients({
    type: 'admin_broadcast',
    message,
    fromName: req.user.name
  });
  logActivity('global_broadcast', `Broadcasted to all online users: ${message}`, req.user.name);
  return res.json({ ok: true });
});

app.post('/api/admin/users', requireAdmin, (req, res) => {
  const name = String(req.body.name || '').trim();
  const username = String(req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const role = req.body.role === 'admin' ? 'admin' : 'user';

  if (name.length < 2 || name.length > 40) {
    return res.status(400).json({ error: 'Display name must be 2–40 characters.' });
  }
  if (!/^[a-z0-9_]{3,24}$/.test(username)) {
    return res.status(400).json({ error: 'Username must be 3–24 characters (letters, numbers, underscores).' });
  }
  if (password.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters.' });
  }
  if (db.users.some((u) => u.username === username)) {
    return res.status(409).json({ error: 'Username already exists.' });
  }

  const user = {
    id: crypto.randomUUID(),
    name,
    username,
    role,
    banned: false,
    passwordHash: hashPassword(password),
    avatarColor: pickAvatarColor(username),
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

  // Keep live WS user role synced if online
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

  // Close rooms hosted by deleted user
  const hostedRoomIds = db.rooms.filter((r) => r.hostId === target.id).map((r) => r.id);
  hostedRoomIds.forEach((rid) => forceCloseRoom(rid, req.user.name));

  db.users.splice(idx, 1);
  saveDb();
  logActivity('user_deleted', `Deleted user @${target.username} (${target.name}).`, req.user.name);

  res.json({ ok: true });
});

app.post('/api/admin/rooms/end-all', requireAdmin, (req, res) => {
  const count = db.rooms.length;
  const ids = db.rooms.map((r) => r.id);
  ids.forEach((rid) => forceCloseRoom(rid, req.user.name));
  logActivity('all_rooms_ended', `Ended all ${count} active meeting rooms.`, req.user.name);
  res.json({ ok: true, endedCount: count });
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

  sendWs(ws, {
    type: 'connected',
    user: ws.user,
    settings: db.settings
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
        const room = db.rooms.find((r) => r.id === msg.roomId || r.code === msg.roomId);
        if (!room) {
          sendWs(ws, { type: 'error', message: 'This meeting room no longer exists.' });
          return;
        }

        if (ws.currentRoomId && ws.currentRoomId !== room.id) {
          removeUserFromCurrentRoom(ws);
        }

        const live = getOrCreateLiveRoom(room.id);
        const existing = live.participants.get(ws.user.id);
        const isHost = room.hostId === ws.user.id;
        const isAdmin = ws.user.role === 'admin';

        if (existing && existing.ws !== ws) {
          sendWs(existing.ws, {
            type: 'notice',
            message: 'You joined this room from another tab.'
          });
          existing.ws.currentRoomId = null;
        }

        // Host starts on stage; Admin joining another user's room also gets speaker access immediately
        const defaultRole = isHost ? 'host' : (isAdmin ? 'speaker' : 'listener');

        const participant = {
          userId: ws.user.id,
          name: ws.user.name,
          username: ws.user.username,
          isAdmin,
          avatarColor: ws.user.avatarColor,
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

        for (const p of live.participants.values()) {
          if (p.userId === room.hostId || p.isAdmin) {
            sendWs(p.ws, {
              type: 'talk_request_received',
              userId: me.userId,
              name: me.name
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
          avatarColor: ws.user.avatarColor,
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

server.listen(PORT, () => {
  console.log(`${db.settings.siteName} server running at http://localhost:${PORT}`);
});
