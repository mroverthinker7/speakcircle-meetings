(() => {
  'use strict';

  const AVATAR_SWATCHES = [
    '#4F46E5', '#0EA5E9', '#10B981', '#F59E0B',
    '#EC4899', '#8B5CF6', '#14B8A6', '#F97316'
  ];

  const UI_I18N = {
    en: {
      home: '🏠 Home', posts: '📰 Posts', collabs: '🤝 Collabs', profile: '👤 Profile', admin: '🛡️ Admin',
      newComm: '＋ New Community', createComm: '＋ Create Community', logout: 'Log Out',
      communitiesTitle: 'Communities', communitiesSub: 'Create a focused community around your goals, or request to join one in your language section.',
      myComms: '⭐ My Communities', discoverComms: '🌐 Discover Communities',
      postsTitle: 'Community Updates & Projects', collabsTitle: 'Community Collaborations',
      profileTitle: 'My Profile', saveProfile: 'Save Profile Changes',
      reqTalk: 'Request to Talk', cancelReq: 'Cancel Request', stepDown: 'Step Down', leave: 'Leave'
    },
    uz: {
      home: '🏠 Bosh sahifa', posts: '📰 Postlar', collabs: '🤝 Hamkorlik', profile: '👤 Profil', admin: '🛡️ Admin',
      newComm: '＋ Yangi jamoa', createComm: '＋ Jamoa ochish', logout: 'Chiqish',
      communitiesTitle: 'Jamoalar', communitiesSub: 'Maqsadingizga mos jamoa oching yoki oʻz tilingizdagi jamoaga qoʻshilish uchun soʻrov yuboring.',
      myComms: '⭐ Mening jamoam', discoverComms: '🌐 Jamoalarni kashf etish',
      postsTitle: 'Jamoa yangiliklari va loyihalar', collabsTitle: 'Jamoa liderlari hamkorligi',
      profileTitle: 'Mening profilim', saveProfile: 'Profilni saqlash',
      reqTalk: 'Gapirishga soʻrov', cancelReq: 'Soʻrovni bekor qilish', stepDown: 'Tushish', leave: 'Chiqish'
    },
    ru: {
      home: '🏠 Главная', posts: '📰 Посты', collabs: '🤝 Сотрудничество', profile: '👤 Профиль', admin: '🛡️ Админ',
      newComm: '＋ Новое сообщество', createComm: '＋ Создать сообщество', logout: 'Выйти',
      communitiesTitle: 'Сообщества', communitiesSub: 'Создайте сообщество по интересам или отправьте заявку на вступление в вашем языковом разделе.',
      myComms: '⭐ Моё сообщество', discoverComms: '🌐 Все сообщества',
      postsTitle: 'Новости и проекты сообществ', collabsTitle: 'Сотрудничество лидеров',
      profileTitle: 'Мой профиль', saveProfile: 'Сохранить профиль',
      reqTalk: 'Запросить слово', cancelReq: 'Отменить запрос', stepDown: 'В зал', leave: 'Выйти'
    },
    zh: {
      home: '🏠 首页', posts: '📰 动态', collabs: '🤝 领袖合作', profile: '👤 个人资料', admin: '🛡️ 管理',
      newComm: '＋ 创建社区', createComm: '＋ 创建社区', logout: '退出登录',
      communitiesTitle: '社区', communitiesSub: '围绕您的目标创建社区，或申请加入您语言分区中的社区。',
      myComms: '⭐ 我的社区', discoverComms: '🌐 发现社区',
      postsTitle: '社区动态与项目', collabsTitle: '社区领袖合作',
      profileTitle: '个人资料', saveProfile: '保存更改',
      reqTalk: '申请发言', cancelReq: '取消申请', stepDown: '回到听众席', leave: '离开'
    },
    tr: {
      home: '🏠 Ana Sayfa', posts: '📰 Gönderiler', collabs: '🤝 İş Birliği', profile: '👤 Profil', admin: '🛡️ Yönetici',
      newComm: '＋ Yeni Topluluk', createComm: '＋ Topluluk Oluştur', logout: 'Çıkış',
      communitiesTitle: 'Topluluklar', communitiesSub: 'Hedeflerinize göre bir topluluk oluşturun veya dil bölümünüzdeki topluluklara katılın.',
      myComms: '⭐ Topluluğum', discoverComms: '🌐 Toplulukları Keşfet',
      postsTitle: 'Topluluk Güncellemeleri ve Projeler', collabsTitle: 'Lider İş Birlikleri',
      profileTitle: 'Profilim', saveProfile: 'Profili Kaydet',
      reqTalk: 'Konuşma İste', cancelReq: 'İsteği İptal Et', stepDown: 'İn', leave: 'Ayrıl'
    },
    es: {
      home: '🏠 Inicio', posts: '📰 Publicaciones', collabs: '🤝 Colaboraciones', profile: '👤 Perfil', admin: '🛡️ Admin',
      newComm: '＋ Nueva Comunidad', createComm: '＋ Crear Comunidad', logout: 'Salir',
      communitiesTitle: 'Comunidades', communitiesSub: 'Crea una comunidad o solicita unirte a una en tu idioma.',
      myComms: '⭐ Mi Comunidad', discoverComms: '🌐 Explorar Comunidades',
      postsTitle: 'Actualizaciones y Proyectos', collabsTitle: 'Colaboración entre Líderes',
      profileTitle: 'Mi Perfil', saveProfile: 'Guardar Perfil',
      reqTalk: 'Pedir la palabra', cancelReq: 'Cancelar solicitud', stepDown: 'Bajar', leave: 'Salir'
    },
    fr: {
      home: '🏠 Accueil', posts: '📰 Publications', collabs: '🤝 Collaborations', profile: '👤 Profil', admin: '🛡️ Admin',
      newComm: '＋ Nouvelle Communauté', createComm: '＋ Créer une Communauté', logout: 'Déconnexion',
      communitiesTitle: 'Communautés', communitiesSub: 'Créez une communauté ou demandez à en rejoindre une dans votre langue.',
      myComms: '⭐ Ma Communauté', discoverComms: '🌐 Découvrir les Communautés',
      postsTitle: 'Actualités & Projets', collabsTitle: 'Collaborations entre Leaders',
      profileTitle: 'Mon Profil', saveProfile: 'Enregistrer le Profil',
      reqTalk: 'Demander la parole', cancelReq: 'Annuler', stepDown: 'Descendre', leave: 'Quitter'
    },
    de: {
      home: '🏠 Start', posts: '📰 Beiträge', collabs: '🤝 Kooperationen', profile: '👤 Profil', admin: '🛡️ Admin',
      newComm: '＋ Neue Community', createComm: '＋ Community erstellen', logout: 'Abmelden',
      communitiesTitle: 'Communities', communitiesSub: 'Gründe eine Community oder bewirb dich in deiner Sprachsektion.',
      myComms: '⭐ Meine Community', discoverComms: '🌐 Communities entdecken',
      postsTitle: 'Updates & Projekte', collabsTitle: 'Leader-Zusammenarbeit',
      profileTitle: 'Mein Profil', saveProfile: 'Profil speichern',
      reqTalk: 'Wort melden', cancelReq: 'Abbrechen', stepDown: 'Abtreten', leave: 'Verlassen'
    },
    ar: {
      home: '🏠 الرئيسية', posts: '📰 المنشورات', collabs: '🤝 التعاون', profile: '👤 الملف الشخصي', admin: '🛡️ الإدارة',
      newComm: '＋ مجتمع جديد', createComm: '＋ إنشاء مجتمع', logout: 'خروج',
      communitiesTitle: 'المجتمعات', communitiesSub: 'أنشئ مجتمعًا حول أهدافك أو اطلب الانضمام إلى مجتمع بلغتك.',
      myComms: '⭐ مجتمعي', discoverComms: '🌐 استكشف المجتمعات',
      postsTitle: 'تحديثات ومشاريع المجتمعات', collabsTitle: 'تعاون قادة المجتمعات',
      profileTitle: 'ملفي الشخصي', saveProfile: 'حفظ التغييرات',
      reqTalk: 'طلب التحدث', cancelReq: 'إلغاء الطلب', stepDown: 'النزول', leave: 'مغادرة'
    }
  };

  function t(key) {
    const lang = (state.user && state.user.language) || 'en';
    return (UI_I18N[lang] && UI_I18N[lang][key]) || UI_I18N.en[key] || key;
  }

  function applyUiLanguage(langCode) {
    const lang = UI_I18N[langCode] ? langCode : 'en';
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    const d = UI_I18N[lang];

    if ($('navHomeBtn')) $('navHomeBtn').textContent = d.home;
    if ($('navPostsBtn')) $('navPostsBtn').textContent = d.posts;
    if ($('navCollabBtn')) $('navCollabBtn').textContent = d.collabs;
    if ($('navProfileBtn')) $('navProfileBtn').textContent = d.profile;
    if ($('navAdminBtn')) $('navAdminBtn').textContent = d.admin;
    if ($('navCreateCommBtn')) $('navCreateCommBtn').textContent = d.newComm;
    if ($('heroCreateCommBtn')) $('heroCreateCommBtn').textContent = d.createComm;
    if ($('logoutBtn')) $('logoutBtn').textContent = d.logout;

    const commH1 = communitiesView && communitiesView.querySelector('.dashboard-hero h1');
    const commP = communitiesView && communitiesView.querySelector('.dashboard-hero p.muted');
    if (commH1) commH1.textContent = d.communitiesTitle;
    if (commP) commP.textContent = d.communitiesSub;

    const postsH1 = postsView && postsView.querySelector('.dashboard-hero h1');
    if (postsH1) postsH1.textContent = d.postsTitle;
    const collabH1 = collabView && collabView.querySelector('.dashboard-hero h1');
    if (collabH1) collabH1.textContent = d.collabsTitle;
    const profH1 = profileView && profileView.querySelector('.profile-header-bar h1');
    if (profH1) profH1.textContent = d.profileTitle;
    const profSave = $('profileForm') && $('profileForm').querySelector('button[type="submit"]');
    if (profSave) profSave.textContent = d.saveProfile;
  }

  // =========================================================
  // State
  // =========================================================
  const state = {
    token: null,
    user: null,
    ws: null,
    wsReconnectTimer: null,
    siteSettings: {
      siteName: 'Gather & Build',
      announcement: '',
      allowRegistrations: true,
      allowUserRooms: true,
      maintenanceMode: false,
      maxRoomsPerUser: 5,
      emptyRoomTimeoutMinutes: 10,
      topics: ['IT & Tech', 'Business', 'Study & Science', 'Books & Ideas', 'Creative & Art', 'Languages', 'General'],
      languages: [
        { code: 'en', label: 'English' },
        { code: 'uz', label: 'Oʻzbekcha (Uzbek)' },
        { code: 'ru', label: 'Русский (Russian)' }
      ],
      welcomeRulesMessage: '',
      rules: [],
      rulesQuiz: [],
      smtpConfigured: false,
      storageMode: 'local-json',
      googleDriveConfigured: false
    },
    hasUsers: true,
    pendingGmailEmail: null,

    // Communities (filtered to user's language by backend)
    communities: [],
    selectedTopic: 'All',
    searchQuery: '',

    // Active Community Hub
    activeCommunityDetail: null, // { community, members, joinRequests, messages }
    activeCommTab: 'chat',
    pendingAttachment: null,

    // Posts Feed
    posts: [],
    pendingPostImage: '',

    // Leader-to-Leader Collaborations
    collabThreads: [],
    availableLeaders: [],
    activeCollabId: null,

    // Notifications
    notifications: [],
    unreadNotifications: 0,

    // Profile
    profileAvatarImage: '',
    profileAvatarColor: '#4F46E5',
    viewingPublicUsername: null,

    // Admin
    adminData: null,
    adminTab: 'settings',
    adminUserSearch: '',
    adminQuizDraft: [],

    // Active Voice/Video Meeting Room
    currentRoomCommId: null,
    currentRoomCommunity: null,
    hostPresent: false,
    participants: [],
    speakRequests: [],
    roomChat: [],
    activePanel: 'requests',
    unreadChat: 0,
    roomUnreadSpeakRequests: 0,

    // Local Media & WebRTC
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

  const $ = (id) => document.getElementById(id);

  // Views
  const mainHeader = $('mainHeader');
  const authView = $('authView');
  const onboardingView = $('onboardingView');
  const communitiesView = $('communitiesView');
  const communityView = $('communityView');
  const postsView = $('postsView');
  const collabView = $('collabView');
  const profileView = $('profileView');
  const userPageView = $('userPageView');
  const roomView = $('roomView');
  const adminView = $('adminView');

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

  function renderAvatarHtml(u, sizeClass = 'avatar-sm', extraAttrs = '') {
    const name = (u && (u.name || u.leaderName || u.authorName || u.applicantName)) || 'User';
    const color = (u && (u.avatarColor || u.leaderAvatarColor || u.authorAvatarColor || u.applicantAvatarColor)) || '#4F46E5';
    const img = (u && (u.avatarImage || u.leaderAvatarImage || u.authorAvatarImage || u.applicantAvatarImage)) || '';
    if (img) {
      return `<span class="avatar ${sizeClass}" style="background:${escapeHtml(color)}" ${extraAttrs}><img src="${escapeHtml(img)}" alt="${escapeHtml(name)}" /></span>`;
    }
    return `<span class="avatar ${sizeClass}" style="background:${escapeHtml(color)}" ${extraAttrs}>${escapeHtml(getInitials(name))}</span>`;
  }

  function setAvatarElement(el, u) {
    if (!el) return;
    const name = (u && u.name) || 'User';
    const color = (u && u.avatarColor) || '#4F46E5';
    const img = (u && u.avatarImage) || '';
    el.style.backgroundColor = color;
    if (img) {
      el.innerHTML = `<img src="${escapeHtml(img)}" alt="${escapeHtml(name)}" />`;
    } else {
      el.textContent = getInitials(name);
    }
  }

  function formatTime(ts) {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function formatDateTime(ts) {
    return new Date(ts).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function formatFileSize(bytes) {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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
    return sessionStorage.getItem('gb_token') || null;
  }

  function saveToken(token) {
    state.token = token;
    if (token) sessionStorage.setItem('gb_token', token);
    else sessionStorage.removeItem('gb_token');
  }

  async function apiFetch(url, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (state.token) headers.Authorization = `Bearer ${state.token}`;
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

  function bindUsernameChecker(inputEl, hintEl) {
    let timer = null;
    inputEl.addEventListener('input', () => {
      const val = inputEl.value.trim().toLowerCase();
      clearTimeout(timer);
      if (!val) { hintEl.classList.add('hidden'); return; }
      timer = setTimeout(async () => {
        try {
          const data = await apiFetch(`/api/auth/check-username?username=${encodeURIComponent(val)}`);
          hintEl.textContent = data.available ? `✓ @${val} is available` : `✕ ${data.reason}`;
          hintEl.className = `field-hint ${data.available ? 'ok' : 'bad'}`;
        } catch {
          hintEl.classList.add('hidden');
        }
      }, 260);
    });
  }

  // =========================================================
  // Theme (Light & Dark)
  // =========================================================
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('gb_theme', theme);
    document.querySelectorAll('.theme-label').forEach((el) => {
      el.textContent = theme === 'dark' ? 'Light' : 'Dark';
    });
  }

  function initTheme() {
    const saved = localStorage.getItem('gb_theme');
    if (saved === 'light' || saved === 'dark') applyTheme(saved);
    else applyTheme(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cur = document.documentElement.getAttribute('data-theme') || 'light';
        applyTheme(cur === 'dark' ? 'light' : 'dark');
      });
    });
  }

  // =========================================================
  // Site Settings & Branding
  // =========================================================
  function applySiteSettings(settings) {
    if (!settings) return;
    state.siteSettings = { ...state.siteSettings, ...settings };

    const name = state.siteSettings.siteName || 'Gather & Build';
    document.title = name;
    $('brandSiteName').textContent = name;
    $('authBrandTitle').textContent = name;

    const bannerText = (state.siteSettings.announcement || '').trim();
    const maintText = state.siteSettings.maintenanceMode
      ? '⚠️ Maintenance Mode is active — only Administrators can access the site right now.'
      : '';
    const displayBanner = maintText || bannerText;
    if (displayBanner) {
      $('announcementText').textContent = displayBanner;
      $('announcementBanner').classList.remove('hidden');
    } else {
      $('announcementBanner').classList.add('hidden');
    }

    $('registrationsClosedNotice').classList.toggle('hidden', state.siteSettings.allowRegistrations);

    // Populate languages dropdowns
    const langs = state.siteSettings.languages || [{ code: 'en', label: 'English' }];
    [$('regLanguage'), $('adminNewLang'), $('profLang')].forEach((sel) => {
      if (!sel) return;
      const prev = sel.value;
      sel.innerHTML = langs.map((l) => `<option value="${escapeHtml(l.code)}">${escapeHtml(l.label)}</option>`).join('');
      if (prev && langs.some((l) => l.code === prev)) sel.value = prev;
    });

    // Populate topic filters & modal topic dropdown
    const topics = state.siteSettings.topics && state.siteSettings.topics.length ? state.siteSettings.topics : ['General'];
    if (!topics.includes(state.selectedTopic) && state.selectedTopic !== 'All') state.selectedTopic = 'All';

    $('topicFilterBar').innerHTML = ['All', ...topics].map((t) =>
      `<button type="button" class="topic-pill${state.selectedTopic === t ? ' active' : ''}" data-topic="${escapeHtml(t)}">${escapeHtml(t)}</button>`
    ).join('');

    const topicSel = $('newCommTopic');
    if (topicSel) {
      const prev = topicSel.value;
      topicSel.innerHTML = topics.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
      if (topics.includes(prev)) topicSel.value = prev;
    }

    const hasMembership = Boolean(state.user && state.user.currentCommunityId);
    const canCreate = !state.user || (!hasMembership && (state.user.role === 'admin' || state.siteSettings.allowUserRooms));
    [$('navCreateCommBtn'), $('heroCreateCommBtn'), $('emptyCreateCommBtn')].forEach((btn) => {
      if (btn) btn.classList.toggle('hidden', !canCreate);
    });
  }

  async function loadPublicConfig() {
    try {
      const data = await apiFetch('/api/public/config');
      applySiteSettings(data.settings);
    } catch {}
  }

  // =========================================================
  // Views & Navigation
  // =========================================================
  function showView(name) {
    authView.classList.toggle('hidden', name !== 'auth');
    onboardingView.classList.toggle('hidden', name !== 'onboarding');
    communitiesView.classList.toggle('hidden', name !== 'communities');
    communityView.classList.toggle('hidden', name !== 'community');
    postsView.classList.toggle('hidden', name !== 'posts');
    collabView.classList.toggle('hidden', name !== 'collab');
    profileView.classList.toggle('hidden', name !== 'profile');
    userPageView.classList.toggle('hidden', name !== 'userPage');
    roomView.classList.toggle('hidden', name !== 'room');
    adminView.classList.toggle('hidden', name !== 'admin');
    mainHeader.classList.toggle('hidden', name === 'room');

    if (state.user) {
      const unlocked = Boolean(state.user.rulesPassed);
      const isAdmin = state.user.role === 'admin';
      const isLeader = Boolean(state.user.isLeader);

      $('navUserMenu').classList.remove('hidden');
      $('mainNavLinks').classList.toggle('hidden', !unlocked);
      $('navLangBadge').classList.toggle('hidden', !unlocked);
      $('navLangBadge').textContent = `🌐 ${state.user.languageLabel || state.user.language}`;
      $('navCollabBtn').classList.toggle('hidden', !unlocked || !isLeader);
      $('navAdminBtn').classList.toggle('hidden', !unlocked || !isAdmin);
      $('navAdminBadge').classList.toggle('hidden', !isAdmin);
      const hasMembership = Boolean(state.user.currentCommunityId);
      $('navCreateCommBtn').classList.toggle('hidden', !unlocked || hasMembership || (!isAdmin && !state.siteSettings.allowUserRooms));
      $('heroCreateCommBtn').classList.toggle('hidden', !unlocked || hasMembership || (!isAdmin && !state.siteSettings.allowUserRooms));
      $('emptyCreateCommBtn').classList.toggle('hidden', !unlocked || hasMembership || (!isAdmin && !state.siteSettings.allowUserRooms));
      $('navUserName').textContent = state.user.name;
      setAvatarElement($('navUserAvatar'), state.user);

      $('navHomeBtn').classList.toggle('active', name === 'communities' || name === 'community');
      $('navPostsBtn').classList.toggle('active', name === 'posts');
      $('navCollabBtn').classList.toggle('active', name === 'collab');
      $('navProfileBtn').classList.toggle('active', name === 'profile');
      $('navAdminBtn').classList.toggle('active', name === 'admin');
      applyUiLanguage(state.user.language || 'en');
    } else {
      $('navUserMenu').classList.add('hidden');
      $('mainNavLinks').classList.add('hidden');
      $('navLangBadge').classList.add('hidden');
      applyUiLanguage('en');
    }
  }

  function parseRoute() {
    const h = window.location.hash || '#/';
    const mComm = h.match(/^#\/community\/([^/?#]+)/);
    if (mComm) return { name: 'community', param: decodeURIComponent(mComm[1]) };
    const mRoom = h.match(/^#\/room\/([^/?#]+)/);
    if (mRoom) return { name: 'room', param: decodeURIComponent(mRoom[1]) };
    const mUser = h.match(/^#\/u\/([^/?#]+)/);
    if (mUser) return { name: 'userPage', param: decodeURIComponent(mUser[1]) };
    if (h === '#/posts') return { name: 'posts' };
    if (h === '#/collab') return { name: 'collab' };
    if (h === '#/profile') return { name: 'profile' };
    if (h === '#/admin') return { name: 'admin' };
    return { name: 'communities' };
  }

  function navigateHome() {
    if (state.currentRoomCommId) {
      leaveCurrentVoiceRoom(false);
    }
    window.location.hash = '#/';
    showView('communities');
    loadCommunities();
  }

  $('navHomeBtn').addEventListener('click', navigateHome);
  $('brandLink').addEventListener('click', (e) => {
    if (!state.user) return;
    e.preventDefault();
    if (!state.user.rulesPassed) return;
    navigateHome();
  });
  $('navPostsBtn').addEventListener('click', openPostsView);
  $('navCollabBtn').addEventListener('click', () => openCollabView());
  $('navProfileBtn').addEventListener('click', openProfileEditor);
  $('navUserChip').addEventListener('click', () => {
    if (state.user && state.user.rulesPassed) openProfileEditor();
  });

  // Global user profile page click
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-user-page]');
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    if (el.dataset.userPage && state.user && state.user.rulesPassed) {
      openPublicUserPage(el.dataset.userPage);
    }
  });

  // =========================================================
  // WebSocket
  // =========================================================
  function connectWebSocket() {
    if (!state.token) return;
    if (state.ws && (state.ws.readyState === WebSocket.OPEN || state.ws.readyState === WebSocket.CONNECTING)) return;

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws?token=${encodeURIComponent(state.token)}`);
    state.ws = ws;

    ws.addEventListener('open', () => {
      if (state.wsReconnectTimer) { clearTimeout(state.wsReconnectTimer); state.wsReconnectTimer = null; }
      const route = parseRoute();
      const targetRoom = state.currentRoomCommId || (route.name === 'room' ? route.param : null);
      if (targetRoom && state.user && state.user.rulesPassed) {
        sendWs({ type: 'join_room', roomId: targetRoom });
      }
    });

    ws.addEventListener('message', (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      handleWsMessage(msg);
    });

    ws.addEventListener('close', (ev) => {
      state.ws = null;
      if (ev.code === 4001) { handleLogoutLocal(); return; }
      if (state.token && !state.wsReconnectTimer) {
        state.wsReconnectTimer = setTimeout(() => { state.wsReconnectTimer = null; connectWebSocket(); }, 2000);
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
          showToast(`🔔 ${msg.notification.title}`, 'info');
        }
        break;

      case 'admin_broadcast':
        showToast(`📢 ${msg.fromName} (Admin): ${msg.message}`, 'warn');
        break;

      case 'user_updated':
        if (msg.user && state.user && msg.user.id === state.user.id) {
          state.user = msg.user;
          showView(state.currentRoomCommId ? 'room' : parseRoute().name);
        }
        break;

      case 'force_logout':
        showToast(msg.message || 'Your session was ended.', 'error');
        handleLogoutLocal();
        break;

      case 'communities_updated':
        state.communities = msg.communities || [];
        renderCommunitiesList();
        if (state.activeCommunityDetail && !communityView.classList.contains('hidden')) {
          loadCommunityDetail(state.activeCommunityDetail.community.id, false);
        }
        break;

      case 'community_chat_message':
        if (state.activeCommunityDetail && state.activeCommunityDetail.community.id === msg.communityId) {
          state.activeCommunityDetail.messages.push(msg.message);
          appendCommunityMessage($('commChatMessages'), msg.message);
        }
        if (state.currentRoomCommId === msg.communityId) {
          state.roomChat.push(msg.message);
          appendCommunityMessage($('chatMessages'), msg.message);
          if (state.activePanel !== 'chat') {
            state.unreadChat += 1;
            updateChatBadge();
          }
        }
        break;

      case 'join_request_updated':
      case 'join_request_resolved':
        if (state.activeCommunityDetail && state.activeCommunityDetail.community.id === msg.communityId) {
          loadCommunityDetail(msg.communityId, false);
        }
        loadCommunities();
        break;

      case 'posts_updated':
        if (!postsView.classList.contains('hidden')) loadPosts();
        break;

      case 'collab_updated':
      case 'collab_message':
        if (!collabView.classList.contains('hidden')) loadCollaborations(state.activeCollabId);
        break;

      case 'room_state':
        handleVoiceRoomState(msg);
        break;

      case 'peer_joined':
        showToast(`${msg.name} joined the meeting.`, 'info');
        if (msg.userId !== state.user.id && hasActiveLocalMedia()) ensurePeerConnection(msg.userId, true);
        break;

      case 'peer_left':
        closePeerConnection(msg.userId);
        break;

      case 'talk_request_received':
        state.roomUnreadSpeakRequests += 1;
        updateRoomBell();
        showToast(`🔔 ${msg.name} wants to speak! Click the room bell.`, 'warn');
        if (state.activePanel !== 'requests') $('mobilePanelDot').classList.remove('hidden');
        break;

      case 'promoted_to_speaker':
        showToast(`🎉 ${msg.byName} accepted your request! Mic & camera unlocked.`, 'success');
        $('promotedBanner').classList.remove('hidden');
        break;

      case 'talk_request_declined':
        showToast('Your speak request was declined.', 'info');
        break;

      case 'moved_to_audience':
        showToast(`${msg.byName} moved you back to the audience.`, 'info');
        stopAllLocalMedia();
        $('promotedBanner').classList.add('hidden');
        break;

      case 'force_muted':
        showToast(`${msg.byName} muted your microphone.`, 'warn');
        setMicState(false);
        break;

      case 'participant_media_updated': {
        const p = state.participants.find((item) => item.userId === msg.userId);
        if (p) {
          p.micOn = msg.micOn; p.camOn = msg.camOn; p.speaking = msg.speaking;
          updateSpeakerTileMediaIndicators(p);
        }
        break;
      }

      case 'webrtc_signal':
        handleWebRtcSignal(msg.fromUserId, msg.data);
        break;

      case 'reaction':
        spawnFloatingReaction(msg.emoji, msg.name);
        break;

      case 'room_ended':
        showToast(msg.reason || 'Meeting ended.', 'warn');
        const cid = state.currentRoomCommId;
        cleanupRoomSession();
        if (cid) openCommunityHub(cid);
        else navigateHome();
        break;

      case 'error':
        showToast(msg.message || 'Action failed.', 'error');
        break;
    }
  }

  // =========================================================
  // Main Site Notifications
  // =========================================================
  function updateMainNotifBadge() {
    $('navNotifBadge').textContent = String(state.unreadNotifications);
    $('navNotifBadge').classList.toggle('hidden', state.unreadNotifications === 0);
    $('navNotifBtn').classList.toggle('has-unread', state.unreadNotifications > 0);
  }

  async function loadMainNotifications() {
    if (!state.token) return;
    try {
      const data = await apiFetch('/api/notifications');
      state.notifications = data.notifications || [];
      state.unreadNotifications = data.unreadCount || 0;
      updateMainNotifBadge();
      renderMainNotifications();
    } catch {}
  }

  function renderMainNotifications() {
    const list = $('notifList');
    const empty = $('notifEmpty');
    if (state.notifications.length === 0) {
      list.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');
    list.innerHTML = state.notifications.map((n) => `
      <div class="notif-item${n.read ? '' : ' is-unread'}" data-notif-id="${escapeHtml(n.id)}" data-notif-comm="${escapeHtml(n.communityId || '')}" data-notif-collab="${escapeHtml(n.collabId || '')}">
        <strong>${escapeHtml(n.title)}</strong>
        <p>${escapeHtml(n.message)}</p>
        <time>${formatDateTime(n.createdAt)}</time>
      </div>
    `).join('');
  }

  $('navNotifBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    const opening = $('notifDropdown').classList.contains('hidden');
    $('notifDropdown').classList.toggle('hidden');
    if (opening) loadMainNotifications();
  });

  $('markAllReadBtn').addEventListener('click', async () => {
    try {
      await apiFetch('/api/notifications/read-all', { method: 'POST' });
      state.notifications.forEach((n) => { n.read = true; });
      state.unreadNotifications = 0;
      updateMainNotifBadge();
      renderMainNotifications();
    } catch {}
  });

  $('notifList').addEventListener('click', async (e) => {
    const item = e.target.closest('.notif-item');
    if (!item) return;
    try {
      const d = await apiFetch(`/api/notifications/${encodeURIComponent(item.dataset.notifId)}/read`, { method: 'POST' });
      state.unreadNotifications = d.unreadCount ?? 0;
      updateMainNotifBadge();
    } catch {}
    $('notifDropdown').classList.add('hidden');
    if (item.dataset.notifCollab && state.user && state.user.isLeader) {
      openCollabView(item.dataset.notifCollab);
    } else if (item.dataset.notifComm) {
      openCommunityHub(item.dataset.notifComm);
    }
  });

  document.addEventListener('click', (e) => {
    if (!$('notifDropdown').contains(e.target) && !$('navNotifBtn').contains(e.target)) {
      $('notifDropdown').classList.add('hidden');
    }
  });

  // =========================================================
  // Auth (Minimal Login & Gmail 5-Digit Code + Language)
  // =========================================================
  bindUsernameChecker($('regUsername'), $('regUsernameHint'));
  bindUsernameChecker($('profUsername'), $('profUsernameHint'));

  function switchAuthTab(mode) {
    const isLogin = mode === 'login';
    $('tabLogin').classList.toggle('active', isLogin);
    $('tabLogin').setAttribute('aria-selected', String(isLogin));
    $('tabRegister').classList.toggle('active', !isLogin);
    $('tabRegister').setAttribute('aria-selected', String(!isLogin));
    $('loginPanel').classList.toggle('hidden', !isLogin);
    $('registerPanel').classList.toggle('hidden', isLogin);
    $('loginError').classList.add('hidden');
    $('registerError').classList.add('hidden');
    $('verifyCodeError').classList.add('hidden');
    $('regUsernameHint').classList.add('hidden');
  }

  $('tabLogin').addEventListener('click', () => switchAuthTab('login'));
  $('tabRegister').addEventListener('click', () => switchAuthTab('register'));

  $('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('loginError').classList.add('hidden');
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
      $('loginError').textContent = err.message;
      $('loginError').classList.remove('hidden');
    }
  });

  $('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('registerError').classList.add('hidden');
    const sendBtn = $('sendCodeBtn');
    const origText = sendBtn ? sendBtn.textContent : 'Send 5-Digit Code to Gmail';
    if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = 'Sending 5-digit code...'; }
    try {
      const data = await apiFetch('/api/auth/request-gmail-code', {
        method: 'POST',
        body: JSON.stringify({
          name: $('regName').value.trim(),
          username: $('regUsername').value.trim(),
          language: $('regLanguage').value,
          email: $('regEmail').value.trim(),
          password: $('regPassword').value
        })
      });
      state.pendingGmailEmail = data.email;
      $('registerForm').classList.add('hidden');
      $('verifyCodeForm').classList.remove('hidden');
      $('verifyCodeInput').value = '';
      $('verifyCodeInput').focus();

      if (data.deliveryMode === 'email') {
        $('verifyCodeInfo').textContent = `We sent a 5-digit verification code to ${data.email}. Check your Gmail inbox!`;
        $('previewCodeBanner').classList.add('hidden');
        showToast(`Verification code sent to ${data.email}!`, 'success');
      } else {
        $('verifyCodeInfo').textContent = `Enter the 5-digit verification code for ${data.email}.`;
        $('previewCodeBanner').innerHTML = `<strong>Local Dev Preview (SMTP not set locally):</strong> Your 5-digit code is <strong>${escapeHtml(data.previewCode)}</strong>.`;
        $('previewCodeBanner').classList.remove('hidden');
      }
    } catch (err) {
      $('registerError').textContent = err.message;
      $('registerError').classList.remove('hidden');
    } finally {
      if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = origText; }
    }
  });

  $('backToRegisterBtn').addEventListener('click', () => {
    $('verifyCodeForm').classList.add('hidden');
    $('registerForm').classList.remove('hidden');
    $('verifyCodeError').classList.add('hidden');
  });

  $('verifyCodeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('verifyCodeError').classList.add('hidden');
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
      $('verifyCodeForm').classList.add('hidden');
      $('registerForm').classList.remove('hidden');
      onAuthenticated(data.token, data.user, true);
    } catch (err) {
      $('verifyCodeError').textContent = err.message;
      $('verifyCodeError').classList.remove('hidden');
    }
  });

  function onAuthenticated(token, user, justRegistered = false) {
    saveToken(token);
    state.user = user;
    $('loginForm').reset();
    $('registerForm').reset();
    $('verifyCodeForm').reset();
    connectWebSocket();
    loadMainNotifications();

    if (!user.rulesPassed) {
      openRulesOnboarding(justRegistered || true);
      return;
    }

    loadCommunities();
    const r = parseRoute();
    if (r.name === 'community') openCommunityHub(r.param);
    else if (r.name === 'room') enterVoiceRoom(r.param);
    else if (r.name === 'posts') openPostsView();
    else if (r.name === 'collab' && user.isLeader) openCollabView();
    else if (r.name === 'profile') openProfileEditor();
    else if (r.name === 'userPage') openPublicUserPage(r.param);
    else if (r.name === 'admin' && user.role === 'admin') openAdminPanel();
    else showView('communities');
  }

  async function handleLogout() {
    try { await apiFetch('/api/auth/logout', { method: 'POST' }); } catch {}
    handleLogoutLocal();
    showToast('You have logged out.', 'info');
  }

  function handleLogoutLocal() {
    cleanupRoomSession();
    if (state.ws) { state.ws.close(); state.ws = null; }
    saveToken(null);
    state.user = null;
    state.communities = [];
    state.activeCommunityDetail = null;
    state.notifications = [];
    state.unreadNotifications = 0;
    $('welcomeRulesModal').classList.add('hidden');
    $('notifDropdown').classList.add('hidden');
    switchAuthTab('login');
    window.location.hash = '#/';
    showView('auth');
    window.scrollTo(0, 0);
  }

  $('logoutBtn').addEventListener('click', handleLogout);

  // =========================================================
  // Onboarding: Centered Welcome Popup -> Rules -> 5-Question Quiz
  // =========================================================
  function openRulesOnboarding(showCenterPopup = true) {
    showView('onboarding');
    $('rulesStepCard').classList.remove('hidden');
    $('quizStepCard').classList.add('hidden');
    $('rulesAgreeCheckbox').checked = false;
    $('startQuizBtn').disabled = true;
    $('quizError').classList.add('hidden');

    const rules = state.siteSettings.rules || [];
    $('onboardingRulesList').innerHTML = rules.map((r) => `<li><span>${escapeHtml(r)}</span></li>`).join('');
    $('welcomeModalMessage').textContent = state.siteSettings.welcomeRulesMessage;
    $('welcomeRulesModal').classList.toggle('hidden', !showCenterPopup);
  }

  $('proceedToRulesBtn').addEventListener('click', () => {
    $('welcomeRulesModal').classList.add('hidden');
  });

  $('rulesAgreeCheckbox').addEventListener('change', () => {
    $('startQuizBtn').disabled = !$('rulesAgreeCheckbox').checked;
  });

  $('startQuizBtn').addEventListener('click', () => {
    const quiz = state.siteSettings.rulesQuiz || [];
    $('quizQuestionsContainer').innerHTML = quiz.map((q, qIdx) => `
      <div class="quiz-question-card" data-q-idx="${qIdx}">
        <h3>${qIdx + 1}. ${escapeHtml(q.question)}</h3>
        <div class="quiz-options">
          ${(q.options || []).map((opt, oIdx) => `
            <label class="quiz-option">
              <input type="radio" name="quiz_q_${qIdx}" value="${oIdx}" required />
              <span>${escapeHtml(opt)}</span>
            </label>
          `).join('')}
        </div>
      </div>
    `).join('');
    $('quizError').classList.add('hidden');
    $('rulesStepCard').classList.add('hidden');
    $('quizStepCard').classList.remove('hidden');
  });

  $('backToRulesBtn').addEventListener('click', () => {
    $('quizStepCard').classList.add('hidden');
    $('rulesStepCard').classList.remove('hidden');
  });

  $('rulesQuizForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('quizError').classList.add('hidden');
    const quiz = state.siteSettings.rulesQuiz || [];
    const answers = [];
    for (let i = 0; i < quiz.length; i++) {
      const chosen = $('rulesQuizForm').querySelector(`input[name="quiz_q_${i}"]:checked`);
      if (!chosen) {
        $('quizError').textContent = 'Please answer all 5 questions before submitting.';
        $('quizError').classList.remove('hidden');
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
      showToast(`🎉 Welcome to ${state.siteSettings.siteName}, ${state.user.name}!`, 'success');
      loadCommunities();
      window.location.hash = '#/';
      showView('communities');
    } catch (err) {
      $('quizError').textContent = err.message;
      $('quizError').classList.remove('hidden');
      if (err.data && Array.isArray(err.data.wrongIndices)) {
        err.data.wrongIndices.forEach((idx) => {
          const card = $('quizQuestionsContainer').querySelector(`.quiz-question-card[data-q-idx="${idx}"]`);
          if (card) card.classList.add('is-wrong');
        });
      }
    }
  });

  // =========================================================
  // Home: Language-Scoped Communities Directory
  // =========================================================
  async function loadCommunities() {
    if (!state.token || !state.user || !state.user.rulesPassed) return;
    try {
      const data = await apiFetch('/api/communities');
      state.communities = data.communities || [];
      $('homeLangPill').textContent = `🌐 ${data.languageLabel || state.user.languageLabel} Section`;
      $('discoverLangHint').textContent = `Showing ${data.languageLabel || state.user.languageLabel} communities only`;
      renderCommunitiesList();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function renderCommunityCardHtml(c) {
    const leaderClick = c.leaderUsername ? `data-user-page="${escapeHtml(c.leaderUsername)}"` : '';
    let voicePill = '';
    if (c.voiceStatus === 'open') {
      voicePill = `<span class="live-pill"><span class="live-dot"></span> ${c.participantCount > 0 ? `LIVE MEETING (${c.participantCount})` : 'OPEN ROOM (0)'}</span>`;
    } else if (c.voiceStatus === 'scheduled' && c.voiceScheduledFor) {
      voicePill = `<span class="scheduled-pill">📅 ${escapeHtml(formatDateTime(c.voiceScheduledFor))}</span>`;
    } else {
      voicePill = `<span class="topic-tag">${escapeHtml(c.topic)}</span>`;
    }

    let actionLabel = 'Request to Join';
    let actionClass = 'btn-primary';
    if (c.isMember) {
      actionLabel = c.isLeader ? 'Open My Community' : 'Open Community';
      actionClass = 'btn-mint';
    } else if (c.myPendingRequestId) {
      actionLabel = '💬 Chat with Leader (Pending)';
      actionClass = 'btn-secondary';
    }

    return `
      <article class="meeting-card">
        <div class="meeting-card-top">
          ${voicePill}
          <span class="streak-pill">🔥 ${c.streakDays || 0}d streak</span>
        </div>

        <div>
          <h3>${escapeHtml(c.name)}</h3>
          ${c.purpose ? `<p class="meeting-desc" style="color:var(--text-secondary);font-weight:600;">${escapeHtml(c.purpose)}</p>` : ''}
          ${c.description ? `<p class="meeting-desc">${escapeHtml(c.description)}</p>` : ''}
        </div>

        <div class="meeting-host">
          ${renderAvatarHtml({ name: c.leaderName, avatarColor: c.leaderAvatarColor, avatarImage: c.leaderAvatarImage }, 'avatar-xs', leaderClick)}
          <span>Leader: <strong class="clickable-user" ${leaderClick}>${escapeHtml(c.leaderName)}</strong>${c.isLeader ? ' (You)' : ''}</span>
        </div>

        <div class="meeting-stats">
          <div class="stat-badges">
            <span>👥 ${c.memberCount} member${c.memberCount === 1 ? '' : 's'}</span>
            <span>🎯 ${(c.goals || []).length} goal${(c.goals || []).length === 1 ? '' : 's'}</span>
            ${c.pendingJoinCount > 0 ? `<span class="hand-badge">📩 ${c.pendingJoinCount} join req</span>` : ''}
          </div>
          <span class="topic-tag">${escapeHtml(c.topic)}</span>
        </div>

        <div class="meeting-actions">
          <button type="button" class="btn ${actionClass} btn-join" data-open-comm="${escapeHtml(c.id)}">${actionLabel}</button>
        </div>
      </article>
    `;
  }

  function renderCommunitiesList() {
    const q = state.searchQuery.toLowerCase();
    const filtered = state.communities.filter((c) => {
      const matchTopic = state.selectedTopic === 'All' || c.topic === state.selectedTopic;
      const matchQ = !q ||
        c.name.toLowerCase().includes(q) ||
        (c.purpose || '').toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q) ||
        (c.leaderName || '').toLowerCase().includes(q) ||
        c.topic.toLowerCase().includes(q);
      return matchTopic && matchQ;
    });

    const myComms = filtered.filter((c) => c.isMember);
    $('myCommsSection').classList.toggle('hidden', myComms.length === 0);
    $('myCommsCount').textContent = String(myComms.length);
    $('myCommsGrid').innerHTML = myComms.map(renderCommunityCardHtml).join('');

    $('allCommsCount').textContent = String(filtered.length);
    if (filtered.length === 0) {
      $('communitiesGrid').innerHTML = '';
      $('communitiesEmpty').classList.remove('hidden');
    } else {
      $('communitiesEmpty').classList.add('hidden');
      $('communitiesGrid').innerHTML = filtered.map(renderCommunityCardHtml).join('');
    }
  }

  function handleCommunityCardClick(e) {
    const btn = e.target.closest('[data-open-comm]');
    if (!btn) return;
    openCommunityHub(btn.dataset.openComm);
  }

  $('myCommsGrid').addEventListener('click', handleCommunityCardClick);
  $('communitiesGrid').addEventListener('click', handleCommunityCardClick);
  $('publicUserCommsGrid').addEventListener('click', handleCommunityCardClick);

  $('commSearchInput').addEventListener('input', (e) => {
    state.searchQuery = e.target.value.trim();
    renderCommunitiesList();
  });

  $('topicFilterBar').addEventListener('click', (e) => {
    const pill = e.target.closest('.topic-pill');
    if (!pill) return;
    state.selectedTopic = pill.dataset.topic;
    $('topicFilterBar').querySelectorAll('.topic-pill').forEach((el) => el.classList.toggle('active', el === pill));
    renderCommunitiesList();
  });

  // Create Community Modal
  function openCreateCommModal() {
    $('createCommError').classList.add('hidden');
    $('createCommForm').reset();
    $('newCommFirstGoal').value = 'Hold a daily voice meeting to keep our streak alive!';
    $('createCommModal').classList.remove('hidden');
    $('newCommName').focus();
  }

  function closeCreateCommModal() {
    $('createCommModal').classList.add('hidden');
  }

  $('navCreateCommBtn').addEventListener('click', openCreateCommModal);
  $('heroCreateCommBtn').addEventListener('click', openCreateCommModal);
  $('emptyCreateCommBtn').addEventListener('click', openCreateCommModal);
  $('closeCreateCommBtn').addEventListener('click', closeCreateCommModal);
  $('cancelCreateCommBtn').addEventListener('click', closeCreateCommModal);

  $('createCommForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('createCommError').classList.add('hidden');
    try {
      const data = await apiFetch('/api/communities', {
        method: 'POST',
        body: JSON.stringify({
          name: $('newCommName').value.trim(),
          topic: $('newCommTopic').value,
          purpose: $('newCommPurpose').value.trim(),
          description: $('newCommDesc').value.trim(),
          firstGoal: $('newCommFirstGoal').value.trim()
        })
      });
      if (data.user) state.user = data.user;
      closeCreateCommModal();
      showToast(`🎉 Community "${data.community.name}" created! You are now its Leader.`, 'success');
      openCommunityHub(data.community.id);
    } catch (err) {
      $('createCommError').textContent = err.message;
      $('createCommError').classList.remove('hidden');
    }
  });

  // =========================================================
  // Community Hub (#/community/:id)
  // =========================================================
  async function openCommunityHub(commId) {
    if (state.currentRoomCommId) leaveCurrentVoiceRoom(false);
    window.location.hash = `#/community/${encodeURIComponent(commId)}`;
    showView('community');
    await loadCommunityDetail(commId, true);
  }

  async function loadCommunityDetail(commId, resetTab = false) {
    try {
      const detail = await apiFetch(`/api/communities/${encodeURIComponent(commId)}`);
      state.activeCommunityDetail = detail;
      if (resetTab) state.activeCommTab = 'chat';
      renderCommunityHub();
    } catch (err) {
      showToast(err.message, 'error');
      navigateHome();
    }
  }

  function setCommTab(tabName) {
    state.activeCommTab = tabName;
    document.querySelectorAll('[data-comm-tab]').forEach((b) => b.classList.toggle('active', b.dataset.commTab === tabName));
    $('commTabChat').classList.toggle('hidden', tabName !== 'chat');
    $('commTabGoals').classList.toggle('hidden', tabName !== 'goals');
    $('commTabMembers').classList.toggle('hidden', tabName !== 'members');
    $('commTabRequests').classList.toggle('hidden', tabName !== 'requests');
  }

  document.querySelectorAll('[data-comm-tab]').forEach((b) => {
    b.addEventListener('click', () => setCommTab(b.dataset.commTab));
  });

  $('commBackHomeBtn').addEventListener('click', navigateHome);
  $('commCopyLinkBtn').addEventListener('click', () => {
    if (!state.activeCommunityDetail) return;
    const link = `${window.location.origin}/#/community/${encodeURIComponent(state.activeCommunityDetail.community.id)}`;
    navigator.clipboard && navigator.clipboard.writeText(link).then(() => showToast('Community link copied!', 'success')).catch(() => {});
  });

  $('commDeleteBtn').addEventListener('click', async () => {
    if (!state.activeCommunityDetail) return;
    const id = state.activeCommunityDetail.community.id;
    try {
      const data = await apiFetch(`/api/communities/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (data.user) state.user = data.user;
      showToast('Community deleted.', 'info');
      navigateHome();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  $('commLeaveBtn').addEventListener('click', async () => {
    if (!state.activeCommunityDetail) return;
    const id = state.activeCommunityDetail.community.id;
    try {
      const data = await apiFetch(`/api/communities/${encodeURIComponent(id)}/leave`, { method: 'POST' });
      if (data.user) state.user = data.user;
      showToast('You left the community. You can now join or create a new one.', 'info');
      navigateHome();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  function renderCommunityHub() {
    const detail = state.activeCommunityDetail;
    if (!detail) return;
    const c = detail.community;
    const isMod = c.isLeader || (state.user && state.user.role === 'admin');

    $('commTopicBadge').textContent = c.topic;
    $('commLangBadge').textContent = `🌐 ${c.languageLabel}`;
    $('commStreakBadge').textContent = `🔥 ${c.streakDays || 0} day streak`;
    $('commCodeBadge').textContent = `#${c.code}`;
    $('commNameDisplay').textContent = c.name;
    $('commPurposeDisplay').textContent = c.purpose || '';
    $('commDescDisplay').textContent = c.description || '';
    $('commDeleteBtn').classList.toggle('hidden', !isMod);
    $('commLeaveBtn').classList.toggle('hidden', !(c.isMember && !c.isLeader));

    const leaderClick = c.leaderUsername ? `data-user-page="${escapeHtml(c.leaderUsername)}"` : '';
    $('commLeaderRow').innerHTML = `
      ${renderAvatarHtml({ name: c.leaderName, avatarColor: c.leaderAvatarColor, avatarImage: c.leaderAvatarImage }, 'avatar-sm', leaderClick)}
      <span>Community Leader: <strong class="clickable-user" ${leaderClick}>${escapeHtml(c.leaderName)}</strong> • ${c.memberCount} member${c.memberCount === 1 ? '' : 's'}</span>
    `;

    // Voice Meeting Box
    const statusEl = $('commVoiceStatusText');
    const btnsEl = $('commVoiceButtons');
    if (!c.isMember) {
      statusEl.textContent = c.voiceStatus === 'open'
        ? `🟢 Live meeting in progress (${c.participantCount} inside)`
        : 'Join this community to enter voice meetings & chat';
      btnsEl.innerHTML = '';
    } else if (c.voiceStatus === 'open') {
      statusEl.innerHTML = `<span class="live-dot"></span> Live Meeting Active (${c.participantCount} in room)`;
      btnsEl.innerHTML = `
        <button type="button" class="btn btn-mint btn-sm" id="enterCommVoiceBtn">🎙️ Join Voice Meeting</button>
        ${isMod ? `<button type="button" class="btn btn-danger-soft btn-sm" id="endCommVoiceBtn">End Meeting</button>` : ''}
      `;
    } else if (c.voiceStatus === 'scheduled' && c.voiceScheduledFor) {
      statusEl.textContent = `📅 Meeting scheduled for ${formatDateTime(c.voiceScheduledFor)}`;
      btnsEl.innerHTML = `
        <button type="button" class="btn ${c.isReminded ? 'btn-mint' : 'btn-primary'} btn-sm" id="remindCommVoiceBtn">${c.isReminded ? '✓ Reminded' : '🔔 Remind Me'}</button>
        <button type="button" class="btn btn-secondary btn-sm" id="startCommVoiceNowBtn">🎙️ Start Now</button>
      `;
    } else {
      statusEl.textContent = 'Ready for your next daily meeting!';
      btnsEl.innerHTML = `
        <button type="button" class="btn btn-primary btn-sm" id="startCommVoiceNowBtn">🎙️ Start Voice Meeting</button>
        ${isMod ? `<button type="button" class="btn btn-secondary btn-sm" id="openScheduleCommBtn">📅 Schedule Meeting</button>` : ''}
      `;
    }

    // Wire voice buttons
    const enterBtn = $('enterCommVoiceBtn');
    if (enterBtn) enterBtn.addEventListener('click', () => enterVoiceRoom(c.id));
    const startBtn = $('startCommVoiceNowBtn');
    if (startBtn) {
      startBtn.addEventListener('click', async () => {
        try {
          await apiFetch(`/api/communities/${encodeURIComponent(c.id)}/meeting`, {
            method: 'POST',
            body: JSON.stringify({ mode: 'open', openStageIfHostAway: true })
          });
          enterVoiceRoom(c.id);
        } catch (err) { showToast(err.message, 'error'); }
      });
    }
    const endBtn = $('endCommVoiceBtn');
    if (endBtn) {
      endBtn.addEventListener('click', async () => {
        try {
          await apiFetch(`/api/communities/${encodeURIComponent(c.id)}/meeting/end`, { method: 'POST' });
          showToast('Voice meeting ended.', 'info');
          loadCommunityDetail(c.id, false);
        } catch (err) { showToast(err.message, 'error'); }
      });
    }
    const schedBtn = $('openScheduleCommBtn');
    if (schedBtn) {
      schedBtn.addEventListener('click', () => {
        const soon = new Date(Date.now() + 30 * 60 * 1000);
        const pad = (n) => String(n).padStart(2, '0');
        $('schedDateTimeInput').value =
          `${soon.getFullYear()}-${pad(soon.getMonth() + 1)}-${pad(soon.getDate())}T${pad(soon.getHours())}:${pad(soon.getMinutes())}`;
        $('scheduleMeetingModal').classList.remove('hidden');
      });
    }
    const remBtn = $('remindCommVoiceBtn');
    if (remBtn) {
      remBtn.addEventListener('click', async () => {
        try {
          const d = await apiFetch(`/api/communities/${encodeURIComponent(c.id)}/remind`, { method: 'POST' });
          showToast(d.reminded ? '🔔 Reminder set!' : 'Reminder removed.', 'info');
          loadCommunityDetail(c.id, false);
        } catch (err) { showToast(err.message, 'error'); }
      });
    }

    // Non-Member Gate vs Member Workspace (Admins can also view/moderate)
    const hasAccess = c.isMember || isMod;
    if (!hasAccess) {
      $('commJoinGate').classList.remove('hidden');
      $('commMemberArea').classList.add('hidden');
      const alreadyElsewhere = Boolean(state.user && state.user.currentCommunityId && state.user.currentCommunityId !== c.id);
      $('alreadyInAnotherCommNotice').classList.toggle('hidden', !alreadyElsewhere);
      const myReq = detail.joinRequests && detail.joinRequests[0];
      if (alreadyElsewhere) {
        $('alreadyInAnotherCommNotice').textContent =
          `You already belong to "${state.user.currentCommunityName}". Each person can only be in one community at a time—leave your current community first if you want to join this one.`;
        $('joinStartBlock').classList.add('hidden');
        $('joinConversationBlock').classList.add('hidden');
      } else if (myReq) {
        $('joinStartBlock').classList.add('hidden');
        $('joinConversationBlock').classList.remove('hidden');
        $('applicantChatMessages').innerHTML = (myReq.messages || []).map((m) => `
          <div class="chat-item${m.senderId === state.user.id ? ' is-me' : ''}">
            <div class="chat-bubble">
              <div class="chat-meta"><strong>${escapeHtml(m.senderName)}</strong><time>${formatTime(m.createdAt)}</time></div>
              <p>${escapeHtml(m.text)}</p>
            </div>
          </div>
        `).join('');
        $('applicantChatMessages').scrollTop = $('applicantChatMessages').scrollHeight;
      } else {
        $('joinStartBlock').classList.remove('hidden');
        $('joinConversationBlock').classList.add('hidden');
      }
      return;
    }

    $('commJoinGate').classList.add('hidden');
    $('commMemberArea').classList.remove('hidden');
    $('commMembersBadge').textContent = String(detail.members.length);
    $('commRequestsTabBtn').classList.toggle('hidden', !isMod);
    $('commRequestsBadge').textContent = String((detail.joinRequests || []).length);

    // 1. Community Chat & Files
    const chatBox = $('commChatMessages');
    chatBox.innerHTML = detail.messages.length === 0
      ? '<div class="chat-welcome">Welcome to the community chat! Share messages, pictures, and files here. 👋</div>'
      : '';
    detail.messages.forEach((m) => appendCommunityMessage(chatBox, m));

    // 2. Goals & Streak
    $('goalsStreakHeading').textContent = `${c.streakDays || 0}-Day Community Meeting Streak`;
    $('goalsStreakSub').textContent = c.lastMeetingDate
      ? `Last community meeting: ${c.lastMeetingDate}. Keep meeting daily to grow your streak!`
      : 'Start your first voice meeting today to begin a daily streak!';
    $('addGoalForm').classList.toggle('hidden', !isMod);

    const goals = c.goals || [];
    if (goals.length === 0) {
      $('commGoalsList').innerHTML = '';
      $('commGoalsEmpty').classList.remove('hidden');
    } else {
      $('commGoalsEmpty').classList.add('hidden');
      $('commGoalsList').innerHTML = goals.map((g) => `
        <div class="goal-row${g.completed ? ' is-done' : ''}">
          <label class="goal-label">
            <input type="checkbox" ${g.completed ? 'checked' : ''} ${isMod ? `data-toggle-goal="${escapeHtml(g.id)}"` : 'disabled'} />
            <span class="goal-text">${escapeHtml(g.text)}</span>
          </label>
          ${isMod ? `<button type="button" class="btn btn-danger-soft btn-sm" data-del-goal="${escapeHtml(g.id)}">✕</button>` : ''}
        </div>
      `).join('');
    }

    // 3. Members
    $('commMembersList').innerHTML = detail.members.map((m) => `
      <div class="admin-row-card">
        <div class="admin-row-main">
          ${renderAvatarHtml(m, 'avatar-md', `data-user-page="${escapeHtml(m.username)}"`)}
          <div class="admin-row-info">
            <strong>
              <span class="clickable-user" data-user-page="${escapeHtml(m.username)}">${escapeHtml(m.name)}</span>
              ${m.isLeader ? '<span class="status-badge status-admin">Leader</span>' : ''}
            </strong>
            <span>@${escapeHtml(m.username)}</span>
          </div>
        </div>
      </div>
    `).join('');

    // 4. Leader Join Requests with 1-on-1 Chat
    if (isMod) {
      const reqs = detail.joinRequests || [];
      if (reqs.length === 0) {
        $('leaderJoinRequestsList').innerHTML = '';
        $('leaderJoinRequestsEmpty').classList.remove('hidden');
      } else {
        $('leaderJoinRequestsEmpty').classList.add('hidden');
        $('leaderJoinRequestsList').innerHTML = reqs.map((jr) => `
          <div class="jr-card">
            <div class="jr-header">
              <div class="meeting-host">
                ${renderAvatarHtml(jr, 'avatar-md', `data-user-page="${escapeHtml(jr.applicantUsername)}"`)}
                <div>
                  <strong class="clickable-user" data-user-page="${escapeHtml(jr.applicantUsername)}">${escapeHtml(jr.applicantName)}</strong>
                  <div class="muted" style="font-size:0.8rem;">@${escapeHtml(jr.applicantUsername)} • Wants to join</div>
                </div>
              </div>
              <div class="jr-actions">
                <button type="button" class="btn btn-mint btn-sm" data-jr-decide="${escapeHtml(jr.id)}" data-decision="accept">✓ Accept Member</button>
                <button type="button" class="btn btn-danger-soft btn-sm" data-jr-decide="${escapeHtml(jr.id)}" data-decision="decline">✕ Cancel Request</button>
              </div>
            </div>
            <div class="thread-messages">
              ${(jr.messages || []).map((m) => `
                <div class="chat-item${m.senderId === state.user.id ? ' is-me' : ''}">
                  <div class="chat-bubble">
                    <div class="chat-meta"><strong>${escapeHtml(m.senderName)}</strong><time>${formatTime(m.createdAt)}</time></div>
                    <p>${escapeHtml(m.text)}</p>
                  </div>
                </div>
              `).join('')}
            </div>
            <form class="chat-form" data-jr-reply-form="${escapeHtml(jr.id)}" style="padding:0;border:none;background:transparent;">
              <input type="text" placeholder="Talk with ${escapeHtml(jr.applicantName)} before deciding..." maxlength="500" required />
              <button type="submit" class="btn btn-primary btn-sm">Reply</button>
            </form>
          </div>
        `).join('');
      }
    }

    setCommTab(state.activeCommTab);
  }

  function appendCommunityMessage(container, entry) {
    const isMe = state.user && entry.userId === state.user.id;
    const uAttr = entry.username ? `data-user-page="${escapeHtml(entry.username)}"` : '';
    let attHtml = '';
    if (entry.attachment && entry.attachment.dataUrl) {
      if (entry.attachment.isImage) {
        attHtml = `<a href="${escapeHtml(entry.attachment.dataUrl)}" target="_blank" download="${escapeHtml(entry.attachment.name)}"><img class="chat-attachment-img" src="${escapeHtml(entry.attachment.dataUrl)}" alt="${escapeHtml(entry.attachment.name)}" /></a>`;
      } else {
        attHtml = `<a class="chat-attachment-file" href="${escapeHtml(entry.attachment.dataUrl)}" download="${escapeHtml(entry.attachment.name)}">📎 ${escapeHtml(entry.attachment.name)} ${entry.attachment.size ? `(${formatFileSize(entry.attachment.size)})` : ''}</a>`;
      }
    }
    const item = document.createElement('div');
    item.className = `chat-item${isMe ? ' is-me' : ''}`;
    item.innerHTML = `
      ${renderAvatarHtml(entry, 'avatar-xs', uAttr)}
      <div class="chat-bubble">
        <div class="chat-meta">
          <strong class="clickable-user" ${uAttr}>${escapeHtml(entry.name)}</strong>
          <time>${formatTime(entry.createdAt)}</time>
        </div>
        ${entry.text ? `<p>${escapeHtml(entry.text)}</p>` : ''}
        ${attHtml}
      </div>
    `;
    container.appendChild(item);
    container.scrollTop = container.scrollHeight;
  }

  // Applicant Join Request & Pre-Join Chat
  $('startJoinReqForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.activeCommunityDetail) return;
    const cid = state.activeCommunityDetail.community.id;
    try {
      await apiFetch(`/api/communities/${encodeURIComponent(cid)}/join-request`, {
        method: 'POST',
        body: JSON.stringify({ message: $('joinIntroInput').value.trim() })
      });
      $('joinIntroInput').value = '';
      showToast('Join request sent! You can now chat with the leader.', 'success');
      loadCommunityDetail(cid, false);
    } catch (err) { showToast(err.message, 'error'); }
  });

  $('applicantChatForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.activeCommunityDetail) return;
    const req = state.activeCommunityDetail.joinRequests && state.activeCommunityDetail.joinRequests[0];
    if (!req) return;
    const text = $('applicantChatInput').value.trim();
    if (!text) return;
    try {
      await apiFetch(`/api/join-requests/${encodeURIComponent(req.id)}/messages`, {
        method: 'POST',
        body: JSON.stringify({ text })
      });
      $('applicantChatInput').value = '';
      loadCommunityDetail(state.activeCommunityDetail.community.id, false);
    } catch (err) { showToast(err.message, 'error'); }
  });

  $('cancelMyJoinReqBtn').addEventListener('click', async () => {
    if (!state.activeCommunityDetail) return;
    const req = state.activeCommunityDetail.joinRequests && state.activeCommunityDetail.joinRequests[0];
    if (!req) return;
    try {
      await apiFetch(`/api/join-requests/${encodeURIComponent(req.id)}/decision`, {
        method: 'POST',
        body: JSON.stringify({ decision: 'decline' })
      });
      showToast('Join request cancelled.', 'info');
      loadCommunityDetail(state.activeCommunityDetail.community.id, false);
    } catch (err) { showToast(err.message, 'error'); }
  });

  // Leader Join Request Actions & Replies
  $('leaderJoinRequestsList').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-jr-decide]');
    if (!btn || !state.activeCommunityDetail) return;
    try {
      await apiFetch(`/api/join-requests/${encodeURIComponent(btn.dataset.jrDecide)}/decision`, {
        method: 'POST',
        body: JSON.stringify({ decision: btn.dataset.decision })
      });
      showToast(btn.dataset.decision === 'accept' ? '✓ New member accepted!' : 'Join request cancelled.', 'success');
      loadCommunityDetail(state.activeCommunityDetail.community.id, false);
    } catch (err) { showToast(err.message, 'error'); }
  });

  $('leaderJoinRequestsList').addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-jr-reply-form]');
    if (!form || !state.activeCommunityDetail) return;
    e.preventDefault();
    const input = form.querySelector('input');
    const text = input.value.trim();
    if (!text) return;
    try {
      await apiFetch(`/api/join-requests/${encodeURIComponent(form.dataset.jrReplyForm)}/messages`, {
        method: 'POST',
        body: JSON.stringify({ text })
      });
      input.value = '';
      loadCommunityDetail(state.activeCommunityDetail.community.id, false);
    } catch (err) { showToast(err.message, 'error'); }
  });

  // Community Chat File/Image Attachment
  $('commFileInput').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 1800000) {
      showToast('Please pick a picture or file under 1.8 MB.', 'warn');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      state.pendingAttachment = {
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        size: file.size,
        dataUrl: String(reader.result)
      };
      $('commAttachmentName').textContent = `📎 ${file.name} (${formatFileSize(file.size)})`;
      $('commAttachmentPreview').classList.remove('hidden');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });

  $('clearAttachmentBtn').addEventListener('click', () => {
    state.pendingAttachment = null;
    $('commAttachmentPreview').classList.add('hidden');
  });

  $('commChatForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.activeCommunityDetail) return;
    const cid = state.activeCommunityDetail.community.id;
    const text = $('commChatInput').value.trim();
    if (!text && !state.pendingAttachment) return;
    try {
      await apiFetch(`/api/communities/${encodeURIComponent(cid)}/messages`, {
        method: 'POST',
        body: JSON.stringify({ text, attachment: state.pendingAttachment })
      });
      $('commChatInput').value = '';
      state.pendingAttachment = null;
      $('commAttachmentPreview').classList.add('hidden');
    } catch (err) { showToast(err.message, 'error'); }
  });

  // Community Goals
  $('addGoalForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.activeCommunityDetail) return;
    const cid = state.activeCommunityDetail.community.id;
    const text = $('newGoalInput').value.trim();
    if (!text) return;
    try {
      await apiFetch(`/api/communities/${encodeURIComponent(cid)}/goals`, {
        method: 'POST',
        body: JSON.stringify({ text })
      });
      $('newGoalInput').value = '';
      loadCommunityDetail(cid, false);
    } catch (err) { showToast(err.message, 'error'); }
  });

  $('commGoalsList').addEventListener('change', async (e) => {
    const cb = e.target.closest('[data-toggle-goal]');
    if (!cb || !state.activeCommunityDetail) return;
    const cid = state.activeCommunityDetail.community.id;
    try {
      await apiFetch(`/api/communities/${encodeURIComponent(cid)}/goals/${encodeURIComponent(cb.dataset.toggleGoal)}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed: cb.checked })
      });
      loadCommunityDetail(cid, false);
    } catch (err) { showToast(err.message, 'error'); }
  });

  $('commGoalsList').addEventListener('click', async (e) => {
    const del = e.target.closest('[data-del-goal]');
    if (!del || !state.activeCommunityDetail) return;
    const cid = state.activeCommunityDetail.community.id;
    try {
      await apiFetch(`/api/communities/${encodeURIComponent(cid)}/goals/${encodeURIComponent(del.dataset.delGoal)}`, {
        method: 'DELETE'
      });
      loadCommunityDetail(cid, false);
    } catch (err) { showToast(err.message, 'error'); }
  });

  // Schedule Meeting Modal
  $('closeScheduleModalBtn').addEventListener('click', () => $('scheduleMeetingModal').classList.add('hidden'));
  $('cancelScheduleModalBtn').addEventListener('click', () => $('scheduleMeetingModal').classList.add('hidden'));
  $('scheduleMeetingForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.activeCommunityDetail) return;
    const cid = state.activeCommunityDetail.community.id;
    try {
      await apiFetch(`/api/communities/${encodeURIComponent(cid)}/meeting`, {
        method: 'POST',
        body: JSON.stringify({
          mode: 'scheduled',
          scheduledFor: Date.parse($('schedDateTimeInput').value),
          openStageIfHostAway: $('schedOpenStageAway').checked
        })
      });
      $('scheduleMeetingModal').classList.add('hidden');
      showToast('📅 Meeting scheduled! It will open automatically at start time.', 'success');
      loadCommunityDetail(cid, false);
    } catch (err) { showToast(err.message, 'error'); }
  });

  // =========================================================
  // Community Posts Feed (#/posts)
  // =========================================================
  async function openPostsView() {
    if (!state.user || !state.user.rulesPassed) return;
    if (state.currentRoomCommId) leaveCurrentVoiceRoom(false);
    window.location.hash = '#/posts';
    showView('posts');
    $('postsLangBadge').textContent = `🌐 ${state.user.languageLabel || state.user.language} Community Posts`;
    $('openNewPostBtn').classList.toggle('hidden', !state.user.isLeader);
    $('postComposerCard').classList.add('hidden');
    await loadCommunities();
    await loadPosts();
  }

  async function loadPosts() {
    try {
      const data = await apiFetch('/api/posts');
      state.posts = data.posts || [];
      renderPosts();
    } catch (err) { showToast(err.message, 'error'); }
  }

  function renderPosts() {
    const list = $('postsList');
    const empty = $('postsEmpty');
    if (state.posts.length === 0) {
      list.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');
    const iAmLeader = Boolean(state.user && state.user.isLeader);

    list.innerHTML = state.posts.map((p) => {
      const isAuthor = state.user && p.authorId === state.user.id;
      const canCollab = iAmLeader && !isAuthor;
      const canDelete = isAuthor || (state.user && state.user.role === 'admin');
      const authorAttr = p.authorUsername ? `data-user-page="${escapeHtml(p.authorUsername)}"` : '';
      return `
        <article class="card post-card">
          <div class="post-card-top">
            <div class="meeting-host">
              ${renderAvatarHtml(p, 'avatar-md', authorAttr)}
              <div>
                <strong class="clickable-user" ${authorAttr}>${escapeHtml(p.authorName)}</strong>
                <div class="muted" style="font-size:0.8rem;">
                  Leader of <span class="clickable-user" data-open-comm-link="${escapeHtml(p.communityId)}"><strong>${escapeHtml(p.communityName)}</strong></span> • ${formatDateTime(p.createdAt)}
                </div>
              </div>
            </div>
            <span class="${p.projectStatus === 'Looking for Collaborators' ? 'scheduled-pill' : 'topic-tag'}">${escapeHtml(p.projectStatus)}</span>
          </div>
          <h3>${escapeHtml(p.title)}</h3>
          <p class="post-body">${escapeHtml(p.body)}</p>
          ${p.image ? `<img class="post-image" src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" />` : ''}
          <div class="post-footer">
            <button type="button" class="btn ${p.isLiked ? 'btn-primary' : 'btn-secondary'} btn-sm" data-like-post="${escapeHtml(p.id)}">
              ❤️ ${p.likeCount || 0}
            </button>
            <div style="display:flex;gap:0.5rem;">
              ${canCollab ? `<button type="button" class="btn btn-mint btn-sm" data-collab-leader="${escapeHtml(p.authorId)}" data-collab-topic="${escapeHtml(p.title)}">🤝 Collaborate with Leader</button>` : ''}
              ${canDelete ? `<button type="button" class="btn btn-danger-soft btn-sm" data-del-post="${escapeHtml(p.id)}">Delete</button>` : ''}
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  $('openNewPostBtn').addEventListener('click', () => {
    const myLed = state.communities.filter((c) => c.isLeader);
    if (myLed.length === 0) {
      showToast('Create a community first to publish leader posts.', 'warn');
      return;
    }
    $('postCommSelect').innerHTML = myLed.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('');
    state.pendingPostImage = '';
    $('createPostForm').reset();
    $('postComposerCard').classList.remove('hidden');
  });

  $('cancelPostBtn').addEventListener('click', () => $('postComposerCard').classList.add('hidden'));

  $('postImageInput').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) { state.pendingPostImage = ''; return; }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 900;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        state.pendingPostImage = canvas.toDataURL('image/jpeg', 0.8);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

  $('createPostForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/posts', {
        method: 'POST',
        body: JSON.stringify({
          communityId: $('postCommSelect').value,
          projectStatus: $('postStatusSelect').value,
          title: $('postTitleInput').value.trim(),
          body: $('postBodyInput').value.trim(),
          image: state.pendingPostImage
        })
      });
      state.pendingPostImage = '';
      $('postComposerCard').classList.add('hidden');
      showToast('Post published!', 'success');
      loadPosts();
    } catch (err) { showToast(err.message, 'error'); }
  });

  $('postsList').addEventListener('click', async (e) => {
    const commLink = e.target.closest('[data-open-comm-link]');
    if (commLink) { openCommunityHub(commLink.dataset.openCommLink); return; }

    const likeBtn = e.target.closest('[data-like-post]');
    if (likeBtn) {
      try {
        await apiFetch(`/api/posts/${encodeURIComponent(likeBtn.dataset.likePost)}/like`, { method: 'POST' });
        loadPosts();
      } catch (err) { showToast(err.message, 'error'); }
      return;
    }

    const collabBtn = e.target.closest('[data-collab-leader]');
    if (collabBtn) {
      try {
        const topic = collabBtn.dataset.collabTopic;
        const data = await apiFetch('/api/collaborations/start', {
          method: 'POST',
          body: JSON.stringify({
            targetLeaderId: collabBtn.dataset.collabLeader,
            topicTitle: topic,
            message: `Hi! Our community saw your post "${topic}" and we'd love to discuss collaborating on it!`
          })
        });
        openCollabView(data.thread.id);
      } catch (err) { showToast(err.message, 'error'); }
      return;
    }

    const delBtn = e.target.closest('[data-del-post]');
    if (delBtn) {
      try {
        await apiFetch(`/api/posts/${encodeURIComponent(delBtn.dataset.delPost)}`, { method: 'DELETE' });
        loadPosts();
      } catch (err) { showToast(err.message, 'error'); }
    }
  });

  // =========================================================
  // Leader-to-Leader Collaborations (#/collab — STRICTLY LEADERS!)
  // =========================================================
  async function openCollabView(selectThreadId = null) {
    if (!state.user || !state.user.isLeader) {
      showToast('Community Collaboration is exclusively for Community Leaders.', 'warn');
      return;
    }
    if (state.currentRoomCommId) leaveCurrentVoiceRoom(false);
    window.location.hash = '#/collab';
    showView('collab');
    await loadCollaborations(selectThreadId);
  }

  async function loadCollaborations(selectThreadId = null) {
    try {
      const data = await apiFetch('/api/collaborations');
      state.collabThreads = data.threads || [];
      state.availableLeaders = data.availableLeaders || [];
      if (selectThreadId) state.activeCollabId = selectThreadId;
      else if (!state.activeCollabId && state.collabThreads.length > 0) state.activeCollabId = state.collabThreads[0].id;
      renderCollabView();
    } catch (err) { showToast(err.message, 'error'); }
  }

  function renderCollabView() {
    const tList = $('collabThreadsList');
    if (state.collabThreads.length === 0) {
      tList.innerHTML = '';
      $('collabThreadsEmpty').classList.remove('hidden');
    } else {
      $('collabThreadsEmpty').classList.add('hidden');
      tList.innerHTML = state.collabThreads.map((t) => `
        <button type="button" class="collab-item${t.id === state.activeCollabId ? ' active' : ''}" data-select-collab="${escapeHtml(t.id)}">
          ${renderAvatarHtml(t.otherLeader, 'avatar-sm')}
          <div class="collab-item-info">
            <strong>${escapeHtml(t.otherLeader.name)}</strong>
            <span>${escapeHtml(t.topicTitle || (t.otherLeader.communityNames || []).join(', '))}</span>
          </div>
        </button>
      `).join('');
    }

    const lList = $('availableLeadersList');
    if (state.availableLeaders.length === 0) {
      lList.innerHTML = '';
      $('availableLeadersEmpty').classList.remove('hidden');
    } else {
      $('availableLeadersEmpty').classList.add('hidden');
      lList.innerHTML = state.availableLeaders.map((l) => `
        <button type="button" class="collab-item" data-start-collab-leader="${escapeHtml(l.id)}">
          ${renderAvatarHtml(l, 'avatar-sm')}
          <div class="collab-item-info">
            <strong>${escapeHtml(l.name)}</strong>
            <span>Leads: ${escapeHtml(l.communities.map((c) => c.name).join(', '))}</span>
          </div>
        </button>
      `).join('');
    }

    const active = state.collabThreads.find((t) => t.id === state.activeCollabId);
    if (!active) {
      $('collabEmptyState').classList.remove('hidden');
      $('collabActiveChat').classList.add('hidden');
      return;
    }

    $('collabEmptyState').classList.add('hidden');
    $('collabActiveChat').classList.remove('hidden');
    $('collabPeerInfo').innerHTML = `
      ${renderAvatarHtml(active.otherLeader, 'avatar-sm', `data-user-page="${escapeHtml(active.otherLeader.username)}"`)}
      <div>
        <strong class="clickable-user" data-user-page="${escapeHtml(active.otherLeader.username)}">${escapeHtml(active.otherLeader.name)}</strong>
        <div class="muted" style="font-size:0.78rem;">Leads: ${escapeHtml((active.otherLeader.communityNames || []).join(', '))}</div>
      </div>
    `;
    $('collabTopicTag').textContent = active.topicTitle || 'Collaboration';

    const box = $('collabMessagesList');
    box.innerHTML = (active.messages || []).length === 0
      ? '<div class="chat-welcome">Start discussing your community collaboration! 🤝</div>'
      : active.messages.map((m) => `
          <div class="chat-item${m.senderId === state.user.id ? ' is-me' : ''}">
            <div class="chat-bubble">
              <div class="chat-meta">
                <strong>${escapeHtml(m.senderName)} (${escapeHtml(m.senderCommunityName || 'Leader')})</strong>
                <time>${formatTime(m.createdAt)}</time>
              </div>
              <p>${escapeHtml(m.text)}</p>
            </div>
          </div>
        `).join('');
    box.scrollTop = box.scrollHeight;
  }

  $('collabThreadsList').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-select-collab]');
    if (!btn) return;
    state.activeCollabId = btn.dataset.selectCollab;
    renderCollabView();
  });

  $('availableLeadersList').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-start-collab-leader]');
    if (!btn) return;
    try {
      const data = await apiFetch('/api/collaborations/start', {
        method: 'POST',
        body: JSON.stringify({ targetLeaderId: btn.dataset.startCollabLeader })
      });
      await loadCollaborations(data.thread.id);
    } catch (err) { showToast(err.message, 'error'); }
  });

  $('collabMessageForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.activeCollabId) return;
    const text = $('collabMessageInput').value.trim();
    if (!text) return;
    try {
      await apiFetch(`/api/collaborations/${encodeURIComponent(state.activeCollabId)}/messages`, {
        method: 'POST',
        body: JSON.stringify({ text })
      });
      $('collabMessageInput').value = '';
      await loadCollaborations(state.activeCollabId);
    } catch (err) { showToast(err.message, 'error'); }
  });

  // =========================================================
  // Profile Editor & Public User Pages
  // =========================================================
  function renderProfileSwatches() {
    $('avatarColorSwatches').innerHTML = AVATAR_SWATCHES.map((hex) =>
      `<button type="button" class="color-swatch${state.profileAvatarColor === hex ? ' active' : ''}" data-swatch="${hex}" style="background:${hex}"></button>`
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
    if (state.currentRoomCommId) leaveCurrentVoiceRoom(false);
    window.location.hash = '#/profile';
    showView('profile');

    state.profileAvatarImage = state.user.avatarImage || '';
    state.profileAvatarColor = state.user.avatarColor || '#4F46E5';
    $('profName').value = state.user.name || '';
    $('profUsername').value = state.user.username || '';
    $('profEmail').value = state.user.email || '';
    $('profLang').value = state.user.language || 'en';
    $('profBio').value = state.user.bio || '';
    $('bioCharCount').textContent = `(${($('profBio').value || '').length}/280)`;
    $('profUsernameHint').classList.add('hidden');
    $('profileError').classList.add('hidden');
    renderProfileSwatches();
    updateProfilePreview();
  }

  $('profileBackHomeBtn').addEventListener('click', navigateHome);
  $('userPageBackBtn').addEventListener('click', navigateHome);
  $('profBio').addEventListener('input', () => { $('bioCharCount').textContent = `(${$('profBio').value.length}/280)`; });
  $('profName').addEventListener('input', updateProfilePreview);
  $('avatarColorSwatches').addEventListener('click', (e) => {
    const sw = e.target.closest('[data-swatch]');
    if (!sw) return;
    state.profileAvatarColor = sw.dataset.swatch;
    renderProfileSwatches();
    updateProfilePreview();
  });

  $('avatarFileInput').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size; canvas.height = size;
        const minDim = Math.min(img.width, img.height);
        canvas.getContext('2d').drawImage(img, (img.width - minDim) / 2, (img.height - minDim) / 2, minDim, minDim, 0, 0, size, size);
        state.profileAvatarImage = canvas.toDataURL('image/jpeg', 0.82);
        updateProfilePreview();
        showToast('Photo ready—click Save Profile Changes!', 'info');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });

  $('removeAvatarBtn').addEventListener('click', () => {
    state.profileAvatarImage = '';
    updateProfilePreview();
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
          language: $('profLang').value,
          bio: $('profBio').value.trim(),
          avatarColor: state.profileAvatarColor,
          avatarImage: state.profileAvatarImage
        })
      });
      state.user = data.user;
      applyUiLanguage(state.user.language || 'en');
      showView('profile');
      showToast('Profile saved!', 'success');
    } catch (err) {
      $('profileError').textContent = err.message;
      $('profileError').classList.remove('hidden');
    }
  });

  function copyUserProfileLink(u) {
    const link = `${window.location.origin}/#/u/${encodeURIComponent(u)}`;
    navigator.clipboard && navigator.clipboard.writeText(link).then(() => showToast('Profile link copied!', 'success')).catch(() => {});
  }

  $('viewMyPublicPageBtn').addEventListener('click', () => state.user && openPublicUserPage(state.user.username));
  $('copyMyProfileLinkBtn').addEventListener('click', () => state.user && copyUserProfileLink(state.user.username));
  $('copyPublicUserLinkBtn').addEventListener('click', () => state.viewingPublicUsername && copyUserProfileLink(state.viewingPublicUsername));
  $('editOwnProfileFromPageBtn').addEventListener('click', openProfileEditor);

  async function openPublicUserPage(username) {
    if (!state.user || !state.user.rulesPassed) return;
    if (state.currentRoomCommId) leaveCurrentVoiceRoom(false);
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
      $('publicUserLangBadge').textContent = `🌐 ${p.languageLabel}`;
      $('publicUserAdminBadge').classList.toggle('hidden', p.role !== 'admin');
      $('editOwnProfileFromPageBtn').classList.toggle('hidden', p.id !== state.user.id);

      const grid = $('publicUserCommsGrid');
      if (data.communities.length === 0) {
        grid.innerHTML = '';
        $('publicUserCommsEmpty').classList.remove('hidden');
      } else {
        $('publicUserCommsEmpty').classList.add('hidden');
        grid.innerHTML = data.communities.map(renderCommunityCardHtml).join('');
      }
    } catch (err) {
      showToast(err.message, 'error');
      navigateHome();
    }
  }

  // =========================================================
  // Community Live Voice/Video Room + In-Room Speak Bell
  // =========================================================
  function updateRoomBell() {
    const num = Math.max(state.roomUnreadSpeakRequests, state.speakRequests.length);
    $('roomBellBadge').textContent = String(num);
    $('roomBellBadge').classList.toggle('hidden', num === 0);
    $('roomNotifBell').classList.toggle('has-unread', state.roomUnreadSpeakRequests > 0 || (isMeModerator() && state.speakRequests.length > 0));
  }

  $('roomNotifBell').addEventListener('click', () => {
    state.roomUnreadSpeakRequests = 0;
    setSidebarPanel('requests');
    $('roomSidebar').classList.add('mobile-open');
    updateRoomBell();
  });

  function enterVoiceRoom(commId) {
    state.currentRoomCommId = commId;
    state.currentRoomCommunity = null;
    state.participants = [];
    state.speakRequests = [];
    state.roomChat = [];
    state.unreadChat = 0;
    state.roomUnreadSpeakRequests = 0;
    $('promotedBanner').classList.add('hidden');
    $('openStageAwayBanner').classList.add('hidden');
    window.location.hash = `#/room/${encodeURIComponent(commId)}`;
    showView('room');
    setSidebarPanel('requests');
    updateRoomBell();

    if (state.ws && state.ws.readyState === WebSocket.OPEN) {
      sendWs({ type: 'join_room', roomId: commId });
    } else {
      connectWebSocket();
    }
  }

  function leaveCurrentVoiceRoom(returnToCommunity = true) {
    const cid = state.currentRoomCommId;
    sendWs({ type: 'leave_room' });
    cleanupRoomSession();
    if (returnToCommunity && cid) openCommunityHub(cid);
  }

  function cleanupRoomSession() {
    stopAllLocalMedia();
    for (const id of Array.from(state.peerConnections.keys())) closePeerConnection(id);
    state.remoteStreams.clear();
    $('remoteAudioContainer').innerHTML = '';
    state.currentRoomCommId = null;
    state.currentRoomCommunity = null;
    state.participants = [];
    state.speakRequests = [];
    state.roomChat = [];
    $('promotedBanner').classList.add('hidden');
    $('reactionTray').classList.add('hidden');
    $('roomSidebar').classList.remove('mobile-open');
  }

  $('backToCommunityBtn').addEventListener('click', () => leaveCurrentVoiceRoom(true));
  $('btnLeave').addEventListener('click', () => leaveCurrentVoiceRoom(true));
  $('endMeetingBtn').addEventListener('click', async () => {
    if (!state.currentRoomCommId) return;
    try {
      await apiFetch(`/api/communities/${encodeURIComponent(state.currentRoomCommId)}/meeting/end`, { method: 'POST' });
    } catch (err) { showToast(err.message, 'error'); }
  });

  function getMeInRoom() {
    return state.user ? (state.participants.find((p) => p.userId === state.user.id) || null) : null;
  }

  function isMeModerator() {
    return Boolean(
      state.currentRoomCommunity && state.user &&
      (state.currentRoomCommunity.leaderId === state.user.id || state.user.role === 'admin')
    );
  }

  function canMeSpeak() {
    const me = getMeInRoom();
    return Boolean(me && (me.role === 'host' || me.role === 'speaker'));
  }

  function handleVoiceRoomState(msg) {
    state.currentRoomCommunity = msg.community;
    state.hostPresent = Boolean(msg.hostPresent);
    state.participants = msg.participants || [];
    state.speakRequests = msg.speakRequests || [];

    if (state.roomChat.length === 0 && Array.isArray(msg.chat)) {
      state.roomChat = msg.chat;
      const box = $('chatMessages');
      box.innerHTML = '';
      state.roomChat.forEach((m) => appendCommunityMessage(box, m));
    }

    if (!canMeSpeak() && hasActiveLocalMedia()) stopAllLocalMedia();

    $('openStageAwayBanner').classList.toggle(
      'hidden',
      !(state.currentRoomCommunity && state.currentRoomCommunity.openStageIfHostAway && !state.hostPresent)
    );

    $('roomTitleDisplay').textContent = state.currentRoomCommunity.name;
    $('roomStreakDisplay').textContent = `🔥 ${state.currentRoomCommunity.streakDays || 0}d`;
    $('roomTopicDisplay').textContent = state.currentRoomCommunity.topic;
    $('roomTopicDisplay').classList.remove('hidden');
    $('roomMetaDisplay').textContent = `Leader: ${state.currentRoomCommunity.leaderName} • ${state.participants.length} in meeting`;
    $('endMeetingBtn').classList.toggle('hidden', !isMeModerator());

    renderStageAndAudience();
    renderSpeakRequestsPanel();
    renderPeoplePanel();
    renderControls();
    updateRoomBell();

    if (hasActiveLocalMedia()) {
      for (const p of state.participants) {
        if (p.userId !== state.user.id) ensurePeerConnection(p.userId, true);
      }
    }
  }

  function renderStageAndAudience() {
    const speakers = state.participants.filter((p) => p.role === 'host' || p.role === 'speaker');
    const listeners = state.participants.filter((p) => p.role === 'listener');
    const hostView = isMeModerator();

    $('stageCount').textContent = String(speakers.length);
    $('audienceCount').textContent = String(listeners.length);

    const activeIds = new Set(speakers.map((s) => s.userId));
    Array.from($('stageGrid').children).forEach((el) => { if (!activeIds.has(el.dataset.userId)) el.remove(); });

    speakers.forEach((p) => {
      const isSelf = state.user && p.userId === state.user.id;
      let tile = $('stageGrid').querySelector(`.speaker-tile[data-user-id="${CSS.escape(p.userId)}"]`);
      if (!tile) {
        tile = document.createElement('div');
        tile.className = `speaker-tile${isSelf ? ' is-self' : ''}`;
        tile.dataset.userId = p.userId;
        tile.innerHTML = `
          <video autoplay playsinline ${isSelf ? 'muted' : ''}></video>
          <div class="speaker-avatar-wrap"></div>
          <div class="tile-top-left"><span class="role-badge ${p.role === 'host' ? 'role-host' : 'role-speaker'}">${p.role === 'host' ? 'Leader' : 'Speaker'}</span></div>
          <div class="tile-top-right"></div>
          <div class="tile-bottom">
            <span class="tile-name clickable-user" data-user-page="${escapeHtml(p.username)}">${escapeHtml(p.name)}${isSelf ? ' (You)' : ''}</span>
            <span class="tile-status-icons"></span>
          </div>
        `;
        $('stageGrid').appendChild(tile);
      }
      tile.querySelector('.speaker-avatar-wrap').innerHTML = renderAvatarHtml(p, 'avatar-lg');
      tile.querySelector('.tile-top-right').innerHTML = hostView && !isSelf
        ? `${p.micOn ? `<button type="button" class="tile-mod-btn" data-mute-user="${escapeHtml(p.userId)}">🔇 Mute</button>` : ''}<button type="button" class="tile-mod-btn" data-revoke-user="${escapeHtml(p.userId)}">⬇ Audience</button>`
        : '';
      updateSpeakerTileMediaIndicators(p, tile);
      attachStreamToTile(p.userId, tile);
    });

    if (listeners.length === 0) {
      $('audienceGrid').innerHTML = '';
      $('audienceEmpty').classList.remove('hidden');
    } else {
      $('audienceEmpty').classList.add('hidden');
      $('audienceGrid').innerHTML = listeners.map((p) => `
        <div class="audience-card${p.wantsToTalk ? ' wants-talk' : ''}">
          <div class="audience-card-main">
            ${renderAvatarHtml(p, 'avatar-md', `data-user-page="${escapeHtml(p.username)}"`)}
            <div class="audience-info">
              <div class="audience-name clickable-user" data-user-page="${escapeHtml(p.username)}">${escapeHtml(p.name)}${p.userId === state.user.id ? ' (You)' : ''}</div>
              ${p.wantsToTalk ? '<div class="hand-badge">✋ Wants to talk</div>' : '<div class="audience-sub">Listening</div>'}
            </div>
          </div>
          ${hostView && p.wantsToTalk ? `<button type="button" class="btn btn-mint btn-sm btn-full" data-accept-user="${escapeHtml(p.userId)}">✓ Accept to Speak</button>` : ''}
        </div>
      `).join('');
    }
  }

  function updateSpeakerTileMediaIndicators(p, existingTile = null) {
    const tile = existingTile || $('stageGrid').querySelector(`.speaker-tile[data-user-id="${CSS.escape(p.userId)}"]`);
    if (!tile) return;
    tile.classList.toggle('is-speaking', Boolean(p.speaking && p.micOn));
    tile.querySelector('.tile-status-icons').innerHTML = `
      <span class="${p.micOn ? 'mic-pill-on' : 'mic-pill-off'}">${p.micOn ? '🎙️' : '🔇'}</span>
      ${p.camOn ? '<span>📹</span>' : ''}
    `;
    const videoEl = tile.querySelector('video');
    const hasVideo = p.camOn && videoEl && videoEl.srcObject && videoEl.srcObject.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled);
    videoEl.classList.toggle('hidden', !hasVideo);
    tile.querySelector('.speaker-avatar-wrap').classList.toggle('hidden', Boolean(hasVideo));
  }

  function attachStreamToTile(userId, existingTile = null) {
    const tile = existingTile || $('stageGrid').querySelector(`.speaker-tile[data-user-id="${CSS.escape(userId)}"]`);
    const isSelf = state.user && userId === state.user.id;
    const stream = isSelf ? state.localStream : state.remoteStreams.get(userId);
    if (tile) {
      const videoEl = tile.querySelector('video');
      if (stream && videoEl.srcObject !== stream) { videoEl.srcObject = stream; videoEl.play().catch(() => {}); }
      else if (!stream && videoEl.srcObject) videoEl.srcObject = null;
      const p = state.participants.find((i) => i.userId === userId);
      if (p) updateSpeakerTileMediaIndicators(p, tile);
    }
    if (!isSelf && stream) {
      let audioEl = $('remoteAudioContainer').querySelector(`audio[data-user-id="${CSS.escape(userId)}"]`);
      if (!audioEl) {
        audioEl = document.createElement('audio');
        audioEl.autoplay = true;
        audioEl.dataset.userId = userId;
        $('remoteAudioContainer').appendChild(audioEl);
      }
      if (audioEl.srcObject !== stream) { audioEl.srcObject = stream; audioEl.play().catch(() => {}); }
      if (tile) tile.querySelector('video').muted = true;
    }
  }

  function renderSpeakRequestsPanel() {
    const hostView = isMeModerator();
    const count = state.speakRequests.length;
    $('requestsBadge').textContent = String(count);
    if (count === 0) {
      $('speakRequestsList').innerHTML = '';
      $('requestsEmpty').classList.remove('hidden');
      return;
    }
    $('requestsEmpty').classList.add('hidden');
    $('speakRequestsList').innerHTML = state.speakRequests.map((req, idx) => `
      <div class="request-card">
        <div class="request-card-top">
          ${renderAvatarHtml(req, 'avatar-sm')}
          <div class="request-card-info">
            <strong>${escapeHtml(req.name)}</strong>
            <span>#${idx + 1} • Wants to talk</span>
          </div>
        </div>
        ${hostView ? `
          <div class="request-card-actions">
            <button type="button" class="btn btn-mint btn-sm" data-accept-user="${escapeHtml(req.userId)}">✓ Accept</button>
            <button type="button" class="btn btn-secondary btn-sm" data-decline-user="${escapeHtml(req.userId)}">✕ Decline</button>
          </div>` : ''}
      </div>
    `).join('');
  }

  function renderPeoplePanel() {
    $('peopleBadge').textContent = String(state.participants.length);
    const hostView = isMeModerator();
    $('peopleList').innerHTML = state.participants.map((p) => {
      const isSelf = state.user && p.userId === state.user.id;
      let actions = '';
      if (hostView && !isSelf) {
        if (p.role === 'listener') actions = `<button type="button" class="btn btn-mint btn-sm" data-accept-user="${escapeHtml(p.userId)}">${p.wantsToTalk ? 'Accept' : 'Invite'}</button>`;
        else if (p.role === 'speaker') actions = `<button type="button" class="btn btn-danger-soft btn-sm" data-revoke-user="${escapeHtml(p.userId)}">Remove</button>`;
      }
      return `
        <div class="person-row">
          ${renderAvatarHtml(p, 'avatar-sm')}
          <div class="person-info">
            <strong>${escapeHtml(p.name)}${isSelf ? ' (You)' : ''}</strong>
            <span>${p.role === 'host' ? 'Leader' : p.role === 'speaker' ? 'Speaker' : 'Listener'}</span>
          </div>
          <div class="person-actions">${actions}</div>
        </div>
      `;
    }).join('');
  }

  function renderControls() {
    const me = getMeInRoom();
    const canSpeak = canMeSpeak();
    $('btnMic').classList.toggle('is-locked', !canSpeak);
    $('btnMic').classList.toggle('is-active', canSpeak && state.micOn);
    $('micIcon').textContent = !canSpeak ? '🔒' : (state.micOn ? '🎙️' : '🔇');
    $('micLabel').textContent = !canSpeak ? 'Mic Locked' : (state.micOn ? 'Mic On' : 'Mic Off');

    $('btnCam').classList.toggle('is-locked', !canSpeak);
    $('btnCam').classList.toggle('is-active', canSpeak && state.camOn);
    $('camIcon').textContent = !canSpeak ? '🔒' : (state.camOn ? '📹' : '📷');
    $('camLabel').textContent = !canSpeak ? 'Cam Locked' : (state.camOn ? 'Cam On' : 'Cam Off');

    const btn = $('btnSpeakAction');
    if (!me || me.role === 'host') {
      btn.classList.add('hidden');
    } else {
      btn.classList.remove('hidden', 'is-waiting', 'is-speaker');
      if (me.role === 'speaker') {
        btn.classList.add('is-speaker');
        $('speakActionIcon').textContent = '⬇';
        $('speakActionLabel').textContent = 'Step Down';
      } else if (me.wantsToTalk) {
        btn.classList.add('is-waiting');
        $('speakActionIcon').textContent = '✋';
        $('speakActionLabel').textContent = 'Cancel Request';
      } else {
        $('speakActionIcon').textContent = '✋';
        $('speakActionLabel').textContent = 'Request to Talk';
      }
    }
  }

  roomView.addEventListener('click', (e) => {
    const acc = e.target.closest('[data-accept-user]');
    if (acc) { sendWs({ type: 'accept_talk_request', targetUserId: acc.dataset.acceptUser }); return; }
    const dec = e.target.closest('[data-decline-user]');
    if (dec) { sendWs({ type: 'decline_talk_request', targetUserId: dec.dataset.declineUser }); return; }
    const mut = e.target.closest('[data-mute-user]');
    if (mut) { sendWs({ type: 'mute_speaker', targetUserId: mut.dataset.muteUser }); return; }
    const rev = e.target.closest('[data-revoke-user]');
    if (rev) { sendWs({ type: 'revoke_speaker', targetUserId: rev.dataset.revokeUser }); }
  });

  $('btnSpeakAction').addEventListener('click', () => {
    const me = getMeInRoom();
    if (!me) return;
    if (me.role === 'speaker') { stopAllLocalMedia(); $('promotedBanner').classList.add('hidden'); sendWs({ type: 'step_down' }); }
    else if (me.wantsToTalk) sendWs({ type: 'cancel_talk_request' });
    else { sendWs({ type: 'request_to_talk' }); showToast('✋ Request sent to the room bell!', 'success'); }
  });

  $('btnMic').addEventListener('click', () => {
    if (!canMeSpeak()) { showToast('Press "Request to Talk" first!', 'warn'); return; }
    setMicState(!state.micOn);
  });

  $('btnCam').addEventListener('click', () => {
    if (!canMeSpeak()) { showToast('Press "Request to Talk" first!', 'warn'); return; }
    setCamState(!state.camOn);
  });

  $('quickMicOnBtn').addEventListener('click', () => { setMicState(true); $('promotedBanner').classList.add('hidden'); });
  $('quickCamOnBtn').addEventListener('click', () => { setCamState(true); $('promotedBanner').classList.add('hidden'); });
  $('dismissPromotedBtn').addEventListener('click', () => $('promotedBanner').classList.add('hidden'));

  function setSidebarPanel(panelName) {
    state.activePanel = panelName;
    document.querySelectorAll('.sidebar-tab').forEach((t) => t.classList.toggle('active', t.dataset.panel === panelName));
    $('panelRequests').classList.toggle('hidden', panelName !== 'requests');
    $('panelPeople').classList.toggle('hidden', panelName !== 'people');
    $('panelChat').classList.toggle('hidden', panelName !== 'chat');
    if (panelName === 'chat') { state.unreadChat = 0; updateChatBadge(); }
    if (panelName === 'requests') { state.roomUnreadSpeakRequests = 0; $('mobilePanelDot').classList.add('hidden'); updateRoomBell(); }
  }

  document.querySelectorAll('.sidebar-tab').forEach((t) => t.addEventListener('click', () => setSidebarPanel(t.dataset.panel)));
  $('btnToggleSidebar').addEventListener('click', () => $('roomSidebar').classList.toggle('mobile-open'));
  $('closeSidebarBtn').addEventListener('click', () => $('roomSidebar').classList.remove('mobile-open'));

  $('chatForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.currentRoomCommId) return;
    const text = $('chatInput').value.trim();
    if (!text) return;
    try {
      await apiFetch(`/api/communities/${encodeURIComponent(state.currentRoomCommId)}/messages`, {
        method: 'POST',
        body: JSON.stringify({ text })
      });
      $('chatInput').value = '';
    } catch (err) { showToast(err.message, 'error'); }
  });

  function updateChatBadge() {
    $('chatUnreadBadge').textContent = String(state.unreadChat);
    $('chatUnreadBadge').classList.toggle('hidden', state.unreadChat === 0);
  }

  $('btnReact').addEventListener('click', (e) => { e.stopPropagation(); $('reactionTray').classList.toggle('hidden'); });
  $('reactionTray').addEventListener('click', (e) => {
    const opt = e.target.closest('.react-opt');
    if (!opt) return;
    sendWs({ type: 'reaction', emoji: opt.dataset.emoji });
    $('reactionTray').classList.add('hidden');
  });
  document.addEventListener('click', (e) => {
    if (!$('reactionTray').contains(e.target) && e.target !== $('btnReact')) $('reactionTray').classList.add('hidden');
  });

  function spawnFloatingReaction(emoji, name) {
    const el = document.createElement('div');
    el.className = 'floating-reaction';
    el.style.left = `${12 + Math.random() * 76}%`;
    el.innerHTML = `<span class="floating-reaction-emoji">${escapeHtml(emoji)}</span><span class="floating-reaction-name">${escapeHtml(name)}</span>`;
    $('reactionsLayer').appendChild(el);
    setTimeout(() => el.remove(), 2650);
  }

  // WebRTC Media
  function hasActiveLocalMedia() { return Boolean(state.audioTrack || state.videoTrack); }
  function ensureLocalStream() { if (!state.localStream) state.localStream = new MediaStream(); return state.localStream; }

  async function setMicState(turnOn) {
    if (!turnOn) {
      if (state.audioTrack) { state.audioTrack.stop(); state.localStream && state.localStream.removeTrack(state.audioTrack); removeTrackFromPeers(state.audioTrack); state.audioTrack = null; }
      stopVoiceActivityMonitor();
      state.micOn = false; state.localSpeaking = false;
      syncLocalMediaState();
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      const track = s.getAudioTracks()[0];
      const local = ensureLocalStream();
      local.addTrack(track);
      state.audioTrack = track; state.micOn = true;
      startVoiceActivityMonitor(local);
      syncTrackToAllPeers(track, local);
      syncLocalMediaState();
    } catch { showToast('Microphone access denied or unavailable.', 'error'); }
  }

  async function setCamState(turnOn) {
    if (!turnOn) {
      if (state.videoTrack) { state.videoTrack.stop(); state.localStream && state.localStream.removeTrack(state.videoTrack); removeTrackFromPeers(state.videoTrack); state.videoTrack = null; }
      state.camOn = false;
      syncLocalMediaState();
      state.user && attachStreamToTile(state.user.id);
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
      const track = s.getVideoTracks()[0];
      const local = ensureLocalStream();
      local.addTrack(track);
      state.videoTrack = track; state.camOn = true;
      syncTrackToAllPeers(track, local);
      syncLocalMediaState();
      state.user && attachStreamToTile(state.user.id);
    } catch { showToast('Camera access denied or unavailable.', 'error'); }
  }

  function stopAllLocalMedia() {
    stopVoiceActivityMonitor();
    if (state.audioTrack) { state.audioTrack.stop(); removeTrackFromPeers(state.audioTrack); state.audioTrack = null; }
    if (state.videoTrack) { state.videoTrack.stop(); removeTrackFromPeers(state.videoTrack); state.videoTrack = null; }
    state.localStream = null; state.micOn = false; state.camOn = false; state.localSpeaking = false;
    syncLocalMediaState();
    state.user && attachStreamToTile(state.user.id);
  }

  function syncLocalMediaState() {
    renderControls();
    if (state.user) {
      const me = getMeInRoom();
      if (me) { me.micOn = state.micOn; me.camOn = state.camOn; me.speaking = state.localSpeaking && state.micOn; updateSpeakerTileMediaIndicators(me); }
    }
    sendWs({ type: 'media_state', micOn: state.micOn, camOn: state.camOn, speaking: state.localSpeaking && state.micOn });
  }

  function startVoiceActivityMonitor(stream) {
    stopVoiceActivityMonitor();
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      state.audioContext = ctx;
      const data = new Uint8Array(analyser.frequencyBinCount);
      let last = false; let hold = 0;
      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0; for (let i = 0; i < data.length; i++) sum += data[i];
        const now = Date.now();
        if (sum / data.length > 18) hold = now + 350;
        const sp = state.micOn && now < hold;
        if (sp !== last) { last = sp; state.localSpeaking = sp; syncLocalMediaState(); }
        state.vadRafId = requestAnimationFrame(tick);
      };
      state.vadRafId = requestAnimationFrame(tick);
    } catch {}
  }

  function stopVoiceActivityMonitor() {
    if (state.vadRafId) { cancelAnimationFrame(state.vadRafId); state.vadRafId = null; }
    if (state.audioContext) { state.audioContext.close().catch(() => {}); state.audioContext = null; }
  }

  function ensurePeerConnection(remoteUserId, attachLocal = true) {
    if (state.peerConnections.has(remoteUserId)) return state.peerConnections.get(remoteUserId);
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const entry = { pc, makingOffer: false, ignoreOffer: false, polite: state.user.id < remoteUserId };
    state.peerConnections.set(remoteUserId, entry);

    pc.onicecandidate = (e) => { if (e.candidate) sendWs({ type: 'webrtc_signal', targetUserId: remoteUserId, data: { candidate: e.candidate } }); };
    pc.onnegotiationneeded = async () => {
      try {
        entry.makingOffer = true;
        await pc.setLocalDescription();
        sendWs({ type: 'webrtc_signal', targetUserId: remoteUserId, data: { description: pc.localDescription } });
      } catch {} finally { entry.makingOffer = false; }
    };
    pc.ontrack = (e) => {
      let rs = state.remoteStreams.get(remoteUserId);
      if (!rs) { rs = new MediaStream(); state.remoteStreams.set(remoteUserId, rs); }
      if (!rs.getTracks().some((t) => t.id === e.track.id)) rs.addTrack(e.track);
      attachStreamToTile(remoteUserId);
    };
    if (attachLocal && state.localStream) state.localStream.getTracks().forEach((t) => pc.addTrack(t, state.localStream));
    return entry;
  }

  function syncTrackToAllPeers(track, stream) {
    for (const p of state.participants) {
      if (p.userId === state.user.id) continue;
      const entry = ensurePeerConnection(p.userId, false);
      if (!entry.pc.getSenders().some((s) => s.track && s.track.id === track.id)) entry.pc.addTrack(track, stream);
    }
  }

  function removeTrackFromPeers(track) {
    for (const entry of state.peerConnections.values()) {
      const s = entry.pc.getSenders().find((x) => x.track && x.track.id === track.id);
      if (s) { try { entry.pc.removeTrack(s); } catch {} }
    }
  }

  async function handleWebRtcSignal(fromId, data) {
    const entry = ensurePeerConnection(fromId, true);
    const { pc } = entry;
    try {
      if (data.description) {
        const collision = data.description.type === 'offer' && (entry.makingOffer || pc.signalingState !== 'stable');
        entry.ignoreOffer = !entry.polite && collision;
        if (entry.ignoreOffer) return;
        await pc.setRemoteDescription(data.description);
        if (data.description.type === 'offer') {
          await pc.setLocalDescription();
          sendWs({ type: 'webrtc_signal', targetUserId: fromId, data: { description: pc.localDescription } });
        }
      } else if (data.candidate) {
        try { await pc.addIceCandidate(data.candidate); } catch (err) { if (!entry.ignoreOffer) throw err; }
      }
    } catch {}
  }

  function closePeerConnection(uid) {
    const e = state.peerConnections.get(uid);
    if (e) { e.pc.close(); state.peerConnections.delete(uid); }
    state.remoteStreams.delete(uid);
    const a = $('remoteAudioContainer').querySelector(`audio[data-user-id="${CSS.escape(uid)}"]`);
    if (a) a.remove();
  }

  // =========================================================
  // Admin Panel
  // =========================================================
  function openAdminPanel() {
    if (!state.user || state.user.role !== 'admin') return;
    if (state.currentRoomCommId) leaveCurrentVoiceRoom(false);
    window.location.hash = '#/admin';
    showView('admin');
    setAdminTab(state.adminTab || 'settings');
    loadAdminOverview();
  }

  function setAdminTab(tab) {
    state.adminTab = tab;
    document.querySelectorAll('.admin-tab[data-admin-tab]').forEach((b) => b.classList.toggle('active', b.dataset.adminTab === tab));
    $('adminTabSettings').classList.toggle('hidden', tab !== 'settings');
    $('adminTabRules').classList.toggle('hidden', tab !== 'rules');
    $('adminTabCommunities').classList.toggle('hidden', tab !== 'communities');
    $('adminTabUsers').classList.toggle('hidden', tab !== 'users');
    $('adminTabBroadcast').classList.toggle('hidden', tab !== 'broadcast');
  }

  async function loadAdminOverview() {
    try {
      const data = await apiFetch('/api/admin/overview');
      state.adminData = data;
      applySiteSettings(data.settings);
      renderAdminPanel();
    } catch (err) { showToast(err.message, 'error'); }
  }

  function renderAdminQuizEditor() {
    $('adminQuizEditor').innerHTML = state.adminQuizDraft.map((q, idx) => `
      <div class="quiz-editor-item">
        <div class="quiz-editor-item-top">
          <strong>Question ${idx + 1}</strong>
          ${state.adminQuizDraft.length > 1 ? `<button type="button" class="btn btn-danger-soft btn-sm" data-remove-quiz="${idx}">Remove</button>` : ''}
        </div>
        <input type="text" class="quiz-q-input" value="${escapeHtml(q.question)}" required />
        <input type="text" class="quiz-opts-input" value="${escapeHtml((q.options || []).join(' | '))}" required />
        <div style="display:flex;align-items:center;gap:0.5rem;">
          <label style="margin:0;font-size:0.82rem;">Correct option (1-based):</label>
          <input type="number" class="quiz-correct-input" min="1" max="${Math.max(2, (q.options || []).length)}" value="${(q.correctIndex || 0) + 1}" style="width:76px;" required />
        </div>
      </div>
    `).join('');
  }

  function renderAdminPanel() {
    const d = state.adminData;
    if (!d) return;

    $('statTotalUsers').textContent = String(d.stats.totalUsers);
    $('statUserMeta').textContent = `${d.stats.adminCount} admins • ${d.stats.bannedCount} banned`;
    $('statTotalComms').textContent = String(d.stats.totalCommunities);
    $('statMeetingsMeta').textContent = `${d.stats.liveMeetings} live • ${d.stats.scheduledMeetings} scheduled`;
    $('statOnlineCount').textContent = String(d.stats.onlineConnections);
    $('statStorageMode').textContent = d.settings.storageMode === 'postgres' ? 'PostgreSQL' : (d.settings.googleDriveConfigured ? 'Google Drive' : 'Local JSON');
    $('statIntegrationsMeta').textContent = `Email: ${d.emailStatus ? d.emailStatus.provider : (d.settings.smtpConfigured ? 'on' : 'off')} • Drive: ${d.settings.googleDriveConfigured ? 'on' : 'off'}`;

    $('setSiteName').value = d.settings.siteName || '';
    $('setEmptyTimeout').value = String(d.settings.emptyRoomTimeoutMinutes || 10);
    $('setTopics').value = (d.settings.topics || []).join(', ');
    $('setAnnouncement').value = d.settings.announcement || '';
    $('setAllowReg').checked = Boolean(d.settings.allowRegistrations);
    $('setAllowUserRooms').checked = Boolean(d.settings.allowUserRooms);
    $('setMaintenance').checked = Boolean(d.settings.maintenanceMode);
    if ($('adminEmailProviderBadge') && d.emailStatus) {
      $('adminEmailProviderBadge').textContent = `Active: ${d.emailStatus.provider}`;
    }
    if ($('setGmailBridgeUrl')) {
      $('setGmailBridgeUrl').value = '';
      $('setGmailBridgeUrl').placeholder = d.emailStatus && d.emailStatus.hasGmailBridge
        ? '✅ Saved in PostgreSQL (paste new URL to replace, or type CLEAR to remove)'
        : 'https://script.google.com/macros/s/.../exec?key=...';
    }
    if ($('setBrevoKey')) {
      $('setBrevoKey').value = '';
      $('setBrevoKey').placeholder = d.emailStatus && d.emailStatus.hasBrevoKey
        ? '✅ Saved (paste new key to replace, or type CLEAR to remove)'
        : 'xkeysib-...';
    }
    if ($('setResendKey')) {
      $('setResendKey').value = '';
      $('setResendKey').placeholder = d.emailStatus && d.emailStatus.hasResendKey
        ? '✅ Saved (paste new key to replace, or type CLEAR to remove)'
        : 're_...';
    }

    $('setWelcomeMsg').value = d.settings.welcomeRulesMessage || '';
    $('setRulesText').value = (d.settings.rules || []).join('\n');
    state.adminQuizDraft = (d.settings.rulesQuiz || []).map((q) => ({ ...q, options: (q.options || []).slice() }));
    renderAdminQuizEditor();

    $('gdriveStatusText').innerHTML = d.settings.googleDriveConfigured
      ? `✅ <strong>Google Drive Connected</strong>${d.settings.lastGDriveBackupAt ? ` — Last backup: ${formatDateTime(d.settings.lastGDriveBackupAt)}` : ''}`
      : 'Add <code>GDRIVE_CLIENT_ID</code>, <code>GDRIVE_CLIENT_SECRET</code>, and <code>GDRIVE_REFRESH_TOKEN</code> in Render Environment for automatic 4 TB Google Drive backups, or use manual JSON backup below.';

    // Communities list
    if (d.communities.length === 0) {
      $('adminCommsList').innerHTML = '';
      $('adminCommsEmpty').classList.remove('hidden');
    } else {
      $('adminCommsEmpty').classList.add('hidden');
      $('adminCommsList').innerHTML = d.communities.map((c) => `
        <div class="admin-row-card">
          <div class="admin-row-main">
            ${renderAvatarHtml({ name: c.leaderName, avatarColor: c.leaderAvatarColor, avatarImage: c.leaderAvatarImage }, 'avatar-md')}
            <div class="admin-row-info">
              <strong>${escapeHtml(c.name)} <span class="lang-pill">🌐 ${escapeHtml(c.languageLabel)}</span> <span class="streak-pill">🔥 ${c.streakDays || 0}d</span></strong>
              <span>Leader: ${escapeHtml(c.leaderName)} • 👥 ${c.memberCount} members</span>
            </div>
          </div>
          <div class="admin-row-actions">
            <button type="button" class="btn btn-primary btn-sm" data-admin-open-comm="${escapeHtml(c.id)}">Open</button>
            <button type="button" class="btn btn-danger-soft btn-sm" data-admin-del-comm="${escapeHtml(c.id)}">Delete</button>
          </div>
        </div>
      `).join('');
    }

    renderAdminUsersList();

    $('adminActivityList').innerHTML = (d.activityLog || []).map((item) => `
      <div class="activity-item">
        <div><strong>${escapeHtml(item.actorName)}</strong> — ${escapeHtml(item.detail)}</div>
        <time>${formatTime(item.createdAt)}</time>
      </div>
    `).join('');
  }

  function renderAdminUsersList() {
    if (!state.adminData) return;
    const q = state.adminUserSearch.toLowerCase();
    const list = state.adminData.users.filter((u) =>
      !q || u.name.toLowerCase().includes(q) || u.username.toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)
    );
    $('adminUsersList').innerHTML = list.map((u) => {
      const isSelf = state.user && u.id === state.user.id;
      return `
        <div class="admin-row-card">
          <div class="admin-row-main">
            ${renderAvatarHtml(u, 'avatar-md')}
            <div class="admin-row-info">
              <strong>
                ${escapeHtml(u.name)}${isSelf ? ' (You)' : ''}
                <span class="lang-pill">🌐 ${escapeHtml(u.languageLabel)}</span>
                ${u.role === 'admin' ? '<span class="status-badge status-admin">Admin</span>' : ''}
                ${u.isOnline ? '<span class="status-badge status-active">🟢 Online</span>' : ''}
                ${u.banned ? '<span class="status-badge status-banned">Banned</span>' : '<span class="status-badge status-active">Active</span>'}
              </strong>
              <span>@${escapeHtml(u.username)} • ${escapeHtml(u.email || '')} • ${u.rulesPassed ? 'Rules ✓' : 'Quiz pending'}</span>
              <span style="display:block;font-size:0.76rem;margin-top:2px;">Registered: ${escapeHtml(formatDateTime(u.createdAt))} • Last visited: ${u.isOnline ? 'Online now' : escapeHtml(formatDateTime(u.lastSeenAt || u.createdAt))}</span>
            </div>
          </div>
          <div class="admin-row-actions">
            ${!isSelf ? `
              <button type="button" class="btn btn-secondary btn-sm" data-admin-role="${escapeHtml(u.id)}" data-cur="${escapeHtml(u.role)}">${u.role === 'admin' ? 'Remove Admin' : 'Make Admin'}</button>
              <button type="button" class="btn btn-secondary btn-sm" data-admin-ban="${escapeHtml(u.id)}" data-banned="${u.banned ? '1' : '0'}">${u.banned ? 'Unban' : 'Ban'}</button>
              <button type="button" class="btn btn-danger-soft btn-sm" data-admin-del-user="${escapeHtml(u.id)}">Delete</button>
            ` : '<span class="muted" style="font-size:0.8rem;">Current Admin</span>'}
          </div>
        </div>
      `;
    }).join('');
  }

  $('navAdminBtn').addEventListener('click', openAdminPanel);
  $('adminBackBtn').addEventListener('click', navigateHome);
  $('adminRefreshBtn').addEventListener('click', loadAdminOverview);
  document.querySelectorAll('.admin-tab[data-admin-tab]').forEach((b) => b.addEventListener('click', () => setAdminTab(b.dataset.adminTab)));

  if ($('copyAppsScriptBtn')) {
    $('copyAppsScriptBtn').addEventListener('click', async () => {
      const tokenPart = Array.from(crypto.getRandomValues(new Uint8Array(12))).map((b) => b.toString(16).padStart(2, '0')).join('');
      const scriptCode = [
        `// Gather & Build — Free Universal Gmail Bridge (paste at https://script.google.com)`,
        `// 1. Click Deploy -> New deployment -> Select type: Web app`,
        `// 2. Execute as: Me | Who has access: Anyone -> Click Deploy & Authorize`,
        `// 3. Copy the Web app URL, add ?key=${tokenPart} at the end, and paste into Gather & Build Admin Settings!`,
        `const SECRET = "${tokenPart}";`,
        `function doPost(e) {`,
        `  if (!e || !e.parameter || e.parameter.key !== SECRET) {`,
        `    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "Unauthorized" })).setMimeType(ContentService.MimeType.JSON);`,
        `  }`,
        `  const body = JSON.parse(e.postData.contents);`,
        `  MailApp.sendEmail({ to: body.to, subject: body.subject, htmlBody: body.html, name: "Gather & Build" });`,
        `  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);`,
        `}`
      ].join('\n');
      try {
        await navigator.clipboard.writeText(scriptCode);
        showToast(`Copied script! Remember to append ?key=${tokenPart} to your Web App URL.`, 'success');
      } catch {
        showToast('Clipboard blocked — please allow clipboard access.', 'error');
      }
    });
  }

  $('adminSettingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const payload = {
        siteName: $('setSiteName').value.trim(),
        emptyRoomTimeoutMinutes: Number($('setEmptyTimeout').value) || 10,
        topics: $('setTopics').value.split(',').map((s) => s.trim()).filter(Boolean),
        announcement: $('setAnnouncement').value.trim(),
        allowRegistrations: $('setAllowReg').checked,
        allowUserRooms: $('setAllowUserRooms').checked,
        maintenanceMode: $('setMaintenance').checked
      };
      if ($('setGmailBridgeUrl') && $('setGmailBridgeUrl').value.trim()) {
        payload.gmailBridgeUrl = $('setGmailBridgeUrl').value.trim();
      }
      if ($('setBrevoKey') && $('setBrevoKey').value.trim()) {
        payload.brevoApiKey = $('setBrevoKey').value.trim();
      }
      if ($('setResendKey') && $('setResendKey').value.trim()) {
        payload.resendApiKey = $('setResendKey').value.trim();
      }
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      showToast('Settings saved!', 'success');
      loadAdminOverview();
    } catch (err) { showToast(err.message, 'error'); }
  });

  $('addQuizQuestionBtn').addEventListener('click', () => {
    state.adminQuizDraft.push({ id: `q${Date.now()}`, question: '', options: ['Option A', 'Option B', 'Option C'], correctIndex: 0 });
    renderAdminQuizEditor();
  });

  $('adminQuizEditor').addEventListener('click', (e) => {
    const r = e.target.closest('[data-remove-quiz]');
    if (!r) return;
    state.adminQuizDraft.splice(Number(r.dataset.removeQuiz), 1);
    renderAdminQuizEditor();
  });

  $('adminRulesForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const rules = $('setRulesText').value.split('\n').map((s) => s.trim()).filter(Boolean);
    const rulesQuiz = Array.from($('adminQuizEditor').querySelectorAll('.quiz-editor-item')).map((el, i) => ({
      id: `q${i + 1}`,
      question: el.querySelector('.quiz-q-input').value.trim(),
      options: el.querySelector('.quiz-opts-input').value.split('|').map((s) => s.trim()).filter(Boolean),
      correctIndex: Math.max(0, (Number(el.querySelector('.quiz-correct-input').value) || 1) - 1)
    })).filter((q) => q.question && q.options.length >= 2);
    try {
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ welcomeRulesMessage: $('setWelcomeMsg').value.trim(), rules, rulesQuiz })
      });
      showToast('Rules & Quiz saved!', 'success');
      loadAdminOverview();
    } catch (err) { showToast(err.message, 'error'); }
  });

  $('adminCommsList').addEventListener('click', async (e) => {
    const open = e.target.closest('[data-admin-open-comm]');
    if (open) { openCommunityHub(open.dataset.adminOpenComm); return; }
    const del = e.target.closest('[data-admin-del-comm]');
    if (del) {
      try { await apiFetch(`/api/communities/${encodeURIComponent(del.dataset.adminDelComm)}`, { method: 'DELETE' }); loadAdminOverview(); }
      catch (err) { showToast(err.message, 'error'); }
    }
  });

  $('toggleCreateUserBtn').addEventListener('click', () => $('adminCreateUserForm').classList.toggle('hidden'));
  $('adminCreateUserForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          name: $('adminNewName').value.trim(),
          username: $('adminNewUsername').value.trim(),
          email: $('adminNewEmail').value.trim(),
          language: $('adminNewLang').value,
          password: $('adminNewPassword').value,
          role: $('adminNewRole').value
        })
      });
      e.target.reset(); e.target.classList.add('hidden');
      showToast('User created!', 'success');
      loadAdminOverview();
    } catch (err) { showToast(err.message, 'error'); }
  });

  $('adminUserSearch').addEventListener('input', (e) => { state.adminUserSearch = e.target.value.trim(); renderAdminUsersList(); });
  $('adminUsersList').addEventListener('click', async (e) => {
    const r = e.target.closest('[data-admin-role]');
    if (r) {
      try { await apiFetch(`/api/admin/users/${r.dataset.adminRole}`, { method: 'PATCH', body: JSON.stringify({ role: r.dataset.cur === 'admin' ? 'user' : 'admin' }) }); loadAdminOverview(); }
      catch (err) { showToast(err.message, 'error'); }
      return;
    }
    const b = e.target.closest('[data-admin-ban]');
    if (b) {
      try { await apiFetch(`/api/admin/users/${b.dataset.adminBan}`, { method: 'PATCH', body: JSON.stringify({ banned: b.dataset.banned !== '1' }) }); loadAdminOverview(); }
      catch (err) { showToast(err.message, 'error'); }
      return;
    }
    const d = e.target.closest('[data-admin-del-user]');
    if (d) {
      try { await apiFetch(`/api/admin/users/${d.dataset.adminDelUser}`, { method: 'DELETE' }); loadAdminOverview(); }
      catch (err) { showToast(err.message, 'error'); }
    }
  });

  $('backupGDriveBtn').addEventListener('click', async () => {
    try { const r = await apiFetch('/api/admin/backup/gdrive', { method: 'POST' }); showToast(`Backed up to Google Drive (${r.fileName})!`, 'success'); loadAdminOverview(); }
    catch (err) { showToast(err.message, 'error'); }
  });
  $('restoreGDriveBtn').addEventListener('click', async () => {
    try { await apiFetch('/api/admin/restore/gdrive', { method: 'POST' }); showToast('Restored from Google Drive!', 'success'); loadAdminOverview(); }
    catch (err) { showToast(err.message, 'error'); }
  });
  $('downloadBackupBtn').addEventListener('click', async () => {
    try {
      const res = await fetch('/api/admin/backup/download', { headers: { Authorization: `Bearer ${state.token}` } });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'gather-and-build-backup.json'; a.click();
      URL.revokeObjectURL(url);
    } catch (err) { showToast(err.message, 'error'); }
  });
  $('importBackupInput').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try {
      await apiFetch('/api/admin/backup/import', { method: 'POST', body: await f.text() });
      showToast('Backup imported!', 'success');
      loadAdminOverview();
    } catch (err) { showToast(err.message, 'error'); }
    e.target.value = '';
  });
  $('adminBroadcastForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = $('adminBroadcastInput').value.trim(); if (!text) return;
    try {
      await apiFetch('/api/admin/broadcast', { method: 'POST', body: JSON.stringify({ message: text }) });
      $('adminBroadcastInput').value = '';
      showToast('Broadcast sent!', 'success');
      loadAdminOverview();
    } catch (err) { showToast(err.message, 'error'); }
  });

  // =========================================================
  // Boot
  // =========================================================
  async function bootstrap() {
    initTheme();
    await loadPublicConfig();

    const storedToken = getStoredToken();
    if (!storedToken) { showView('auth'); return; }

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
    const r = parseRoute();
    if (r.name === 'community') openCommunityHub(r.param);
    else if (r.name === 'room') { if (state.currentRoomCommId !== r.param) enterVoiceRoom(r.param); }
    else if (r.name === 'posts') openPostsView();
    else if (r.name === 'collab' && state.user.isLeader) openCollabView();
    else if (r.name === 'profile') openProfileEditor();
    else if (r.name === 'userPage') openPublicUserPage(r.param);
    else if (r.name === 'admin' && state.user.role === 'admin') openAdminPanel();
    else { if (state.currentRoomCommId) leaveCurrentVoiceRoom(false); showView('communities'); loadCommunities(); }
  });

  bootstrap();
})();
