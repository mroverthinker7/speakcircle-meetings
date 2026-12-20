(() => {
  'use strict';

  const AVATAR_SWATCHES = [
    '#4F46E5', '#0EA5E9', '#10B981', '#F59E0B',
    '#EC4899', '#8B5CF6', '#14B8A6', '#F97316'
  ];

  // =========================================================
  // State
  // =========================================================
  const state = {
    token: null,
    user: null,
    ws: null,
    wsReconnectTimer: null,
    siteSettings: {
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
      rules: [],
      rulesQuiz: [],
      googleClientId: null,
      smtpConfigured: false,
      storageMode: 'local-json',
      googleDriveConfigured: false
    },
    hasUsers: true,
    openEvents: [],
    scheduledEvents: [],
    selectedTopic: 'All',
    searchQuery: '',
    createMode: 'open', // 'open' | 'scheduled'

    // Auth flow state
    pendingGmailEmail: null,
    pendingGoogleSignupToken: null,
    googleInitDone: false,

    // Main site notifications (auto-closed rooms, scheduled starts, broadcasts)
    notifications: [],
    unreadNotifications: 0,

    // Profile editor draft
    profileAvatarImage: '',
    profileAvatarColor: '#4F46E5',
    viewingPublicUsername: null,

    // Admin panel state
    adminData: null,
    adminTab: 'settings',
    adminUserSearch: '',
    adminQuizDraft: [],

    // Active event room
    currentRoom: null,
    hostPresent: false,
    participants: [],
    speakRequests: [],
    chat: [],
    activePanel: 'requests',
    unreadChat: 0,
    roomUnreadSpeakRequests: 0,

    // Local media & WebRTC
    localStream: null,
    audioTrack: null,
    videoTrack: null,
    micOn: false,
    camOn: false,
    localSpeaking: false,
    audioContext: null,
    vadRafId: null,
    peerConnections: new Map(),
    remoteStreams: new Map()
  };

  const ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ];

  // =========================================================
  // DOM Elements
  // =========================================================
  const $ = (id) => document.getElementById(id);

  const mainHeader = $('mainHeader');
  const mainNavLinks = $('mainNavLinks');
  const navHomeBtn = $('navHomeBtn');
  const navProfileBtn = $('navProfileBtn');
  const navAdminBtn = $('navAdminBtn');
  const navNotifBtn = $('navNotifBtn');
  const navNotifBadge = $('navNotifBadge');
  const notifDropdown = $('notifDropdown');
  const notifList = $('notifList');
  const notifEmpty = $('notifEmpty');

  const announcementBanner = $('announcementBanner');
  const announcementText = $('announcementText');
  const brandSiteName = $('brandSiteName');
  const authHeroTagline = $('authHeroTagline');
  const firstAdminNotice = $('firstAdminNotice');
  const registrationsClosedNotice = $('registrationsClosedNotice');
  const navUserMenu = $('navUserMenu');
  const navAdminBadge = $('navAdminBadge');
  const navCreateRoomBtn = $('navCreateRoomBtn');
  const navUserAvatar = $('navUserAvatar');
  const navUserName = $('navUserName');

  const authView = $('authView');
  const onboardingView = $('onboardingView');
  const meetingsView = $('meetingsView');
  const profileView = $('profileView');
  const userPageView = $('userPageView');
  const roomView = $('roomView');
  const adminView = $('adminView');

  const tabLogin = $('tabLogin');
  const tabRegister = $('tabRegister');
  const loginPanel = $('loginPanel');
  const registerPanel = $('registerPanel');
  const loginForm = $('loginForm');
  const registerForm = $('registerForm');
  const verifyCodeForm = $('verifyCodeForm');
  const googleCompleteForm = $('googleCompleteForm');
  const loginError = $('loginError');
  const registerError = $('registerError');
  const verifyCodeError = $('verifyCodeError');
  const googleCompleteError = $('googleCompleteError');

  const welcomeRulesModal = $('welcomeRulesModal');
  const welcomeModalMessage = $('welcomeModalMessage');
  const rulesStepCard = $('rulesStepCard');
  const quizStepCard = $('quizStepCard');
  const onboardingRulesList = $('onboardingRulesList');
  const rulesAgreeCheckbox = $('rulesAgreeCheckbox');
  const startQuizBtn = $('startQuizBtn');
  const quizQuestionsContainer = $('quizQuestionsContainer');
  const rulesQuizForm = $('rulesQuizForm');
  const quizError = $('quizError');

  const meetingsGrid = $('meetingsGrid');
  const meetingsEmpty = $('meetingsEmpty');
  const scheduledGrid = $('scheduledGrid');
  const scheduledEmpty = $('scheduledEmpty');
  const openEventsCount = $('openEventsCount');
  const scheduledEventsCount = $('scheduledEventsCount');
  const roomSearchInput = $('roomSearchInput');
  const topicFilterBar = $('topicFilterBar');

  const createRoomModal = $('createRoomModal');
  const createRoomForm = $('createRoomForm');
  const createRoomError = $('createRoomError');
  const modeOpenBtn = $('modeOpenBtn');
  const modeScheduledBtn = $('modeScheduledBtn');
  const scheduleTimeField = $('scheduleTimeField');
  const createRoomSubmitBtn = $('createRoomSubmitBtn');

  const roomTitleDisplay = $('roomTitleDisplay');
  const roomTopicDisplay = $('roomTopicDisplay');
  const roomCodeDisplay = $('roomCodeDisplay');
  const roomMetaDisplay = $('roomMetaDisplay');
  const endMeetingBtn = $('endMeetingBtn');
  const roomNotifBell = $('roomNotifBell');
  const roomBellBadge = $('roomBellBadge');
  const openStageAwayBanner = $('openStageAwayBanner');

  const promotedBanner = $('promotedBanner');
  const stageGrid = $('stageGrid');
  const stageCount = $('stageCount');
  const audienceGrid = $('audienceGrid');
  const audienceCount = $('audienceCount');
  const audienceEmpty = $('audienceEmpty');
  const reactionsLayer = $('reactionsLayer');

  const roomSidebar = $('roomSidebar');
  const requestsBadge = $('requestsBadge');
  const peopleBadge = $('peopleBadge');
  const chatUnreadBadge = $('chatUnreadBadge');
  const requestsIntro = $('requestsIntro');
  const speakRequestsList = $('speakRequestsList');
  const requestsEmpty = $('requestsEmpty');
  const peopleList = $('peopleList');
  const chatMessages = $('chatMessages');
  const chatForm = $('chatForm');
  const chatInput = $('chatInput');

  const btnMic = $('btnMic');
  const micIcon = $('micIcon');
  const micLabel = $('micLabel');
  const btnCam = $('btnCam');
  const camIcon = $('camIcon');
  const camLabel = $('camLabel');
  const btnSpeakAction = $('btnSpeakAction');
  const speakActionIcon = $('speakActionIcon');
  const speakActionLabel = $('speakActionLabel');
  const btnReact = $('btnReact');
  const reactionTray = $('reactionTray');
  const btnToggleSidebar = $('btnToggleSidebar');
  const mobilePanelDot = $('mobilePanelDot');
  const btnLeave = $('btnLeave');
  const remoteAudioContainer = $('remoteAudioContainer');

  // =========================================================
  // Helpers
  // =========================================================
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getInitials(name) {
    const parts = String(name || 'U').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function renderAvatarHtml(userLike, sizeClass = 'avatar-sm', extraAttrs = '') {
    const name = (userLike && (userLike.name || userLike.hostName)) || 'User';
    const color = (userLike && (userLike.avatarColor || userLike.hostAvatarColor)) || '#4F46E5';
    const img = (userLike && (userLike.avatarImage || userLike.hostAvatarImage)) || '';
    if (img) {
      return `<span class="avatar ${sizeClass}" style="background:${escapeHtml(color)}" ${extraAttrs}><img src="${escapeHtml(img)}" alt="${escapeHtml(name)}" /></span>`;
    }
    return `<span class="avatar ${sizeClass}" style="background:${escapeHtml(color)}" ${extraAttrs}>${escapeHtml(getInitials(name))}</span>`;
  }

  function setAvatarElement(el, userLike) {
    if (!el) return;
    const name = (userLike && userLike.name) || 'User';
    const color = (userLike && userLike.avatarColor) || '#4F46E5';
    const img = (userLike && userLike.avatarImage) || '';
    el.style.backgroundColor = color;
    if (img) {
      el.innerHTML = `<img src="${escapeHtml(img)}" alt="${escapeHtml(name)}" />`;
    } else {
      el.textContent = getInitials(name);
    }
  }

  function formatTime(ts) {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function formatDateTime(ts) {
    const d = new Date(ts);
    return d.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function formatRelativeCountdown(ts) {
    const diff = ts - Date.now();
    if (diff <= 0) return 'Starting now...';
    const mins = Math.ceil(diff / 60000);
    if (mins < 60) return `Starts in ${mins} min`;
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    if (hrs < 24) return `Starts in ${hrs}h ${rem}m`;
    const days = Math.floor(hrs / 24);
    return `Starts in ${days}d ${hrs % 24}h`;
  }

  function showToast(message, variant = 'info') {
    const container = $('toastContainer');
    const el = document.createElement('div');
    el.className = `toast toast-${variant}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(16px)';
      el.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 3600);
  }

  function getStoredToken() {
    return sessionStorage.getItem('sc_token') || null;
  }

  function saveToken(token) {
    state.token = token;
    if (token) {
      sessionStorage.setItem('sc_token', token);
    } else {
      sessionStorage.removeItem('sc_token');
    }
  }

  async function apiFetch(url, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (state.token) {
      headers.Authorization = `Bearer ${state.token}`;
    }
    const res = await fetch(url, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || 'Something went wrong.');
      err.data = data;
      err.status = res.status;
      throw err;
    }
    return data;
  }

  // Live unique username checker helper
  function bindUsernameChecker(inputEl, hintEl) {
    let timer = null;
    inputEl.addEventListener('input', () => {
      const val = inputEl.value.trim().toLowerCase();
      clearTimeout(timer);
      if (!val) {
        hintEl.classList.add('hidden');
        return;
      }
      timer = setTimeout(async () => {
        try {
          const data = await apiFetch(`/api/auth/check-username?username=${encodeURIComponent(val)}`);
          hintEl.textContent = data.available ? `✓ @${val} is available` : `✕ ${data.reason}`;
          hintEl.className = `field-hint ${data.available ? 'ok' : 'bad'}`;
        } catch {
          hintEl.classList.add('hidden');
        }
      }, 280);
    });
  }

  // =========================================================
  // Theme (Light & Dark)
  // =========================================================
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('sc_theme', theme);
    document.querySelectorAll('.theme-label').forEach((el) => {
      el.textContent = theme === 'dark' ? 'Light' : 'Dark';
    });
  }

  function initTheme() {
    const saved = localStorage.getItem('sc_theme');
    if (saved === 'light' || saved === 'dark') {
      applyTheme(saved);
    } else {
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      applyTheme(prefersDark ? 'dark' : 'light');
    }

    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') || 'light';
        applyTheme(current === 'dark' ? 'light' : 'dark');
      });
    });
  }

  // =========================================================
  // Site Settings, Branding & Google Identity Services
  // =========================================================
  function applySiteSettings(settings) {
    if (!settings) return;
    state.siteSettings = { ...state.siteSettings, ...settings };

    const name = state.siteSettings.siteName || 'SpeakCircle';
    document.title = `${name} — Open & Scheduled Events`;
    if (brandSiteName) brandSiteName.textContent = name;
    if (authHeroTagline) authHeroTagline.textContent = state.siteSettings.tagline || '';

    const mins = state.siteSettings.emptyRoomTimeoutMinutes || 10;
    const timeoutHint = $('emptyTimeoutHint');
    if (timeoutHint) {
      timeoutHint.textContent = `Empty rooms auto-close after ${mins} min with no visitors`;
    }

    const bannerText = (state.siteSettings.announcement || '').trim();
    const maintText = state.siteSettings.maintenanceMode
      ? '⚠️ Maintenance Mode is active — only Administrators can access the site right now.'
      : '';
    const displayBanner = maintText || bannerText;
    if (displayBanner) {
      announcementText.textContent = displayBanner;
      announcementBanner.classList.remove('hidden');
    } else {
      announcementBanner.classList.add('hidden');
    }

    if (firstAdminNotice) {
      firstAdminNotice.classList.toggle('hidden', state.hasUsers);
    }
    if (registrationsClosedNotice) {
      registrationsClosedNotice.classList.toggle('hidden', !state.hasUsers || state.siteSettings.allowRegistrations);
    }

    const canCreate = !state.user || state.user.role === 'admin' || state.siteSettings.allowUserRooms;
    [navCreateRoomBtn, $('heroCreateRoomBtn'), $('emptyCreateRoomBtn')].forEach((btn) => {
      if (btn) btn.classList.toggle('hidden', !canCreate);
    });

    const topics = Array.isArray(state.siteSettings.topics) && state.siteSettings.topics.length > 0
      ? state.siteSettings.topics
      : ['General'];

    if (!topics.includes(state.selectedTopic) && state.selectedTopic !== 'All') {
      state.selectedTopic = 'All';
    }

    if (topicFilterBar) {
      topicFilterBar.innerHTML = ['All', ...topics].map((t) =>
        `<button type="button" class="topic-pill${state.selectedTopic === t ? ' active' : ''}" data-topic="${escapeHtml(t)}">${escapeHtml(t)}</button>`
      ).join('');
    }

    const topicSelect = $('newRoomTopic');
    if (topicSelect) {
      const prev = topicSelect.value;
      topicSelect.innerHTML = topics.map((t) =>
        `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`
      ).join('');
      if (topics.includes(prev)) topicSelect.value = prev;
    }

    initGoogleSignInButtons();
  }

  function initGoogleSignInButtons() {
    const clientId = state.siteSettings.googleClientId;
    if (!clientId || state.googleInitDone) return;
    if (!window.google || !window.google.accounts || !window.google.accounts.id) {
      setTimeout(initGoogleSignInButtons, 600);
      return;
    }

    state.googleInitDone = true;
    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: handleGoogleCredentialResponse
    });

    const signInSlot = $('googleSignInSlot');
    const signUpSlot = $('googleSignUpSlot');
    if (signInSlot) {
      signInSlot.innerHTML = '';
      window.google.accounts.id.renderButton(signInSlot, {
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        width: 340,
        shape: 'pill'
      });
    }
    if (signUpSlot) {
      signUpSlot.innerHTML = '';
      window.google.accounts.id.renderButton(signUpSlot, {
        theme: 'outline',
        size: 'large',
        text: 'signup_with',
        width: 340,
        shape: 'pill'
      });
    }
  }

  async function loadPublicConfig() {
    try {
      const data = await apiFetch('/api/public/config');
      state.hasUsers = Boolean(data.hasUsers);
      applySiteSettings(data.settings);
    } catch {
      // Offline fallback
    }
  }

  // =========================================================
  // Views & Navigation
  // =========================================================
  function showView(viewName) {
    authView.classList.toggle('hidden', viewName !== 'auth');
    onboardingView.classList.toggle('hidden', viewName !== 'onboarding');
    meetingsView.classList.toggle('hidden', viewName !== 'meetings');
    profileView.classList.toggle('hidden', viewName !== 'profile');
    userPageView.classList.toggle('hidden', viewName !== 'userPage');
    roomView.classList.toggle('hidden', viewName !== 'room');
    adminView.classList.toggle('hidden', viewName !== 'admin');
    mainHeader.classList.toggle('hidden', viewName === 'room');

    if (state.user) {
      const isAdmin = state.user.role === 'admin';
      const unlocked = Boolean(state.user.rulesPassed);
      navUserMenu.classList.remove('hidden');
      mainNavLinks.classList.toggle('hidden', !unlocked);
      navAdminBtn.classList.toggle('hidden', !isAdmin || !unlocked);
      navAdminBadge.classList.toggle('hidden', !isAdmin);
      navCreateRoomBtn.classList.toggle('hidden', !unlocked || (!isAdmin && !state.siteSettings.allowUserRooms));
      navUserName.textContent = state.user.name;
      setAvatarElement(navUserAvatar, state.user);

      navHomeBtn.classList.toggle('active', viewName === 'meetings');
      navProfileBtn.classList.toggle('active', viewName === 'profile');
      navAdminBtn.classList.toggle('active', viewName === 'admin');
    } else {
      navUserMenu.classList.add('hidden');
      mainNavLinks.classList.add('hidden');
    }
  }

  function parseRoute() {
    const hash = window.location.hash || '#/';
    const roomMatch = hash.match(/^#\/room\/([^/?#]+)/);
    if (roomMatch) return { name: 'room', param: decodeURIComponent(roomMatch[1]) };
    const userMatch = hash.match(/^#\/u\/([^/?#]+)/);
    if (userMatch) return { name: 'userPage', param: decodeURIComponent(userMatch[1]) };
    if (hash === '#/profile') return { name: 'profile' };
    if (hash === '#/admin') return { name: 'admin' };
    return { name: 'meetings' };
  }

  function navigateHome() {
    if (state.currentRoom) {
      leaveCurrentRoom();
      return;
    }
    window.location.hash = '#/';
    showView('meetings');
    loadRooms();
  }

  navHomeBtn.addEventListener('click', navigateHome);
  $('brandLink').addEventListener('click', (e) => {
    if (!state.user) return;
    e.preventDefault();
    if (!state.user.rulesPassed) return;
    navigateHome();
  });
  navProfileBtn.addEventListener('click', () => openProfileEditor());
  $('navUserChip').addEventListener('click', () => {
    if (state.user && state.user.rulesPassed) openProfileEditor();
  });

  // Global delegated handler for clicking any user's name/avatar to open their Public User Page
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-user-page]');
    if (!trigger) return;
    e.preventDefault();
    e.stopPropagation();
    const uname = trigger.dataset.userPage;
    if (uname && state.user && state.user.rulesPassed) {
      openPublicUserPage(uname);
    }
  });

  // =========================================================
  // WebSocket Connection
  // =========================================================
  function connectWebSocket() {
    if (!state.token) return;
    if (state.ws && (state.ws.readyState === WebSocket.OPEN || state.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws?token=${encodeURIComponent(state.token)}`);
    state.ws = ws;

    ws.addEventListener('open', () => {
      if (state.wsReconnectTimer) {
        clearTimeout(state.wsReconnectTimer);
        state.wsReconnectTimer = null;
      }
      const route = parseRoute();
      const targetRoomId = state.currentRoom ? state.currentRoom.id : (route.name === 'room' ? route.param : null);
      if (targetRoomId && state.user && state.user.rulesPassed) {
        sendWs({ type: 'join_room', roomId: targetRoomId });
      }
    });

    ws.addEventListener('message', (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }
      handleWsMessage(msg);
    });

    ws.addEventListener('close', (event) => {
      state.ws = null;
      if (event.code === 4001) {
        handleLogoutLocal();
        return;
      }
      if (state.token && !state.wsReconnectTimer) {
        state.wsReconnectTimer = setTimeout(() => {
          state.wsReconnectTimer = null;
          connectWebSocket();
        }, 2000);
      }
    });
  }

  function sendWs(payload) {
    if (state.ws && state.ws.readyState === WebSocket.OPEN) {
      state.ws.send(JSON.stringify(payload));
    }
  }

  function handleWsMessage(msg) {
    switch (msg.type) {
      case 'connected':
        if (msg.settings) applySiteSettings(msg.settings);
        if (typeof msg.unreadNotifications === 'number') {
          state.unreadNotifications = msg.unreadNotifications;
          updateMainNotifBadge();
        }
        break;

      case 'site_config_updated':
        applySiteSettings(msg.settings);
        break;

      case 'notification_received':
        if (msg.notification) {
          state.notifications.unshift(msg.notification);
          state.unreadNotifications = msg.unreadCount ?? (state.unreadNotifications + 1);
          updateMainNotifBadge();
          renderMainNotifications();
          showToast(`🔔 ${msg.notification.title}: ${msg.notification.message}`, 'info');
        }
        break;

      case 'admin_broadcast':
        showToast(`📢 ${msg.fromName} (Admin): ${msg.message}`, 'warn');
        break;

      case 'user_updated':
        if (msg.user && state.user && msg.user.id === state.user.id) {
          state.user = msg.user;
          const r = parseRoute();
          showView(state.currentRoom ? 'room' : r.name);
        }
        break;

      case 'force_logout':
        showToast(msg.message || 'Your session was ended.', 'error');
        handleLogoutLocal();
        break;

      case 'rooms_updated':
        state.openEvents = msg.openEvents || msg.rooms || [];
        state.scheduledEvents = msg.scheduledEvents || [];
        renderMeetings();
        if (!adminView.classList.contains('hidden')) {
          loadAdminOverview();
        }
        break;

      case 'room_state':
        handleRoomState(msg);
        break;

      case 'peer_joined':
        showToast(`${msg.name} joined the event.`, 'info');
        if (msg.userId !== state.user.id && hasActiveLocalMedia()) {
          ensurePeerConnection(msg.userId, true);
        }
        break;

      case 'peer_left':
        closePeerConnection(msg.userId);
        break;

      case 'talk_request_received':
        // Ring ONLY the in-room notification bell (not the main notifications page!)
        state.roomUnreadSpeakRequests += 1;
        updateRoomBell();
        showToast(`🔔 ${msg.name} wants to speak! Click the room bell to accept.`, 'warn');
        if (state.activePanel !== 'requests') {
          mobilePanelDot.classList.remove('hidden');
        }
        break;

      case 'promoted_to_speaker':
        showToast(`🎉 ${msg.byName} accepted your request! Your mic & camera are unlocked.`, 'success');
        promotedBanner.classList.remove('hidden');
        break;

      case 'talk_request_declined':
        showToast('Your request to talk was declined by the host.', 'info');
        break;

      case 'moved_to_audience':
        showToast(`${msg.byName} moved you back to the audience.`, 'info');
        stopAllLocalMedia();
        promotedBanner.classList.add('hidden');
        break;

      case 'force_muted':
        showToast(`${msg.byName} muted your microphone.`, 'warn');
        setMicState(false);
        break;

      case 'participant_media_updated': {
        const p = state.participants.find((item) => item.userId === msg.userId);
        if (p) {
          p.micOn = msg.micOn;
          p.camOn = msg.camOn;
          p.speaking = msg.speaking;
          updateSpeakerTileMediaIndicators(p);
        }
        break;
      }

      case 'webrtc_signal':
        handleWebRtcSignal(msg.fromUserId, msg.data);
        break;

      case 'chat_message':
        state.chat.push(msg.message);
        appendChatMessage(msg.message);
        if (state.activePanel !== 'chat') {
          state.unreadChat += 1;
          updateChatBadge();
        }
        break;

      case 'reaction':
        spawnFloatingReaction(msg.emoji, msg.name);
        break;

      case 'room_ended':
        showToast(msg.reason || `Event "${msg.title}" was ended.`, 'warn');
        cleanupRoomSession();
        window.location.hash = '#/';
        showView('meetings');
        loadRooms();
        break;

      case 'error':
        showToast(msg.message || 'Action failed.', 'error');
        if (!state.currentRoom) {
          window.location.hash = '#/';
          showView('meetings');
        }
        break;

      default:
        break;
    }
  }

  // =========================================================
  // Main Site Notifications Bell (Dropdown)
  // =========================================================
  function updateMainNotifBadge() {
    navNotifBadge.textContent = String(state.unreadNotifications);
    navNotifBadge.classList.toggle('hidden', state.unreadNotifications === 0);
    navNotifBtn.classList.toggle('has-unread', state.unreadNotifications > 0);
  }

  async function loadMainNotifications() {
    if (!state.token) return;
    try {
      const data = await apiFetch('/api/notifications');
      state.notifications = data.notifications || [];
      state.unreadNotifications = data.unreadCount || 0;
      updateMainNotifBadge();
      renderMainNotifications();
    } catch {
      // Ignore
    }
  }

  function renderMainNotifications() {
    if (state.notifications.length === 0) {
      notifList.innerHTML = '';
      notifEmpty.classList.remove('hidden');
      return;
    }
    notifEmpty.classList.add('hidden');
    notifList.innerHTML = state.notifications.map((n) => `
      <div class="notif-item${n.read ? '' : ' is-unread'}" data-notif-id="${escapeHtml(n.id)}" data-notif-room="${escapeHtml(n.roomId || '')}">
        <strong>${escapeHtml(n.title)}</strong>
        <p>${escapeHtml(n.message)}</p>
        <time>${formatDateTime(n.createdAt)}</time>
      </div>
    `).join('');
  }

  navNotifBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpening = notifDropdown.classList.contains('hidden');
    notifDropdown.classList.toggle('hidden');
    if (isOpening) loadMainNotifications();
  });

  $('markAllReadBtn').addEventListener('click', async () => {
    try {
      await apiFetch('/api/notifications/read-all', { method: 'POST' });
      state.notifications.forEach((n) => { n.read = true; });
      state.unreadNotifications = 0;
      updateMainNotifBadge();
      renderMainNotifications();
    } catch {
      // Ignore
    }
  });

  notifList.addEventListener('click', async (e) => {
    const item = e.target.closest('.notif-item');
    if (!item) return;
    const id = item.dataset.notifId;
    const roomId = item.dataset.notifRoom;
    try {
      const data = await apiFetch(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' });
      const local = state.notifications.find((n) => n.id === id);
      if (local) local.read = true;
      state.unreadNotifications = data.unreadCount ?? 0;
      updateMainNotifBadge();
      renderMainNotifications();
    } catch {
      // Ignore
    }
    notifDropdown.classList.add('hidden');
    if (roomId && state.user && state.user.rulesPassed) {
      enterRoom(roomId);
    }
  });

  document.addEventListener('click', (e) => {
    if (!notifDropdown.contains(e.target) && !navNotifBtn.contains(e.target)) {
      notifDropdown.classList.add('hidden');
    }
  });

  // =========================================================
  // Auth Handlers (Gmail 5-Digit Code + Google Sign-In/Up)
  // =========================================================
  bindUsernameChecker($('regUsername'), $('regUsernameHint'));
  bindUsernameChecker($('googleUsernameInput'), $('googleUsernameHint'));
  bindUsernameChecker($('profUsername'), $('profUsernameHint'));

  function switchAuthTab(mode) {
    const isLogin = mode === 'login';
    tabLogin.classList.toggle('active', isLogin);
    tabLogin.setAttribute('aria-selected', String(isLogin));
    tabRegister.classList.toggle('active', !isLogin);
    tabRegister.setAttribute('aria-selected', String(!isLogin));
    loginPanel.classList.toggle('hidden', !isLogin);
    registerPanel.classList.toggle('hidden', isLogin);
    loginError.classList.add('hidden');
    registerError.classList.add('hidden');
    verifyCodeError.classList.add('hidden');
    googleCompleteError.classList.add('hidden');
  }

  tabLogin.addEventListener('click', () => switchAuthTab('login'));
  tabRegister.addEventListener('click', () => switchAuthTab('register'));

  // Fallback Google button click when GOOGLE_CLIENT_ID is not configured yet
  function handleFallbackGoogleClick() {
    if (!state.siteSettings.googleClientId) {
      showToast('Google Sign-In needs GOOGLE_CLIENT_ID added in Render Environment Variables. Use Gmail registration below for now!', 'warn');
    } else if (window.google && window.google.accounts && window.google.accounts.id) {
      window.google.accounts.id.prompt();
    }
  }

  $('fallbackGoogleSignInBtn').addEventListener('click', handleFallbackGoogleClick);
  $('fallbackGoogleSignUpBtn').addEventListener('click', handleFallbackGoogleClick);

  async function handleGoogleCredentialResponse(response) {
    if (!response || !response.credential) return;
    try {
      const data = await apiFetch('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ idToken: response.credential })
      });

      if (data.needsUsername) {
        // Brand-new Google user -> NO 5-digit code needed! Welcome & choose unique username
        state.pendingGoogleSignupToken = data.googleSignupToken;
        switchAuthTab('register');
        registerForm.classList.add('hidden');
        verifyCodeForm.classList.add('hidden');
        googleCompleteForm.classList.remove('hidden');
        $('googleWelcomeBanner').textContent = `Welcome, ${data.name}! You're verified with Google (${data.email})—choose your unique username to finish.`;
        $('googleNameInput').value = data.name || '';
        $('googleUsernameInput').value = data.suggestedUsername || '';
        showToast(`Welcome, ${data.name}! Pick your unique username to continue.`, 'success');
      } else {
        onAuthenticated(data.token, data.user, false);
        showToast(`Welcome back, ${data.user.name}!`, 'success');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  googleCompleteForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    googleCompleteError.classList.add('hidden');
    try {
      const data = await apiFetch('/api/auth/google/complete', {
        method: 'POST',
        body: JSON.stringify({
          googleSignupToken: state.pendingGoogleSignupToken,
          name: $('googleNameInput').value.trim(),
          username: $('googleUsernameInput').value.trim()
        })
      });
      state.pendingGoogleSignupToken = null;
      state.hasUsers = true;
      googleCompleteForm.classList.add('hidden');
      registerForm.classList.remove('hidden');
      onAuthenticated(data.token, data.user, true);
      showToast(`Welcome to ${state.siteSettings.siteName}, ${data.user.name}!`, 'success');
    } catch (err) {
      googleCompleteError.textContent = err.message;
      googleCompleteError.classList.remove('hidden');
    }
  });

  // Standard Login (Gmail or Username + Password)
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.classList.add('hidden');
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: $('loginIdentifier').value.trim(),
          password: $('loginPassword').value
        })
      });
      onAuthenticated(data.token, data.user, false);
      showToast(`Welcome back, ${data.user.name}!`, 'success');
    } catch (err) {
      loginError.textContent = err.message;
      loginError.classList.remove('hidden');
    }
  });

  // Step 1 of Gmail Registration: Send 5-Digit Verification Code
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    registerError.classList.add('hidden');

    const name = $('regName').value.trim();
    const username = $('regUsername').value.trim();
    const email = $('regEmail').value.trim();
    const password = $('regPassword').value;

    try {
      const data = await apiFetch('/api/auth/request-gmail-code', {
        method: 'POST',
        body: JSON.stringify({ name, username, email, password })
      });

      state.pendingGmailEmail = data.email;
      registerForm.classList.add('hidden');
      verifyCodeForm.classList.remove('hidden');
      $('verifyCodeInput').value = '';
      $('verifyCodeInput').focus();

      if (data.deliveryMode === 'email') {
        $('verifyCodeInfo').textContent = `We emailed a 5-digit verification code to ${data.email}. Check your Gmail inbox!`;
        $('previewCodeBanner').classList.add('hidden');
        showToast(`5-digit code sent to ${data.email}!`, 'success');
      } else {
        $('verifyCodeInfo').textContent = `Enter the 5-digit code to verify ${data.email}.`;
        $('previewCodeBanner').innerHTML = `<strong>Demo / Preview Mode (SMTP not set yet):</strong> Your 5-digit code is <strong>${escapeHtml(data.previewCode)}</strong>. Add <code>SMTP_USER</code> &amp; <code>SMTP_PASS</code> in Render for real Gmail delivery.`;
        $('previewCodeBanner').classList.remove('hidden');
      }
    } catch (err) {
      registerError.textContent = err.message;
      registerError.classList.remove('hidden');
    }
  });

  $('backToRegisterBtn').addEventListener('click', () => {
    verifyCodeForm.classList.add('hidden');
    registerForm.classList.remove('hidden');
    verifyCodeError.classList.add('hidden');
  });

  // Step 2 of Gmail Registration: Verify 5-Digit Code & Create Account
  verifyCodeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    verifyCodeError.classList.add('hidden');
    try {
      const data = await apiFetch('/api/auth/verify-gmail-register', {
        method: 'POST',
        body: JSON.stringify({
          email: state.pendingGmailEmail,
          code: $('verifyCodeInput').value.trim()
        })
      });
      state.pendingGmailEmail = null;
      state.hasUsers = true;
      verifyCodeForm.classList.add('hidden');
      registerForm.classList.remove('hidden');
      onAuthenticated(data.token, data.user, true);
      if (data.isFirstAdmin) {
        showToast('🛡️ Gmail verified! Your first account has Site Admin privileges.', 'success');
      }
    } catch (err) {
      verifyCodeError.textContent = err.message;
      verifyCodeError.classList.remove('hidden');
    }
  });

  function onAuthenticated(token, user, justRegistered = false) {
    saveToken(token);
    state.user = user;
    loginForm.reset();
    registerForm.reset();
    verifyCodeForm.reset();
    connectWebSocket();
    loadMainNotifications();

    // If user has not read rules & passed the simple quiz yet -> show centered welcome popup + onboarding!
    if (!user.rulesPassed) {
      openRulesOnboarding(justRegistered || true);
      return;
    }

    loadRooms();
    const route = parseRoute();
    if (route.name === 'room') {
      enterRoom(route.param);
    } else if (route.name === 'profile') {
      openProfileEditor();
    } else if (route.name === 'userPage') {
      openPublicUserPage(route.param);
    } else if (route.name === 'admin' && user.role === 'admin') {
      openAdminPanel();
    } else {
      showView('meetings');
    }
  }

  async function handleLogout() {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore
    }
    handleLogoutLocal();
    showToast('You have logged out.', 'info');
  }

  function handleLogoutLocal() {
    cleanupRoomSession();
    if (state.ws) {
      state.ws.close();
      state.ws = null;
    }
    saveToken(null);
    state.user = null;
    state.openEvents = [];
    state.scheduledEvents = [];
    state.notifications = [];
    state.unreadNotifications = 0;
    welcomeRulesModal.classList.add('hidden');
    notifDropdown.classList.add('hidden');
    window.location.hash = '#/';
    showView('auth');
  }

  $('logoutBtn').addEventListener('click', handleLogout);

  // =========================================================
  // Onboarding: Centered Welcome Modal -> Rules -> Simple Quiz
  // =========================================================
  function openRulesOnboarding(showCenterPopup = true) {
    showView('onboarding');
    rulesStepCard.classList.remove('hidden');
    quizStepCard.classList.add('hidden');
    rulesAgreeCheckbox.checked = false;
    startQuizBtn.disabled = true;
    quizError.classList.add('hidden');

    const rules = state.siteSettings.rules || [];
    onboardingRulesList.innerHTML = rules.map((r) => `<li><span>${escapeHtml(r)}</span></li>`).join('');

    welcomeModalMessage.textContent = state.siteSettings.welcomeRulesMessage ||
      "We are very happy that you wish to join our circle of cultured and knowledgeable people. However, before entering, please read our website's rules and pass a simple quiz to confirm that you have understood them.";

    welcomeRulesModal.classList.toggle('hidden', !showCenterPopup);
  }

  $('proceedToRulesBtn').addEventListener('click', () => {
    welcomeRulesModal.classList.add('hidden');
  });

  rulesAgreeCheckbox.addEventListener('change', () => {
    startQuizBtn.disabled = !rulesAgreeCheckbox.checked;
  });

  startQuizBtn.addEventListener('click', () => {
    const quiz = state.siteSettings.rulesQuiz || [];
    quizQuestionsContainer.innerHTML = quiz.map((q, qIdx) => `
      <div class="quiz-question-card" data-q-idx="${qIdx}">
        <h3>${qIdx + 1}. ${escapeHtml(q.question)}</h3>
        <div class="quiz-options">
          ${(q.options || []).map((opt, optIdx) => `
            <label class="quiz-option">
              <input type="radio" name="quiz_q_${qIdx}" value="${optIdx}" required />
              <span>${escapeHtml(opt)}</span>
            </label>
          `).join('')}
        </div>
      </div>
    `).join('');
    quizError.classList.add('hidden');
    rulesStepCard.classList.add('hidden');
    quizStepCard.classList.remove('hidden');
  });

  $('backToRulesBtn').addEventListener('click', () => {
    quizStepCard.classList.add('hidden');
    rulesStepCard.classList.remove('hidden');
  });

  rulesQuizForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    quizError.classList.add('hidden');
    const quiz = state.siteSettings.rulesQuiz || [];
    const answers = [];

    for (let i = 0; i < quiz.length; i++) {
      const chosen = rulesQuizForm.querySelector(`input[name="quiz_q_${i}"]:checked`);
      if (!chosen) {
        quizError.textContent = 'Please answer every question before submitting.';
        quizError.classList.remove('hidden');
        return;
      }
      answers.push(Number(chosen.value));
    }

    document.querySelectorAll('.quiz-question-card').forEach((el) => el.classList.remove('is-wrong'));

    try {
      const data = await apiFetch('/api/auth/complete-rules', {
        method: 'POST',
        body: JSON.stringify({ answers })
      });
      state.user = data.user;
      showToast(`🎉 Congratulations, ${state.user.name}! Welcome to ${state.siteSettings.siteName}!`, 'success');
      loadRooms();
      window.location.hash = '#/';
      showView('meetings');
    } catch (err) {
      quizError.textContent = err.message;
      quizError.classList.remove('hidden');
      if (err.data && Array.isArray(err.data.wrongIndices)) {
        err.data.wrongIndices.forEach((idx) => {
          const card = quizQuestionsContainer.querySelector(`.quiz-question-card[data-q-idx="${idx}"]`);
          if (card) card.classList.add('is-wrong');
        });
      }
    }
  });

  // =========================================================
  // Home View: Open Events & Scheduled Events
  // =========================================================
  async function loadRooms() {
    if (!state.token || !state.user || !state.user.rulesPassed) return;
    try {
      const data = await apiFetch('/api/rooms');
      state.openEvents = data.openEvents || data.rooms || [];
      state.scheduledEvents = data.scheduledEvents || [];
      renderMeetings();
    } catch (err) {
      if (err.data && err.data.requiresRules) {
        openRulesOnboarding(true);
        return;
      }
      showToast(err.message, 'error');
    }
  }

  function filterEventList(list) {
    const q = state.searchQuery.toLowerCase();
    return (list || []).filter((room) => {
      const matchesTopic = state.selectedTopic === 'All' || room.topic === state.selectedTopic;
      const matchesSearch = !q ||
        room.title.toLowerCase().includes(q) ||
        (room.description || '').toLowerCase().includes(q) ||
        (room.hostName || '').toLowerCase().includes(q) ||
        (room.hostUsername || '').toLowerCase().includes(q) ||
        room.topic.toLowerCase().includes(q) ||
        room.code.toLowerCase().includes(q);
      return matchesTopic && matchesSearch;
    });
  }

  function renderEventCardHtml(room) {
    const isHost = state.user && room.hostId === state.user.id;
    const canDelete = isHost || (state.user && state.user.role === 'admin');
    const isScheduled = room.status === 'scheduled';
    const hostClickAttr = room.hostUsername ? `data-user-page="${escapeHtml(room.hostUsername)}"` : '';

    const avatarsHtml = (room.participantsPreview || [])
      .map((p) => renderAvatarHtml(p, 'avatar-xs', `title="${escapeHtml(p.name)}"`))
      .join('');

    const reqBadge = !isScheduled && room.requestCount > 0
      ? `<span class="hand-badge">✋ ${room.requestCount} waiting</span>`
      : '';

    return `
      <article class="meeting-card">
        <div class="meeting-card-top">
          ${isScheduled
            ? `<span class="scheduled-pill">📅 SCHEDULED</span>`
            : `<span class="live-pill"><span class="live-dot"></span> OPEN</span>`}
          <div style="display:flex;gap:0.4rem;align-items:center;">
            <span class="topic-tag">${escapeHtml(room.topic)}</span>
            <span class="code-tag">#${escapeHtml(room.code)}</span>
          </div>
        </div>

        <div>
          <h3>${escapeHtml(room.title)}</h3>
          ${room.description ? `<p class="meeting-desc">${escapeHtml(room.description)}</p>` : ''}
        </div>

        ${isScheduled && room.scheduledFor ? `
          <div class="schedule-time-banner">
            🕒 ${escapeHtml(formatDateTime(room.scheduledFor))} • ${escapeHtml(formatRelativeCountdown(room.scheduledFor))}
          </div>
        ` : ''}

        <div class="meeting-host">
          ${renderAvatarHtml({ name: room.hostName, avatarColor: room.hostAvatarColor, avatarImage: room.hostAvatarImage }, 'avatar-xs', hostClickAttr)}
          <span>Hosted by <strong class="clickable-user" ${hostClickAttr}>${escapeHtml(room.hostName)}</strong>${isHost ? ' (You)' : ''}</span>
        </div>

        <div class="meeting-stats">
          <div class="stat-badges">
            ${isScheduled
              ? `<span>🔔 ${room.reminderCount || 0} reminded</span>${room.openStageIfHostAway ? '<span>🎙️ Open stage</span>' : ''}`
              : `<span>👥 ${room.participantCount} in room</span><span>🎙️ ${room.speakerCount} on stage</span>${reqBadge}`}
          </div>
          <div class="avatar-stack">${avatarsHtml}</div>
        </div>

        <div class="meeting-actions">
          ${isScheduled
            ? `<button type="button" class="btn ${room.isReminded ? 'btn-mint' : 'btn-primary'} btn-join" data-remind-room="${escapeHtml(room.id)}">
                 ${room.isReminded ? '✓ Reminded' : '🔔 Remind Me'}
               </button>`
            : `<button type="button" class="btn btn-primary btn-join" data-join-room="${escapeHtml(room.id)}">
                 Join Event
               </button>`}
          <button type="button" class="btn btn-secondary btn-sm" data-copy-room="${escapeHtml(room.id)}" title="Copy invite link">🔗</button>
          ${canDelete ? `<button type="button" class="btn btn-danger-soft btn-sm" data-delete-room="${escapeHtml(room.id)}" title="${isScheduled ? 'Cancel event' : 'End event'}">🗑️</button>` : ''}
        </div>
      </article>
    `;
  }

  function renderMeetings() {
    const openFiltered = filterEventList(state.openEvents);
    const scheduledFiltered = filterEventList(state.scheduledEvents);

    openEventsCount.textContent = String(openFiltered.length);
    scheduledEventsCount.textContent = String(scheduledFiltered.length);

    if (openFiltered.length === 0) {
      meetingsGrid.innerHTML = '';
      meetingsEmpty.classList.remove('hidden');
    } else {
      meetingsEmpty.classList.add('hidden');
      meetingsGrid.innerHTML = openFiltered.map(renderEventCardHtml).join('');
    }

    if (scheduledFiltered.length === 0) {
      scheduledGrid.innerHTML = '';
      scheduledEmpty.classList.remove('hidden');
    } else {
      scheduledEmpty.classList.add('hidden');
      scheduledGrid.innerHTML = scheduledFiltered.map(renderEventCardHtml).join('');
    }
  }

  async function handleEventCardClick(e) {
    const joinBtn = e.target.closest('[data-join-room]');
    if (joinBtn) {
      enterRoom(joinBtn.dataset.joinRoom);
      return;
    }
    const remindBtn = e.target.closest('[data-remind-room]');
    if (remindBtn) {
      try {
        const data = await apiFetch(`/api/rooms/${encodeURIComponent(remindBtn.dataset.remindRoom)}/remind`, { method: 'POST' });
        showToast(data.reminded ? '🔔 We will notify you as soon as this event opens!' : 'Reminder removed.', 'info');
        loadRooms();
      } catch (err) {
        showToast(err.message, 'error');
      }
      return;
    }
    const copyBtn = e.target.closest('[data-copy-room]');
    if (copyBtn) {
      copyRoomLink(copyBtn.dataset.copyRoom);
      return;
    }
    const delBtn = e.target.closest('[data-delete-room]');
    if (delBtn) {
      await deleteRoom(delBtn.dataset.deleteRoom);
    }
  }

  meetingsGrid.addEventListener('click', handleEventCardClick);
  scheduledGrid.addEventListener('click', handleEventCardClick);
  $('publicUserOpenGrid').addEventListener('click', handleEventCardClick);
  $('publicUserScheduledGrid').addEventListener('click', handleEventCardClick);

  roomSearchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value.trim();
    renderMeetings();
  });

  topicFilterBar.addEventListener('click', (e) => {
    const pill = e.target.closest('.topic-pill');
    if (!pill) return;
    state.selectedTopic = pill.dataset.topic;
    topicFilterBar.querySelectorAll('.topic-pill').forEach((el) => {
      el.classList.toggle('active', el === pill);
    });
    renderMeetings();
  });

  // Create Event Modal (Open Now vs Schedule for Later)
  function setCreateMode(mode) {
    state.createMode = mode;
    const isSched = mode === 'scheduled';
    modeOpenBtn.classList.toggle('active', !isSched);
    modeScheduledBtn.classList.toggle('active', isSched);
    scheduleTimeField.classList.toggle('hidden', !isSched);
    createRoomSubmitBtn.textContent = isSched ? 'Schedule Event' : 'Create & Open Event';

    if (isSched && !$('newRoomScheduledFor').value) {
      const soon = new Date(Date.now() + 30 * 60 * 1000);
      const pad = (n) => String(n).padStart(2, '0');
      $('newRoomScheduledFor').value =
        `${soon.getFullYear()}-${pad(soon.getMonth() + 1)}-${pad(soon.getDate())}T${pad(soon.getHours())}:${pad(soon.getMinutes())}`;
    }
  }

  modeOpenBtn.addEventListener('click', () => setCreateMode('open'));
  modeScheduledBtn.addEventListener('click', () => setCreateMode('scheduled'));

  function openCreateModal() {
    createRoomError.classList.add('hidden');
    createRoomForm.reset();
    $('newRoomOpenStageAway').checked = true;
    setCreateMode('open');
    createRoomModal.classList.remove('hidden');
    $('newRoomTitle').focus();
  }

  function closeCreateModal() {
    createRoomModal.classList.add('hidden');
  }

  navCreateRoomBtn.addEventListener('click', openCreateModal);
  $('heroCreateRoomBtn').addEventListener('click', openCreateModal);
  $('emptyCreateRoomBtn').addEventListener('click', openCreateModal);
  $('closeCreateModalBtn').addEventListener('click', closeCreateModal);
  $('cancelCreateModalBtn').addEventListener('click', closeCreateModal);
  createRoomModal.addEventListener('click', (e) => {
    if (e.target === createRoomModal) closeCreateModal();
  });

  createRoomForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    createRoomError.classList.add('hidden');

    const title = $('newRoomTitle').value.trim();
    const topic = $('newRoomTopic').value;
    const description = $('newRoomDesc').value.trim();
    const openStageIfHostAway = $('newRoomOpenStageAway').checked;
    const mode = state.createMode;
    const scheduledFor = mode === 'scheduled' ? Date.parse($('newRoomScheduledFor').value) : null;

    try {
      const data = await apiFetch('/api/rooms', {
        method: 'POST',
        body: JSON.stringify({ title, topic, description, mode, scheduledFor, openStageIfHostAway })
      });
      closeCreateModal();
      if (mode === 'scheduled') {
        showToast(`📅 "${data.room.title}" scheduled! It will open automatically at start time.`, 'success');
        loadRooms();
      } else {
        showToast(`Event "${data.room.title}" is now open!`, 'success');
        enterRoom(data.room.id);
      }
    } catch (err) {
      createRoomError.textContent = err.message;
      createRoomError.classList.remove('hidden');
    }
  });

  async function deleteRoom(roomId) {
    try {
      await apiFetch(`/api/rooms/${encodeURIComponent(roomId)}`, { method: 'DELETE' });
      showToast('Event ended.', 'info');
      loadRooms();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function copyRoomLink(roomId) {
    const link = `${window.location.origin}/#/room/${encodeURIComponent(roomId)}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link)
        .then(() => showToast('Invite link copied to clipboard!', 'success'))
        .catch(() => showToast(`Invite link: ${link}`, 'info'));
    } else {
      showToast(`Invite link: ${link}`, 'info');
    }
  }

  // =========================================================
  // Profile Editor & Public User Pages (#/profile & #/u/username)
  // =========================================================
  function renderProfileSwatches() {
    $('avatarColorSwatches').innerHTML = AVATAR_SWATCHES.map((hex) =>
      `<button type="button" class="color-swatch${state.profileAvatarColor === hex ? ' active' : ''}" data-swatch="${hex}" style="background:${hex}" aria-label="Color ${hex}"></button>`
    ).join('');
  }

  function updateProfilePreview() {
    setAvatarElement($('profilePreviewAvatar'), {
      name: $('profName').value.trim() || (state.user && state.user.name) || 'U',
      avatarColor: state.profileAvatarColor,
      avatarImage: state.profileAvatarImage
    });
  }

  function openProfileEditor() {
    if (!state.user || !state.user.rulesPassed) return;
    if (state.currentRoom) {
      sendWs({ type: 'leave_room' });
      cleanupRoomSession();
    }
    window.location.hash = '#/profile';
    showView('profile');

    state.profileAvatarImage = state.user.avatarImage || '';
    state.profileAvatarColor = state.user.avatarColor || '#4F46E5';
    $('profName').value = state.user.name || '';
    $('profUsername').value = state.user.username || '';
    $('profEmail').value = state.user.email || '';
    $('profBio').value = state.user.bio || '';
    $('bioCharCount').textContent = `(${($('profBio').value || '').length}/280)`;
    $('profUsernameHint').classList.add('hidden');
    $('profileError').classList.add('hidden');
    renderProfileSwatches();
    updateProfilePreview();
  }

  $('profileBackHomeBtn').addEventListener('click', navigateHome);
  $('userPageBackBtn').addEventListener('click', navigateHome);

  $('profBio').addEventListener('input', () => {
    $('bioCharCount').textContent = `(${$('profBio').value.length}/280)`;
  });
  $('profName').addEventListener('input', updateProfilePreview);

  $('avatarColorSwatches').addEventListener('click', (e) => {
    const sw = e.target.closest('[data-swatch]');
    if (!sw) return;
    state.profileAvatarColor = sw.dataset.swatch;
    renderProfileSwatches();
    updateProfilePreview();
  });

  // Resize & center-crop uploaded image cleanly on Canvas (256x256 JPEG)
  $('avatarFileInput').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        state.profileAvatarImage = canvas.toDataURL('image/jpeg', 0.82);
        updateProfilePreview();
        showToast('Photo ready—click Save Profile Changes to apply!', 'info');
      };
      img.onerror = () => showToast('Could not read that image file.', 'error');
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });

  $('removeAvatarBtn').addEventListener('click', () => {
    state.profileAvatarImage = '';
    updateProfilePreview();
    showToast('Photo removed—click Save Profile Changes to keep.', 'info');
  });

  $('profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('profileError').classList.add('hidden');
    try {
      const data = await apiFetch('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name: $('profName').value.trim(),
          username: $('profUsername').value.trim(),
          bio: $('profBio').value.trim(),
          avatarColor: state.profileAvatarColor,
          avatarImage: state.profileAvatarImage
        })
      });
      state.user = data.user;
      showView('profile');
      showToast('Profile saved!', 'success');
    } catch (err) {
      $('profileError').textContent = err.message;
      $('profileError').classList.remove('hidden');
    }
  });

  function copyUserProfileLink(username) {
    const link = `${window.location.origin}/#/u/${encodeURIComponent(username)}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link)
        .then(() => showToast('Profile page link copied!', 'success'))
        .catch(() => showToast(link, 'info'));
    } else {
      showToast(link, 'info');
    }
  }

  $('viewMyPublicPageBtn').addEventListener('click', () => {
    if (state.user) openPublicUserPage(state.user.username);
  });
  $('copyMyProfileLinkBtn').addEventListener('click', () => {
    if (state.user) copyUserProfileLink(state.user.username);
  });
  $('copyPublicUserLinkBtn').addEventListener('click', () => {
    if (state.viewingPublicUsername) copyUserProfileLink(state.viewingPublicUsername);
  });
  $('editOwnProfileFromPageBtn').addEventListener('click', openProfileEditor);

  async function openPublicUserPage(username) {
    if (!state.user || !state.user.rulesPassed) return;
    if (state.currentRoom) {
      sendWs({ type: 'leave_room' });
      cleanupRoomSession();
    }
    const clean = String(username || '').trim().toLowerCase();
    state.viewingPublicUsername = clean;
    window.location.hash = `#/u/${encodeURIComponent(clean)}`;
    showView('userPage');

    try {
      const data = await apiFetch(`/api/users/${encodeURIComponent(clean)}`);
      const p = data.profile;
      setAvatarElement($('publicUserAvatar'), p);
      $('publicUserName').textContent = p.name;
      $('publicUserHandle').textContent = `@${p.username}`;
      $('publicUserBio').textContent = p.bio || 'No bio added yet.';
      $('publicUserJoined').textContent = `Member since ${new Date(p.createdAt).toLocaleDateString()}`;
      $('publicUserAdminBadge').classList.toggle('hidden', p.role !== 'admin');
      $('editOwnProfileFromPageBtn').classList.toggle('hidden', p.id !== state.user.id);
      $('publicUserOpenOwner').textContent = p.name;

      const openGrid = $('publicUserOpenGrid');
      const openEmpty = $('publicUserOpenEmpty');
      if (data.openEvents.length === 0) {
        openGrid.innerHTML = '';
        openEmpty.classList.remove('hidden');
      } else {
        openEmpty.classList.add('hidden');
        openGrid.innerHTML = data.openEvents.map(renderEventCardHtml).join('');
      }

      const schedGrid = $('publicUserScheduledGrid');
      const schedEmpty = $('publicUserScheduledEmpty');
      if (data.scheduledEvents.length === 0) {
        schedGrid.innerHTML = '';
        schedEmpty.classList.remove('hidden');
      } else {
        schedEmpty.classList.add('hidden');
        schedGrid.innerHTML = data.scheduledEvents.map(renderEventCardHtml).join('');
      }
    } catch (err) {
      showToast(err.message, 'error');
      navigateHome();
    }
  }

  // =========================================================
  // Live Event Room Lifecycle & In-Room Speak Bell
  // =========================================================
  function updateRoomBell() {
    const pendingCount = state.speakRequests.length;
    const badgeNum = Math.max(state.roomUnreadSpeakRequests, pendingCount);
    const shouldShowBadge = badgeNum > 0;
    roomBellBadge.textContent = String(badgeNum);
    roomBellBadge.classList.toggle('hidden', !shouldShowBadge);
    roomNotifBell.classList.toggle('has-unread', state.roomUnreadSpeakRequests > 0 || (isMeModerator() && pendingCount > 0));
  }

  roomNotifBell.addEventListener('click', () => {
    state.roomUnreadSpeakRequests = 0;
    setSidebarPanel('requests');
    roomSidebar.classList.add('mobile-open');
    updateRoomBell();
  });

  function enterRoom(roomId) {
    const knownRoom = state.openEvents.find((r) => r.id === roomId || r.code === roomId);
    state.currentRoom = knownRoom ? { ...knownRoom } : { id: roomId };
    state.hostPresent = false;
    state.participants = [];
    state.speakRequests = [];
    state.chat = [];
    state.unreadChat = 0;
    state.roomUnreadSpeakRequests = 0;
    promotedBanner.classList.add('hidden');
    openStageAwayBanner.classList.add('hidden');
    window.location.hash = `#/room/${encodeURIComponent(roomId)}`;
    showView('room');

    if (knownRoom) {
      renderRoomHeader();
    } else {
      roomTitleDisplay.textContent = 'Joining event...';
      roomTopicDisplay.classList.add('hidden');
      roomCodeDisplay.classList.add('hidden');
      roomMetaDisplay.textContent = 'Connecting...';
    }
    setSidebarPanel('requests');
    updateRoomBell();

    if (state.ws && state.ws.readyState === WebSocket.OPEN) {
      sendWs({ type: 'join_room', roomId });
    } else {
      connectWebSocket();
    }
  }

  function leaveCurrentRoom() {
    sendWs({ type: 'leave_room' });
    cleanupRoomSession();
    window.location.hash = '#/';
    showView('meetings');
    loadRooms();
  }

  function cleanupRoomSession() {
    stopAllLocalMedia();
    for (const remoteUserId of Array.from(state.peerConnections.keys())) {
      closePeerConnection(remoteUserId);
    }
    state.remoteStreams.clear();
    remoteAudioContainer.innerHTML = '';
    state.currentRoom = null;
    state.participants = [];
    state.speakRequests = [];
    state.chat = [];
    state.roomUnreadSpeakRequests = 0;
    promotedBanner.classList.add('hidden');
    openStageAwayBanner.classList.add('hidden');
    reactionTray.classList.add('hidden');
    roomSidebar.classList.remove('mobile-open');
  }

  $('backToMeetingsBtn').addEventListener('click', leaveCurrentRoom);
  btnLeave.addEventListener('click', leaveCurrentRoom);
  $('copyInviteBtn').addEventListener('click', () => {
    if (state.currentRoom) copyRoomLink(state.currentRoom.id);
  });
  endMeetingBtn.addEventListener('click', async () => {
    if (!state.currentRoom) return;
    await deleteRoom(state.currentRoom.id);
  });

  function getMeInRoom() {
    if (!state.user) return null;
    return state.participants.find((p) => p.userId === state.user.id) || null;
  }

  function isMeHost() {
    return Boolean(state.currentRoom && state.user && state.currentRoom.hostId === state.user.id);
  }

  function isMeModerator() {
    return isMeHost() || Boolean(state.user && state.user.role === 'admin');
  }

  function canMeSpeak() {
    const me = getMeInRoom();
    return Boolean(me && (me.role === 'host' || me.role === 'speaker'));
  }

  function handleRoomState(msg) {
    state.currentRoom = msg.room;
    state.hostPresent = Boolean(msg.hostPresent);
    state.participants = msg.participants || [];
    state.speakRequests = msg.speakRequests || [];

    if (state.chat.length === 0 && Array.isArray(msg.chat) && msg.chat.length > 0) {
      state.chat = msg.chat;
      renderAllChat();
    } else if (state.chat.length === 0) {
      renderAllChat();
    }

    if (!canMeSpeak() && hasActiveLocalMedia()) {
      stopAllLocalMedia();
    }

    const showOpenAway = Boolean(state.currentRoom && state.currentRoom.openStageIfHostAway && !state.hostPresent);
    openStageAwayBanner.classList.toggle('hidden', !showOpenAway);

    renderRoomHeader();
    renderStageAndAudience();
    renderSpeakRequestsPanel();
    renderPeoplePanel();
    renderControls();
    updateRoomBell();

    if (hasActiveLocalMedia()) {
      for (const p of state.participants) {
        if (p.userId !== state.user.id) {
          ensurePeerConnection(p.userId, true);
        }
      }
    }
  }

  function renderRoomHeader() {
    if (!state.currentRoom) return;
    roomTitleDisplay.textContent = state.currentRoom.title || 'Open Event';
    if (state.currentRoom.topic) {
      roomTopicDisplay.textContent = state.currentRoom.topic;
      roomTopicDisplay.classList.remove('hidden');
    }
    if (state.currentRoom.code) {
      roomCodeDisplay.textContent = `#${state.currentRoom.code}`;
      roomCodeDisplay.classList.remove('hidden');
    }
    const count = state.participants.length || state.currentRoom.participantCount || 0;
    roomMetaDisplay.textContent = `Hosted by ${state.currentRoom.hostName || '...'} • ${count} in room`;
    endMeetingBtn.classList.toggle('hidden', !isMeModerator());
  }

  function renderStageAndAudience() {
    const speakers = state.participants.filter((p) => p.role === 'host' || p.role === 'speaker');
    const listeners = state.participants.filter((p) => p.role === 'listener');
    const hostView = isMeModerator();

    stageCount.textContent = String(speakers.length);
    audienceCount.textContent = String(listeners.length);

    const activeSpeakerIds = new Set(speakers.map((s) => s.userId));
    Array.from(stageGrid.children).forEach((el) => {
      if (!activeSpeakerIds.has(el.dataset.userId)) {
        el.remove();
      }
    });

    speakers.forEach((p) => {
      const isSelf = state.user && p.userId === state.user.id;
      let tile = stageGrid.querySelector(`.speaker-tile[data-user-id="${CSS.escape(p.userId)}"]`);

      if (!tile) {
        tile = document.createElement('div');
        tile.className = `speaker-tile${isSelf ? ' is-self' : ''}`;
        tile.dataset.userId = p.userId;
        tile.innerHTML = `
          <video autoplay playsinline ${isSelf ? 'muted' : ''}></video>
          <div class="speaker-avatar-wrap"></div>
          <div class="tile-top-left">
            <span class="role-badge ${p.role === 'host' ? 'role-host' : 'role-speaker'}">${p.role === 'host' ? 'Host' : 'Speaker'}</span>
          </div>
          <div class="tile-top-right"></div>
          <div class="tile-bottom">
            <span class="tile-name clickable-user" data-user-page="${escapeHtml(p.username)}">${escapeHtml(p.name)}${isSelf ? ' (You)' : ''}</span>
            <span class="tile-status-icons"></span>
          </div>
        `;
        stageGrid.appendChild(tile);
      }

      const avatarWrap = tile.querySelector('.speaker-avatar-wrap');
      if (avatarWrap) {
        avatarWrap.innerHTML = renderAvatarHtml(p, 'avatar-lg');
      }

      const modSlot = tile.querySelector('.tile-top-right');
      if (hostView && !isSelf) {
        modSlot.innerHTML = `
          ${p.micOn ? `<button type="button" class="tile-mod-btn" data-mute-user="${escapeHtml(p.userId)}" title="Mute speaker">🔇 Mute</button>` : ''}
          <button type="button" class="tile-mod-btn" data-revoke-user="${escapeHtml(p.userId)}" title="Move to audience">⬇ Audience</button>
        `;
      } else {
        modSlot.innerHTML = '';
      }

      updateSpeakerTileMediaIndicators(p, tile);
      attachStreamToTile(p.userId, tile);
    });

    if (listeners.length === 0) {
      audienceGrid.innerHTML = '';
      audienceEmpty.classList.remove('hidden');
    } else {
      audienceEmpty.classList.add('hidden');
      audienceGrid.innerHTML = listeners.map((p) => {
        const isSelf = state.user && p.userId === state.user.id;
        return `
          <div class="audience-card${p.wantsToTalk ? ' wants-talk' : ''}">
            <div class="audience-card-main">
              ${renderAvatarHtml(p, 'avatar-md', `data-user-page="${escapeHtml(p.username)}"`)}
              <div class="audience-info">
                <div class="audience-name clickable-user" data-user-page="${escapeHtml(p.username)}">${escapeHtml(p.name)}${isSelf ? ' (You)' : ''}</div>
                ${p.wantsToTalk
                  ? '<div class="hand-badge">✋ Wants to talk</div>'
                  : '<div class="audience-sub">Listening</div>'}
              </div>
            </div>
            ${hostView && p.wantsToTalk
              ? `<button type="button" class="btn btn-mint btn-sm btn-full" data-accept-user="${escapeHtml(p.userId)}">✓ Accept to Speak</button>`
              : ''}
          </div>
        `;
      }).join('');
    }
  }

  function updateSpeakerTileMediaIndicators(p, existingTile = null) {
    const tile = existingTile || stageGrid.querySelector(`.speaker-tile[data-user-id="${CSS.escape(p.userId)}"]`);
    if (!tile) return;

    tile.classList.toggle('is-speaking', Boolean(p.speaking && p.micOn));

    const iconsEl = tile.querySelector('.tile-status-icons');
    if (iconsEl) {
      iconsEl.innerHTML = `
        <span class="${p.micOn ? 'mic-pill-on' : 'mic-pill-off'}" title="${p.micOn ? 'Mic on' : 'Mic muted'}">${p.micOn ? '🎙️' : '🔇'}</span>
        ${p.camOn ? '<span title="Camera on">📹</span>' : ''}
      `;
    }

    const videoEl = tile.querySelector('video');
    const avatarWrap = tile.querySelector('.speaker-avatar-wrap');
    const hasLiveVideo = p.camOn && videoEl && videoEl.srcObject && videoEl.srcObject.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled);

    if (videoEl) videoEl.classList.toggle('hidden', !hasLiveVideo);
    if (avatarWrap) avatarWrap.classList.toggle('hidden', Boolean(hasLiveVideo));
  }

  function attachStreamToTile(userId, existingTile = null) {
    const tile = existingTile || stageGrid.querySelector(`.speaker-tile[data-user-id="${CSS.escape(userId)}"]`);
    const isSelf = state.user && userId === state.user.id;
    const stream = isSelf ? state.localStream : state.remoteStreams.get(userId);

    if (tile) {
      const videoEl = tile.querySelector('video');
      if (videoEl) {
        if (stream && videoEl.srcObject !== stream) {
          videoEl.srcObject = stream;
          videoEl.play().catch(() => {});
        } else if (!stream && videoEl.srcObject) {
          videoEl.srcObject = null;
        }
      }
      const p = state.participants.find((item) => item.userId === userId);
      if (p) updateSpeakerTileMediaIndicators(p, tile);
    }

    if (!isSelf && stream) {
      let audioEl = remoteAudioContainer.querySelector(`audio[data-user-id="${CSS.escape(userId)}"]`);
      if (!audioEl) {
        audioEl = document.createElement('audio');
        audioEl.autoplay = true;
        audioEl.dataset.userId = userId;
        remoteAudioContainer.appendChild(audioEl);
      }
      if (audioEl.srcObject !== stream) {
        audioEl.srcObject = stream;
        audioEl.play().catch(() => {});
      }
      if (tile) {
        const videoEl = tile.querySelector('video');
        if (videoEl) videoEl.muted = true;
      }
    }
  }

  function renderSpeakRequestsPanel() {
    const hostView = isMeModerator();
    const count = state.speakRequests.length;
    requestsBadge.textContent = String(count);

    const me = getMeInRoom();
    if (hostView) {
      requestsIntro.innerHTML = 'Accept a request to let them join the stage, talk, and open their camera.';
    } else if (me && me.wantsToTalk) {
      const pos = state.speakRequests.findIndex((r) => r.userId === me.userId) + 1;
      requestsIntro.innerHTML = `✋ You're <strong>#${pos}</strong> in the queue. Once accepted, your mic &amp; camera unlock!`;
    } else {
      requestsIntro.innerHTML = 'People who press <strong>Request to Talk</strong> ring the room bell and appear here.';
    }

    if (count === 0) {
      speakRequestsList.innerHTML = '';
      requestsEmpty.classList.remove('hidden');
      return;
    }

    requestsEmpty.classList.add('hidden');
    speakRequestsList.innerHTML = state.speakRequests.map((req, index) => {
      const isSelf = state.user && req.userId === state.user.id;
      return `
        <div class="request-card">
          <div class="request-card-top">
            ${renderAvatarHtml(req, 'avatar-sm', `data-user-page="${escapeHtml(req.username)}"`)}
            <div class="request-card-info">
              <strong class="clickable-user" data-user-page="${escapeHtml(req.username)}">${escapeHtml(req.name)}${isSelf ? ' (You)' : ''}</strong>
              <span>#${index + 1} • Wants to talk</span>
            </div>
          </div>
          ${hostView ? `
            <div class="request-card-actions">
              <button type="button" class="btn btn-mint btn-sm" data-accept-user="${escapeHtml(req.userId)}">✓ Accept</button>
              <button type="button" class="btn btn-secondary btn-sm" data-decline-user="${escapeHtml(req.userId)}">✕ Decline</button>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }

  function renderPeoplePanel() {
    peopleBadge.textContent = String(state.participants.length);
    const hostView = isMeModerator();

    const ordered = state.participants.slice().sort((a, b) => {
      const rank = { host: 0, speaker: 1, listener: 2 };
      return (rank[a.role] ?? 3) - (rank[b.role] ?? 3);
    });

    peopleList.innerHTML = ordered.map((p) => {
      const isSelf = state.user && p.userId === state.user.id;
      const roleText = p.role === 'host'
        ? 'Host'
        : p.role === 'speaker'
          ? `Speaker • ${p.micOn ? 'Mic On' : 'Muted'}`
          : (p.wantsToTalk ? 'Listener • ✋ Wants to talk' : 'Listener');

      let actions = '';
      if (hostView && !isSelf) {
        if (p.role === 'listener') {
          actions = `<button type="button" class="btn btn-mint btn-sm" data-accept-user="${escapeHtml(p.userId)}">${p.wantsToTalk ? 'Accept' : 'Invite'}</button>`;
        } else if (p.role === 'speaker') {
          actions = `
            ${p.micOn ? `<button type="button" class="btn btn-secondary btn-sm" data-mute-user="${escapeHtml(p.userId)}">Mute</button>` : ''}
            <button type="button" class="btn btn-danger-soft btn-sm" data-revoke-user="${escapeHtml(p.userId)}">Remove</button>
          `;
        }
      }

      return `
        <div class="person-row">
          ${renderAvatarHtml(p, 'avatar-sm', `data-user-page="${escapeHtml(p.username)}"`)}
          <div class="person-info">
            <strong class="clickable-user" data-user-page="${escapeHtml(p.username)}">${escapeHtml(p.name)}${isSelf ? ' (You)' : ''}</strong>
            <span>${escapeHtml(roleText)}</span>
          </div>
          <div class="person-actions">${actions}</div>
        </div>
      `;
    }).join('');
  }

  function renderControls() {
    const me = getMeInRoom();
    const canSpeak = canMeSpeak();

    btnMic.classList.toggle('is-locked', !canSpeak);
    btnMic.classList.toggle('is-active', canSpeak && state.micOn);
    if (!canSpeak) {
      micIcon.textContent = '🔒';
      micLabel.textContent = 'Mic Locked';
    } else if (state.micOn) {
      micIcon.textContent = '🎙️';
      micLabel.textContent = 'Mic On';
    } else {
      micIcon.textContent = '🔇';
      micLabel.textContent = 'Mic Off';
    }

    btnCam.classList.toggle('is-locked', !canSpeak);
    btnCam.classList.toggle('is-active', canSpeak && state.camOn);
    if (!canSpeak) {
      camIcon.textContent = '🔒';
      camLabel.textContent = 'Cam Locked';
    } else if (state.camOn) {
      camIcon.textContent = '📹';
      camLabel.textContent = 'Cam On';
    } else {
      camIcon.textContent = '📷';
      camLabel.textContent = 'Cam Off';
    }

    if (!me || me.role === 'host') {
      btnSpeakAction.classList.add('hidden');
    } else {
      btnSpeakAction.classList.remove('hidden');
      btnSpeakAction.classList.remove('is-waiting', 'is-speaker');

      if (me.role === 'speaker') {
        btnSpeakAction.classList.add('is-speaker');
        speakActionIcon.textContent = '⬇';
        speakActionLabel.textContent = 'Step Down';
      } else if (me.wantsToTalk) {
        btnSpeakAction.classList.add('is-waiting');
        speakActionIcon.textContent = '✋';
        speakActionLabel.textContent = 'Cancel Request';
      } else {
        speakActionIcon.textContent = '✋';
        speakActionLabel.textContent = 'Request to Talk';
      }
    }
  }

  roomView.addEventListener('click', (e) => {
    const acceptBtn = e.target.closest('[data-accept-user]');
    if (acceptBtn) {
      sendWs({ type: 'accept_talk_request', targetUserId: acceptBtn.dataset.acceptUser });
      state.roomUnreadSpeakRequests = Math.max(0, state.roomUnreadSpeakRequests - 1);
      updateRoomBell();
      return;
    }
    const declineBtn = e.target.closest('[data-decline-user]');
    if (declineBtn) {
      sendWs({ type: 'decline_talk_request', targetUserId: declineBtn.dataset.declineUser });
      state.roomUnreadSpeakRequests = Math.max(0, state.roomUnreadSpeakRequests - 1);
      updateRoomBell();
      return;
    }
    const muteBtn = e.target.closest('[data-mute-user]');
    if (muteBtn) {
      sendWs({ type: 'mute_speaker', targetUserId: muteBtn.dataset.muteUser });
      return;
    }
    const revokeBtn = e.target.closest('[data-revoke-user]');
    if (revokeBtn) {
      sendWs({ type: 'revoke_speaker', targetUserId: revokeBtn.dataset.revokeUser });
    }
  });

  btnSpeakAction.addEventListener('click', () => {
    const me = getMeInRoom();
    if (!me) return;
    if (me.role === 'speaker') {
      stopAllLocalMedia();
      promotedBanner.classList.add('hidden');
      sendWs({ type: 'step_down' });
      showToast('You moved back to the audience.', 'info');
    } else if (me.wantsToTalk) {
      sendWs({ type: 'cancel_talk_request' });
      showToast('Speak request cancelled.', 'info');
    } else {
      sendWs({ type: 'request_to_talk' });
      showToast('✋ Request sent! The room bell notified the host.', 'success');
    }
  });

  btnMic.addEventListener('click', () => {
    if (!canMeSpeak()) {
      showToast('Press "Request to Talk" first—once accepted, you can open your mic!', 'warn');
      return;
    }
    setMicState(!state.micOn);
  });

  btnCam.addEventListener('click', () => {
    if (!canMeSpeak()) {
      showToast('Press "Request to Talk" first—once accepted, you can open your camera!', 'warn');
      return;
    }
    setCamState(!state.camOn);
  });

  $('quickMicOnBtn').addEventListener('click', () => {
    setMicState(true);
    promotedBanner.classList.add('hidden');
  });

  $('quickCamOnBtn').addEventListener('click', () => {
    setCamState(true);
    promotedBanner.classList.add('hidden');
  });

  $('dismissPromotedBtn').addEventListener('click', () => {
    promotedBanner.classList.add('hidden');
  });

  function setSidebarPanel(panelName) {
    state.activePanel = panelName;
    document.querySelectorAll('.sidebar-tab').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.panel === panelName);
    });
    $('panelRequests').classList.toggle('hidden', panelName !== 'requests');
    $('panelPeople').classList.toggle('hidden', panelName !== 'people');
    $('panelChat').classList.toggle('hidden', panelName !== 'chat');

    if (panelName === 'chat') {
      state.unreadChat = 0;
      updateChatBadge();
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }
    if (panelName === 'requests') {
      state.roomUnreadSpeakRequests = 0;
      mobilePanelDot.classList.add('hidden');
      updateRoomBell();
    }
  }

  document.querySelectorAll('.sidebar-tab').forEach((tab) => {
    tab.addEventListener('click', () => setSidebarPanel(tab.dataset.panel));
  });

  btnToggleSidebar.addEventListener('click', () => {
    roomSidebar.classList.toggle('mobile-open');
    mobilePanelDot.classList.add('hidden');
  });

  const closeSidebarBtn = $('closeSidebarBtn');
  if (closeSidebarBtn) {
    closeSidebarBtn.addEventListener('click', () => {
      roomSidebar.classList.remove('mobile-open');
    });
  }

  // Reactions
  btnReact.addEventListener('click', (e) => {
    e.stopPropagation();
    reactionTray.classList.toggle('hidden');
  });

  reactionTray.addEventListener('click', (e) => {
    const opt = e.target.closest('.react-opt');
    if (!opt) return;
    sendWs({ type: 'reaction', emoji: opt.dataset.emoji });
    reactionTray.classList.add('hidden');
  });

  document.addEventListener('click', (e) => {
    if (!reactionTray.contains(e.target) && e.target !== btnReact) {
      reactionTray.classList.add('hidden');
    }
  });

  function spawnFloatingReaction(emoji, senderName) {
    const el = document.createElement('div');
    el.className = 'floating-reaction';
    el.style.left = `${12 + Math.random() * 76}%`;
    el.innerHTML = `
      <span class="floating-reaction-emoji">${escapeHtml(emoji)}</span>
      <span class="floating-reaction-name">${escapeHtml(senderName)}</span>
    `;
    reactionsLayer.appendChild(el);
    setTimeout(() => el.remove(), 2650);
  }

  // Chat
  function updateChatBadge() {
    chatUnreadBadge.textContent = String(state.unreadChat);
    chatUnreadBadge.classList.toggle('hidden', state.unreadChat === 0);
    if (state.unreadChat > 0) {
      mobilePanelDot.classList.remove('hidden');
    }
  }

  function renderAllChat() {
    chatMessages.innerHTML = '<div class="chat-welcome">Say hi to everyone in the event! 👋</div>';
    state.chat.forEach(appendChatMessage);
  }

  function appendChatMessage(entry) {
    const isMe = state.user && entry.userId === state.user.id;
    const item = document.createElement('div');
    item.className = `chat-item${isMe ? ' is-me' : ''}`;
    const uAttr = entry.username ? `data-user-page="${escapeHtml(entry.username)}"` : '';
    item.innerHTML = `
      ${renderAvatarHtml(entry, 'avatar-xs', uAttr)}
      <div class="chat-bubble">
        <div class="chat-meta">
          <strong class="clickable-user" ${uAttr}>${escapeHtml(entry.name)}</strong>
          <time>${formatTime(entry.createdAt)}</time>
        </div>
        <p>${escapeHtml(entry.text)}</p>
      </div>
    `;
    chatMessages.appendChild(item);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;
    sendWs({ type: 'chat_message', text });
    chatInput.value = '';
  });

  // =========================================================
  // Real Microphone, Camera & WebRTC Mesh
  // =========================================================
  function hasActiveLocalMedia() {
    return Boolean(state.audioTrack || state.videoTrack);
  }

  function ensureLocalStream() {
    if (!state.localStream) {
      state.localStream = new MediaStream();
    }
    return state.localStream;
  }

  async function setMicState(turnOn) {
    if (!turnOn) {
      if (state.audioTrack) {
        state.audioTrack.stop();
        if (state.localStream) state.localStream.removeTrack(state.audioTrack);
        removeTrackFromPeers(state.audioTrack);
        state.audioTrack = null;
      }
      stopVoiceActivityMonitor();
      state.micOn = false;
      state.localSpeaking = false;
      syncLocalMediaState();
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Microphone access requires localhost or HTTPS in your browser.', 'warn');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      const track = stream.getAudioTracks()[0];
      if (!track) return;

      const local = ensureLocalStream();
      local.addTrack(track);
      state.audioTrack = track;
      state.micOn = true;

      startVoiceActivityMonitor(local);
      syncTrackToAllPeers(track, local);
      syncLocalMediaState();
    } catch {
      showToast('Could not access microphone. Please check browser permissions.', 'error');
    }
  }

  async function setCamState(turnOn) {
    if (!turnOn) {
      if (state.videoTrack) {
        state.videoTrack.stop();
        if (state.localStream) state.localStream.removeTrack(state.videoTrack);
        removeTrackFromPeers(state.videoTrack);
        state.videoTrack = null;
      }
      state.camOn = false;
      syncLocalMediaState();
      if (state.user) attachStreamToTile(state.user.id);
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Camera access requires localhost or HTTPS in your browser.', 'warn');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false
      });
      const track = stream.getVideoTracks()[0];
      if (!track) return;

      const local = ensureLocalStream();
      local.addTrack(track);
      state.videoTrack = track;
      state.camOn = true;

      track.addEventListener('ended', () => {
        if (state.videoTrack === track) setCamState(false);
      });

      syncTrackToAllPeers(track, local);
      syncLocalMediaState();
      if (state.user) attachStreamToTile(state.user.id);
    } catch {
      showToast('Could not open camera. Check permissions or webcam.', 'error');
    }
  }

  function stopAllLocalMedia() {
    stopVoiceActivityMonitor();
    if (state.audioTrack) {
      state.audioTrack.stop();
      removeTrackFromPeers(state.audioTrack);
      state.audioTrack = null;
    }
    if (state.videoTrack) {
      state.videoTrack.stop();
      removeTrackFromPeers(state.videoTrack);
      state.videoTrack = null;
    }
    state.localStream = null;
    state.micOn = false;
    state.camOn = false;
    state.localSpeaking = false;
    syncLocalMediaState();
    if (state.user) attachStreamToTile(state.user.id);
  }

  function syncLocalMediaState() {
    renderControls();
    if (state.user) {
      const me = getMeInRoom();
      if (me) {
        me.micOn = state.micOn;
        me.camOn = state.camOn;
        me.speaking = state.localSpeaking && state.micOn;
        updateSpeakerTileMediaIndicators(me);
      }
    }
    sendWs({
      type: 'media_state',
      micOn: state.micOn,
      camOn: state.camOn,
      speaking: state.localSpeaking && state.micOn
    });
  }

  function startVoiceActivityMonitor(stream) {
    stopVoiceActivityMonitor();
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);

      state.audioContext = ctx;
      const data = new Uint8Array(analyser.frequencyBinCount);
      let lastSent = false;
      let holdUntil = 0;

      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        const now = Date.now();
        if (avg > 18) holdUntil = now + 350;
        const isSpeaking = state.micOn && now < holdUntil;
        if (isSpeaking !== lastSent) {
          lastSent = isSpeaking;
          state.localSpeaking = isSpeaking;
          syncLocalMediaState();
        }
        state.vadRafId = requestAnimationFrame(tick);
      };
      state.vadRafId = requestAnimationFrame(tick);
    } catch {
      // Ignore
    }
  }

  function stopVoiceActivityMonitor() {
    if (state.vadRafId) {
      cancelAnimationFrame(state.vadRafId);
      state.vadRafId = null;
    }
    if (state.audioContext) {
      state.audioContext.close().catch(() => {});
      state.audioContext = null;
    }
  }

  function ensurePeerConnection(remoteUserId, attachLocal = true) {
    if (state.peerConnections.has(remoteUserId)) {
      return state.peerConnections.get(remoteUserId);
    }

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const polite = state.user.id < remoteUserId;
    const entry = { pc, makingOffer: false, ignoreOffer: false, polite };
    state.peerConnections.set(remoteUserId, entry);

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendWs({
          type: 'webrtc_signal',
          targetUserId: remoteUserId,
          data: { candidate: event.candidate }
        });
      }
    };

    pc.onnegotiationneeded = async () => {
      try {
        entry.makingOffer = true;
        await pc.setLocalDescription();
        sendWs({
          type: 'webrtc_signal',
          targetUserId: remoteUserId,
          data: { description: pc.localDescription }
        });
      } catch {
        // Ignore transient race
      } finally {
        entry.makingOffer = false;
      }
    };

    pc.ontrack = (event) => {
      let remoteStream = state.remoteStreams.get(remoteUserId);
      if (!remoteStream) {
        remoteStream = new MediaStream();
        state.remoteStreams.set(remoteUserId, remoteStream);
      }
      if (!remoteStream.getTracks().some((t) => t.id === event.track.id)) {
        remoteStream.addTrack(event.track);
      }
      event.track.onended = () => {
        remoteStream.removeTrack(event.track);
        attachStreamToTile(remoteUserId);
      };
      attachStreamToTile(remoteUserId);
    };

    if (attachLocal && state.localStream) {
      state.localStream.getTracks().forEach((track) => {
        pc.addTrack(track, state.localStream);
      });
    }

    return entry;
  }

  function syncTrackToAllPeers(track, stream) {
    for (const p of state.participants) {
      if (p.userId === state.user.id) continue;
      const entry = ensurePeerConnection(p.userId, false);
      const alreadySent = entry.pc.getSenders().some((s) => s.track && s.track.id === track.id);
      if (!alreadySent) entry.pc.addTrack(track, stream);
    }
  }

  function removeTrackFromPeers(track) {
    for (const entry of state.peerConnections.values()) {
      const sender = entry.pc.getSenders().find((s) => s.track && s.track.id === track.id);
      if (sender) {
        try { entry.pc.removeTrack(sender); } catch {}
      }
    }
  }

  async function handleWebRtcSignal(fromUserId, data) {
    const entry = ensurePeerConnection(fromUserId, true);
    const { pc } = entry;

    try {
      if (data.description) {
        const offerCollision =
          data.description.type === 'offer' &&
          (entry.makingOffer || pc.signalingState !== 'stable');

        entry.ignoreOffer = !entry.polite && offerCollision;
        if (entry.ignoreOffer) return;

        await pc.setRemoteDescription(data.description);
        if (data.description.type === 'offer') {
          await pc.setLocalDescription();
          sendWs({
            type: 'webrtc_signal',
            targetUserId: fromUserId,
            data: { description: pc.localDescription }
          });
        }
      } else if (data.candidate) {
        try {
          await pc.addIceCandidate(data.candidate);
        } catch (err) {
          if (!entry.ignoreOffer) throw err;
        }
      }
    } catch {
      // Recoverable
    }
  }

  function closePeerConnection(remoteUserId) {
    const entry = state.peerConnections.get(remoteUserId);
    if (entry) {
      entry.pc.close();
      state.peerConnections.delete(remoteUserId);
    }
    state.remoteStreams.delete(remoteUserId);
    const audioEl = remoteAudioContainer.querySelector(`audio[data-user-id="${CSS.escape(remoteUserId)}"]`);
    if (audioEl) audioEl.remove();
  }

  // =========================================================
  // Admin Control Panel (Settings, Rules/Quiz, Events, Users, Google Drive Backup)
  // =========================================================
  function openAdminPanel() {
    if (!state.user || state.user.role !== 'admin') {
      showToast('Administrator access required.', 'error');
      return;
    }
    if (state.currentRoom) {
      sendWs({ type: 'leave_room' });
      cleanupRoomSession();
    }
    window.location.hash = '#/admin';
    showView('admin');
    setAdminTab(state.adminTab || 'settings');
    loadAdminOverview();
  }

  function setAdminTab(tabName) {
    state.adminTab = tabName;
    document.querySelectorAll('.admin-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.adminTab === tabName);
    });
    $('adminTabSettings').classList.toggle('hidden', tabName !== 'settings');
    $('adminTabRules').classList.toggle('hidden', tabName !== 'rules');
    $('adminTabRooms').classList.toggle('hidden', tabName !== 'rooms');
    $('adminTabUsers').classList.toggle('hidden', tabName !== 'users');
    $('adminTabBroadcast').classList.toggle('hidden', tabName !== 'broadcast');
  }

  async function loadAdminOverview() {
    if (!state.user || state.user.role !== 'admin') return;
    try {
      const data = await apiFetch('/api/admin/overview');
      state.adminData = data;
      applySiteSettings(data.settings);
      renderAdminPanel();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function renderAdminQuizEditor() {
    const container = $('adminQuizEditor');
    container.innerHTML = state.adminQuizDraft.map((q, idx) => `
      <div class="quiz-editor-item" data-quiz-idx="${idx}">
        <div class="quiz-editor-item-top">
          <strong>Question ${idx + 1}</strong>
          ${state.adminQuizDraft.length > 1 ? `<button type="button" class="btn btn-danger-soft btn-sm" data-remove-quiz="${idx}">Remove</button>` : ''}
        </div>
        <input type="text" class="quiz-q-input" value="${escapeHtml(q.question)}" placeholder="Question text" required />
        <input type="text" class="quiz-opts-input" value="${escapeHtml((q.options || []).join(' | '))}" placeholder="Options separated by |" required />
        <div style="display:flex;align-items:center;gap:0.5rem;">
          <label style="margin:0;font-size:0.82rem;">Correct option number (1-based):</label>
          <input type="number" class="quiz-correct-input" min="1" max="${Math.max(2, (q.options || []).length)}" value="${(q.correctIndex || 0) + 1}" style="width:76px;" required />
        </div>
      </div>
    `).join('');
  }

  function renderAdminPanel() {
    const data = state.adminData;
    if (!data) return;

    $('statTotalUsers').textContent = String(data.stats.totalUsers);
    $('statUserMeta').textContent = `${data.stats.adminCount} admins • ${data.stats.bannedCount} banned`;
    $('statActiveRooms').textContent = String(data.stats.activeRooms);
    $('statScheduledMeta').textContent = `${data.stats.scheduledRooms} scheduled`;
    $('statOnlineCount').textContent = String(data.stats.onlineConnections);
    $('statInRoomsMeta').textContent = `${data.stats.inRoomsCount} inside events`;
    $('statStorageMode').textContent = data.settings.storageMode === 'postgres'
      ? 'PostgreSQL'
      : (data.settings.googleDriveConfigured ? 'Google Drive' : 'Local JSON');
    $('statIntegrationsMeta').textContent = `SMTP: ${data.settings.smtpConfigured ? 'on' : 'off'} • Google: ${data.settings.googleClientId ? 'on' : 'off'}`;

    // Settings Tab
    $('setSiteName').value = data.settings.siteName || '';
    $('setMaxRooms').value = String(data.settings.maxRoomsPerUser || 5);
    $('setEmptyTimeout').value = String(data.settings.emptyRoomTimeoutMinutes || 10);
    $('setTagline').value = data.settings.tagline || '';
    $('setAnnouncement').value = data.settings.announcement || '';
    $('setTopics').value = (data.settings.topics || []).join(', ');
    $('setAllowReg').checked = Boolean(data.settings.allowRegistrations);
    $('setAllowUserRooms').checked = Boolean(data.settings.allowUserRooms);
    $('setMaintenance').checked = Boolean(data.settings.maintenanceMode);

    // Rules & Quiz Tab
    $('setWelcomeMsg').value = data.settings.welcomeRulesMessage || '';
    $('setRulesText').value = (data.settings.rules || []).join('\n');
    state.adminQuizDraft = (data.settings.rulesQuiz || []).map((q) => ({ ...q, options: (q.options || []).slice() }));
    renderAdminQuizEditor();

    // Google Drive Backup status
    const gStatus = $('gdriveStatusText');
    if (data.settings.googleDriveConfigured) {
      const lastStr = data.settings.lastGDriveBackupAt
        ? `Last backup: ${formatDateTime(data.settings.lastGDriveBackupAt)}.`
        : 'Connected and ready for automatic & manual backups.';
      gStatus.innerHTML = `✅ <strong>Google Drive Connected</strong> — ${escapeHtml(lastStr)}${data.settings.lastGDriveError ? ` (Last error: ${escapeHtml(data.settings.lastGDriveError)})` : ''}`;
    } else {
      gStatus.innerHTML = 'To enable automatic backups to your 4 TB Google Drive, add <code>GDRIVE_CLIENT_ID</code>, <code>GDRIVE_CLIENT_SECRET</code>, and <code>GDRIVE_REFRESH_TOKEN</code> in Render Environment Variables. You can also download/import a manual JSON backup anytime below.';
    }

    // Events List
    const roomsList = $('adminRoomsList');
    const roomsEmpty = $('adminRoomsEmpty');
    if (data.rooms.length === 0) {
      roomsList.innerHTML = '';
      roomsEmpty.classList.remove('hidden');
    } else {
      roomsEmpty.classList.add('hidden');
      roomsList.innerHTML = data.rooms.map((r) => `
        <div class="admin-row-card">
          <div class="admin-row-main">
            ${renderAvatarHtml({ name: r.hostName, avatarColor: r.hostAvatarColor, avatarImage: r.hostAvatarImage }, 'avatar-md')}
            <div class="admin-row-info">
              <strong>
                ${escapeHtml(r.title)}
                <span class="${r.status === 'scheduled' ? 'scheduled-pill' : 'live-pill'}">${r.status === 'scheduled' ? 'SCHEDULED' : 'OPEN'}</span>
                <span class="topic-tag">${escapeHtml(r.topic)}</span>
                <span class="code-tag">#${escapeHtml(r.code)}</span>
              </strong>
              <span>Host: ${escapeHtml(r.hostName)} • ${r.status === 'scheduled' ? `Starts ${formatDateTime(r.scheduledFor)}` : `👥 ${r.participantCount} in room • 🎙️ ${r.speakerCount} speakers`}</span>
            </div>
          </div>
          <div class="admin-row-actions">
            ${r.status === 'open' ? `<button type="button" class="btn btn-primary btn-sm" data-admin-join-room="${escapeHtml(r.id)}">Join &amp; Moderate</button>` : ''}
            ${r.status === 'open' ? `<button type="button" class="btn btn-secondary btn-sm" data-admin-announce-room="${escapeHtml(r.id)}">📢 Announce</button>` : ''}
            <button type="button" class="btn btn-danger-soft btn-sm" data-admin-end-room="${escapeHtml(r.id)}">${r.status === 'scheduled' ? 'Cancel' : 'End Event'}</button>
          </div>
        </div>
      `).join('');
    }

    renderAdminUsersList();

    const actList = $('adminActivityList');
    if (!data.activityLog || data.activityLog.length === 0) {
      actList.innerHTML = '<div class="sidebar-empty"><p>No recorded activity yet.</p></div>';
    } else {
      actList.innerHTML = data.activityLog.map((item) => `
        <div class="activity-item">
          <div><strong>${escapeHtml(item.actorName)}</strong> — ${escapeHtml(item.detail)}</div>
          <time>${formatTime(item.createdAt)}</time>
        </div>
      `).join('');
    }
  }

  function renderAdminUsersList() {
    if (!state.adminData) return;
    const q = state.adminUserSearch.toLowerCase();
    const filtered = state.adminData.users.filter((u) =>
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q)
    );

    const listEl = $('adminUsersList');
    if (filtered.length === 0) {
      listEl.innerHTML = '<div class="sidebar-empty"><p>No matching users found.</p></div>';
      return;
    }

    listEl.innerHTML = filtered.map((u) => {
      const isSelf = state.user && u.id === state.user.id;
      return `
        <div class="admin-row-card">
          <div class="admin-row-main">
            ${renderAvatarHtml(u, 'avatar-md', `data-user-page="${escapeHtml(u.username)}"`)}
            <div class="admin-row-info">
              <strong>
                <span class="clickable-user" data-user-page="${escapeHtml(u.username)}">${escapeHtml(u.name)}</span>${isSelf ? ' (You)' : ''}
                ${u.role === 'admin' ? '<span class="status-badge status-admin">Admin</span>' : ''}
                ${u.banned ? '<span class="status-badge status-banned">Banned</span>' : '<span class="status-badge status-active">Active</span>'}
              </strong>
              <span>@${escapeHtml(u.username)} • ${escapeHtml(u.email || 'no email')} • ${u.rulesPassed ? 'Rules ✓' : 'Rules pending'}</span>
            </div>
          </div>
          <div class="admin-row-actions">
            ${!isSelf ? `
              <button type="button" class="btn btn-secondary btn-sm" data-admin-toggle-role="${escapeHtml(u.id)}" data-current-role="${escapeHtml(u.role)}">
                ${u.role === 'admin' ? 'Remove Admin' : 'Make Admin'}
              </button>
              <button type="button" class="btn ${u.banned ? 'btn-mint' : 'btn-secondary'} btn-sm" data-admin-toggle-ban="${escapeHtml(u.id)}" data-is-banned="${u.banned ? '1' : '0'}">
                ${u.banned ? 'Unban' : 'Ban'}
              </button>
              <button type="button" class="btn btn-secondary btn-sm" data-admin-reset-pw="${escapeHtml(u.id)}" data-username="${escapeHtml(u.username)}">
                Reset Password
              </button>
              <button type="button" class="btn btn-danger-soft btn-sm" data-admin-delete-user="${escapeHtml(u.id)}" data-username="${escapeHtml(u.username)}">
                Delete
              </button>
            ` : '<span class="muted" style="font-size:0.82rem;">Current Admin</span>'}
          </div>
        </div>
      `;
    }).join('');
  }

  navAdminBtn.addEventListener('click', openAdminPanel);
  $('adminBackBtn').addEventListener('click', navigateHome);
  $('adminRefreshBtn').addEventListener('click', () => {
    loadAdminOverview();
    showToast('Admin dashboard refreshed.', 'info');
  });

  document.querySelectorAll('.admin-tab').forEach((btn) => {
    btn.addEventListener('click', () => setAdminTab(btn.dataset.adminTab));
  });

  $('adminSettingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const topicsRaw = $('setTopics').value.split(',').map((s) => s.trim()).filter(Boolean);
    try {
      const data = await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          siteName: $('setSiteName').value.trim(),
          maxRoomsPerUser: Number($('setMaxRooms').value) || 5,
          emptyRoomTimeoutMinutes: Number($('setEmptyTimeout').value) || 10,
          tagline: $('setTagline').value.trim(),
          announcement: $('setAnnouncement').value.trim(),
          topics: topicsRaw.length > 0 ? topicsRaw : ['General'],
          allowRegistrations: $('setAllowReg').checked,
          allowUserRooms: $('setAllowUserRooms').checked,
          maintenanceMode: $('setMaintenance').checked
        })
      });
      applySiteSettings(data.settings);
      showToast('Site settings saved and applied live!', 'success');
      loadAdminOverview();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  $('addQuizQuestionBtn').addEventListener('click', () => {
    state.adminQuizDraft.push({
      id: `q${Date.now()}`,
      question: '',
      options: ['Option A', 'Option B', 'Option C'],
      correctIndex: 0
    });
    renderAdminQuizEditor();
  });

  $('adminQuizEditor').addEventListener('click', (e) => {
    const rem = e.target.closest('[data-remove-quiz]');
    if (!rem) return;
    state.adminQuizDraft.splice(Number(rem.dataset.removeQuiz), 1);
    renderAdminQuizEditor();
  });

  $('adminRulesForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const rules = $('setRulesText').value.split('\n').map((s) => s.trim()).filter(Boolean);
    const quizItems = Array.from($('adminQuizEditor').querySelectorAll('.quiz-editor-item')).map((el, idx) => {
      const question = el.querySelector('.quiz-q-input').value.trim();
      const options = el.querySelector('.quiz-opts-input').value.split('|').map((s) => s.trim()).filter(Boolean);
      const correctIndex = Math.max(0, (Number(el.querySelector('.quiz-correct-input').value) || 1) - 1);
      return { id: `q${idx + 1}`, question, options, correctIndex };
    }).filter((q) => q.question && q.options.length >= 2);

    try {
      const data = await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          welcomeRulesMessage: $('setWelcomeMsg').value.trim(),
          rules,
          rulesQuiz: quizItems
        })
      });
      applySiteSettings(data.settings);
      showToast('Rules & Quiz updated!', 'success');
      loadAdminOverview();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Google Drive & Manual JSON Backup Actions
  $('backupGDriveBtn').addEventListener('click', async () => {
    try {
      const res = await apiFetch('/api/admin/backup/gdrive', { method: 'POST' });
      showToast(`☁️ Backed up to Google Drive (${res.fileName})!`, 'success');
      loadAdminOverview();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  $('restoreGDriveBtn').addEventListener('click', async () => {
    try {
      const res = await apiFetch('/api/admin/restore/gdrive', { method: 'POST' });
      showToast(`Restored ${res.usersCount} users & ${res.roomsCount} events from Google Drive!`, 'success');
      loadAdminOverview();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  $('downloadBackupBtn').addEventListener('click', async () => {
    try {
      const res = await fetch('/api/admin/backup/download', {
        headers: { Authorization: `Bearer ${state.token}` }
      });
      if (!res.ok) throw new Error('Download failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `speakcircle-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup JSON downloaded!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  $('importBackupInput').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await apiFetch('/api/admin/backup/import', {
        method: 'POST',
        body: JSON.stringify(json)
      });
      showToast(`Imported ${res.usersCount} users & ${res.roomsCount} events!`, 'success');
      loadAdminOverview();
    } catch (err) {
      showToast(err.message || 'Invalid backup JSON file.', 'error');
    }
    e.target.value = '';
  });

  $('adminEndAllRoomsBtn').addEventListener('click', async () => {
    if (!state.adminData || state.adminData.rooms.length === 0) return;
    try {
      const data = await apiFetch('/api/admin/rooms/end-all', { method: 'POST' });
      showToast(`Ended ${data.endedCount} event(s).`, 'warn');
      loadAdminOverview();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  $('adminRoomsList').addEventListener('click', async (e) => {
    const joinBtn = e.target.closest('[data-admin-join-room]');
    if (joinBtn) {
      enterRoom(joinBtn.dataset.adminJoinRoom);
      return;
    }
    const annBtn = e.target.closest('[data-admin-announce-room]');
    if (annBtn) {
      const msg = window.prompt('Enter announcement to send to this event:');
      if (!msg || !msg.trim()) return;
      try {
        await apiFetch('/api/admin/broadcast', {
          method: 'POST',
          body: JSON.stringify({ roomId: annBtn.dataset.adminAnnounceRoom, message: msg.trim() })
        });
        showToast('Event announcement sent!', 'success');
        loadAdminOverview();
      } catch (err) {
        showToast(err.message, 'error');
      }
      return;
    }
    const endBtn = e.target.closest('[data-admin-end-room]');
    if (endBtn) {
      await deleteRoom(endBtn.dataset.adminEndRoom);
      loadAdminOverview();
    }
  });

  $('toggleCreateUserBtn').addEventListener('click', () => {
    $('adminCreateUserForm').classList.toggle('hidden');
  });

  $('adminCreateUserForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          name: $('adminNewName').value.trim(),
          username: $('adminNewUsername').value.trim(),
          email: $('adminNewEmail').value.trim(),
          password: $('adminNewPassword').value,
          role: $('adminNewRole').value
        })
      });
      e.target.reset();
      e.target.classList.add('hidden');
      showToast('User account created!', 'success');
      loadAdminOverview();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  $('adminUserSearch').addEventListener('input', (e) => {
    state.adminUserSearch = e.target.value.trim();
    renderAdminUsersList();
  });

  $('adminUsersList').addEventListener('click', async (e) => {
    const roleBtn = e.target.closest('[data-admin-toggle-role]');
    if (roleBtn) {
      const nextRole = roleBtn.dataset.currentRole === 'admin' ? 'user' : 'admin';
      try {
        await apiFetch(`/api/admin/users/${encodeURIComponent(roleBtn.dataset.adminToggleRole)}`, {
          method: 'PATCH',
          body: JSON.stringify({ role: nextRole })
        });
        showToast(`User role updated to ${nextRole}.`, 'success');
        loadAdminOverview();
      } catch (err) {
        showToast(err.message, 'error');
      }
      return;
    }

    const banBtn = e.target.closest('[data-admin-toggle-ban]');
    if (banBtn) {
      const nextBanned = banBtn.dataset.isBanned !== '1';
      try {
        await apiFetch(`/api/admin/users/${encodeURIComponent(banBtn.dataset.adminToggleBan)}`, {
          method: 'PATCH',
          body: JSON.stringify({ banned: nextBanned })
        });
        showToast(nextBanned ? 'User banned and disconnected.' : 'User unbanned.', nextBanned ? 'warn' : 'success');
        loadAdminOverview();
      } catch (err) {
        showToast(err.message, 'error');
      }
      return;
    }

    const pwBtn = e.target.closest('[data-admin-reset-pw]');
    if (pwBtn) {
      const newPassword = window.prompt(`Enter new password for @${pwBtn.dataset.username} (4+ chars):`);
      if (!newPassword) return;
      try {
        await apiFetch(`/api/admin/users/${encodeURIComponent(pwBtn.dataset.adminResetPw)}`, {
          method: 'PATCH',
          body: JSON.stringify({ newPassword })
        });
        showToast(`Password reset for @${pwBtn.dataset.username}.`, 'success');
        loadAdminOverview();
      } catch (err) {
        showToast(err.message, 'error');
      }
      return;
    }

    const delBtn = e.target.closest('[data-admin-delete-user]');
    if (delBtn) {
      try {
        await apiFetch(`/api/admin/users/${encodeURIComponent(delBtn.dataset.adminDeleteUser)}`, {
          method: 'DELETE'
        });
        showToast(`Deleted user @${delBtn.dataset.username}.`, 'info');
        loadAdminOverview();
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  });

  $('adminBroadcastForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = $('adminBroadcastInput');
    const message = input.value.trim();
    if (!message) return;
    try {
      await apiFetch('/api/admin/broadcast', {
        method: 'POST',
        body: JSON.stringify({ message })
      });
      input.value = '';
      showToast('Broadcast delivered to all members!', 'success');
      loadAdminOverview();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // =========================================================
  // Boot
  // =========================================================
  async function bootstrap() {
    initTheme();
    await loadPublicConfig();

    const storedToken = getStoredToken();
    if (!storedToken) {
      showView('auth');
      return;
    }

    state.token = storedToken;
    try {
      const data = await apiFetch('/api/auth/me');
      if (data.settings) applySiteSettings(data.settings);
      if (typeof data.unreadNotifications === 'number') {
        state.unreadNotifications = data.unreadNotifications;
        updateMainNotifBadge();
      }
      onAuthenticated(storedToken, data.user, false);
    } catch {
      saveToken(null);
      showView('auth');
    }
  }

  window.addEventListener('hashchange', () => {
    if (!state.user || !state.user.rulesPassed) return;
    const route = parseRoute();
    if (route.name === 'room') {
      if (!state.currentRoom || state.currentRoom.id !== route.param) enterRoom(route.param);
    } else if (route.name === 'profile') {
      openProfileEditor();
    } else if (route.name === 'userPage') {
      openPublicUserPage(route.param);
    } else if (route.name === 'admin' && state.user.role === 'admin') {
      openAdminPanel();
    } else {
      if (state.currentRoom) {
        leaveCurrentRoom();
      } else {
        showView('meetings');
        loadRooms();
      }
    }
  });

  // Refresh relative countdown text for Scheduled Events every 30s
  setInterval(() => {
    if (!meetingsView.classList.contains('hidden') && state.scheduledEvents.length > 0) {
      renderMeetings();
    }
  }, 30000);

  bootstrap();
})();
