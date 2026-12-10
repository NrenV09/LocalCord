/* ==========================================================================
   Localcord — Zero-Dependency Offline LAN Client + WebRTC P2P + UI Demo Mode
   Pure ES6+ Vanilla JavaScript — Zero external libraries, zero CDN requests.
   ========================================================================== */

(() => {
  "use strict";

  const PALETTE = [
    "#5865F2", "#23A55A", "#EB459E", "#F0B232",
    "#3B82F6", "#10B981", "#F97316", "#8B5CF6", "#EF4444"
  ];

  const EMOJIS = [
    ["👍", "thumbs up ok yes"], ["❤️", "heart love"], ["😂", "laugh lol joy"],
    ["🔥", "fire lit hot"], ["🎉", "party celebrate tada"], ["🚀", "rocket launch"],
    ["👏", "clap applause"], ["🙌", "hands celebrate"], ["😍", "heart eyes love"],
    ["🤔", "think hmm"], ["😮", "wow surprised"], ["😢", "sad cry"],
    ["😎", "cool sunglasses"], ["🤯", "mind blown"], ["💯", "100 perfect"],
    ["✨", "sparkles magic"], ["⚡", "lightning fast"], ["🎯", "target bullseye"],
    ["✅", "check done"], ["❌", "cross no"], ["👀", "eyes looking"],
    ["🙏", "please thanks"], ["💪", "strong muscle"], ["🤝", "handshake deal"],
    ["🧠", "brain smart"], ["💻", "laptop code"], ["📱", "phone ipad"],
    ["🎮", "game controller"], ["🎵", "music note"], ["🎧", "headphones audio"],
    ["📸", "camera photo"], ["🎬", "video movie"], ["🍕", "pizza food"],
    ["☕", "coffee cafe"], ["🍜", "ramen noodles"], ["🌮", "taco food"],
    ["🍩", "donut sweet"], ["🌟", "star glow"], ["🌈", "rainbow"],
    ["🛠️", "tools build"], ["🔒", "lock secure"], ["📦", "package box"]
  ];

  const BANNER_GRADIENTS = [
    { id: "", label: "None", css: "" },
    { id: "blurple", label: "Blurple", css: "linear-gradient(135deg, #5865F2 0%, #8B5CF6 50%, #EC4899 100%)" },
    { id: "cyber", label: "Cyber", css: "linear-gradient(135deg, #0EA5E9 0%, #2563EB 50%, #10B981 100%)" },
    { id: "sunset", label: "Sunset", css: "linear-gradient(135deg, #F97316 0%, #EF4444 50%, #9333EA 100%)" },
    { id: "aurora", label: "Aurora", css: "linear-gradient(135deg, #10B981 0%, #06B6D4 50%, #6366F1 100%)" },
    { id: "crimson", label: "Crimson", css: "linear-gradient(135deg, #991B1B 0%, #E11D48 55%, #F43F5E 100%)" },
    { id: "gold", label: "Gold", css: "linear-gradient(135deg, #B45309 0%, #F59E0B 50%, #FDE047 100%)" },
    { id: "midnight", label: "Midnight", css: "linear-gradient(135deg, #0F172A 0%, #312E81 55%, #581C87 100%)" },
    { id: "sakura", label: "Sakura", css: "linear-gradient(135deg, #BE185D 0%, #EC4899 50%, #F9A8D4 100%)" },
  ];

  const AVATAR_DECORATIONS = [
    { id: "", label: "None" },
    { id: "neon_pulse", label: "Neon Pulse" },
    { id: "glitch_ring", label: "Glitch Ring" },
    { id: "sakura_sparkle", label: "Sakura Sparkle" },
    { id: "cyber_grid", label: "Cyber Grid" },
    { id: "gold_halo", label: "Gold Halo" },
    { id: "flame", label: "Flame" },
    { id: "aurora", label: "Aurora" },
    { id: "pixel_crown", label: "Pixel Crown" },
  ];

  const PROFILE_EFFECTS = [
    { id: "", label: "None" },
    { id: "sparkles", label: "Sparkles" },
    { id: "scanlines", label: "Scanlines" },
    { id: "rain", label: "Rain" },
    { id: "embers", label: "Embers" },
    { id: "aurora_glow", label: "Aurora Glow" },
    { id: "petals", label: "Petals" },
  ];

  const NITRO_THEME_PRESETS = [
    { label: "Midnight Blurple", primary: "#1b1f44", accent: "#5865f2" },
    { label: "Cyber Neon", primary: "#0d1f2d", accent: "#06b6d4" },
    { label: "Sakura Rose", primary: "#2e1226", accent: "#ec4899" },
    { label: "Emerald Matrix", primary: "#0c221b", accent: "#10b981" },
    { label: "Crimson Ember", primary: "#2d1118", accent: "#e11d48" },
    { label: "Sunset Dusk", primary: "#2b1629", accent: "#f97316" },
  ];

  const USER_BADGES = [
    { id: "admin", label: "Server Admin", symbol: "#badge-admin" },
    { id: "dev", label: "NetPyS Developer", symbol: "#badge-dev" },
    { id: "early_supporter", label: "Early Supporter", symbol: "#badge-early" },
    { id: "lan_pioneer", label: "LAN Pioneer", symbol: "#badge-pioneer" },
    { id: "booster", label: "Nitro Booster", symbol: "#badge-booster" },
    { id: "bug_hunter", label: "Bug Hunter", symbol: "#badge-bughunter" },
    { id: "verified_host", label: "Verified Wi-Fi Host", symbol: "#badge-host" },
  ];

  const DEFAULT_M3_SEED = "#5B8C6E";
  const MATERIAL_YOU_PRESETS = [
    { id: "sage", name: "Pixel Sage", hex: "#5B8C6E" },
    { id: "cobalt", name: "Ocean Cobalt", hex: "#4A7CF7" },
    { id: "indigo", name: "Royal Indigo", hex: "#6366F1" },
    { id: "lavender", name: "Electric Violet", hex: "#8B5CF6" },
    { id: "orchid", name: "Orchid", hex: "#D946EF" },
    { id: "rose", name: "Rose Blossom", hex: "#F43F5E" },
    { id: "crimson", name: "Crimson Red", hex: "#EF4444" },
    { id: "coral", name: "Sunset Coral", hex: "#F97316" },
    { id: "amber", name: "Honey Amber", hex: "#F59E0B" },
    { id: "gold", name: "Solar Gold", hex: "#EAB308" },
    { id: "lime", name: "Botanical Lime", hex: "#84CC16" },
    { id: "emerald", name: "Emerald Mint", hex: "#10B981" },
    { id: "teal", name: "Lagoon Teal", hex: "#14B8A6" },
    { id: "cyan", name: "Arctic Cyan", hex: "#06B6D4" },
    { id: "azure", name: "Sky Azure", hex: "#0EA5E9" },
    { id: "mono", name: "Monochrome", hex: "#94A3B8" },
  ];

  const ROLE_ICON_OPTIONS = [
    { id: "", label: "No Icon" },
    { id: "crown", label: "Crown" },
    { id: "shield", label: "Shield" },
    { id: "star", label: "Star" },
    { id: "bolt", label: "Bolt" },
    { id: "flame", label: "Flame" },
    { id: "code", label: "Code" },
    { id: "gem", label: "Gem" },
    { id: "heart", label: "Heart" },
  ];

  const DEFAULT_ROLE_STYLES = {
    admin: { label: "Admin", color: "#F0B232", icon: "crown", name_style: "glow" },
    mod: { label: "Moderator", color: "#818CF8", icon: "shield", name_style: "solid" },
    member: { label: "Member", color: "", icon: "", name_style: "solid" },
  };

  const state = {
    demoMode: false,
    demoBannerDismissed: false,
    user: null,
    servers: [],
    channels: [],
    dms: [],
    friends: [],
    allUsers: [],
    unread: {},
    discoverServers: [],
    activeMembers: [],
    activeServerRequests: [],
    activeServerCallRequests: [],
    messages: [],
    channelReads: {},            // channelId(str) -> [{ user_id, last_read_msg_id, read_at, display_name, username, avatar_color, avatar_url, server_nickname, server_avatar_url }]
    seenByModalMsgId: null,

    // Phase 2 Cosmetics, Role Styles, Notes & Appearance Preferences
    userNotes: {},               // targetUserId -> note string
    serverRoleStyles: {},        // serverId -> { admin, mod, member }
    preferences: {
      theme: "dark",
      seed_color: DEFAULT_M3_SEED,
      tint_level: "balanced",
      color_style: "tonal",
      density: "cozy",
      font_size: 15,
      animate_gifs: true,
      sound_enabled: true,
    },

    // Phase 3 Media Suite: Custom Emojis, Stickers, Offline GIF Vault & Soundboard
    customEmojis: [],
    customStickers: [],
    soundboardClips: [],
    gifVault: [],
    gifVaultLoaded: false,
    favoriteGifIds: new Set(),
    favoriteGifUrls: new Set(),
    activePickerTab: "emoji",
    gifFilter: "all",
    pendingGifFile: null,
    pendingSrvEmojiFile: null,
    pendingSrvStickerFile: null,
    pendingSrvSoundFile: null,
    acMatches: [],
    acIndex: 0,
    acTokenStart: -1,
    lightbox: { src: "", dlUrl: "", caption: "", zoom: 1, isGif: false, gifId: null },

    activeView: "chat",          // 'chat' | 'friends' | 'discover'
    activeServerId: null,        // null when in Home / DM
    activeChannelId: null,       // channel or DM id
    activeFriendsTab: "online",

    collapsedCategories: new Set(),
    membersVisible: true,
    soundEnabled: true,
    searchQuery: "",
    isSearching: false,

    replyingTo: null,
    pendingAttachment: null,
    editingMsgId: null,
    emojiTarget: null,
    typingUsers: {},
    lastTypingSent: 0,
    sse: null,
    presenceTimer: null,
    offlineBeaconSent: false,

    popoutUserId: null,
    fullProfileUserId: null,

    // Direct P2P WebRTC state (zero server media relay)
    rtc: {
      channelId: null,
      title: "",
      isDm: false,
      dmPeerId: null,
      expanded: false,
      muted: false,
      videoOn: false,
      deafened: false,
      facingMode: "user",
      localStream: null,
      peers: {},         // userId -> { info, pc, stream, iceQueue, speaking, audioCtx, vadTimer }
      rooms: {},         // channelId(str) -> [peerInfo, ...]
      incomingCall: null,
      pendingCallPermReq: null,
      vadTimer: null,
      demoSpeakTimer: null,
      audioCtx: null,
      localAnalyser: null,
      localSpeaking: false,
    },

    // Pre-Call Server + Browser Permission Modal State
    callPerm: {
      open: false,
      channelId: null,
      serverId: null,
      title: "",
      isDm: false,
      dmPeerId: null,
      preferredVideo: false,
      previewStream: null,
      previewCtx: null,
      previewTimer: null,
      micGranted: false,
      camGranted: false,
      serverRequested: false,
    },

    selectedServerColor: "#5865F2",
    selectedAvatarColor: "#5865F2",
    selectedBannerColor: "#5865F2",
    selectedBannerGradient: "",
    selectedDecoration: "",
    selectedProfileEffect: "",
    selectedProfileThemePrimary: "",
    selectedProfileThemeAccent: "",
    selectedBadges: [],
    selectedServerBannerGradient: "",
  };

  let demoNextId = 9000;
  const demoStore = {
    messagesByChannel: {},
    readsByChannel: {},
    membersByServer: {},
    requestsByServer: {},
    callRequestsByServer: {},
    discover: [],
  };

  // GIF first-frame static snapshot cache (for hover-to-animate GIF setting)
  const gifStaticFrameCache = new Map();

  // Interactive Circular Cropper Modal State
  const cropState = {
    file: null,
    isGif: false,
    img: null,
    objectUrl: null,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    onComplete: null,
  };

  const $ = (id) => document.getElementById(id);

  // =========================================================================
  // SECURITY, FORMAT & SVG HELPERS
  // =========================================================================
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/`/g, "&#96;");
  }

  function escapeJsAttr(str) {
    return escapeAttr(JSON.stringify(String(str ?? "")));
  }

  function isSafeMediaUrl(url) {
    const s = String(url ?? "").trim();
    return (
      s.startsWith("/api/files/") ||
      s.startsWith("/uploads/") ||
      s.startsWith("/src/assets/") ||
      s.startsWith("blob:") ||
      s.startsWith("data:image/") ||
      s.startsWith("data:audio/") ||
      s.startsWith("data:video/") ||
      s.startsWith("data:text/") ||
      s.startsWith("data:application/")
    );
  }

  function isSafeCssGradient(val) {
    const s = String(val ?? "").trim();
    if (!s || s.length > 260) return false;
    if (!/^(linear|radial|conic)-gradient\(/i.test(s)) return false;
    if (/url\s*\(|expression|;|<|>|javascript:/i.test(s)) return false;
    return true;
  }

  function isGifUrl(url) {
    const s = String(url ?? "").toLowerCase();
    return s.endsWith(".gif") || s.includes(".gif?") || s.startsWith("data:image/gif");
  }

  function ensureGifStaticFrame(url) {
    if (!url || !isSafeMediaUrl(url) || !isGifUrl(url) || gifStaticFrameCache.has(url)) return;
    gifStaticFrameCache.set(url, null);
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        const size = 96;
        c.width = size;
        c.height = size;
        const ctx = c.getContext("2d");
        const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
        const w = img.naturalWidth * scale;
        const h = img.naturalHeight * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        const snap = c.toDataURL("image/png");
        gifStaticFrameCache.set(url, snap);
        document.querySelectorAll(`img.avatar-gif-static[data-gif-src="${CSS.escape(url)}"]`).forEach((el) => {
          el.src = snap;
        });
      } catch (_) {}
    };
    img.src = url;
  }

  function getUserById(uid) {
    const id = Number(uid);
    if (!id) return null;
    return (
      state.activeMembers.find((m) => Number(m.id) === id) ||
      state.allUsers.find((u) => Number(u.id) === id) ||
      (state.user && Number(state.user.id) === id ? state.user : null)
    );
  }

  function getServerRoleStyles(serverId) {
    const raw = (serverId && state.serverRoleStyles[String(serverId)]) || {};
    const srv = serverId ? getServerById(serverId) : null;
    const merged = { ...(srv?.role_styles || {}), ...raw };
    return {
      admin: { ...DEFAULT_ROLE_STYLES.admin, ...(merged.admin || {}) },
      mod: { ...DEFAULT_ROLE_STYLES.mod, ...(merged.mod || {}) },
      member: { ...DEFAULT_ROLE_STYLES.member, ...(merged.member || {}) },
    };
  }

  function getMemberRoleStyle(userOrMsg, serverId) {
    if (!serverId) return null;
    const styles = getServerRoleStyles(serverId);
    let role = userOrMsg?.role || null;
    if (!role && userOrMsg) {
      const uid = Number(userOrMsg.user_id || userOrMsg.id);
      const mem = state.activeMembers.find((m) => Number(m.id) === uid);
      if (mem) role = mem.is_owner ? "admin" : (mem.role || "member");
    }
    if (!role) return null;
    if (userOrMsg?.is_owner) role = "admin";
    return styles[role] || styles.member;
  }

  function renderRoleIconSvg(iconId, color = "currentColor", size = 14) {
    if (!iconId || !ROLE_ICON_OPTIONS.some((o) => o.id === iconId)) return "";
    return `<span class="role-inline-icon" style="color:${escapeAttr(color || "currentColor")}" title="${escapeAttr(iconId)}"><svg width="${size}" height="${size}"><use href="#ricon-${escapeAttr(iconId)}"/></svg></span>`;
  }

  function renderStyledRoleName(name, roleStyle, opts = {}) {
    const safeName = escapeHtml(name);
    if (!roleStyle) return safeName;
    const color = roleStyle.color || "";
    const ns = roleStyle.name_style || "solid";
    const iconHtml = opts.showIcon !== false && roleStyle.icon ? renderRoleIconSvg(roleStyle.icon, color || "var(--amber)", opts.iconSize || 14) : "";
    const styleAttr = color ? `--role-color:${escapeAttr(color)};color:${escapeAttr(color)};` : "";
    const cls = ns && ns !== "solid" ? `role-name-styled style-${escapeAttr(ns)}` : "";
    return `<span class="${cls}" style="${styleAttr}">${safeName}</span>${iconHtml}`;
  }

  function renderAvatarHtml(entity, sizeClass = "size-40", opts = {}) {
    const uid = Number(entity?.user_id || entity?.peer_id || entity?.id || 0);
    const full = uid ? getUserById(uid) : null;
    const merged = { ...(full || {}), ...(entity || {}) };
    const useServerOverride = opts.serverContext !== false && state.activeServerId !== null;
    const dn = opts.label || (useServerOverride && (merged.nickname || merged.server_nickname)) || displayNameOf(merged);
    const color = merged.avatar_color || merged.peer_avatar_color || "#5865F2";
    const srvAvatar = useServerOverride ? (merged.server_avatar_url || "") : "";
    const rawAvatarUrl = opts.forceGlobalAvatar
      ? (merged.avatar_url || merged.peer_avatar_url || "")
      : (srvAvatar || merged.avatar_url || merged.peer_avatar_url || "");
    const safeUrl = isSafeMediaUrl(rawAvatarUrl) ? rawAvatarUrl : "";
    const isGif = safeUrl && isGifUrl(safeUrl);
    if (isGif) ensureGifStaticFrame(safeUrl);

    const deco = opts.noDecoration ? "" : (merged.avatar_decoration || merged.peer_avatar_decoration || "");
    const validDeco = AVATAR_DECORATIONS.some((d) => d.id && d.id === deco) ? deco : "";

    let circleSizeClass = "";
    if (sizeClass === "size-64") circleSizeClass = " md";
    else if (sizeClass === "size-80") circleSizeClass = " lg";
    else if (sizeClass === "size-96") circleSizeClass = " xl";

    let innerImg = "";
    if (safeUrl) {
      if (isGif) {
        const snap = gifStaticFrameCache.get(safeUrl) || safeUrl;
        innerImg =
          `<img class="avatar-img avatar-gif-live" src="${escapeAttr(safeUrl)}" alt="${escapeAttr(dn)}" />` +
          `<img class="avatar-img avatar-gif-static" src="${escapeAttr(snap)}" data-gif-src="${escapeAttr(safeUrl)}" alt="${escapeAttr(dn)}" />`;
      } else {
        innerImg = `<img class="avatar-img" src="${escapeAttr(safeUrl)}" alt="${escapeAttr(dn)}" />`;
      }
    }

    const statusBadge = opts.status
      ? `<span class="status-svg-badge ${opts.statusSize || ""} ${opts.cutout || "cutout-stage"}">${statusSvg(opts.status)}</span>`
      : "";

    const decoHtml = validDeco ? `<span class="avatar-decoration-ring deco-${escapeAttr(validDeco)}" aria-hidden="true"></span>` : "";

    return `
      <div class="avatar-wrap ${escapeAttr(sizeClass)}">
        <div class="avatar-circle${circleSizeClass}${isGif ? " is-gif" : ""}" style="background:${escapeAttr(color)}">
          ${safeUrl ? innerImg : escapeHtml(initials(dn))}
        </div>
        ${decoHtml}
        ${statusBadge}
      </div>
    `;
  }

  function renderBadgesHtml(badgesArr) {
    const arr = Array.isArray(badgesArr) ? badgesArr : [];
    const items = arr
      .map((id) => USER_BADGES.find((b) => b.id === id))
      .filter(Boolean);
    if (items.length === 0) return "";
    return items
      .map((b) => `<span class="profile-badge-item" title="${escapeAttr(b.label)}"><svg width="18" height="18"><use href="${b.symbol}"/></svg></span>`)
      .join("");
  }

  function applyBannerStyle(el, obj) {
    if (!el || !obj) return;
    const bUrl = obj.banner_url || obj.peer_banner_url || "";
    const bGrad = obj.banner_gradient || obj.peer_banner_gradient || "";
    const bColor = obj.banner_color || obj.peer_banner_color || obj.avatar_color || "#5865F2";
    el.style.backgroundImage = "";
    el.style.backgroundColor = bColor;
    if (isSafeMediaUrl(bUrl)) {
      el.style.backgroundImage = `url("${bUrl.replace(/"/g, "%22")}")`;
    } else if (isSafeCssGradient(bGrad)) {
      el.style.backgroundImage = bGrad;
    }
  }

  function applyCardProfileTheme(cardEl, effectEl, u) {
    if (!cardEl) return;
    const p = u?.profile_theme_primary || "";
    const a = u?.profile_theme_accent || "";
    if (p && a && /^#[0-9a-fA-F]{6}$/.test(p) && /^#[0-9a-fA-F]{6}$/.test(a)) {
      cardEl.classList.add("has-profile-theme");
      cardEl.style.setProperty("--prof-primary", p);
      cardEl.style.setProperty("--prof-accent", a);
    } else {
      cardEl.classList.remove("has-profile-theme");
      cardEl.style.removeProperty("--prof-primary");
      cardEl.style.removeProperty("--prof-accent");
    }
    if (effectEl) {
      effectEl.className = "profile-effect-layer";
      const eff = u?.profile_effect || "";
      if (eff && PROFILE_EFFECTS.some((e) => e.id === eff)) {
        effectEl.classList.add(`effect-${eff}`);
      }
    }
  }

  function displayNameOf(u) {
    if (!u) return "User";
    return u.display_name || u.peer_display_name || u.username || u.peer_username || "User";
  }

  function handleOf(u) {
    if (!u) return "@user";
    const uname = u.username || u.peer_username || "user";
    return `@${uname}`;
  }

  function initials(name) {
    const parts = String(name || "NP").trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return String(name || "NP").slice(0, 2).toUpperCase();
  }

  function formatTime(ts) {
    const d = new Date(ts * 1000);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function formatDateHeader(ts) {
    const d = new Date(ts * 1000);
    return d.toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" });
  }

  function formatBytes(bytes) {
    if (!bytes || bytes < 1024) return `${bytes || 0} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }

  function statusSvg(status) {
    switch (status) {
      case "online":
        return `<svg viewBox="0 0 16 16" width="100%" height="100%"><circle cx="8" cy="8" r="5.5" fill="#23A55A"/></svg>`;
      case "idle":
        return `<svg viewBox="0 0 16 16" width="100%" height="100%"><path fill="#F0B232" d="M8.9 2.6a5.5 5.5 0 1 0 4.5 8.7 4.2 4.2 0 0 1-5.8-5.8c0-1.1.4-2.1 1.3-2.9Z"/></svg>`;
      case "dnd":
        return `<svg viewBox="0 0 16 16" width="100%" height="100%"><circle cx="8" cy="8" r="5.5" fill="#F23F43"/><rect x="4.5" y="7" width="7" height="2" rx="1" fill="#1E1F22"/></svg>`;
      default:
        return `<svg viewBox="0 0 16 16" width="100%" height="100%"><circle cx="8" cy="8" r="4.5" fill="none" stroke="#80848E" stroke-width="2.4"/></svg>`;
    }
  }

  function statusLabel(status) {
    return { online: "Online", idle: "Idle", dnd: "Do Not Disturb", offline: "Offline" }[status] || "Offline";
  }

  function formatSeenTimestamp(ts) {
    const n = Number(ts || 0);
    if (!n || n <= 0) return "";
    const d = new Date(n * 1000);
    const nowDate = new Date();
    const diffSec = Math.max(0, Math.floor((nowDate.getTime() - d.getTime()) / 1000));
    if (diffSec < 60) return "just now";
    const clock = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const startOfToday = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()).getTime();
    const startOfTarget = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const dayDiff = Math.round((startOfToday - startOfTarget) / 86400000);
    if (dayDiff === 0) return `today at ${clock}`;
    if (dayDiff === 1) return `yesterday at ${clock}`;
    if (dayDiff > 1 && dayDiff < 7) {
      const wd = d.toLocaleDateString([], { weekday: "short" });
      return `${wd} at ${clock}`;
    }
    const shortDate = d.toLocaleDateString([], { month: "short", day: "numeric" });
    return `${shortDate} at ${clock}`;
  }

  function resolveLastSeenTs(obj) {
    if (!obj) return 0;
    const direct = Number(obj.last_seen || obj.peer_last_seen || 0);
    if (direct > 0) return direct;
    const uid = obj.peer_id !== undefined ? obj.peer_id : obj.id;
    if (uid !== undefined && uid !== null) {
      const u = getUserById(uid);
      if (u && Number(u.last_seen || 0) > 0) return Number(u.last_seen);
    }
    return 0;
  }

  function formatLastSeen(ts, status) {
    if (status === "online") return "Online";
    const formatted = formatSeenTimestamp(ts);
    if (formatted) return `last seen ${formatted}`;
    return statusLabel(status);
  }

  function renderDmHeaderPresence(dm) {
    const topicEl = $("stage-topic");
    if (!topicEl || !dm) return;
    const isOnline = dm.peer_status === "online";
    const dmCustom = [dm.peer_custom_status_emoji, dm.peer_custom_status].filter(Boolean).join(" ").trim();
    const lastSeenTs = resolveLastSeenTs(dm);
    if (isOnline) {
      const extra = dmCustom ? ` · ${escapeHtml(dmCustom)}` : "";
      topicEl.innerHTML = `<span class="stage-topic-presence is-online"><span class="presence-live-dot"></span>Online</span>${extra ? `<span class="stage-topic-presence">${extra}</span>` : ""}`;
    } else {
      const lsText = formatLastSeen(lastSeenTs, dm.peer_status);
      topicEl.innerHTML = `<span class="stage-topic-presence">${escapeHtml(lsText)}</span>`;
    }
  }

  function getChannelReads(channelId) {
    return state.channelReads[String(channelId)] || [];
  }

  function upsertChannelRead(readObj) {
    if (!readObj || !readObj.channel_id || !readObj.user_id) return false;
    const key = String(readObj.channel_id);
    if (!state.channelReads[key]) state.channelReads[key] = [];
    const list = state.channelReads[key];
    const uid = Number(readObj.user_id);
    const nextMsgId = Number(readObj.last_read_msg_id || 0);
    const nextReadAt = Number(readObj.read_at || 0);
    const idx = list.findIndex((r) => Number(r.user_id) === uid);
    if (idx >= 0) {
      const prev = list[idx];
      if (nextMsgId < Number(prev.last_read_msg_id || 0)) return false;
      const changed = nextMsgId > Number(prev.last_read_msg_id || 0) || (nextReadAt > 0 && Number(prev.read_at || 0) <= 0);
      list[idx] = {
        ...prev,
        ...readObj,
        user_id: uid,
        last_read_msg_id: Math.max(Number(prev.last_read_msg_id || 0), nextMsgId),
        read_at: changed ? (nextReadAt || prev.read_at || Math.floor(Date.now() / 1000)) : (prev.read_at || nextReadAt),
      };
      return changed;
    }
    list.push({
      ...readObj,
      user_id: uid,
      last_read_msg_id: nextMsgId,
      read_at: nextReadAt || Math.floor(Date.now() / 1000),
    });
    return true;
  }

  function getReadersForMessage(channelId, msg) {
    if (!msg) return [];
    const reads = getChannelReads(channelId);
    const msgId = Number(msg.id);
    const authorId = Number(msg.user_id);
    return reads
      .filter((r) => Number(r.user_id) !== authorId && Number(r.last_read_msg_id || 0) >= msgId)
      .sort((a, b) => Number(b.read_at || 0) - Number(a.read_at || 0));
  }

  function readerDisplayName(r, isServer) {
    if (!r) return "User";
    const u = getUserById(r.user_id);
    if (isServer && (r.server_nickname || u?.nickname)) return r.server_nickname || u.nickname;
    return r.display_name || displayNameOf(u) || r.username || "User";
  }

  function renderMiniSeenAvatar(r, isServer) {
    const u = getUserById(r.user_id) || r;
    const name = readerDisplayName(r, isServer);
    const avatarSrc = (isServer && (r.server_avatar_url || u.server_avatar_url)) || r.avatar_url || u.avatar_url || "";
    const color = r.avatar_color || u.avatar_color || "#5865F2";
    if (avatarSrc && isSafeMediaUrl(avatarSrc)) {
      return `<span class="msg-seen-mini-av" title="${escapeAttr(name)}"><img src="${escapeAttr(avatarSrc)}" alt="${escapeAttr(name)}" /></span>`;
    }
    return `<span class="msg-seen-mini-av" style="background:${escapeAttr(color)}" title="${escapeAttr(name)}">${escapeHtml(initials(name))}</span>`;
  }

  function openSeenByModal(msgId) {
    const msg = state.messages.find((m) => Number(m.id) === Number(msgId));
    if (!msg) return;
    state.seenByModalMsgId = Number(msgId);
    const dm = getActiveDm();
    const isServer = !dm && state.activeServerId !== null;
    const readers = getReadersForMessage(state.activeChannelId, msg);
    const authorObj = getUserById(msg.user_id);
    const authorName = (isServer && (msg.server_nickname || authorObj?.nickname)) || displayNameOf(authorObj || msg);
    const snippet = msg.content
      ? msg.content.slice(0, 140) + (msg.content.length > 140 ? "…" : "")
      : msg.gif_url
      ? "GIF"
      : msg.sticker
      ? `Sticker · ${msg.sticker.name || "Sticker"}`
      : msg.attachment
      ? `File · ${msg.attachment.filename}`
      : msg.poll
      ? `Poll · ${msg.poll.question}`
      : "Message";

    $("seen-by-title").textContent = dm ? "Message Info" : "Seen By";
    $("seen-by-subtitle").textContent = dm
      ? (readers.length > 0 ? `Read ${formatSeenTimestamp(readers[0].read_at)}` : "Sent · Not read yet")
      : (readers.length > 0 ? `Read by ${readers.length} ${readers.length === 1 ? "person" : "people"}` : "Not seen yet");

    $("seen-by-msg-preview").innerHTML = `
      <div class="seen-by-msg-preview-meta">
        <strong>${escapeHtml(authorName)}</strong>
        <span>${escapeHtml(formatTime(msg.created_at))}</span>
      </div>
      <div>${escapeHtml(snippet)}</div>
    `;

    const listEl = $("seen-by-list");
    let html = "";

    if (dm) {
      const peer = getUserById(dm.peer_id) || {
        id: dm.peer_id,
        display_name: dm.peer_display_name,
        username: dm.peer_username,
        avatar_color: dm.peer_avatar_color,
        avatar_url: dm.peer_avatar_url,
        status: dm.peer_status,
        last_seen: dm.peer_last_seen,
      };
      const peerRead = readers.find((r) => Number(r.user_id) === Number(dm.peer_id));
      const peerName = displayNameOf(peer);
      if (peerRead) {
        html += `<div class="seen-by-section-label is-read"><svg width="14" height="14"><use href="#icon-check-double"/></svg><span>Read</span></div>`;
        html += `
          <div class="seen-by-user-row">
            ${renderAvatarHtml(peer, "size-32", { status: peer.status, cutout: "cutout-sidebar", serverContext: false })}
            <div class="seen-by-user-meta">
              <div class="seen-by-user-name">${escapeHtml(peerName)}</div>
              <div class="seen-by-user-sub">${escapeHtml(formatLastSeen(resolveLastSeenTs(peer), peer.status))}</div>
            </div>
            <div class="seen-by-user-time is-read">
              <svg width="14" height="14"><use href="#icon-check-double"/></svg>
              <span>${escapeHtml(formatSeenTimestamp(peerRead.read_at) || "Seen")}</span>
            </div>
          </div>
        `;
      } else {
        html += `<div class="seen-by-section-label"><svg width="14" height="14"><use href="#icon-check"/></svg><span>Sent</span></div>`;
        html += `
          <div class="seen-by-user-row">
            ${renderAvatarHtml(peer, "size-32", { status: peer.status, cutout: "cutout-sidebar", serverContext: false })}
            <div class="seen-by-user-meta">
              <div class="seen-by-user-name">${escapeHtml(peerName)}</div>
              <div class="seen-by-user-sub">${escapeHtml(formatLastSeen(resolveLastSeenTs(peer), peer.status))}</div>
            </div>
            <div class="seen-by-user-time">
              <svg width="13" height="13"><use href="#icon-check"/></svg>
              <span>Not seen yet</span>
            </div>
          </div>
        `;
      }
    } else {
      html += `<div class="seen-by-section-label is-read"><svg width="14" height="14"><use href="#icon-check-double"/></svg><span>Read by (${readers.length})</span></div>`;
      if (readers.length === 0) {
        html += `<div class="seen-by-user-row"><div class="seen-by-user-meta"><div class="seen-by-user-sub">No one else has seen this yet.</div></div></div>`;
      } else {
        for (const r of readers) {
          const u = getUserById(r.user_id) || r;
          const rName = readerDisplayName(r, true);
          html += `
            <div class="seen-by-user-row">
              ${renderAvatarHtml({ ...u, ...r }, "size-32", { status: u.status || r.status || "offline", cutout: "cutout-sidebar", serverContext: true })}
              <div class="seen-by-user-meta">
                <div class="seen-by-user-name">${escapeHtml(rName)}</div>
                <div class="seen-by-user-sub">${escapeHtml(formatLastSeen(resolveLastSeenTs(u), u.status || r.status))}</div>
              </div>
              <div class="seen-by-user-time is-read">
                <svg width="14" height="14"><use href="#icon-check-double"/></svg>
                <span>${escapeHtml(formatSeenTimestamp(r.read_at) || "Seen")}</span>
              </div>
            </div>
          `;
        }
      }

      const readerIds = new Set(readers.map((r) => Number(r.user_id)));
      const unseenMembers = (state.activeMembers || []).filter(
        (m) => Number(m.id) !== Number(msg.user_id) && !readerIds.has(Number(m.id))
      );
      if (unseenMembers.length > 0) {
        html += `<div class="seen-by-section-label"><svg width="13" height="13"><use href="#icon-check"/></svg><span>Not seen yet (${unseenMembers.length})</span></div>`;
        for (const m of unseenMembers) {
          const mName = m.nickname || displayNameOf(m);
          html += `
            <div class="seen-by-user-row">
              ${renderAvatarHtml(m, "size-32", { status: m.status, cutout: "cutout-sidebar", serverContext: true })}
              <div class="seen-by-user-meta">
                <div class="seen-by-user-name">${escapeHtml(mName)}</div>
                <div class="seen-by-user-sub">${escapeHtml(formatLastSeen(resolveLastSeenTs(m), m.status))}</div>
              </div>
              <div class="seen-by-user-time"><span>—</span></div>
            </div>
          `;
        }
      }
    }

    listEl.innerHTML = html;
    openModal("seenByModal");
  }

  function getServerById(id) {
    return state.servers.find((s) => Number(s.id) === Number(id)) || null;
  }

  function getActiveServer() {
    if (state.activeServerId == null) return null;
    return getServerById(state.activeServerId);
  }

  function canManageServer(srv) {
    if (!srv || !state.user) return false;
    return Number(srv.owner_id) === Number(state.user.id) || srv.my_role === "admin" || srv.my_role === "mod";
  }

  function isServerAdmin(srv) {
    if (!srv || !state.user) return false;
    return Number(srv.owner_id) === Number(state.user.id) || srv.my_role === "admin";
  }

  // Synthesized Web Audio API UI Sound Effects (Zero External Audio Files)
  function playChime(type = "msg", force = false) {
    if (!force && !state.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const tone = (freqStart, freqEnd, startOff, dur, oscType = "sine", vol = 0.06) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = oscType;
        osc.frequency.setValueAtTime(freqStart, now + startOff);
        if (freqEnd && freqEnd !== freqStart) {
          osc.frequency.exponentialRampToValueAtTime(freqEnd, now + startOff + dur);
        }
        gain.gain.setValueAtTime(0.0001, now + startOff);
        gain.gain.linearRampToValueAtTime(vol, now + startOff + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + startOff + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOff);
        osc.stop(now + startOff + dur + 0.02);
      };

      if (type === "ring") {
        tone(660, 660, 0.0, 0.14, "sine", 0.075);
        tone(880, 880, 0.15, 0.14, "sine", 0.075);
        tone(660, 660, 0.30, 0.18, "sine", 0.065);
      } else if (type === "mention") {
        tone(783.99, 783.99, 0.0, 0.11, "sine", 0.07);
        tone(1046.5, 1174.66, 0.09, 0.19, "triangle", 0.065);
      } else if (type === "voice" || type === "voice_join") {
        tone(440, 554.37, 0.0, 0.11, "triangle", 0.065);
        tone(659.25, 880, 0.09, 0.16, "sine", 0.065);
      } else if (type === "voice_leave") {
        tone(587.33, 440, 0.0, 0.11, "triangle", 0.06);
        tone(392, 293.66, 0.09, 0.17, "sine", 0.055);
      } else if (type === "mute") {
        tone(420, 260, 0.0, 0.085, "sine", 0.06);
      } else if (type === "unmute") {
        tone(340, 560, 0.0, 0.09, "sine", 0.06);
      } else if (type === "deafen") {
        tone(380, 280, 0.0, 0.07, "sine", 0.055);
        tone(280, 190, 0.075, 0.09, "sine", 0.055);
      } else if (type === "undeafen") {
        tone(260, 390, 0.0, 0.07, "sine", 0.055);
        tone(420, 620, 0.075, 0.09, "sine", 0.055);
      } else {
        // Subtle crisp Discord-style incoming message pop
        tone(587.33, 783.99, 0.0, 0.12, "sine", 0.05);
      }
      setTimeout(() => ctx.close().catch(() => {}), 650);
    } catch (_) {}
  }

  function applySoundEnabled(enabled, persist = true) {
    const val = Boolean(enabled);
    state.soundEnabled = val;
    state.preferences.sound_enabled = val;
    const dockBtn = $("btn-toggle-sound");
    if (dockBtn) dockBtn.classList.toggle("is-muted", !val);
    const icon = $("sound-icon");
    if (icon) icon.innerHTML = `<use href="${val ? "#icon-speaker" : "#icon-speaker-muted"}"/>`;
    const toggle = $("appearance-ui-sounds");
    if (toggle) toggle.checked = val;
    if (persist) {
      try { localStorage.setItem("localcord_sound_enabled", val ? "1" : "0"); } catch (_) {}
    }
  }

  function showToast(msg, kind = "info", opts = {}) {
    const box = $("toast-container");
    if (!box) return null;
    const tone = ["success", "danger", "warning", "info"].includes(kind) ? kind : "info";
    const countdownSeconds = Number(opts.countdownSeconds) > 0 ? Math.round(Number(opts.countdownSeconds)) : 0;
    const duration = countdownSeconds > 0
      ? countdownSeconds * 1000
      : (Number(opts.duration) > 0 ? Number(opts.duration) : 4000);
    const allowPause = opts.pauseOnHover !== undefined ? Boolean(opts.pauseOnHover) : countdownSeconds === 0;
    const hasAction = Boolean(opts.actionLabel && typeof opts.onAction === "function");

    const defaultTitles = {
      success: "Done",
      danger: "Attention Required",
      warning: "Notice",
      info: "Update",
    };
    const icons = {
      success: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`,
      danger: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>`,
      warning: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
      info: `<svg width="20" height="20"><use href="#icon-home"/></svg>`,
    };

    // Keep at most 3 stacked Android Material You heads-up notifications (preserve active undo alerts when possible)
    while (box.children.length >= 3) {
      const removable = Array.from(box.children).find((c) => !c.classList.contains("has-action")) || box.firstElementChild;
      removable?.remove();
    }

    const appLabel = opts.app || "NetPyS";
    const timeLabel = opts.time || (countdownSeconds > 0 ? `${countdownSeconds}s left` : "now");
    const heading = opts.title || defaultTitles[tone];
    const initialMsg = typeof opts.formatMessage === "function" && countdownSeconds > 0
      ? opts.formatMessage(countdownSeconds)
      : String(msg || "");

    const actionHtml = hasAction
      ? `<button type="button" class="toast-action-btn">
           <span class="toast-action-label">${escapeHtml(opts.actionLabel)}</span>
           ${countdownSeconds > 0 ? `<span class="toast-action-timer">${countdownSeconds}s</span>` : ""}
         </button>`
      : "";

    const countdownBarHtml = countdownSeconds > 0
      ? `<div class="toast-countdown-track" aria-hidden="true"><div class="toast-countdown-bar" style="animation-duration:${duration}ms"></div></div>`
      : "";

    const el = document.createElement("div");
    el.className = `toast-item ${tone}${hasAction ? " has-action" : ""}`;
    el.setAttribute("role", tone === "danger" ? "alert" : "status");
    el.innerHTML = `
      <div class="toast-icon-badge" aria-hidden="true">${icons[tone]}</div>
      <div class="toast-content">
        <div class="toast-app-row">
          <svg class="toast-app-glyph" width="12" height="12" aria-hidden="true"><use href="#icon-home"/></svg>
          <span class="toast-app-name">${escapeHtml(appLabel)}</span>
          <span class="toast-meta-dot" aria-hidden="true">·</span>
          <span class="toast-app-time">${escapeHtml(timeLabel)}</span>
        </div>
        <div class="toast-title">${escapeHtml(heading)}</div>
        <div class="toast-message">${escapeHtml(initialMsg)}</div>
      </div>
      <div class="toast-trailing">
        ${actionHtml}
        <button type="button" class="toast-close-btn" aria-label="Dismiss notification" title="Dismiss">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>
        </button>
      </div>
      ${countdownBarHtml}
    `;

    let dismissed = false;
    let remaining = duration;
    let startedAt = Date.now();
    let timer = null;
    let countdownInterval = null;
    const deadlineAt = Date.now() + duration;

    const dismiss = (swipeDir = null) => {
      if (dismissed) return;
      dismissed = true;
      if (timer) clearTimeout(timer);
      if (countdownInterval) clearInterval(countdownInterval);
      if (swipeDir === "right") {
        el.style.transition = "transform 300ms var(--ease-out), opacity 260ms ease";
        el.style.transform = "translate3d(115%, 0, 0) scale(0.95)";
        el.style.opacity = "0";
      } else if (swipeDir === "left") {
        el.style.transition = "transform 300ms var(--ease-out), opacity 260ms ease";
        el.style.transform = "translate3d(-115%, 0, 0) scale(0.95)";
        el.style.opacity = "0";
      } else {
        el.classList.add("is-leaving");
      }
      setTimeout(() => el.remove(), 340);
    };

    const schedule = (ms) => {
      if (timer) clearTimeout(timer);
      startedAt = Date.now();
      timer = setTimeout(() => dismiss(), Math.max(250, ms));
    };

    if (countdownSeconds > 0) {
      const msgEl = el.querySelector(".toast-message");
      const timerEl = el.querySelector(".toast-action-timer");
      const timeMetaEl = el.querySelector(".toast-app-time");
      countdownInterval = setInterval(() => {
        if (dismissed) return;
        const secsLeft = Math.max(0, Math.ceil((deadlineAt - Date.now()) / 1000));
        if (timerEl) timerEl.textContent = `${secsLeft}s`;
        if (timeMetaEl) timeMetaEl.textContent = secsLeft > 0 ? `${secsLeft}s left` : "deleting…";
        if (msgEl && typeof opts.formatMessage === "function") {
          msgEl.textContent = opts.formatMessage(secsLeft);
        }
        if (secsLeft <= 0 && countdownInterval) {
          clearInterval(countdownInterval);
          countdownInterval = null;
        }
      }, 250);
    }

    // Authentic Android swipe-up or swipe-sideways to dismiss
    let dragStartX = 0;
    let dragStartY = 0;
    let dragging = false;
    let dragDx = 0;
    let dragDy = 0;

    el.addEventListener("pointerdown", (ev) => {
      if (ev.target.closest(".toast-close-btn") || ev.target.closest(".toast-action-btn")) return;
      dragging = true;
      dragStartX = ev.clientX;
      dragStartY = ev.clientY;
      dragDx = 0;
      dragDy = 0;
      if (allowPause) {
        if (timer) clearTimeout(timer);
        remaining = Math.max(600, remaining - (Date.now() - startedAt));
      }
      el.classList.add("is-dragging");
      try { el.setPointerCapture(ev.pointerId); } catch (_) {}
    });

    el.addEventListener("pointermove", (ev) => {
      if (!dragging || dismissed) return;
      dragDx = ev.clientX - dragStartX;
      dragDy = Math.min(14, ev.clientY - dragStartY);
      const dist = Math.max(Math.abs(dragDx) / 140, Math.max(0, -dragDy) / 68);
      el.style.transform = `translate3d(${dragDx}px, ${dragDy}px, 0)`;
      el.style.opacity = String(Math.max(0.25, 1 - dist * 0.72));
    });

    const endDrag = () => {
      if (!dragging || dismissed) return;
      dragging = false;
      el.classList.remove("is-dragging");
      if (dragDy < -34) {
        dismiss("up");
        return;
      }
      if (Math.abs(dragDx) > 84) {
        dismiss(dragDx > 0 ? "right" : "left");
        return;
      }
      el.style.transition = "transform 300ms var(--ease-spring), opacity 240ms ease";
      el.style.transform = "";
      el.style.opacity = "";
      setTimeout(() => { el.style.transition = ""; }, 310);
      if (allowPause) schedule(remaining);
    };

    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);

    const actionBtn = el.querySelector(".toast-action-btn");
    if (actionBtn && hasAction) {
      let actionRunning = false;
      actionBtn.addEventListener("click", async (ev) => {
        ev.stopPropagation();
        if (actionRunning || dismissed) return;
        actionRunning = true;
        actionBtn.disabled = true;
        if (timer) clearTimeout(timer);
        if (countdownInterval) clearInterval(countdownInterval);
        try {
          await opts.onAction();
        } finally {
          dismiss();
        }
      });
    }

    el.querySelector(".toast-close-btn")?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      dismiss();
    });

    if (allowPause) {
      el.addEventListener("mouseenter", () => {
        if (dismissed || dragging) return;
        if (timer) clearTimeout(timer);
        remaining = Math.max(500, remaining - (Date.now() - startedAt));
        el.classList.add("is-paused");
      });
      el.addEventListener("mouseleave", () => {
        if (dismissed || dragging) return;
        el.classList.remove("is-paused");
        schedule(remaining);
      });
    }

    box.appendChild(el);
    schedule(remaining);
    return { dismiss };
  }

  function copyText(text, toastMsg = "Copied to clipboard") {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(toastMsg, "success")).catch(() => fallbackCopy(text, toastMsg));
    } else {
      fallbackCopy(text, toastMsg);
    }
  }

  function fallbackCopy(text, toastMsg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(toastMsg, "success");
    } catch (_) {
      showToast("Copy unavailable in this browser", "danger");
    }
    ta.remove();
  }

  // =========================================================================
  // XSS-SAFE MARKDOWN PARSER
  // =========================================================================
  function renderMarkdown(raw) {
    if (!raw) return "";
    const codeBlocks = [];
    let text = String(raw).replace(/```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g, (_, lang, code) => {
      const idx = codeBlocks.length;
      const safeLang = escapeHtml(lang || "code");
      const safeCode = escapeHtml(code.replace(/\n$/, ""));
      codeBlocks.push(
        `<div class="code-block-wrap"><div class="code-block-head"><span>${safeLang}</span>` +
        `<button class="code-copy-btn" type="button" data-copy-code="${idx}"><svg width="13" height="13"><use href="#icon-copy"/></svg><span>Copy</span></button></div>` +
        `<pre><code>${safeCode}</code></pre></div>`
      );
      return `@@CODEBLOCK_${idx}@@`;
    });

    text = escapeHtml(text);

    const inlineCodes = [];
    text = text.replace(/`([^`\n]+)`/g, (_, code) => {
      const idx = inlineCodes.length;
      inlineCodes.push(`<code class="inline-code">${code}</code>`);
      return `@@INLINECODE_${idx}@@`;
    });

    text = text.replace(/\|\|([^|]+)\|\|/g, `<span class="spoiler" data-spoiler="1">$1</span>`);
    text = text.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    text = text.replace(/~~([^~\n]+)~~/g, "<del>$1</del>");
    text = text.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s.,!?:;)]|$)/g, "$1<em>$2</em>");
    text = text.replace(/(^|[\s(])_([^_\n]+)_(?=[\s.,!?:;)]|$)/g, "$1<em>$2</em>");
    text = text.replace(/@([a-zA-Z0-9._-]{2,24})/g, `<span class="mention-token" data-mention="$1">@$1</span>`);

    // Render Custom Server Emojis (:shortcode:) — Jumbo if message is only 1-3 custom emojis
    const customEmojiLookup = (code) => {
      const lc = code.toLowerCase();
      return (
        state.customEmojis.find((e) => Number(e.server_id) === Number(state.activeServerId) && e.name.toLowerCase() === lc) ||
        state.customEmojis.find((e) => e.name.toLowerCase() === lc) ||
        null
      );
    };
    const trimmedRaw = String(raw).trim();
    const isEmojiOnly = /^(?::[a-zA-Z0-9_]{2,32}:\s*){1,3}$/.test(trimmedRaw);
    text = text.replace(/:([a-zA-Z0-9_]{2,32}):/g, (full, code) => {
      const found = customEmojiLookup(code);
      if (!found || !isSafeMediaUrl(found.url)) return full;
      const cls = isEmojiOnly ? "custom-emoji-jumbo" : "custom-emoji-inline";
      return `<img class="${cls}" src="${escapeAttr(found.url)}" alt=":${escapeAttr(found.name)}:" title=":${escapeAttr(found.name)}:" />`;
    });

    const lines = text.split("\n");
    const htmlLines = lines.map((line) => {
      if (line.startsWith("&gt; ")) {
        return `<div class="msg-blockquote">${line.slice(5)}</div>`;
      }
      return line;
    });
    text = htmlLines.join("<br>");

    inlineCodes.forEach((html, i) => {
      text = text.replace(`@@INLINECODE_${i}@@`, html);
    });
    codeBlocks.forEach((html, i) => {
      text = text.replace(`@@CODEBLOCK_${i}@@`, html);
    });
    return text;
  }

  // =========================================================================
  // MATERIAL YOU DYNAMIC COLOR, DENSITY, FONT SIZE & GIF ANIMATION ENGINE
  // =========================================================================
  function clampNum(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function normalizeHexColor(hex, fallback = DEFAULT_M3_SEED) {
    const raw = String(hex || "").trim();
    if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw.toUpperCase();
    if (/^[0-9a-fA-F]{6}$/.test(raw)) return `#${raw.toUpperCase()}`;
    return fallback;
  }

  function hexToRgb(hex) {
    const clean = normalizeHexColor(hex).slice(1);
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }

  function hexToHsl(hex) {
    let { r, g, b } = hexToRgb(hex);
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }
    return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
  }

  function hslToHex(h, s, l) {
    const hh = ((Number(h) % 360) + 360) % 360;
    const ss = clampNum(Number(s), 0, 100) / 100;
    const ll = clampNum(Number(l), 0, 100) / 100;
    const c = (1 - Math.abs(2 * ll - 1)) * ss;
    const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
    const m = ll - c / 2;
    let r = 0, g = 0, b = 0;
    if (hh < 60) { r = c; g = x; }
    else if (hh < 120) { r = x; g = c; }
    else if (hh < 180) { g = c; b = x; }
    else if (hh < 240) { g = x; b = c; }
    else if (hh < 300) { r = x; b = c; }
    else { r = c; b = x; }
    const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, "0");
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
  }

  function hslStr(h, s, l) {
    const hh = ((Math.round(h) % 360) + 360) % 360;
    return `hsl(${hh}, ${clampNum(Math.round(s), 0, 100)}%, ${clampNum(Number(l.toFixed(1)), 0, 100)}%)`;
  }

  function hslaStr(h, s, l, a) {
    const hh = ((Math.round(h) % 360) + 360) % 360;
    return `hsla(${hh}, ${clampNum(Math.round(s), 0, 100)}%, ${clampNum(Number(l.toFixed(1)), 0, 100)}%, ${a})`;
  }

  const M3_DYNAMIC_VARS = [
    "--bg-rail", "--bg-sidebar", "--bg-dock", "--bg-stage", "--bg-members",
    "--bg-input", "--bg-elevated", "--bg-card", "--bg-code",
    "--bg-hover", "--bg-hover-strong", "--bg-active", "--bg-msg-hover",
    "--border-subtle", "--border-hairline", "--border-strong",
    "--text-primary", "--text-normal", "--text-secondary", "--text-muted", "--text-faint",
    "--accent", "--accent-hover", "--accent-soft",
    "--md-primary", "--md-on-primary", "--md-primary-container", "--md-on-primary-container",
    "--md-secondary-container", "--md-on-secondary-container", "--md-tertiary",
    "--md-surface-tint", "--md-outline", "--md-notif-bg", "--md-notif-border",
  ];

  const GRADIENT_THEME_SEEDS = {
    midnight_blurple: "#7289DA",
    crimson: "#E11D48",
    mint: "#10B981",
    sunset: "#F97316",
  };

  let lastNonAmoledTheme = "dark";

  function applyMaterialYouPalette(
    seedHex = state.preferences.seed_color,
    themeMode = state.preferences.theme,
    tintLevel = state.preferences.tint_level,
    persist = true,
    colorStyle = state.preferences.color_style
  ) {
    const seed = normalizeHexColor(seedHex, DEFAULT_M3_SEED);
    const validTints = ["subtle", "balanced", "expressive"];
    const tint = validTints.includes(tintLevel) ? tintLevel : "balanced";
    const validStyles = ["tonal", "vibrant", "expressive", "monochrome"];
    const style = validStyles.includes(colorStyle) ? colorStyle : "tonal";
    state.preferences.seed_color = seed;
    state.preferences.tint_level = tint;
    state.preferences.color_style = style;

    if (persist) {
      try {
        localStorage.setItem("netpys_seed_color", seed);
        localStorage.setItem("netpys_tint_level", tint);
        localStorage.setItem("netpys_color_style", style);
      } catch (_) {}
    }

    const root = document.documentElement;
    const isGradientTheme = Boolean(GRADIENT_THEME_SEEDS[themeMode]);
    const effectiveSeed = isGradientTheme ? GRADIENT_THEME_SEEDS[themeMode] : seed;
    const { h, s } = hexToHsl(effectiveSeed);
    const isMono = style === "monochrome" || (s < 10 && style === "tonal");
    const baseChroma = isMono
      ? 0
      : style === "vibrant"
      ? clampNum(Math.max(s, 68) + 14, 68, 96)
      : style === "expressive"
      ? clampNum(Math.max(s, 58) + 10, 58, 92)
      : clampNum(s, 36, 82);
    const containerHue = style === "expressive" ? (h + 28) % 360 : h;
    const tertiaryHue = style === "expressive" ? (h + 56) % 360 : (h + 36) % 360;
    const tintScale = tint === "subtle" ? 0.55 : (tint === "expressive" ? 1.55 : 1.0);
    const surfS = isMono ? 0 : clampNum(Math.round(baseChroma * (style === "expressive" ? 0.28 : 0.22) * tintScale), 6, 36);

    if (isGradientTheme) {
      M3_DYNAMIC_VARS.forEach((v) => root.style.removeProperty(v));
      const pLight = clampNum(74, 68, 80);
      root.style.setProperty("--md-primary", hslStr(h, clampNum(baseChroma, 52, 88), pLight));
      root.style.setProperty("--md-on-primary", hslStr(h, 48, 12));
      root.style.setProperty("--md-primary-container", hslStr(containerHue, clampNum(baseChroma * 0.72, 28, 66), 26));
      root.style.setProperty("--md-on-primary-container", hslStr(containerHue, clampNum(baseChroma * 0.6, 22, 76), 92));
      root.style.setProperty("--md-secondary-container", hslaStr(h, clampNum(baseChroma * 0.65, 22, 55), 55, 0.22));
      root.style.setProperty("--md-on-secondary-container", hslStr(h, 30, 94));
      root.style.setProperty("--md-tertiary", hslStr(tertiaryHue, clampNum(baseChroma * 0.75, 36, 78), 76));
      root.style.setProperty("--md-surface-tint", hslaStr(h, baseChroma, 70, 0.08));
      root.style.setProperty("--md-outline", hslaStr(h, 28, 72, 0.26));
      root.style.setProperty("--md-notif-bg", hslStr(h, clampNum(surfS + 10, 18, 36), 14));
      root.style.setProperty("--md-notif-border", hslaStr(h, 42, 74, 0.22));
    } else if (themeMode === "light") {
      const lightSurfS = isMono ? 0 : clampNum(Math.round(baseChroma * 0.34 * tintScale), 8, 44);
      const primary = isMono ? "#141417" : hslStr(h, clampNum(baseChroma, 38, 84), 38);
      const primaryHover = isMono ? "#2B2B31" : hslStr(h, clampNum(baseChroma + 4, 42, 88), 32);
      const primaryContainer = isMono ? "#E4E4E8" : hslStr(containerHue, clampNum(baseChroma * 0.85, 26, 80), 87);
      const onPrimaryContainer = isMono ? "#111114" : hslStr(containerHue, clampNum(baseChroma * 0.7, 24, 68), 14);
      const secondaryContainer = isMono ? "#EAEAEF" : hslStr(h, clampNum(baseChroma * 0.45, 16, 48), 88);
      const onSecondaryContainer = isMono ? "#141417" : hslStr(h, clampNum(baseChroma * 0.42, 16, 46), 15);

      root.style.setProperty("--bg-rail", hslStr(h, lightSurfS, 91.5));
      root.style.setProperty("--bg-dock", hslStr(h, lightSurfS, 93));
      root.style.setProperty("--bg-sidebar", hslStr(h, lightSurfS, 94.6));
      root.style.setProperty("--bg-members", hslStr(h, lightSurfS, 94.6));
      root.style.setProperty("--bg-stage", hslStr(h, Math.round(lightSurfS * 0.72), 98.4));
      root.style.setProperty("--bg-input", hslStr(h, lightSurfS, 92.6));
      root.style.setProperty("--bg-card", hslStr(h, lightSurfS, 94));
      root.style.setProperty("--bg-elevated", hslStr(h, Math.round(lightSurfS * 0.65), 99));
      root.style.setProperty("--bg-code", hslStr(h, lightSurfS, 93.2));
      root.style.setProperty("--bg-hover", hslaStr(h, isMono ? 0 : 30, 18, 0.06));
      root.style.setProperty("--bg-hover-strong", hslaStr(h, isMono ? 0 : 30, 18, 0.1));
      root.style.setProperty("--bg-active", secondaryContainer);
      root.style.setProperty("--bg-msg-hover", hslaStr(h, isMono ? 0 : 30, 20, 0.035));

      root.style.setProperty("--border-subtle", hslaStr(h, isMono ? 0 : 24, 24, 0.1));
      root.style.setProperty("--border-hairline", hslaStr(h, isMono ? 0 : 24, 24, 0.12));
      root.style.setProperty("--border-strong", hslaStr(h, isMono ? 0 : 24, 24, 0.2));

      root.style.setProperty("--text-primary", hslStr(h, Math.min(20, surfS), 11));
      root.style.setProperty("--text-normal", hslStr(h, Math.min(18, surfS), 20));
      root.style.setProperty("--text-secondary", hslStr(h, Math.min(16, surfS), 33));
      root.style.setProperty("--text-muted", hslStr(h, Math.min(14, surfS), 43));
      root.style.setProperty("--text-faint", hslStr(h, Math.min(12, surfS), 54));

      root.style.setProperty("--accent", primary);
      root.style.setProperty("--accent-hover", primaryHover);
      root.style.setProperty("--accent-soft", hslaStr(h, baseChroma, 44, 0.15));
      root.style.setProperty("--md-primary", primary);
      root.style.setProperty("--md-on-primary", "#FFFFFF");
      root.style.setProperty("--md-primary-container", primaryContainer);
      root.style.setProperty("--md-on-primary-container", onPrimaryContainer);
      root.style.setProperty("--md-secondary-container", secondaryContainer);
      root.style.setProperty("--md-on-secondary-container", onSecondaryContainer);
      root.style.setProperty("--md-tertiary", isMono ? "#52525B" : hslStr(tertiaryHue, clampNum(baseChroma * 0.75, 34, 76), 40));
      root.style.setProperty("--md-surface-tint", hslaStr(h, baseChroma, 44, 0.08));
      root.style.setProperty("--md-outline", hslaStr(h, isMono ? 0 : 20, 34, 0.34));
      root.style.setProperty("--md-notif-bg", hslStr(h, clampNum(Math.round(lightSurfS * 0.85), 0, 36), 96.8));
      root.style.setProperty("--md-notif-border", hslaStr(h, isMono ? 0 : 28, 30, 0.14));
    } else if (themeMode === "amoled") {
      // TRUE AMOLED PITCH BLACK (#000000 OLED canvas + crisp universal Material You accents)
      const amoledSurfS = isMono ? 0 : clampNum(Math.round(surfS * 0.72), 4, 24);
      const primary = isMono ? "#FFFFFF" : hslStr(h, clampNum(baseChroma + 4, 48, 92), 75);
      const primaryHover = isMono ? "#E4E4E7" : hslStr(h, clampNum(baseChroma + 8, 52, 96), 81);
      const primaryContainer = isMono ? "#1E1E22" : hslStr(containerHue, clampNum(baseChroma * 0.72, 26, 64), 21);
      const onPrimaryContainer = isMono ? "#FAFAFA" : hslStr(containerHue, clampNum(baseChroma * 0.65, 22, 78), 93);
      const secondaryContainer = isMono ? "#18181B" : hslStr(h, clampNum(baseChroma * 0.48, 16, 44), 14);
      const onSecondaryContainer = isMono ? "#F4F4F5" : hslStr(h, clampNum(baseChroma * 0.38, 14, 46), 92);

      root.style.setProperty("--bg-rail", "#000000");
      root.style.setProperty("--bg-dock", "#000000");
      root.style.setProperty("--bg-sidebar", "#000000");
      root.style.setProperty("--bg-members", "#000000");
      root.style.setProperty("--bg-stage", "#000000");
      root.style.setProperty("--bg-code", "#050507");
      root.style.setProperty("--bg-card", isMono ? "#0C0C0E" : hslStr(h, amoledSurfS, 5.2));
      root.style.setProperty("--bg-input", isMono ? "#111114" : hslStr(h, clampNum(amoledSurfS + 3, 4, 28), 7.2));
      root.style.setProperty("--bg-elevated", "#050507");
      root.style.setProperty("--bg-hover", hslaStr(h, isMono ? 0 : 28, 86, 0.08));
      root.style.setProperty("--bg-hover-strong", hslaStr(h, isMono ? 0 : 28, 86, 0.14));
      root.style.setProperty("--bg-active", secondaryContainer);
      root.style.setProperty("--bg-msg-hover", hslaStr(h, isMono ? 0 : 26, 84, 0.04));

      root.style.setProperty("--border-subtle", hslaStr(h, isMono ? 0 : 24, 72, 0.14));
      root.style.setProperty("--border-hairline", hslaStr(h, isMono ? 0 : 22, 68, 0.15));
      root.style.setProperty("--border-strong", hslaStr(h, isMono ? 0 : 26, 76, 0.25));

      root.style.setProperty("--text-primary", isMono ? "#FFFFFF" : hslStr(h, Math.min(16, amoledSurfS), 96));
      root.style.setProperty("--text-normal", isMono ? "#E4E4E7" : hslStr(h, Math.min(14, amoledSurfS), 89));
      root.style.setProperty("--text-secondary", isMono ? "#A1A1AA" : hslStr(h, Math.min(12, amoledSurfS), 74));
      root.style.setProperty("--text-muted", isMono ? "#71717A" : hslStr(h, Math.min(10, amoledSurfS), 57));
      root.style.setProperty("--text-faint", isMono ? "#52525B" : hslStr(h, Math.min(8, amoledSurfS), 44));

      root.style.setProperty("--accent", primary);
      root.style.setProperty("--accent-hover", primaryHover);
      root.style.setProperty("--accent-soft", hslaStr(h, baseChroma, 70, 0.22));
      root.style.setProperty("--md-primary", primary);
      root.style.setProperty("--md-on-primary", isMono ? "#000000" : hslStr(h, clampNum(baseChroma * 0.55, 24, 58), 10));
      root.style.setProperty("--md-primary-container", primaryContainer);
      root.style.setProperty("--md-on-primary-container", onPrimaryContainer);
      root.style.setProperty("--md-secondary-container", secondaryContainer);
      root.style.setProperty("--md-on-secondary-container", onSecondaryContainer);
      root.style.setProperty("--md-tertiary", isMono ? "#D4D4D8" : hslStr(tertiaryHue, clampNum(baseChroma * 0.78, 36, 80), 76));
      root.style.setProperty("--md-surface-tint", hslaStr(h, baseChroma, 72, 0.09));
      root.style.setProperty("--md-outline", hslaStr(h, isMono ? 0 : 22, 68, 0.36));
      root.style.setProperty("--md-notif-bg", isMono ? "#09090B" : hslStr(h, clampNum(amoledSurfS + 6, 6, 26), 6.2));
      root.style.setProperty("--md-notif-border", isMono ? "rgba(255, 255, 255, 0.18)" : hslaStr(h, clampNum(baseChroma * 0.5, 18, 56), 72, 0.28));
    } else {
      // Material You Dark (default): rich tonal surface ladder tinted by seed hue
      const primary = isMono ? "#F4F4F5" : hslStr(h, clampNum(baseChroma, 42, 88), 75);
      const primaryHover = isMono ? "#FFFFFF" : hslStr(h, clampNum(baseChroma + 4, 46, 92), 81);
      const primaryContainer = isMono ? "#2A2A30" : hslStr(containerHue, clampNum(baseChroma * 0.64, 22, 60), 27);
      const onPrimaryContainer = isMono ? "#FAFAFA" : hslStr(containerHue, clampNum(baseChroma * 0.58, 22, 74), 92);
      const secondaryContainer = isMono ? "#25252B" : hslStr(h, clampNum(baseChroma * 0.42, 14, 42), 23);
      const onSecondaryContainer = isMono ? "#F4F4F5" : hslStr(h, clampNum(baseChroma * 0.34, 14, 44), 91);

      root.style.setProperty("--bg-rail", hslStr(h, surfS, 8.2));
      root.style.setProperty("--bg-dock", hslStr(h, surfS, 10.2));
      root.style.setProperty("--bg-sidebar", hslStr(h, surfS, 11.4));
      root.style.setProperty("--bg-members", hslStr(h, surfS, 11.4));
      root.style.setProperty("--bg-stage", hslStr(h, surfS, 13.4));
      root.style.setProperty("--bg-input", hslStr(h, clampNum(surfS + 3, 0, 36), 17.5));
      root.style.setProperty("--bg-card", hslStr(h, clampNum(surfS + 2, 0, 34), 16.2));
      root.style.setProperty("--bg-elevated", hslStr(h, clampNum(surfS + 2, 0, 34), 15.2));
      root.style.setProperty("--bg-code", hslStr(h, surfS, 9.4));
      root.style.setProperty("--bg-hover", hslaStr(h, isMono ? 0 : 28, 86, 0.065));
      root.style.setProperty("--bg-hover-strong", hslaStr(h, isMono ? 0 : 28, 86, 0.11));
      root.style.setProperty("--bg-active", secondaryContainer);
      root.style.setProperty("--bg-msg-hover", hslaStr(h, isMono ? 0 : 26, 86, 0.032));

      root.style.setProperty("--border-subtle", hslaStr(h, isMono ? 0 : 26, 82, 0.08));
      root.style.setProperty("--border-hairline", hslaStr(h, isMono ? 0 : 26, 80, 0.095));
      root.style.setProperty("--border-strong", hslaStr(h, isMono ? 0 : 26, 82, 0.18));

      root.style.setProperty("--text-primary", hslStr(h, Math.min(20, surfS), 94));
      root.style.setProperty("--text-normal", hslStr(h, Math.min(18, surfS), 87));
      root.style.setProperty("--text-secondary", hslStr(h, Math.min(16, surfS), 74));
      root.style.setProperty("--text-muted", hslStr(h, Math.min(14, surfS), 60));
      root.style.setProperty("--text-faint", hslStr(h, Math.min(12, surfS), 47));

      root.style.setProperty("--accent", primary);
      root.style.setProperty("--accent-hover", primaryHover);
      root.style.setProperty("--accent-soft", hslaStr(h, baseChroma, 72, 0.18));
      root.style.setProperty("--md-primary", primary);
      root.style.setProperty("--md-on-primary", isMono ? "#09090B" : hslStr(h, clampNum(baseChroma * 0.55, 22, 56), 13));
      root.style.setProperty("--md-primary-container", primaryContainer);
      root.style.setProperty("--md-on-primary-container", onPrimaryContainer);
      root.style.setProperty("--md-secondary-container", secondaryContainer);
      root.style.setProperty("--md-on-secondary-container", onSecondaryContainer);
      root.style.setProperty("--md-tertiary", isMono ? "#D4D4D8" : hslStr(tertiaryHue, clampNum(baseChroma * 0.72, 34, 76), 77));
      root.style.setProperty("--md-surface-tint", hslaStr(h, baseChroma, 74, 0.08));
      root.style.setProperty("--md-outline", hslaStr(h, isMono ? 0 : 22, 74, 0.28));
      root.style.setProperty("--md-notif-bg", hslStr(h, clampNum(surfS + 6, 0, 34), 17.5));
      root.style.setProperty("--md-notif-border", hslaStr(h, isMono ? 0 : 32, 76, 0.2));
    }

    updateMaterialYouUi(effectiveSeed, themeMode, tint, style);
  }

  function updateMaterialYouUi(seed, themeMode, tint, style = state.preferences.color_style || "tonal") {
    const modeNames = {
      dark: "Material Dark",
      light: "Material Light",
      amoled: "AMOLED Black",
      midnight_blurple: "Midnight Indigo",
      crimson: "Crimson Velvet",
      mint: "Emerald Sage",
      sunset: "Terracotta Dusk",
    };
    const tintDescs = {
      subtle: "Subtle neutral surfaces",
      balanced: "Balanced Material You wash",
      expressive: "Expressive chromatic surfaces",
    };
    const styleDescs = {
      tonal: "Balanced Material You dynamic palette",
      vibrant: "Rich high-chroma jewel tones across tiles",
      expressive: "Bold complementary hue shifts for containers",
      monochrome: "Pure achromatic monochrome contrast",
    };

    const { h } = hexToHsl(seed);
    const hexInput = $("m3-custom-seed-input");
    const hexTextInput = $("m3-custom-hex-text");
    const hueSlider = $("m3-hue-slider");
    const hueReadout = $("m3-hue-readout");
    const caption = $("m3-preview-caption");
    const tintDesc = $("m3-tint-desc");
    const styleDesc = $("m3-style-desc");
    const amoledToggle = $("appearance-amoled-toggle");

    if (hexInput && hexInput.value.toUpperCase() !== seed) hexInput.value = seed.toLowerCase();
    if (hexTextInput && document.activeElement !== hexTextInput) hexTextInput.value = seed;
    if (hueSlider) hueSlider.value = String(h);
    if (hueReadout) hueReadout.textContent = `${h}° · ${seed}`;
    if (caption) caption.textContent = `${modeNames[themeMode] || "Material Dark"} · ${seed}`;
    if (tintDesc) tintDesc.textContent = tintDescs[tint] || tintDescs.balanced;
    if (styleDesc) styleDesc.textContent = styleDescs[style] || styleDescs.tonal;
    if (amoledToggle) amoledToggle.checked = themeMode === "amoled";

    // Sync Quick Universal Color Sheet controls
    const utsSubtitle = $("uts-subtitle");
    const utsHexLabel = $("uts-hex-label");
    const utsHue = $("uts-hue-slider");
    const utsColorInput = $("uts-color-input");
    const utsTileAmoled = $("uts-tile-amoled");
    const utsAmoledState = $("uts-amoled-state");
    const utsTileLight = $("uts-tile-light");
    const utsModeState = $("uts-mode-state");

    if (utsSubtitle) utsSubtitle.textContent = `${modeNames[themeMode] || "Material Dark"} · ${seed}`;
    if (utsHexLabel) utsHexLabel.textContent = seed;
    if (utsHue) utsHue.value = String(h);
    if (utsColorInput && utsColorInput.value.toUpperCase() !== seed) utsColorInput.value = seed.toLowerCase();
    if (utsTileAmoled) {
      const isAmoled = themeMode === "amoled";
      utsTileAmoled.classList.toggle("active", isAmoled);
      utsTileAmoled.setAttribute("aria-pressed", isAmoled ? "true" : "false");
      if (utsAmoledState) utsAmoledState.textContent = isAmoled ? "On · #000000 OLED" : "Off · Tap for OLED";
    }
    if (utsTileLight) {
      const isLight = themeMode === "light";
      utsTileLight.classList.toggle("active", isLight);
      utsTileLight.setAttribute("aria-pressed", isLight ? "true" : "false");
      if (utsModeState) utsModeState.textContent = modeNames[themeMode] || "Material Dark";
    }

    document.querySelectorAll(".m3-mode-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.themeChoice === themeMode);
    });
    document.querySelectorAll(".m3-tint-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tintLevel === tint);
    });
    document.querySelectorAll(".m3-style-btn, .uts-style-pill").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.colorStyle === style);
    });
    document.querySelectorAll(".m3-seed-btn, .uts-swatch-btn").forEach((btn) => {
      btn.classList.toggle("selected", normalizeHexColor(btn.dataset.seedHex) === seed);
    });
  }

  function selectUniversalSeedColor(chosenHex, labelName = "", notify = true) {
    const cleanHex = normalizeHexColor(chosenHex, DEFAULT_M3_SEED);
    const isMonoPreset = cleanHex === "#94A3B8" && labelName === "Monochrome";
    const nextStyle = isMonoPreset
      ? "monochrome"
      : (state.preferences.color_style === "monochrome" ? "tonal" : state.preferences.color_style);
    state.preferences.color_style = nextStyle;
    const nextMode = GRADIENT_THEME_SEEDS[state.preferences.theme] ? "dark" : state.preferences.theme;
    if (nextMode !== state.preferences.theme) {
      applyTheme(nextMode, true, cleanHex);
    } else {
      applyMaterialYouPalette(cleanHex, state.preferences.theme, state.preferences.tint_level, true, nextStyle);
    }
    syncPreferencesToServer();
    if (notify) {
      showToast(
        `Universal color set to ${labelName || cleanHex}`,
        "success",
        { title: "Material You" }
      );
    }
  }

  function openUniversalThemeSheet() {
    const sheet = $("universal-theme-sheet");
    if (!sheet) return;
    openFloatingSurface(sheet);
    sheet.classList.add("is-open");
  }

  function closeUniversalThemeSheet() {
    const sheet = $("universal-theme-sheet");
    if (!sheet || sheet.classList.contains("hidden") || sheet.classList.contains("is-closing")) return;
    sheet.classList.remove("is-open");
    closeFloatingSurface(sheet, 210);
  }

  function toggleUniversalThemeSheet() {
    const sheet = $("universal-theme-sheet");
    if (!sheet) return;
    if (sheet.classList.contains("hidden") || sheet.classList.contains("is-closing")) openUniversalThemeSheet();
    else closeUniversalThemeSheet();
  }

  function initMaterialYouPicker() {
    const buildWheelVars = (hex) => {
      const { h, s } = hexToHsl(hex);
      const isMono = hex.toUpperCase() === "#94A3B8";
      const c = isMono ? 0 : clampNum(s, 30, 86);
      const q1 = isMono ? "#F4F4F5" : hslStr(h, c, 72);
      const q2 = isMono ? "#3F3F46" : hslStr(h, clampNum(c * 0.72, 18, 64), 34);
      const q4 = isMono ? "#A1A1AA" : hslStr(h + 36, clampNum(c * 0.72, 24, 72), 68);
      return `--q1:${q1};--q2:${q2};--q4:${q4};`;
    };

    const grid = $("m3-seed-grid");
    if (grid) {
      grid.innerHTML = MATERIAL_YOU_PRESETS.map((p) => `
        <button type="button" class="m3-seed-btn" data-seed-hex="${p.hex}" data-seed-name="${escapeAttr(p.name)}" title="${escapeAttr(p.name)} (${p.hex})">
          <span class="m3-seed-wheel" style="${buildWheelVars(p.hex)}">
            <span class="m3-seed-check"><svg width="13" height="13"><use href="#icon-check"/></svg></span>
          </span>
          <span class="m3-seed-name">${escapeHtml(p.name)}</span>
        </button>
      `).join("");

      grid.querySelectorAll(".m3-seed-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectUniversalSeedColor(btn.dataset.seedHex, btn.dataset.seedName || "", true);
        });
      });
    }

    const quickGrid = $("uts-swatch-grid");
    if (quickGrid) {
      quickGrid.innerHTML = MATERIAL_YOU_PRESETS.map((p) => `
        <button type="button" class="uts-swatch-btn" data-seed-hex="${p.hex}" data-seed-name="${escapeAttr(p.name)}" title="${escapeAttr(p.name)} (${p.hex})" aria-label="${escapeAttr(p.name)}">
          <span class="m3-seed-wheel uts-mini-wheel" style="${buildWheelVars(p.hex)}">
            <span class="m3-seed-check"><svg width="11" height="11"><use href="#icon-check"/></svg></span>
          </span>
        </button>
      `).join("");

      quickGrid.querySelectorAll(".uts-swatch-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectUniversalSeedColor(btn.dataset.seedHex, btn.dataset.seedName || "", false);
        });
      });
    }
  }

  function applyTheme(theme, persist = true, overrideSeed = null) {
    const aliasMap = { midnight: "midnight_blurple", obsidian: "mint" };
    const normalized = aliasMap[theme] || theme;
    const valid = ["dark", "amoled", "light", "midnight_blurple", "crimson", "mint", "sunset"];
    const chosen = valid.includes(normalized) ? normalized : "dark";
    if (chosen !== "amoled") lastNonAmoledTheme = chosen;
    state.preferences.theme = chosen;
    document.documentElement.setAttribute("data-theme", chosen);
    if (persist) {
      try {
        localStorage.setItem("netpys_theme", chosen);
        localStorage.setItem("localcord_theme", chosen);
      } catch (_) {}
    }
    document.querySelectorAll(".theme-card").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.themeChoice === chosen);
    });
    applyMaterialYouPalette(
      overrideSeed || state.preferences.seed_color,
      chosen,
      state.preferences.tint_level,
      persist,
      state.preferences.color_style
    );
  }

  function applyDensity(density, persist = true) {
    const chosen = density === "compact" ? "compact" : "cozy";
    state.preferences.density = chosen;
    document.documentElement.setAttribute("data-density", chosen);
    if (persist) {
      try { localStorage.setItem("localcord_density", chosen); } catch (_) {}
    }
    document.querySelectorAll("[data-density-choice]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.densityChoice === chosen);
    });
  }

  function applyFontSize(px, persist = true) {
    const clamped = Math.min(20, Math.max(12, Number(px) || 15));
    state.preferences.font_size = clamped;
    document.documentElement.style.setProperty("--chat-font-size", `${clamped}px`);
    if (persist) {
      try { localStorage.setItem("localcord_font_size", String(clamped)); } catch (_) {}
    }
    const slider = $("appearance-font-slider");
    const valEl = $("appearance-font-value");
    if (slider) slider.value = String(clamped);
    if (valEl) valEl.textContent = `${clamped}px`;
  }

  function applyAnimateGifs(enabled, persist = true) {
    const val = Boolean(enabled);
    state.preferences.animate_gifs = val;
    document.documentElement.setAttribute("data-animate-gifs", val ? "true" : "false");
    if (persist) {
      try { localStorage.setItem("localcord_animate_gifs", val ? "1" : "0"); } catch (_) {}
    }
    const toggle = $("appearance-animate-gifs");
    if (toggle) toggle.checked = val;
  }

  function applyAllPreferences(prefs = {}, persist = true) {
    const storedSeed = prefs.seed_color || localStorage.getItem("netpys_seed_color") || DEFAULT_M3_SEED;
    const storedTint = prefs.tint_level || localStorage.getItem("netpys_tint_level") || "balanced";
    const storedStyle = prefs.color_style || localStorage.getItem("netpys_color_style") || "tonal";
    state.preferences.seed_color = normalizeHexColor(storedSeed, DEFAULT_M3_SEED);
    state.preferences.tint_level = ["subtle", "balanced", "expressive"].includes(storedTint) ? storedTint : "balanced";
    state.preferences.color_style = ["tonal", "vibrant", "expressive", "monochrome"].includes(storedStyle) ? storedStyle : "tonal";
    applyTheme(prefs.theme || localStorage.getItem("netpys_theme") || localStorage.getItem("localcord_theme") || "dark", persist, state.preferences.seed_color);
    applyDensity(prefs.density || localStorage.getItem("localcord_density") || "cozy", persist);
    applyFontSize(prefs.font_size || localStorage.getItem("localcord_font_size") || 15, persist);
    const storedGif = localStorage.getItem("localcord_animate_gifs");
    const gifVal = prefs.animate_gifs !== undefined ? Boolean(prefs.animate_gifs) : (storedGif === null ? true : storedGif === "1");
    applyAnimateGifs(gifVal, persist);
    const storedSound = localStorage.getItem("localcord_sound_enabled");
    const soundVal = prefs.sound_enabled !== undefined ? Boolean(prefs.sound_enabled) : (storedSound === null ? true : storedSound === "1");
    applySoundEnabled(soundVal, persist);
  }

  function syncPreferencesToServer() {
    if (state.demoMode || !state.user) return;
    api("/api/profile", { method: "POST", body: { preferences: { ...state.preferences } } }).catch(() => {});
  }

  // =========================================================================
  // API WRAPPER (LIVE LAN SERVER)
  // =========================================================================
  async function api(path, options = {}) {
    const opts = {
      method: options.method || "GET",
      credentials: "same-origin",
      headers: { ...(options.headers || {}) },
    };
    if (options.body !== undefined) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(options.body);
    }
    const res = await fetch(path, opts);
    let data = {};
    try {
      data = await res.json();
    } catch (_) {
      data = { error: `HTTP ${res.status}` };
    }
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      err.code = data.code || null;
      err.data = data;
      throw err;
    }
    return data;
  }

  // =========================================================================
  // NETWORKLESS DEMO MODE DATASET (100% OFFLINE LOCALCORD PREVIEW)
  // =========================================================================
  function makeSvgDataImage(title, subtitle, c1, c2) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs>
      <rect width="800" height="450" fill="url(#g)"/>
      <circle cx="670" cy="110" r="140" fill="rgba(255,255,255,0.08)"/>
      <circle cx="130" cy="360" r="180" fill="rgba(0,0,0,0.16)"/>
      <rect x="48" y="48" width="704" height="354" rx="22" fill="rgba(17,18,20,0.48)" stroke="rgba(255,255,255,0.16)" stroke-width="2"/>
      <text x="90" y="195" fill="#ffffff" font-family="-apple-system,system-ui,sans-serif" font-size="38" font-weight="700">${title}</text>
      <text x="90" y="245" fill="#dbdee1" font-family="-apple-system,system-ui,sans-serif" font-size="20">${subtitle}</text>
      <rect x="90" y="290" width="230" height="40" rx="10" fill="rgba(88,101,242,0.88)"/>
      <text x="115" y="316" fill="#ffffff" font-family="-apple-system,system-ui,sans-serif" font-size="16" font-weight="600">Scoped Channel Asset</text>
    </svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function makeTextDataUrl(text) {
    return "data:text/plain;charset=utf-8," + encodeURIComponent(text);
  }

  function seedDemoData(customUser = null) {
    const now = Math.floor(Date.now() / 1000);
    const me = customUser || {
      id: 1,
      display_name: "Alex Rivera",
      username: "alex_rivera",
      discriminator: "4092",
      avatar_color: "#5865F2",
      avatar_url: "",
      banner_color: "#4752C4",
      banner_url: "",
      banner_gradient: "linear-gradient(135deg, #5865F2 0%, #8B5CF6 50%, #EC4899 100%)",
      avatar_decoration: "aurora",
      profile_theme_primary: "#1b1f44",
      profile_theme_accent: "#5865f2",
      profile_effect: "sparkles",
      pronouns: "he/him",
      custom_status_emoji: "⚡",
      badges: ["admin", "dev", "early_supporter", "verified_host"],
      status: "online",
      last_seen: now,
      custom_status: "Working from the studio",
      bio: "Building tools and testing local builds.",
      created_at: now - 86400 * 30,
    };

    const maya = {
      id: 2, display_name: "Maya Lin", username: "maya_lin", discriminator: "1824",
      avatar_color: "#23A55A", avatar_url: "", banner_color: "#1B7A43", banner_url: "",
      banner_gradient: "linear-gradient(135deg, #BE185D 0%, #EC4899 50%, #F9A8D4 100%)",
      avatar_decoration: "sakura_sparkle", profile_theme_primary: "#2e1226", profile_theme_accent: "#ec4899",
      profile_effect: "petals", pronouns: "she/her", custom_status_emoji: "🎨",
      badges: ["dev", "booster", "lan_pioneer"],
      status: "online", last_seen: now, custom_status: "Updating icons & layouts",
      bio: "Product designer and frontend tinkerer.", created_at: now - 86400 * 24
    };
    const jordan = {
      id: 3, display_name: "Jordan Vance", username: "jordan_v", discriminator: "7731",
      avatar_color: "#F0B232", avatar_url: "", banner_color: "#B98112", banner_url: "",
      banner_gradient: "linear-gradient(135deg, #0EA5E9 0%, #2563EB 50%, #10B981 100%)",
      avatar_decoration: "cyber_grid", profile_theme_primary: "#0c221b", profile_theme_accent: "#10b981",
      profile_effect: "scanlines", pronouns: "they/them", custom_status_emoji: "🛠️",
      badges: ["bug_hunter", "lan_pioneer"],
      status: "idle", last_seen: now - 720, custom_status: "Checking server logs",
      bio: "Systems & backend dev.", created_at: now - 86400 * 18
    };
    const devon = {
      id: 4, display_name: "Devon Brooks", username: "devon_b", discriminator: "9042",
      avatar_color: "#3B82F6", avatar_url: "", banner_color: "#1D4ED8", banner_url: "",
      banner_gradient: "linear-gradient(135deg, #F97316 0%, #EF4444 50%, #9333EA 100%)",
      avatar_decoration: "flame", profile_theme_primary: "#2d1118", profile_theme_accent: "#e11d48",
      profile_effect: "embers", pronouns: "he/they", custom_status_emoji: "🔥",
      badges: ["early_supporter"],
      status: "dnd", last_seen: now - 2400, custom_status: "Heads down",
      bio: "Networking and audio tools.", created_at: now - 86400 * 14
    };
    const priya = {
      id: 5, display_name: "Priya Nair", username: "priya_nair", discriminator: "3105",
      avatar_color: "#EB459E", avatar_url: "", banner_color: "#BE185D", banner_url: "",
      banner_gradient: "", avatar_decoration: "neon_pulse", profile_theme_primary: "", profile_theme_accent: "",
      profile_effect: "", pronouns: "she/her", custom_status_emoji: "✨",
      badges: ["early_supporter"],
      status: "online", last_seen: now, custom_status: "Around",
      bio: "Design lead.", created_at: now - 86400 * 9
    };
    const sam = {
      id: 6, display_name: "Sam Chen", username: "sam_chen", discriminator: "6218",
      avatar_color: "#10B981", avatar_url: "", banner_color: "#047857", banner_url: "",
      banner_gradient: "", avatar_decoration: "gold_halo", profile_theme_primary: "", profile_theme_accent: "",
      profile_effect: "", pronouns: "", custom_status_emoji: "",
      badges: ["lan_pioneer"],
      status: "offline", last_seen: now - 5400, custom_status: "",
      bio: "Weekend LAN party organizer.", created_at: now - 86400 * 6
    };

    state.user = me;
    state.allUsers = [me, maya, jordan, devon, priya, sam];
    state.userNotes = {
      "2": "Lead UI reviewer — loves Sakura theme & gradient roles.",
      "3": "Ask Jordan about SHAKE-256 streaming benchmarks.",
    };
    state.friends = [
      { ...maya, rel_status: "accepted" },
      { ...jordan, rel_status: "accepted" },
      { ...devon, rel_status: "accepted" },
      { ...priya, rel_status: "pending_in" },
    ];

    state.serverRoleStyles = {
      "101": {
        admin: { label: "Studio Admin", color: "#F59E0B", icon: "crown", name_style: "gradient" },
        mod: { label: "Moderator", color: "#38BDF8", icon: "shield", name_style: "glow" },
        member: { label: "Member", color: "#E2E8F0", icon: "", name_style: "solid" },
      },
      "102": {
        admin: { label: "Host", color: "#34D399", icon: "star", name_style: "neon" },
        mod: { label: "Mod", color: "#A78BFA", icon: "bolt", name_style: "solid" },
        member: { label: "Scholar", color: "", icon: "", name_style: "solid" },
      },
    };

    state.servers = [
      {
        id: 101,
        name: "NetPyS Studio",
        icon: "NS",
        icon_url: "",
        description: "Team workspace for design and builds.",
        banner_color: "#5B8C6E",
        banner_url: "",
        banner_gradient: "linear-gradient(135deg, #312E81 0%, #5865F2 50%, #EC4899 100%)",
        owner_id: me.id,
        invite_code: "NP2026",
        require_approval: 1,
        require_call_permission: 1,
        my_role: "admin",
        my_can_call: 1,
        my_nickname: "",
        my_server_avatar_url: "",
        role_styles: state.serverRoleStyles["101"],
        pending_requests_count: 1,
        pending_call_requests_count: 1,
      },
      {
        id: 102,
        name: "Study Commons",
        icon: "SC",
        icon_url: "",
        description: "Open study group and shared notes.",
        banner_color: "#23A55A",
        banner_url: "",
        banner_gradient: "linear-gradient(135deg, #064E3B 0%, #10B981 55%, #0EA5E9 100%)",
        owner_id: maya.id,
        invite_code: "OPEN99",
        require_approval: 0,
        require_call_permission: 1,
        my_role: "member",
        my_can_call: 0,
        my_nickname: "Alex",
        my_server_avatar_url: "",
        role_styles: state.serverRoleStyles["102"],
        pending_requests_count: 0,
        pending_call_requests_count: 0,
      },
    ];

    state.channels = [
      { id: 201, server_id: 101, name: "announcements", type: "announcement", category: "INFORMATION", topic: "Studio updates" },
      { id: 202, server_id: 101, name: "general", type: "text", category: "TEXT CHANNELS", topic: "Main studio chat" },
      { id: 203, server_id: 101, name: "design-critique", type: "text", category: "TEXT CHANNELS", topic: "Assets & feedback" },
      { id: 204, server_id: 101, name: "Studio Voice & Video", type: "voice", category: "VOICE CHANNELS", topic: "Voice & video room" },
      { id: 205, server_id: 102, name: "study-lounge", type: "text", category: "TEXT CHANNELS", topic: "Notes & questions" },
      { id: 206, server_id: 102, name: "Quiet Focus Room", type: "voice", category: "VOICE CHANNELS", topic: "Voice room" },
    ];

    state.dms = [
      {
        id: 301, type: "dm", peer_id: maya.id, peer_display_name: maya.display_name,
        peer_username: maya.username, peer_discriminator: maya.discriminator,
        peer_avatar_color: maya.avatar_color, peer_avatar_url: maya.avatar_url,
        peer_avatar_decoration: maya.avatar_decoration,
        peer_banner_color: maya.banner_color, peer_banner_url: maya.banner_url,
        peer_banner_gradient: maya.banner_gradient, peer_pronouns: maya.pronouns,
        peer_status: maya.status, peer_last_seen: maya.last_seen, peer_custom_status: maya.custom_status,
        peer_custom_status_emoji: maya.custom_status_emoji, peer_bio: maya.bio,
      },
      {
        id: 302, type: "dm", peer_id: jordan.id, peer_display_name: jordan.display_name,
        peer_username: jordan.username, peer_discriminator: jordan.discriminator,
        peer_avatar_color: jordan.avatar_color, peer_avatar_url: jordan.avatar_url,
        peer_avatar_decoration: jordan.avatar_decoration,
        peer_banner_color: jordan.banner_color, peer_banner_url: jordan.banner_url,
        peer_banner_gradient: jordan.banner_gradient, peer_pronouns: jordan.pronouns,
        peer_status: jordan.status, peer_last_seen: jordan.last_seen, peer_custom_status: jordan.custom_status,
        peer_custom_status_emoji: jordan.custom_status_emoji, peer_bio: jordan.bio,
      },
    ];

    demoStore.membersByServer = {
      101: [
        { ...me, role: "admin", can_call: 1, is_owner: true, nickname: "", server_avatar_url: "" },
        { ...maya, role: "mod", can_call: 1, is_owner: false, nickname: "", server_avatar_url: "" },
        { ...jordan, role: "member", can_call: 0, is_owner: false, nickname: "", server_avatar_url: "" },
        { ...devon, role: "member", can_call: 1, is_owner: false, nickname: "", server_avatar_url: "" },
      ],
      102: [
        { ...maya, role: "admin", can_call: 1, is_owner: true, nickname: "", server_avatar_url: "" },
        { ...me, role: "member", can_call: 0, is_owner: false, nickname: "Alex (Study Mode)", server_avatar_url: "" },
        { ...sam, role: "member", can_call: 0, is_owner: false, nickname: "", server_avatar_url: "" },
      ],
    };

    demoStore.requestsByServer = {
      101: [
        {
          server_id: 101, user_id: priya.id, status: "pending", created_at: now - 420,
          display_name: priya.display_name, username: priya.username,
          discriminator: priya.discriminator, avatar_color: priya.avatar_color, user_status: priya.status,
        },
      ],
      102: [],
    };

    demoStore.callRequestsByServer = {
      101: [
        {
          server_id: 101, user_id: jordan.id, channel_id: 204, call_type: "video", status: "pending", created_at: now - 160,
          display_name: jordan.display_name, username: jordan.username,
          discriminator: jordan.discriminator, avatar_color: jordan.avatar_color, user_status: jordan.status,
        },
      ],
      102: [],
    };

    // ALL created servers shown on Discover LAN Servers
    demoStore.discover = [
      {
        id: 101, name: "NetPyS Studio", icon: "NS", icon_url: "",
        description: "Team workspace for design and builds.",
        banner_color: "#5B8C6E", banner_url: "", banner_gradient: "linear-gradient(135deg, #312E81 0%, #5865F2 50%, #EC4899 100%)",
        invite_code: "NP2026", require_approval: 1,
        owner_display_name: me.display_name, owner_username: me.username,
        member_count: 4, joined: 1, pending_request: 0,
      },
      {
        id: 102, name: "Study Commons", icon: "SC", icon_url: "",
        description: "Open study group and shared notes.",
        banner_color: "#23A55A", banner_url: "", banner_gradient: "linear-gradient(135deg, #064E3B 0%, #10B981 55%, #0EA5E9 100%)",
        invite_code: "OPEN99", require_approval: 0,
        owner_display_name: maya.display_name, owner_username: maya.username,
        member_count: 3, joined: 1, pending_request: 0,
      },
      {
        id: 103, name: "Weekend LAN Arcade", icon: "LA", icon_url: "",
        description: "Tournaments, co-op nights, and voice chat.",
        banner_color: "#F97316", banner_url: "", banner_gradient: "linear-gradient(135deg, #F97316 0%, #EF4444 50%, #9333EA 100%)",
        invite_code: "PLAY24", require_approval: 0,
        owner_display_name: sam.display_name, owner_username: sam.username,
        member_count: 5, joined: 0, pending_request: 0,
      },
      {
        id: 104, name: "Hardware Lab", icon: "HL", icon_url: "",
        description: "Bench builds, schematics, and lab notes.",
        banner_color: "#EB459E", banner_url: "", banner_gradient: "linear-gradient(135deg, #0F172A 0%, #312E81 55%, #581C87 100%)",
        invite_code: "LAB404", require_approval: 1,
        owner_display_name: devon.display_name, owner_username: devon.username,
        member_count: 2, joined: 0, pending_request: 0,
      },
    ];

    const demoArchImg = makeSvgDataImage("Network Diagram", "Local P2P topology", "#3B6A50", "#111815");
    const demoDmChecklist = makeTextDataUrl("Release Checklist\n- Verify voice calls\n- Check file uploads\n- Confirm themes\n");

    demoStore.messagesByChannel = {
      201: [
        {
          id: 5001, channel_id: 201, user_id: me.id, display_name: me.display_name, username: me.username,
          discriminator: me.discriminator, avatar_color: me.avatar_color, pinned: 1, edited: 0, created_at: now - 7200,
          content: "Welcome to **NetPyS Studio**. Check **Server Settings** to review **Priya Nair**'s join request.",
          reactions: [{ user_id: maya.id, emoji: "🔥" }, { user_id: jordan.id, emoji: "✅" }],
          poll: null, reply_preview: null, attachment: null,
        },
      ],
      202: [
        {
          id: 5010, channel_id: 202, user_id: maya.id, display_name: maya.display_name, username: maya.username,
          discriminator: maya.discriminator, avatar_color: maya.avatar_color, pinned: 1, edited: 0, created_at: now - 3200,
          content: "Dropped the updated network diagram here:",
          reactions: [{ user_id: me.id, emoji: "🚀" }, { user_id: devon.id, emoji: "👍" }],
          poll: null, reply_preview: null,
          attachment: {
            id: 7001, filename: "network-topology.svg", filesize: 4280,
            filetype: "image/svg+xml", url: demoArchImg, download_url: demoArchImg,
            uploader_id: maya.id, display_name: maya.display_name, created_at: now - 3200,
          },
        },
        {
          id: 5011, channel_id: 202, user_id: jordan.id, display_name: jordan.display_name, username: jordan.username,
          discriminator: jordan.discriminator, avatar_color: jordan.avatar_color, pinned: 0, edited: 1, created_at: now - 2100,
          content: "Direct P2P call setup looks solid:\n```js\nconst pc = new RTCPeerConnection({ iceServers: [] });\n```",
          reactions: [{ user_id: maya.id, emoji: "⚡" }],
          poll: null,
          reply_preview: { id: 5010, display_name: maya.display_name, username: maya.username, avatar_color: maya.avatar_color, content: "Dropped the updated network diagram here:" },
          attachment: null,
        },
        {
          id: 5012, channel_id: 202, user_id: devon.id, display_name: devon.display_name, username: devon.username,
          discriminator: devon.discriminator, avatar_color: devon.avatar_color, pinned: 0, edited: 0, created_at: now - 900,
          content: `Quick vote @${me.username}:`,
          reactions: [],
          poll: {
            id: 801, message_id: 5012, question: "Default server join setting?",
            options: ["Require Approval", "Open Auto-Join", "Invite Code Only"],
            votes: { "0": [me.id, maya.id], "1": [jordan.id], "2": [devon.id] },
            closed: 0,
          },
          reply_preview: null, attachment: null,
        },
      ],
      203: [
        {
          id: 5020, channel_id: 203, user_id: maya.id, display_name: maya.display_name, username: maya.username,
          discriminator: maya.discriminator, avatar_color: maya.avatar_color, pinned: 0, edited: 0, created_at: now - 1400,
          content: "Post mockups and screenshots here for review.",
          reactions: [{ user_id: me.id, emoji: "✨" }], poll: null, reply_preview: null, attachment: null,
        },
      ],
      205: [
        {
          id: 5030, channel_id: 205, user_id: maya.id, display_name: maya.display_name, username: maya.username,
          discriminator: maya.discriminator, avatar_color: maya.avatar_color, pinned: 0, edited: 0, created_at: now - 1600,
          content: "Welcome! Drop notes or questions for today's session.",
          reactions: [], poll: null, reply_preview: null, attachment: null,
        },
      ],
      301: [
        {
          id: 5040, channel_id: 301, user_id: maya.id, display_name: maya.display_name, username: maya.username,
          discriminator: maya.discriminator, avatar_color: maya.avatar_color, pinned: 0, edited: 0, created_at: now - 1800,
          content: "Here's the checklist for tonight's build.",
          reactions: [{ user_id: me.id, emoji: "🙌" }], poll: null, reply_preview: null,
          attachment: {
            id: 7002, filename: "release-checklist.txt", filesize: 138,
            filetype: "text/plain", url: demoDmChecklist, download_url: demoDmChecklist,
            uploader_id: maya.id, display_name: maya.display_name, created_at: now - 1800,
          },
        },
        {
          id: 5042, channel_id: 301, user_id: me.id, display_name: me.display_name, username: me.username,
          discriminator: me.discriminator, avatar_color: me.avatar_color, pinned: 0, edited: 0, created_at: now - 900,
          content: "Got it, reviewing everything now.",
          reactions: [{ user_id: maya.id, emoji: "👍" }], poll: null, reply_preview: null, attachment: null,
        },
      ],
      302: [
        {
          id: 5041, channel_id: 302, user_id: jordan.id, display_name: jordan.display_name, username: jordan.username,
          discriminator: jordan.discriminator, avatar_color: jordan.avatar_color, pinned: 0, edited: 0, created_at: now - 4200,
          content: "Everything's running smooth on iPad.",
          reactions: [], poll: null, reply_preview: null, attachment: null,
        },
        {
          id: 5043, channel_id: 302, user_id: me.id, display_name: me.display_name, username: me.username,
          discriminator: me.discriminator, avatar_color: me.avatar_color, pinned: 0, edited: 0, created_at: now - 2400,
          content: "Nice! Let me know when the logs finish.",
          reactions: [], poll: null, reply_preview: null, attachment: null,
        },
        {
          id: 5044, channel_id: 302, user_id: me.id, display_name: me.display_name, username: me.username,
          discriminator: me.discriminator, avatar_color: me.avatar_color, pinned: 0, edited: 0, created_at: now - 300,
          content: "Ping me before we tag the release.",
          reactions: [], poll: null, reply_preview: null, attachment: null,
        },
      ],
    };

    // Phase 3 Offline Demo Generators (Zero Network): Custom Emojis, Stickers, Animated SVG GIFs & Real Playable PCM WAV Audio
    const makeOfflineBadgeImg = (label, bg1, bg2, glyph) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
        <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs>
        <rect x="6" y="6" width="116" height="116" rx="28" fill="url(#g)" stroke="rgba(255,255,255,0.28)" stroke-width="4"/>
        <text x="64" y="68" text-anchor="middle" fill="#fff" font-family="-apple-system,system-ui,sans-serif" font-size="38" font-weight="900">${glyph}</text>
        <text x="64" y="102" text-anchor="middle" fill="rgba(255,255,255,0.92)" font-family="-apple-system,system-ui,sans-serif" font-size="14" font-weight="800">${label}</text>
      </svg>`;
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    };

    const makeOfflineWav = (notes = [[523.25, 0.14], [659.25, 0.14], [783.99, 0.24]], wave = "sine") => {
      const sr = 11025;
      const totalSamples = Math.floor(notes.reduce((s, [, d]) => s + d, 0) * sr);
      const buf = new ArrayBuffer(44 + totalSamples * 2);
      const view = new DataView(buf);
      const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
      writeStr(0, "RIFF");
      view.setUint32(4, 36 + totalSamples * 2, true);
      writeStr(8, "WAVE");
      writeStr(12, "fmt ");
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true);
      view.setUint16(22, 1, true);
      view.setUint32(24, sr, true);
      view.setUint32(28, sr * 2, true);
      view.setUint16(32, 2, true);
      view.setUint16(34, 16, true);
      writeStr(36, "data");
      view.setUint32(40, totalSamples * 2, true);
      let cursor = 0;
      for (const [freq, dur] of notes) {
        const count = Math.floor(dur * sr);
        for (let i = 0; i < count && cursor < totalSamples; i++, cursor++) {
          const t = i / sr;
          const env = Math.min(1, i / 120) * Math.max(0, 1 - i / count);
          let val = Math.sin(2 * Math.PI * freq * t);
          if (wave === "saw") val = 2 * ((freq * t) % 1) - 1;
          else if (wave === "sq") val = val >= 0 ? 0.65 : -0.65;
          view.setInt16(44 + cursor * 2, Math.max(-32767, Math.min(32767, Math.floor(val * env * 14000))), true);
        }
      }
      const bytes = new Uint8Array(buf);
      let bin = "";
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return `data:audio/wav;base64,${btoa(bin)}`;
    };

    state.customEmojis = [
      { id: 701, server_id: 101, name: "netpys", url: makeOfflineBadgeImg("NP", "#4F8A6E", "#1B9AAA", "NP"), animated: false },
      { id: 702, server_id: 101, name: "lan_bolt", url: makeOfflineBadgeImg("LAN", "#0EA5E9", "#10B981", "⚡"), animated: false },
      { id: 703, server_id: 101, name: "gg_win", url: makeOfflineBadgeImg("WIN", "#F59E0B", "#EF4444", "GG"), animated: false },
      { id: 704, server_id: 101, name: "party_star", url: makeOfflineBadgeImg("HYPE", "#EC4899", "#8B5CF6", "★"), animated: false },
    ];

    state.customStickers = [
      { id: 801, server_id: 101, name: "LAN Certified", description: "100% Offline Ready", url: makeOfflineBadgeImg("OFFLINE LAN", "#10B981", "#0EA5E9", "Wi-Fi"), animated: false },
      { id: 802, server_id: 101, name: "Ship It", description: "Deployed to Local Wi-Fi", url: makeOfflineBadgeImg("SHIP IT", "#5865F2", "#EC4899", "🚀"), animated: false },
      { id: 803, server_id: 101, name: "GG WP", description: "Good game well played", url: makeOfflineBadgeImg("GG WP", "#F59E0B", "#EF4444", "🏆"), animated: false },
    ];

    state.soundboardClips = [
      { id: 851, server_id: 101, name: "LAN Airhorn", emoji: "📣", url: makeOfflineWav([[440, 0.12], [440, 0.12], [440, 0.35]], "saw") },
      { id: 852, server_id: 101, name: "Level Up", emoji: "✨", url: makeOfflineWav([[523.25, 0.09], [659.25, 0.09], [783.99, 0.09], [1046.5, 0.25]], "sine") },
      { id: 853, server_id: 101, name: "Victory Fanfare", emoji: "🏆", url: makeOfflineWav([[587.33, 0.11], [739.99, 0.11], [880, 0.11], [1174.66, 0.28]], "sine") },
      { id: 854, server_id: 101, name: "Retro Coin", emoji: "🪙", url: makeOfflineWav([[987.77, 0.07], [1318.51, 0.24]], "sq") },
    ];

    state.gifVault = [];
    state.gifVaultLoaded = true;
    state.favoriteGifIds = new Set();
    state.favoriteGifUrls = new Set();

    // Add demo messages in #general (channel 202)
    if (demoStore.messagesByChannel[202]) {
      demoStore.messagesByChannel[202].push(
        {
          id: 5007, channel_id: 202, user_id: maya.id, display_name: maya.display_name, username: maya.username,
          discriminator: maya.discriminator, avatar_color: maya.avatar_color, created_at: now - 160,
          content: "Quick synth check :netpys: :lan_bolt:",
          reactions: [{ user_id: devon.id, emoji: "🔥" }], poll: null, reply_preview: null,
          attachment: {
            id: 6102, filename: "synth_check.wav", filesize: 24800, filetype: "audio/wav",
            url: makeOfflineWav([[440, 0.2], [554.37, 0.2], [659.25, 0.2], [880, 0.45]], "sine"),
            download_url: makeOfflineWav([[440, 0.2], [554.37, 0.2], [659.25, 0.2], [880, 0.45]], "sine"),
          },
        },
        {
          id: 5013, channel_id: 202, user_id: devon.id, display_name: devon.display_name, username: devon.username,
          discriminator: devon.discriminator, avatar_color: devon.avatar_color, created_at: now - 95,
          content: "That build went through clean",
          reactions: [], poll: null, reply_preview: null, attachment: null,
        },
        {
          id: 5014, channel_id: 202, user_id: me.id, display_name: me.display_name, username: me.username,
          discriminator: me.discriminator, avatar_color: me.avatar_color, created_at: now - 60,
          content: "Shipping this tonight — thanks everyone!",
          reactions: [{ user_id: maya.id, emoji: "🚀" }], poll: null, reply_preview: null, attachment: null,
        }
      );
    }

    const mkRead = (u, lastMsgId, readAt) => ({
      user_id: u.id,
      last_read_msg_id: lastMsgId,
      read_at: readAt,
      display_name: u.display_name,
      username: u.username,
      avatar_color: u.avatar_color,
      avatar_url: u.avatar_url || "",
      avatar_decoration: u.avatar_decoration || "",
      status: u.status,
      last_seen: u.last_seen || now,
    });

    demoStore.readsByChannel = {
      201: [mkRead(maya, 5001, now - 6500), mkRead(jordan, 5001, now - 4800), mkRead(devon, 5001, now - 3100)],
      202: [mkRead(maya, 5014, now - 35), mkRead(devon, 5014, now - 42), mkRead(jordan, 5012, now - 720)],
      203: [mkRead(jordan, 5020, now - 950)],
      205: [mkRead(sam, 5030, now - 5400)],
      301: [mkRead(maya, 5042, now - 720)],
      302: [mkRead(jordan, 5043, now - 1650)],
    };
    state.channelReads = {};
    Object.entries(demoStore.readsByChannel).forEach(([cid, list]) => {
      state.channelReads[String(cid)] = list.map((r) => ({ ...r }));
    });

    state.unread = { "203": 1, "301": 1 };
    state.rtc.rooms = {
      "204": [
        { id: maya.id, display_name: maya.display_name, username: maya.username, avatar_color: maya.avatar_color, muted: false, video: false },
      ],
    };
    state.discoverServers = demoStore.discover;
  }

  function enterDemoMode(customUser = null) {
    leaveRtcCall(true);
    stopPresenceHeartbeat();
    state.demoMode = true;
    state.demoBannerDismissed = false;
    if (state.sse) {
      state.sse.close();
      state.sse = null;
    }
    seedDemoData(customUser);
    $("auth-screen").classList.add("hidden");
    $("app-shell").classList.remove("hidden");
    updateDemoIndicators();
    renderAll();
    selectHome("friends");
    triggerPanelTransition($("app-shell"), "m3-workspace-enter");
    showToast("Previewing locally with sample data.", "success", { title: "Demo Mode" });
  }

  function updateDemoIndicators() {
    $("demo-mode-strip").classList.toggle("hidden", !state.demoMode || state.demoBannerDismissed);
    $("runtime-mode-label").textContent = state.demoMode ? "Demo Mode" : "Live Server";
    const toggleBtn = $("btn-settings-toggle-demo");
    if (toggleBtn) {
      toggleBtn.textContent = "Exit Demo";
      toggleBtn.classList.toggle("hidden", !state.demoMode);
    }
    $("btn-settings-reset-demo").classList.toggle("hidden", !state.demoMode);
  }

  // =========================================================================
  // GOOGLE MATERIAL UI (M3) TOUCH RIPPLE ENGINE (<TouchRipple>)
  // =========================================================================
  const M3_RIPPLE_SELECTOR = [
    ".btn-primary",
    ".btn-ghost",
    ".btn-danger",
    ".btn-green",
    "#auth-brand-logo",
    ".demo-strip-btn",
    ".msg-att-dl-btn",
    ".msg-att-del-btn",
    ".msg-receipt",
    ".msg-seen-by-row",
    ".reaction-btn",
    ".reaction-pill",
    ".poll-opt",
    ".poll-option-btn",
    ".guild-btn",
    ".channel-row",
    ".dm-row",
    ".member-row",
    ".friend-row",
    ".server-dropdown-item",
    ".dropdown-item",
    ".palette-item",
    ".settings-tab",
    ".friends-tab",
    ".modal-tab",
    ".auth-tab",
    ".full-prof-tab",
    ".expr-tab-btn",
    ".gif-filter-btn",
    ".header-icon-btn",
    ".dock-icon-btn",
    ".mobile-nav-btn",
    ".composer-icon-btn",
    ".composer-send-btn",
    ".toolbar-btn",
    ".rtc-ctrl-btn",
    ".modal-x",
    ".round-action-btn",
    ".uts-qs-tile",
    ".uts-style-pill",
    ".uts-action-pill",
    ".m3-style-btn",
    ".m3-seed-btn",
    ".m3-mode-btn",
    ".m3-tint-btn",
    ".theme-card",
    ".density-option",
    ".ctype-option",
    ".deco-pick-card",
    ".decoration-choice-btn",
    ".effect-pick-btn",
    ".effect-choice-btn",
    ".badge-toggle-btn",
    ".badge-choice-btn",
    ".toast-action-btn",
    ".toast-close-btn",
    ".user-dock-profile",
    ".sidebar-header",
  ].join(", ");

  function initMaterialRippleEngine() {
    document.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const host = e.target.closest(M3_RIPPLE_SELECTOR);
        if (!host || host.disabled || host.getAttribute("aria-disabled") === "true") return;

        const rect = host.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        host.classList.add("m3-ripple-host");
        let surface = host.querySelector(":scope > .m3-ripple-surface");
        if (!surface) {
          surface = document.createElement("span");
          surface.className = "m3-ripple-surface";
          surface.setAttribute("aria-hidden", "true");
          host.appendChild(surface);
        }

        const localX = e.clientX - rect.left;
        const localY = e.clientY - rect.top;
        const maxDx = Math.max(localX, rect.width - localX);
        const maxDy = Math.max(localY, rect.height - localY);
        const diameter = Math.ceil(Math.hypot(maxDx, maxDy) * 2.08);

        const wave = document.createElement("span");
        wave.className = "m3-ripple-wave";
        wave.style.width = `${diameter}px`;
        wave.style.height = `${diameter}px`;
        wave.style.left = `${localX}px`;
        wave.style.top = `${localY}px`;
        surface.appendChild(wave);

        const startedAt = performance.now();
        let dismissed = false;
        const dismissWave = () => {
          if (dismissed) return;
          dismissed = true;
          const elapsed = performance.now() - startedAt;
          const holdDelay = Math.max(0, 175 - elapsed);
          setTimeout(() => {
            wave.classList.add("is-fading");
            setTimeout(() => {
              wave.remove();
              if (surface && surface.childElementCount === 0) {
                surface.remove();
              }
            }, 340);
          }, holdDelay);
        };

        host.addEventListener("pointerup", dismissWave, { once: true });
        host.addEventListener("pointercancel", dismissWave, { once: true });
        host.addEventListener("pointerleave", dismissWave, { once: true });
      },
      { passive: true }
    );
  }

  // =========================================================================
  // BOOTSTRAP & SSE (LIVE LAN MODE)
  // =========================================================================
  async function boot() {
    initMaterialRippleEngine();
    initMaterialYouPicker();
    applyAllPreferences({}, false);
    initColorSwatches();
    initCosmeticPickers();
    renderEmojiGrid("");
    bindEvents();

    try {
      const res = await fetch("/api/me", { credentials: "same-origin" });
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Non-API static preview");
      }
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated) {
          state.demoMode = false;
          await loadLiveWorkspace();
          return;
        }
      }
      showAuthScreen(false);
    } catch (_) {
      showAuthScreen(true);
    }
  }

  let authLogoClickCount = 0;
  let authLogoClickTimer = null;
  function resetAuthLogoClicks() {
    authLogoClickCount = 0;
    if (authLogoClickTimer) {
      clearTimeout(authLogoClickTimer);
      authLogoClickTimer = null;
    }
  }

  function showAuthScreen(offlineHint = false) {
    leaveRtcCall(true);
    stopPresenceHeartbeat();
    resetAuthLogoClicks();
    $("app-shell").classList.add("hidden");
    $("auth-screen").classList.remove("hidden");
    triggerPanelTransition($("auth-card"), "m3-workspace-enter");
    $("auth-offline-notice").classList.toggle("hidden", !offlineHint);
    setAuthTab("login");
  }

  function setAuthTab(mode) {
    const isReg = mode === "register";
    $("tab-login").classList.toggle("active", !isReg);
    $("tab-register").classList.toggle("active", isReg);
    $("tab-login").setAttribute("aria-selected", String(!isReg));
    $("tab-register").setAttribute("aria-selected", String(isReg));
    $("login-form").classList.toggle("hidden", isReg);
    $("register-form").classList.toggle("hidden", !isReg);
    $("auth-card").classList.toggle("is-register", isReg);
    $("login-error").classList.add("hidden");
    $("register-error").classList.add("hidden");
    triggerPanelTransition(isReg ? $("register-form") : $("login-form"), "m3-shared-axis-in");
  }

  async function loadLiveWorkspace() {
    const data = await api("/api/bootstrap");
    state.user = data.user;
    state.servers = data.servers || [];
    state.channels = data.channels || [];
    state.dms = data.dms || [];
    state.friends = data.friends || [];
    state.allUsers = data.all_users || [];
    state.unread = data.unread || {};
    state.channelReads = {};
    state.rtc.rooms = data.rtc_rooms || {};
    state.serverRoleStyles = data.server_role_styles || {};
    state.userNotes = data.user_notes || {};
    state.customEmojis = data.custom_emojis || [];
    state.customStickers = data.custom_stickers || [];
    state.soundboardClips = data.soundboard || [];
    state.favoriteGifIds = new Set((data.favorite_gif_ids || []).map(Number));
    state.gifVaultLoaded = false;
    if (state.user?.preferences && typeof state.user.preferences === "object") {
      applyAllPreferences(state.user.preferences, true);
    }

    $("auth-screen").classList.add("hidden");
    $("app-shell").classList.remove("hidden");
    triggerPanelTransition($("app-shell"), "m3-workspace-enter");
    updateDemoIndicators();
    renderAll();

    // Always land on the Discord Home Friends list by default after logging in
    selectHome("friends");
    state.offlineBeaconSent = false;
    connectSSE();
    startPresenceHeartbeat();
  }

  function stopPresenceHeartbeat() {
    if (state.presenceTimer) {
      clearInterval(state.presenceTimer);
      state.presenceTimer = null;
    }
  }

  function updateOpenPresenceUi(changedIds) {
    if (!changedIds || changedIds.length === 0) return;
    const idSet = new Set(changedIds.map((x) => Number(x)));
    const activeDm = getActiveDm();
    if (activeDm && state.activeView === "chat" && idSet.has(Number(activeDm.peer_id))) {
      renderDmHeaderPresence(activeDm);
    }
    const pop = $("user-popout");
    if (pop && !pop.classList.contains("hidden") && state.popoutUserId && idSet.has(Number(state.popoutUserId))) {
      const u = getUserById(state.popoutUserId);
      if (u) hydratePopoutCard(u);
    }
    const fullModal = $("fullProfileModal");
    if (fullModal && !fullModal.classList.contains("hidden") && state.fullProfileUserId && idSet.has(Number(state.fullProfileUserId))) {
      const u = getUserById(state.fullProfileUserId);
      const slot = $("full-prof-avatar-slot");
      if (u && slot) {
        slot.innerHTML = renderAvatarHtml(u, "size-96", {
          status: u.status || "offline",
          statusSize: "lg",
          cutout: "cutout-popout",
        });
      }
      const lsEl = $("full-prof-last-seen");
      if (u && lsEl) {
        const isOnline = u.status === "online";
        lsEl.className = `popout-last-seen ${isOnline ? "is-online" : ""}`;
        lsEl.innerHTML = isOnline
          ? `<span class="presence-live-dot"></span><span>Online</span>`
          : escapeHtml(formatLastSeen(resolveLastSeenTs(u), u.status));
        lsEl.classList.remove("hidden");
      }
    }
  }

  function applyPresenceSnapshot(statuses, lastSeenMap = null) {
    if (!statuses || typeof statuses !== "object") return;
    const changed = [];
    const checkAndSet = (obj, idKey, statusKey, lastSeenKey) => {
      if (!obj || obj[idKey] === undefined || obj[idKey] === null) return;
      const key = String(obj[idKey]);
      if (Object.prototype.hasOwnProperty.call(statuses, key)) {
        const next = statuses[key];
        if (obj[statusKey] !== next) {
          obj[statusKey] = next;
          changed.push(Number(obj[idKey]));
        }
      }
      if (lastSeenMap && Object.prototype.hasOwnProperty.call(lastSeenMap, key)) {
        const nextLs = Number(lastSeenMap[key] || 0);
        if (nextLs > 0 && Number(obj[lastSeenKey] || 0) !== nextLs) {
          obj[lastSeenKey] = nextLs;
          changed.push(Number(obj[idKey]));
        }
      }
    };
    if (state.user) checkAndSet(state.user, "id", "status", "last_seen");
    state.allUsers.forEach((u) => checkAndSet(u, "id", "status", "last_seen"));
    state.friends.forEach((u) => checkAndSet(u, "id", "status", "last_seen"));
    state.activeMembers.forEach((u) => checkAndSet(u, "id", "status", "last_seen"));
    state.dms.forEach((dm) => checkAndSet(dm, "peer_id", "peer_status", "peer_last_seen"));

    if (changed.length > 0) {
      renderUserDock();
      renderSidebar();
      renderMembersList();
      if (state.activeView === "friends") renderFriendsView();
      updateOpenPresenceUi(changed);
    }
  }

  async function pingPresence() {
    if (state.demoMode || !state.user) return;
    try {
      const res = await api("/api/presence/ping", { method: "POST", body: {} });
      if (res?.statuses) applyPresenceSnapshot(res.statuses, res.last_seen || null);
    } catch (_) {}
  }

  function startPresenceHeartbeat() {
    stopPresenceHeartbeat();
    if (state.demoMode || !state.user) return;
    state.presenceTimer = setInterval(() => {
      if (state.demoMode || !state.user) {
        stopPresenceHeartbeat();
        return;
      }
      if (document.visibilityState === "visible") {
        pingPresence();
      }
    }, 15000);
  }

  function connectSSE() {
    if (state.demoMode) return;
    if (state.sse) state.sse.close();
    const es = new EventSource("/api/events");
    state.sse = es;
    let hasOpenedOnce = false;

    es.addEventListener("open", () => {
      if (hasOpenedOnce) {
        pingPresence();
      }
      hasOpenedOnce = true;
    });

    es.addEventListener("message_create", (e) => {
      const { message } = JSON.parse(e.data);
      if (state.activeView === "chat" && Number(state.activeChannelId) === Number(message.channel_id) && !state.isSearching) {
        if (!state.messages.some((m) => m.id === message.id)) {
          const feed = $("message-feed");
          const isMine = state.user && Number(message.user_id) === Number(state.user.id);
          const shouldScroll = isMine || isFeedNearBottom(feed, 180);
          state.messages.push(message);
          renderMessages(shouldScroll, { smooth: true, animateMsgId: message.id });
          markChannelRead(message.channel_id, message.id);
        }
      } else if (message.user_id !== state.user.id) {
        const key = String(message.channel_id);
        state.unread[key] = (state.unread[key] || 0) + 1;
        renderGuildRail();
        renderSidebar();
      }
      if (message.user_id !== state.user.id) {
        const isMention = state.user && message.content && message.content.toLowerCase().includes(`@${state.user.username.toLowerCase()}`);
        const isDmMsg = state.dms.some((d) => Number(d.id) === Number(message.channel_id));
        playChime(isMention || isDmMsg ? "mention" : "msg");
      }
    });

    es.addEventListener("message_edit", (e) => {
      const d = JSON.parse(e.data);
      const m = state.messages.find((x) => x.id === d.message_id);
      if (m) {
        m.content = d.content;
        m.edited = 1;
        renderMessages(false);
      }
    });

    es.addEventListener("message_delete", (e) => {
      const d = JSON.parse(e.data);
      const before = state.messages.length;
      state.messages = state.messages.filter((x) => x.id !== d.message_id);
      if (state.messages.length !== before) renderMessages(false);
    });

    es.addEventListener("file_deleted", (e) => {
      const d = JSON.parse(e.data);
      const fid = Number(d.file_id);
      let changed = false;
      state.messages.forEach((m) => {
        if (m.attachment && Number(m.attachment.id) === fid) {
          m.attachment = null;
          changed = true;
        }
      });
      if (changed && state.activeView === "chat" && Number(state.activeChannelId) === Number(d.channel_id)) {
        renderMessages(false);
      }
      removeFileRowFromModal(fid);
    });

    es.addEventListener("file_restored", (e) => {
      const d = JSON.parse(e.data);
      const fid = Number(d.file_id);
      const msgIdSet = new Set((d.message_ids || []).map((id) => Number(id)));
      let changed = false;
      if (d.file) {
        state.messages.forEach((m) => {
          if (Number(m.attachment_file_id) === fid || msgIdSet.has(Number(m.id))) {
            m.attachment = d.file;
            m.attachment_file_id = fid;
            changed = true;
          }
        });
      }
      if (changed && state.activeView === "chat" && Number(state.activeChannelId) === Number(d.channel_id)) {
        renderMessages(false);
      }
      if (!$("channelFilesModal")?.classList.contains("hidden") && Number(state.activeChannelId) === Number(d.channel_id)) {
        openChannelFilesModal();
      }
    });

    es.addEventListener("file_purged", (e) => {
      const d = JSON.parse(e.data);
      const fid = Number(d.file_id);
      state.messages.forEach((m) => {
        if (Number(m.attachment_file_id) === fid) {
          m.attachment_file_id = null;
          m.attachment = null;
        }
      });
    });

    es.addEventListener("message_pin", (e) => {
      const d = JSON.parse(e.data);
      const m = state.messages.find((x) => x.id === d.message_id);
      if (m) {
        m.pinned = d.pinned;
        renderMessages(false);
      }
    });

    es.addEventListener("message_reaction", (e) => {
      const d = JSON.parse(e.data);
      const m = state.messages.find((x) => x.id === d.message_id);
      if (m) {
        m.reactions = d.reactions;
        renderMessages(false);
      }
    });

    es.addEventListener("poll_update", (e) => {
      const { poll } = JSON.parse(e.data);
      const m = state.messages.find((x) => x.id === poll.message_id);
      if (m) {
        m.poll = poll;
        renderMessages(false);
      }
    });

    es.addEventListener("typing_start", (e) => {
      const d = JSON.parse(e.data);
      if (Number(d.channel_id) !== Number(state.activeChannelId)) return;
      state.typingUsers[d.user_id] = { name: d.display_name || d.username, expires: Date.now() + 3500 };
      renderTypingIndicator();
    });

    es.addEventListener("channel_read", (e) => {
      const d = JSON.parse(e.data);
      const changed = upsertChannelRead(d);
      if (changed && state.activeView === "chat" && Number(state.activeChannelId) === Number(d.channel_id)) {
        renderMessages(false);
        const modal = $("seenByModal");
        if (modal && !modal.classList.contains("hidden") && state.seenByModalMsgId) {
          openSeenByModal(state.seenByModalMsgId);
        }
      }
    });

    es.addEventListener("presence_update", (e) => {
      const d = JSON.parse(e.data);
      const uid = Number(d.user_id);
      const patch = (u) => {
        const fields = [
          "display_name", "status", "last_seen", "custom_status", "custom_status_emoji",
          "pronouns", "bio", "avatar_color", "avatar_url",
          "banner_color", "banner_url", "banner_gradient",
          "avatar_decoration", "profile_theme_primary", "profile_theme_accent",
          "profile_effect", "badges"
        ];
        fields.forEach((f) => {
          if (d[f] !== undefined) u[f] = d[f];
        });
      };
      if (state.user && Number(state.user.id) === uid) patch(state.user);
      const existingAll = state.allUsers.filter((u) => Number(u.id) === uid);
      if (existingAll.length > 0) {
        existingAll.forEach(patch);
      } else if (d.username) {
        state.allUsers.push({
          id: uid,
          display_name: d.display_name || d.username,
          username: d.username,
          discriminator: d.discriminator || "0001",
          avatar_color: d.avatar_color || "#5865F2",
          banner_color: d.banner_color || d.avatar_color || "#5865F2",
          status: d.status || "online",
          last_seen: d.last_seen || Math.floor(Date.now() / 1000),
          custom_status: d.custom_status || "",
          badges: d.badges || [],
        });
      }
      state.friends.filter((u) => Number(u.id) === uid).forEach(patch);
      state.activeMembers.filter((u) => Number(u.id) === uid).forEach(patch);
      state.dms.filter((dm) => Number(dm.peer_id) === uid).forEach((dm) => {
        if (d.display_name !== undefined) dm.peer_display_name = d.display_name;
        if (d.status !== undefined) dm.peer_status = d.status;
        if (d.last_seen !== undefined) dm.peer_last_seen = d.last_seen;
        if (d.custom_status !== undefined) dm.peer_custom_status = d.custom_status;
        if (d.custom_status_emoji !== undefined) dm.peer_custom_status_emoji = d.custom_status_emoji;
        if (d.avatar_color !== undefined) dm.peer_avatar_color = d.avatar_color;
        if (d.avatar_url !== undefined) dm.peer_avatar_url = d.avatar_url;
        if (d.avatar_decoration !== undefined) dm.peer_avatar_decoration = d.avatar_decoration;
        if (d.banner_color !== undefined) dm.peer_banner_color = d.banner_color;
        if (d.banner_url !== undefined) dm.peer_banner_url = d.banner_url;
        if (d.banner_gradient !== undefined) dm.peer_banner_gradient = d.banner_gradient;
        if (d.pronouns !== undefined) dm.peer_pronouns = d.pronouns;
      });
      renderUserDock();
      renderSidebar();
      renderMembersList();
      if (state.activeView === "chat") renderMessages(false);
      if (state.activeView === "friends") renderFriendsView();
      updateOpenPresenceUi([uid]);
    });

    es.addEventListener("member_profile_updated", (e) => {
      const d = JSON.parse(e.data);
      const srv = getServerById(d.server_id);
      if (srv && state.user && Number(d.user_id) === Number(state.user.id)) {
        if (d.nickname !== undefined) srv.my_nickname = d.nickname;
        if (d.server_avatar_url !== undefined) srv.my_server_avatar_url = d.server_avatar_url;
      }
      if (Number(d.server_id) === Number(state.activeServerId)) {
        const mem = state.activeMembers.find((m) => Number(m.id) === Number(d.user_id));
        if (mem) {
          if (d.nickname !== undefined) mem.nickname = d.nickname;
          if (d.server_avatar_url !== undefined) mem.server_avatar_url = d.server_avatar_url;
        }
        state.messages.filter((m) => Number(m.user_id) === Number(d.user_id)).forEach((m) => {
          if (d.nickname !== undefined) m.server_nickname = d.nickname;
          if (d.server_avatar_url !== undefined) m.server_avatar_url = d.server_avatar_url;
        });
        renderMembersList();
        if (state.activeView === "chat") renderMessages(false);
      }
    });

    es.addEventListener("channel_created", (e) => {
      const { channel } = JSON.parse(e.data);
      if (!state.channels.some((c) => c.id === channel.id)) {
        state.channels.push(channel);
        renderSidebar();
      }
    });

    es.addEventListener("channel_deleted", (e) => {
      const { channel_id } = JSON.parse(e.data);
      state.channels = state.channels.filter((c) => c.id !== channel_id);
      if (Number(state.activeChannelId) === Number(channel_id)) {
        const fallback = state.channels.find((c) => c.server_id === state.activeServerId && c.type !== "voice");
        if (fallback) selectChannel(fallback.id);
      }
      renderSidebar();
    });

    es.addEventListener("friends_update", () => refreshBootstrapSilent());
    es.addEventListener("servers_directory_update", () => {
      if (state.activeView === "discover") loadDiscoverServers();
    });

    es.addEventListener("server_updated", (e) => {
      const d = JSON.parse(e.data);
      const srv = getServerById(d.server_id);
      if (srv) {
        if (d.name !== undefined) srv.name = d.name;
        if (d.description !== undefined) srv.description = d.description;
        if (d.require_approval !== undefined) srv.require_approval = d.require_approval;
        if (d.require_call_permission !== undefined) srv.require_call_permission = d.require_call_permission;
        if (d.icon_url !== undefined) srv.icon_url = d.icon_url;
        if (d.banner_url !== undefined) srv.banner_url = d.banner_url;
        if (d.banner_color !== undefined) srv.banner_color = d.banner_color;
        if (d.banner_gradient !== undefined) srv.banner_gradient = d.banner_gradient;
        renderGuildRail();
        renderSidebar();
        if (state.activeView === "discover") loadDiscoverServers();
        if (state.callPerm.open && Number(state.callPerm.serverId) === Number(d.server_id)) {
          refreshCallPermModalState();
        }
      }
    });

    es.addEventListener("server_roles_updated", (e) => {
      const d = JSON.parse(e.data);
      if (d.server_id && d.role_styles) {
        state.serverRoleStyles[String(d.server_id)] = d.role_styles;
        const srv = getServerById(d.server_id);
        if (srv) srv.role_styles = d.role_styles;
        if (Number(state.activeServerId) === Number(d.server_id)) {
          renderMembersList();
          if (state.activeView === "chat") renderMessages(false);
        }
      }
    });

    es.addEventListener("server_wiped", async (e) => {
      const d = JSON.parse(e.data || "{}");
      if (state.sse) {
        state.sse.close();
        state.sse = null;
      }
      await leaveRtcCall(true);
      closeCallPermissionModal();
      state.user = null;
      state.servers = [];
      state.channels = [];
      state.dms = [];
      state.messages = [];
      showAuthScreen(false);
      showToast(d.message || "All server files and databases were reset.", "danger");
    });

    es.addEventListener("join_request_created", (e) => {
      const d = JSON.parse(e.data);
      const srv = getServerById(d.server_id);
      if (srv) srv.pending_requests_count = (srv.pending_requests_count || 0) + 1;
      showToast(`${displayNameOf(d.user)} requested to join ${d.server_name}`, "info");
      playChime("msg");
      updateServerDropdownBadges();
      if (!$("serverSettingsModal").classList.contains("hidden") && Number(state.activeServerId) === Number(d.server_id)) {
        loadServerAdminData(d.server_id);
      }
    });

    es.addEventListener("join_request_resolved", (e) => {
      const d = JSON.parse(e.data);
      const srv = getServerById(d.server_id);
      if (srv && srv.pending_requests_count > 0) srv.pending_requests_count -= 1;
      updateServerDropdownBadges();
      if (state.activeView === "discover") loadDiscoverServers();
    });

    es.addEventListener("server_membership_granted", async (e) => {
      const d = JSON.parse(e.data);
      showToast(`You were added to ${d.server_name}!`, "success");
      playChime("voice");
      await refreshBootstrapSilent();
      if (state.activeView === "discover") loadDiscoverServers();
    });

    es.addEventListener("member_joined", (e) => {
      const d = JSON.parse(e.data);
      if (Number(d.server_id) === Number(state.activeServerId)) loadServerMembers(d.server_id);
    });

    es.addEventListener("member_role_updated", (e) => {
      const d = JSON.parse(e.data);
      if (Number(d.user_id) === Number(state.user.id)) {
        const srv = getServerById(d.server_id);
        if (srv) {
          srv.my_role = d.role;
          if (d.role === "mod" || d.role === "admin") srv.my_can_call = 1;
        }
      }
      if (Number(d.server_id) === Number(state.activeServerId)) {
        loadServerMembers(d.server_id);
        renderSidebar();
      }
    });

    es.addEventListener("member_removed", async (e) => {
      const d = JSON.parse(e.data);
      if (Number(d.user_id) === Number(state.user.id)) {
        showToast("You were removed from the server", "danger");
        await refreshBootstrapSilent();
        selectHome("friends");
      } else if (Number(d.server_id) === Number(state.activeServerId)) {
        loadServerMembers(d.server_id);
      }
    });

    es.addEventListener("rtc_permission_requested", (e) => {
      const d = JSON.parse(e.data);
      const srv = getServerById(d.server_id);
      if (srv) srv.pending_call_requests_count = (srv.pending_call_requests_count || 0) + 1;
      updateServerDropdownBadges();
      showCallPermRequestBanner(d);
      playChime("msg");
      if (!$("serverSettingsModal").classList.contains("hidden") && Number(state.activeServerId) === Number(d.server_id)) {
        loadServerAdminData(d.server_id);
      }
    });

    es.addEventListener("rtc_permission_updated", (e) => {
      const d = JSON.parse(e.data);
      const srv = getServerById(d.server_id);
      if (srv && srv.pending_call_requests_count > 0) {
        srv.pending_call_requests_count -= 1;
      }
      if (state.user && Number(d.user_id) === Number(state.user.id)) {
        if (srv) srv.my_can_call = d.can_call ? 1 : 0;
        if (d.can_call) {
          showToast(`Voice & video call permission granted in ${d.server_name || "server"}!`, "success");
          playChime("voice");
        } else if (d.denied) {
          showToast(`Voice & video call permission request declined in ${d.server_name || "server"}`, "danger");
        } else {
          showToast(`Voice & video call permission revoked in ${d.server_name || "server"}`, "info");
        }
        if (state.callPerm.open && Number(state.callPerm.serverId) === Number(d.server_id)) {
          state.callPerm.serverRequested = false;
          refreshCallPermModalState();
        }
      }
      updateServerDropdownBadges();
      if (!$("serverSettingsModal").classList.contains("hidden") && Number(state.activeServerId) === Number(d.server_id)) {
        loadServerAdminData(d.server_id);
      }
    });

    // Phase 3 Live SSE Events: GIF Vault, Custom Emojis, Stickers & Local Soundboard
    es.addEventListener("gif_vault_updated", (e) => {
      const d = JSON.parse(e.data);
      if (d.action === "add" && d.gif && !state.gifVault.some((g) => Number(g.id) === Number(d.gif.id))) {
        state.gifVault.unshift(d.gif);
      } else if (d.action === "delete") {
        state.gifVault = state.gifVault.filter((g) => Number(g.id) !== Number(d.gif_id));
      }
      if (state.activePickerTab === "gif" && !$("emoji-picker").classList.contains("hidden")) {
        renderGifVaultGrid();
      }
    });

    es.addEventListener("server_emojis_updated", (e) => {
      const d = JSON.parse(e.data);
      if (d.action === "add" && d.emoji && !state.customEmojis.some((x) => Number(x.id) === Number(d.emoji.id))) {
        state.customEmojis.push(d.emoji);
      } else if (d.action === "delete") {
        state.customEmojis = state.customEmojis.filter((x) => Number(x.id) !== Number(d.emoji_id));
      }
      renderEmojiGrid($("emoji-search-input")?.value || "");
      if (!$("serverSettingsModal").classList.contains("hidden") && Number(state.activeServerId) === Number(d.server_id)) {
        renderServerMediaTab(getServerById(d.server_id));
      }
      if (state.activeView === "chat") renderMessages(false);
    });

    es.addEventListener("server_stickers_updated", (e) => {
      const d = JSON.parse(e.data);
      if (d.action === "add" && d.sticker && !state.customStickers.some((x) => Number(x.id) === Number(d.sticker.id))) {
        state.customStickers.unshift(d.sticker);
      } else if (d.action === "delete") {
        state.customStickers = state.customStickers.filter((x) => Number(x.id) !== Number(d.sticker_id));
      }
      renderStickerPicker($("sticker-search-input")?.value || "");
      if (!$("serverSettingsModal").classList.contains("hidden") && Number(state.activeServerId) === Number(d.server_id)) {
        renderServerMediaTab(getServerById(d.server_id));
      }
    });

    es.addEventListener("server_soundboard_updated", (e) => {
      const d = JSON.parse(e.data);
      if (d.action === "add" && d.clip && !state.soundboardClips.some((x) => Number(x.id) === Number(d.clip.id))) {
        state.soundboardClips.unshift(d.clip);
      } else if (d.action === "delete") {
        state.soundboardClips = state.soundboardClips.filter((x) => Number(x.id) !== Number(d.clip_id));
      }
      renderSoundboardPicker();
      if (!$("serverSettingsModal").classList.contains("hidden") && Number(state.activeServerId) === Number(d.server_id)) {
        renderServerMediaTab(getServerById(d.server_id));
      }
    });

    es.addEventListener("soundboard_play", (e) => {
      const d = JSON.parse(e.data);
      const relevant =
        Number(d.channel_id) === Number(state.activeChannelId) ||
        Number(d.channel_id) === Number(state.rtc.channelId);
      if (relevant) playSoundboardClipLocal(d);
    });

    // Ultra-lightweight WebRTC P2P signaling events
    es.addEventListener("rtc_peer_joined", (e) => handleRtcPeerJoined(JSON.parse(e.data)));
    es.addEventListener("rtc_peer_left", (e) => handleRtcPeerLeft(JSON.parse(e.data)));
    es.addEventListener("rtc_peer_state", (e) => handleRtcPeerState(JSON.parse(e.data)));
    es.addEventListener("rtc_signal", (e) => handleRtcSignal(JSON.parse(e.data)));
  }

  async function refreshBootstrapSilent() {
    if (state.demoMode) return;
    try {
      const data = await api("/api/bootstrap");
      if (data.user) state.user = data.user;
      state.servers = data.servers || [];
      state.channels = data.channels || [];
      state.dms = data.dms || [];
      state.friends = data.friends || [];
      state.allUsers = data.all_users || [];
      state.rtc.rooms = data.rtc_rooms || {};
      const statusById = new Map(state.allUsers.map((u) => [Number(u.id), u.status]));
      state.activeMembers.forEach((m) => {
        if (statusById.has(Number(m.id))) m.status = statusById.get(Number(m.id));
      });
      renderGuildRail();
      renderUserDock();
      renderSidebar();
      renderMembersList();
      if (state.activeView === "friends") renderFriendsView();
    } catch (_) {}
  }

  // =========================================================================
  // RENDERING: GUILD RAIL, SIDEBAR, USER DOCK
  // =========================================================================
  function renderAll() {
    renderGuildRail();
    renderUserDock();
    renderSidebar();
    renderMembersList();
    renderRtcStage();
    updateVoiceDock();
  }

  function renderGuildRail() {
    const isHome = state.activeServerId === null && (state.activeView === "friends" || (state.activeView === "chat" && isDmActive()));
    $("wrap-rail-home").classList.toggle("is-active", isHome);
    $("rail-home").classList.toggle("active", isHome);

    $("wrap-rail-discover").classList.toggle("is-active", state.activeView === "discover");
    $("rail-discover").classList.toggle("active", state.activeView === "discover");

    const list = $("guilds-list");
    list.innerHTML = state.servers.map((srv) => {
      const active = state.activeView === "chat" && Number(state.activeServerId) === Number(srv.id);
      const srvChIds = state.channels.filter((c) => Number(c.server_id) === Number(srv.id)).map((c) => String(c.id));
      const unreadCount = srvChIds.reduce((sum, cid) => sum + (state.unread[cid] || 0), 0);
      const pendingStaff = canManageServer(srv)
        ? (srv.pending_requests_count || 0) + (srv.pending_call_requests_count || 0)
        : 0;
      const badgeTotal = unreadCount + pendingStaff;
      const hasImg = isSafeMediaUrl(srv.icon_url);
      const bgStyle = !hasImg && active ? `background:${escapeAttr(srv.banner_color || "#5865F2")};` : "";
      const inner = hasImg
        ? `<img class="guild-btn-img" src="${escapeAttr(srv.icon_url)}" alt="${escapeAttr(srv.name)}" />`
        : escapeHtml(srv.icon || initials(srv.name));
      return `
        <div class="guild-item-wrap ${active ? "is-active" : ""} ${badgeTotal > 0 ? "has-unread" : ""}">
          <span class="guild-pill"></span>
          <button class="guild-btn ${active ? "active" : ""}" style="${bgStyle}" data-server-id="${srv.id}" data-tooltip="${escapeAttr(srv.name)}" type="button">
            ${inner}
            ${badgeTotal > 0 ? `<span class="guild-badge">${badgeTotal > 99 ? "99+" : badgeTotal}</span>` : ""}
          </button>
        </div>
      `;
    }).join("");
  }

  function renderUserDock() {
    if (!state.user) return;
    const dn = displayNameOf(state.user);
    const slot = $("dock-avatar-slot");
    if (slot) {
      slot.outerHTML = renderAvatarHtml(state.user, "size-32", {
        status: state.user.status,
        cutout: "cutout-dock",
        serverContext: false,
      }).replace(`<div class="avatar-wrap size-32">`, `<div id="dock-avatar-slot" class="avatar-wrap size-32">`);
    }
    $("dock-username").textContent = dn;
    const cs = [state.user.custom_status_emoji, state.user.custom_status].filter(Boolean).join(" ").trim();
    $("dock-subtext").textContent = cs || handleOf(state.user);
  }

  function updateServerDropdownBadges() {
    const srv = getServerById(state.activeServerId);
    const staff = canManageServer(srv);
    $("dd-server-settings").classList.toggle("hidden", !staff);
    $("dd-server-branding").classList.toggle("hidden", !staff);
    $("dd-server-media").classList.toggle("hidden", !staff);
    $("dd-create-channel").classList.toggle("hidden", !staff);
    const count = staff ? ((srv?.pending_requests_count || 0) + (srv?.pending_call_requests_count || 0)) : 0;
    const badge = $("dd-pending-badge");
    badge.textContent = String(count);
    badge.classList.toggle("hidden", count === 0);
    renderGuildRail();
  }

  function renderSidebar() {
    const scroller = $("sidebar-scroller");
    const headerTitle = $("sidebar-title");
    const chevron = $("sidebar-chevron");
    const bannerWrap = $("sidebar-banner-header");
    const bannerBg = $("sidebar-banner-bg");

    if (state.activeServerId !== null) {
      const srv = getServerById(state.activeServerId);
      headerTitle.textContent = srv ? srv.name : "Server";
      chevron.classList.remove("hidden");
      $("dd-leave-label").textContent = srv && Number(srv.owner_id) === Number(state.user?.id) ? "Delete Server" : "Leave Server";
      updateServerDropdownBadges();

      const hasBanner = Boolean(srv && (isSafeMediaUrl(srv.banner_url) || isSafeCssGradient(srv.banner_gradient)));
      bannerWrap.classList.toggle("has-banner", hasBanner);
      if (hasBanner) {
        applyBannerStyle(bannerBg, srv);
      } else {
        bannerBg.style.backgroundImage = "";
        bannerBg.style.backgroundColor = "";
      }

      const chs = state.channels.filter((c) => Number(c.server_id) === Number(state.activeServerId));
      const grouped = new Map();
      chs.forEach((ch) => {
        const cat = ch.category || (ch.type === "voice" ? "VOICE CHANNELS" : "TEXT CHANNELS");
        if (!grouped.has(cat)) grouped.set(cat, []);
        grouped.get(cat).push(ch);
      });

      const staff = canManageServer(srv);
      let html = "";
      for (const [cat, items] of grouped.entries()) {
        const collapsed = state.collapsedCategories.has(`${state.activeServerId}:${cat}`);
        html += `
          <div class="category-group ${collapsed ? "collapsed" : ""}" data-category="${escapeAttr(cat)}">
            <div class="category-row" data-toggle-cat="${escapeAttr(cat)}">
              <div class="category-left">
                <svg class="category-chevron" width="12" height="12"><use href="#icon-chevron"/></svg>
                <span>${escapeHtml(cat)}</span>
              </div>
              ${staff ? `<button class="category-add-btn" type="button" data-add-cat="${escapeAttr(cat)}" title="Create Channel"><svg width="14" height="14"><use href="#icon-plus"/></svg></button>` : ""}
            </div>
            <div class="category-channels">
        `;
        for (const ch of items) {
          const isVoice = ch.type === "voice";
          const active = (state.activeView === "chat" && Number(state.activeChannelId) === Number(ch.id)) || (isVoice && Number(state.rtc.channelId) === Number(ch.id));
          const unread = state.unread[String(ch.id)] || 0;
          const iconId = ch.type === "announcement" ? "#icon-megaphone" : isVoice ? "#icon-speaker" : "#icon-hash";
          const canDeleteCh = staff && !isLastTextChannel(ch);
          html += `
            <div class="channel-row ${active ? "active" : ""} ${unread > 0 ? "has-unread" : ""}" data-ch-id="${ch.id}" data-ch-type="${ch.type}">
              <svg class="channel-row-icon" width="18" height="18"><use href="${iconId}"/></svg>
              <span class="channel-row-label">${escapeHtml(ch.name)}</span>
              ${unread > 0 ? `<span class="channel-unread-num">${unread}</span>` : ""}
              ${canDeleteCh ? `<button class="channel-del-btn" type="button" data-del-ch="${ch.id}" title="Delete Channel"><svg width="14" height="14"><use href="#icon-trash"/></svg></button>` : ""}
            </div>
          `;
          if (isVoice) {
            const peers = state.rtc.rooms[String(ch.id)] || [];
            if (peers.length > 0) {
              html += `<div class="voice-occupants">`;
              for (const p of peers) {
                const fullP = getUserById(p.id) || p;
                const pName = fullP.nickname || displayNameOf(fullP);
                const isSelf = Number(p.id) === Number(state.user?.id);
                const speaking = isSelf ? state.rtc.localSpeaking : Boolean(state.rtc.peers[p.id]?.speaking);
                html += `
                  <div class="voice-occupant">
                    ${renderAvatarHtml(fullP, "size-24", { noDecoration: true }).replace("avatar-circle", `avatar-circle ${speaking ? "voice-speaking-ring" : ""}`)}
                    <span>${escapeHtml(pName)}</span>
                  </div>
                `;
              }
              html += `</div>`;
            }
          }
        }
        html += `</div></div>`;
      }
      scroller.innerHTML = html;
    } else {
      headerTitle.textContent = "NetPyS";
      chevron.classList.add("hidden");
      $("server-dropdown").classList.add("hidden");
      bannerWrap.classList.remove("has-banner");
      bannerBg.style.backgroundImage = "";

      const pendingIn = state.friends.filter((f) => f.rel_status === "pending_in").length;
      let html = `
        <div class="channel-row ${state.activeView === "friends" ? "active" : ""}" data-home-nav="friends">
          <svg class="channel-row-icon" width="18" height="18"><use href="#icon-members"/></svg>
          <span class="channel-row-label">Friends</span>
          ${pendingIn > 0 ? `<span class="channel-unread-num">${pendingIn}</span>` : ""}
        </div>
        <div class="channel-row ${state.activeView === "discover" ? "active" : ""}" data-home-nav="discover">
          <svg class="channel-row-icon" width="18" height="18"><use href="#icon-compass"/></svg>
          <span class="channel-row-label">Discover LAN Servers</span>
        </div>
        <div class="category-row" style="cursor:default;">
          <div class="category-left"><span>DIRECT MESSAGES</span></div>
        </div>
      `;

      if (state.dms.length === 0) {
        html += `<div style="padding:10px 8px;font-size:12.5px;color:var(--text-muted);">No DMs yet. Click any user or Friends to start a private chat or P2P call.</div>`;
      } else {
        for (const dm of state.dms) {
          const active = state.activeView === "chat" && Number(state.activeChannelId) === Number(dm.id);
          const unread = state.unread[String(dm.id)] || 0;
          const dn = displayNameOf(dm);
          const inCall = (state.rtc.rooms[String(dm.id)] || []).length > 0;
          const isOnline = dm.peer_status === "online";
          const dmStatus = [dm.peer_custom_status_emoji, dm.peer_custom_status].filter(Boolean).join(" ").trim();
          const subLine = inCall
            ? "In P2P Call"
            : isOnline
            ? (dmStatus || "Online")
            : formatLastSeen(resolveLastSeenTs(dm), dm.peer_status);
          const subCls = !inCall && isOnline && !dmStatus ? "is-online" : (!inCall && !isOnline ? "is-last-seen" : "");
          html += `
            <div class="dm-row ${active ? "active" : ""}" data-dm-id="${dm.id}">
              ${renderAvatarHtml(dm, "size-32", { status: dm.peer_status, cutout: "cutout-sidebar", serverContext: false })}
              <div class="dm-row-meta">
                <div class="dm-row-name">${escapeHtml(dn)}</div>
                <div class="dm-row-status ${subCls}">${escapeHtml(subLine)}</div>
              </div>
              ${unread > 0 ? `<span class="channel-unread-num">${unread}</span>` : ""}
            </div>
          `;
        }
      }
      scroller.innerHTML = html;
    }
  }

  function isDmActive() {
    return state.dms.some((d) => Number(d.id) === Number(state.activeChannelId));
  }

  function getActiveDm() {
    return state.dms.find((d) => Number(d.id) === Number(state.activeChannelId)) || null;
  }

  // =========================================================================
  // NAVIGATION: SERVERS, CHANNELS, HOME, DISCOVER
  // =========================================================================
  function triggerPanelTransition(el, cls = "stage-transition-in") {
    if (!el) return;
    el.classList.remove(cls);
    // Double-rAF avoids synchronous forced layout while cleanly restarting CSS animation
    requestAnimationFrame(() => {
      el.classList.add(cls);
      const onEnd = () => el.classList.remove(cls);
      el.addEventListener("animationend", onEnd, { once: true });
    });
  }

  function isFeedNearBottom(feed, threshold = 180) {
    if (!feed) return true;
    return feed.scrollHeight - feed.scrollTop - feed.clientHeight <= threshold;
  }

  function setStageView(view) {
    const changed = state.activeView !== view;
    state.activeView = view;
    $("view-chat").classList.toggle("hidden", view !== "chat");
    $("view-friends").classList.toggle("hidden", view !== "friends");
    $("view-discover").classList.toggle("hidden", view !== "discover");
    if (changed) {
      const target = view === "chat" ? $("message-feed") : view === "friends" ? $("view-friends") : $("view-discover");
      triggerPanelTransition(target, "stage-transition-in");
    }
    renderGuildRail();
    renderSidebar();
    updateMemberSidebarVisibility();
  }

  function updateMemberSidebarVisibility() {
    const show = state.membersVisible && state.activeView === "chat" && state.activeServerId !== null;
    $("app-shell").classList.toggle("members-hidden", !show);
    $("btn-toggle-members").classList.toggle("active", state.membersVisible);
  }

  async function selectServer(serverId) {
    const switchedServer = Number(state.activeServerId) !== Number(serverId);
    state.activeServerId = Number(serverId);
    closeFloatingSurface("server-dropdown");
    setStageView("chat");
    if (switchedServer) {
      triggerPanelTransition($("sidebar-scroller"), "sidebar-transition-in");
    }
    await loadServerMembers(serverId);
    const chs = state.channels.filter((c) => Number(c.server_id) === Number(serverId));
    const currentInSrv = chs.find((c) => Number(c.id) === Number(state.activeChannelId) && c.type !== "voice");
    const firstText = currentInSrv || chs.find((c) => c.type !== "voice") || chs[0];
    if (firstText) {
      if (firstText.type === "voice") {
        openCallPermissionModal(firstText.id, firstText.name, false, null, false, Number(firstText.server_id));
      } else {
        await selectChannel(firstText.id);
      }
    }
    closeMobileDrawers();
  }

  function selectHome(sub = "friends") {
    const wasInServer = state.activeServerId !== null;
    state.activeServerId = null;
    closeFloatingSurface("server-dropdown");
    setStageView(sub);
    if (wasInServer) {
      triggerPanelTransition($("sidebar-scroller"), "sidebar-transition-in");
    }
    if (sub === "friends") renderFriendsView();
    if (sub === "discover") loadDiscoverServers();
    closeMobileDrawers();
  }

  async function selectChannel(channelId) {
    const switchedChannel = Number(state.activeChannelId) !== Number(channelId) || state.activeView !== "chat";
    state.activeChannelId = Number(channelId);
    state.isSearching = false;
    state.searchQuery = "";
    $("channel-search-input").value = "";
    $("btn-clear-search").classList.add("hidden");
    $("search-mag-icon").classList.remove("hidden");
    $("search-results-bar").classList.add("hidden");
    cancelReply();
    clearPendingAttachment();
    state.typingUsers = {};
    renderTypingIndicator();

    const dm = getActiveDm();
    const ch = state.channels.find((c) => Number(c.id) === Number(channelId));
    if (dm) {
      state.activeServerId = null;
      const dn = displayNameOf(dm);
      $("stage-icon").innerHTML = `<use href="#icon-chat"/>`;
      $("stage-title").textContent = dn;
      renderDmHeaderPresence(dm);
      $("composer-input").placeholder = `Message ${dn}`;
      $("btn-dm-voice-call").classList.remove("hidden");
      $("btn-dm-video-call").classList.remove("hidden");
    } else if (ch) {
      state.activeServerId = Number(ch.server_id);
      const iconId = ch.type === "announcement" ? "#icon-megaphone" : "#icon-hash";
      $("stage-icon").innerHTML = `<use href="${iconId}"/>`;
      $("stage-title").textContent = ch.name;
      $("stage-topic").textContent = ch.topic || "Encrypted NetPyS channel";
      $("composer-input").placeholder = `Message #${ch.name}`;
      $("btn-dm-voice-call").classList.add("hidden");
      $("btn-dm-video-call").classList.add("hidden");
    }

    setStageView("chat");
    delete state.unread[String(channelId)];
    renderGuildRail();
    renderSidebar();
    renderRtcStage();

    if (state.demoMode) {
      state.messages = (demoStore.messagesByChannel[channelId] || []).slice();
      if (!state.channelReads[String(channelId)] && demoStore.readsByChannel[channelId]) {
        state.channelReads[String(channelId)] = demoStore.readsByChannel[channelId].map((r) => ({ ...r }));
      }
      renderMessages(true);
      if (switchedChannel) triggerPanelTransition($("message-feed"), "stage-transition-in");
      const last = state.messages[state.messages.length - 1];
      if (last) markChannelRead(channelId, last.id);
    } else {
      try {
        const data = await api(`/api/channels/${channelId}/messages`);
        state.messages = data.messages || [];
        state.channelReads[String(channelId)] = Array.isArray(data.reads) ? data.reads : [];
        renderMessages(true);
        if (switchedChannel) triggerPanelTransition($("message-feed"), "stage-transition-in");
        const last = state.messages[state.messages.length - 1];
        if (last) markChannelRead(channelId, last.id);
      } catch (err) {
        showToast(err.message, "danger");
      }
    }
    closeMobileDrawers();
  }

  async function markChannelRead(channelId, lastMessageId) {
    delete state.unread[String(channelId)];
    if (!lastMessageId) return;
    if (state.demoMode) {
      if (state.user) {
        const rec = {
          channel_id: Number(channelId),
          user_id: state.user.id,
          last_read_msg_id: Number(lastMessageId),
          read_at: Math.floor(Date.now() / 1000),
          display_name: displayNameOf(state.user),
          username: state.user.username,
          avatar_color: state.user.avatar_color,
          avatar_url: state.user.avatar_url || "",
        };
        upsertChannelRead(rec);
        demoStore.readsByChannel[channelId] = (state.channelReads[String(channelId)] || []).map((r) => ({ ...r }));
      }
      return;
    }
    try {
      const res = await api(`/api/channels/${channelId}/read`, { method: "POST", body: { last_message_id: lastMessageId } });
      if (res?.read) upsertChannelRead(res.read);
    } catch (_) {}
  }

  async function loadServerMembers(serverId) {
    if (state.demoMode) {
      state.activeMembers = (demoStore.membersByServer[serverId] || []).slice();
      renderMembersList();
      triggerPanelTransition($("member-list-content"), "members-transition-in");
      return;
    }
    try {
      const data = await api(`/api/servers/${serverId}/members`);
      state.activeMembers = data.members || [];
      renderMembersList();
      triggerPanelTransition($("member-list-content"), "members-transition-in");
    } catch (_) {}
  }

  // =========================================================================
  // MESSAGE FEED RENDERING (BLOCK FLOW — ZERO VERTICAL OVERLAP)
  // =========================================================================
  function renderMessages(scrollBottom = false, opts = {}) {
    const feed = $("message-feed");
    const animateMsgId = opts && opts.animateMsgId ? Number(opts.animateMsgId) : null;
    const smoothScroll = Boolean(opts && opts.smooth);
    const dm = getActiveDm();
    const ch = state.channels.find((c) => Number(c.id) === Number(state.activeChannelId));

    let heroHtml = "";
    if (!state.isSearching) {
      if (dm) {
        const dn = displayNameOf(dm);
        heroHtml = `
          <div class="channel-welcome-hero">
            <div class="welcome-badge-circle" style="background:${escapeAttr(dm.peer_avatar_color || "#5865F2")};font-size:24px;font-weight:700;">${escapeHtml(initials(dn))}</div>
            <h3>${escapeHtml(dn)}</h3>
            <p>Private encrypted direct message with <strong>${escapeHtml(handleOf(dm))}</strong>. Files shared here stay strictly private to this DM.</p>
          </div>
        `;
      } else if (ch) {
        const iconId = ch.type === "announcement" ? "#icon-megaphone" : "#icon-hash";
        heroHtml = `
          <div class="channel-welcome-hero">
            <div class="welcome-badge-circle"><svg width="32" height="32"><use href="${iconId}"/></svg></div>
            <h3>Welcome to #${escapeHtml(ch.name)}!</h3>
            <p>${escapeHtml(ch.topic || "Start of encrypted conversation history on NetPyS.")}</p>
          </div>
        `;
      }
    }

    if (state.messages.length === 0) {
      feed.innerHTML = heroHtml + `
        <div class="empty-state">
          <svg width="36" height="36"><use href="#icon-chat"/></svg>
          <p>${state.isSearching ? "No matching messages in this conversation." : "No messages yet. Say hello or attach a file below!"}</p>
        </div>
      `;
      return;
    }

    let html = heroHtml;
    let lastDate = "";
    let prevMsg = null;
    const srv = getServerById(state.activeServerId);
    const staffCanModerate = canManageServer(srv);
    const isServerChat = !dm && state.activeServerId !== null;
    const channelReads = getChannelReads(state.activeChannelId);

    // Precompute WhatsApp-style Seen By watermarks for server channels & latest seen DM outgoing msg
    const watermarkReadersByMsg = new Map();
    let latestDmSeenMsgId = null;
    let latestDmSeenAt = 0;

    if (!state.isSearching && state.messages.length > 0) {
      if (dm) {
        const peerRead = channelReads.find((r) => Number(r.user_id) === Number(dm.peer_id));
        if (peerRead && Number(peerRead.last_read_msg_id || 0) > 0) {
          for (let i = state.messages.length - 1; i >= 0; i--) {
            const m = state.messages[i];
            if (state.user && Number(m.user_id) === Number(state.user.id) && Number(m.id) <= Number(peerRead.last_read_msg_id)) {
              latestDmSeenMsgId = Number(m.id);
              latestDmSeenAt = Number(peerRead.read_at || 0);
              break;
            }
          }
        }
      } else if (isServerChat) {
        for (const r of channelReads) {
          if (state.user && Number(r.user_id) === Number(state.user.id)) continue;
          const rLastId = Number(r.last_read_msg_id || 0);
          if (rLastId <= 0) continue;
          let targetMsgId = null;
          for (let i = state.messages.length - 1; i >= 0; i--) {
            const m = state.messages[i];
            if (Number(m.id) <= rLastId && Number(m.user_id) !== Number(r.user_id)) {
              targetMsgId = Number(m.id);
              break;
            }
          }
          if (targetMsgId !== null) {
            if (!watermarkReadersByMsg.has(targetMsgId)) watermarkReadersByMsg.set(targetMsgId, []);
            watermarkReadersByMsg.get(targetMsgId).push(r);
          }
        }
      }
    }

    for (const msg of state.messages) {
      const dateStr = formatDateHeader(msg.created_at);
      if (dateStr !== lastDate) {
        html += `<div class="date-divider">${escapeHtml(dateStr)}</div>`;
        lastDate = dateStr;
        prevMsg = null;
      }

      const grouped =
        prevMsg &&
        Number(prevMsg.user_id) === Number(msg.user_id) &&
        !msg.reply_preview &&
        msg.created_at - prevMsg.created_at < 300;

      const isMine = state.user && Number(msg.user_id) === Number(state.user.id);
      const canDelete = isMine || staffCanModerate;
      const mentioned = state.user && msg.content && msg.content.toLowerCase().includes(`@${state.user.username.toLowerCase()}`);
      const authorObj = getUserById(msg.user_id);
      const authorName =
        (state.activeServerId !== null && (msg.server_nickname || authorObj?.nickname)) ||
        displayNameOf(authorObj || msg);
      const roleStyle = state.activeServerId !== null ? getMemberRoleStyle(msg, state.activeServerId) : null;
      const msgReaders = getReadersForMessage(state.activeChannelId, msg);
      const isSeen = msgReaders.length > 0;
      const receiptTitle = dm
        ? (isSeen ? `Seen ${formatSeenTimestamp(msgReaders[0].read_at)}` : "Sent")
        : (isSeen ? `Seen by ${msgReaders.length} — click for info` : "Sent — click for info");
      const receiptHtml = isMine
        ? `<button type="button" class="msg-receipt ${isSeen ? "is-seen" : "is-sent"} ${grouped ? "is-grouped-receipt" : ""}" data-seen-msg-id="${msg.id}" title="${escapeAttr(receiptTitle)}" aria-label="${escapeAttr(receiptTitle)}"><svg width="15" height="15"><use href="${isSeen ? "#icon-check-double" : "#icon-check"}"/></svg></button>`
        : "";

      let rowClass = "msg-row";
      if (!grouped) rowClass += " has-header";
      if (msg.reply_preview) rowClass += " has-reply";
      if (mentioned) rowClass += " is-mentioned";
      if (animateMsgId && Number(msg.id) === animateMsgId) rowClass += " is-sse-new";

      html += `<div class="${rowClass}" id="msg-${msg.id}" data-msg-id="${msg.id}">`;

      // Floating Hover Toolbar (Inline SVG Icons)
      html += `
        <div class="msg-hover-toolbar">
          <button class="toolbar-btn" type="button" data-action="quick-react" data-msg-id="${msg.id}" data-emoji="👍" title="React 👍">👍</button>
          <button class="toolbar-btn" type="button" data-action="quick-react" data-msg-id="${msg.id}" data-emoji="🔥" title="React 🔥">🔥</button>
          <button class="toolbar-btn" type="button" data-action="emoji-react" data-msg-id="${msg.id}" title="Add Reaction"><svg width="16" height="16"><use href="#icon-smile"/></svg></button>
          <button class="toolbar-btn" type="button" data-action="reply" data-msg-id="${msg.id}" title="Reply"><svg width="16" height="16"><use href="#icon-reply"/></svg></button>
          <button class="toolbar-btn" type="button" data-action="seen-by" data-msg-id="${msg.id}" title="${dm ? "Message Info" : "Seen By"}"><svg width="16" height="16"><use href="#icon-check-double"/></svg></button>
          <button class="toolbar-btn" type="button" data-action="pin" data-msg-id="${msg.id}" title="${msg.pinned ? "Unpin" : "Pin"} Message"><svg width="15" height="15"><use href="#icon-pin"/></svg></button>
          ${isMine ? `<button class="toolbar-btn" type="button" data-action="edit" data-msg-id="${msg.id}" title="Edit"><svg width="15" height="15"><use href="#icon-edit"/></svg></button>` : ""}
          ${canDelete ? `<button class="toolbar-btn danger" type="button" data-action="delete" data-msg-id="${msg.id}" title="Delete"><svg width="15" height="15"><use href="#icon-trash"/></svg></button>` : ""}
        </div>
      `;

      // Reply Spine
      if (msg.reply_preview) {
        const rp = msg.reply_preview;
        const rpName = displayNameOf(rp);
        html += `
          <div class="msg-reply-context" data-jump-msg="${rp.id}">
            <span class="reply-mini-avatar" style="background:${escapeAttr(rp.avatar_color || "#5865F2")}">${escapeHtml(initials(rpName))}</span>
            <span class="reply-mini-author">@${escapeHtml(rpName)}</span>
            <span class="reply-mini-snippet">${escapeHtml(rp.content || "Attachment")}</span>
          </div>
        `;
      }

      if (!grouped) {
        html += `
          <div class="msg-gutter-avatar" data-user-popout="${msg.user_id}">
            ${renderAvatarHtml(msg, "size-40", { label: authorName, serverContext: state.activeServerId !== null })}
          </div>
          <div class="msg-header">
            <span class="msg-author" data-user-popout="${msg.user_id}">${renderStyledRoleName(authorName, roleStyle, { showIcon: true, iconSize: 14 })}</span>
            <span class="msg-time">${escapeHtml(formatTime(msg.created_at))}</span>
            ${receiptHtml}
            ${msg.pinned ? `<span class="msg-pin-flag"><svg width="11" height="11"><use href="#icon-pin"/></svg>Pinned</span>` : ""}
          </div>
        `;
      } else {
        html += `<span class="msg-gutter-time">${escapeHtml(formatTime(msg.created_at))}</span>`;
      }

      // Message Body or Inline Edit Form
      if (Number(state.editingMsgId) === Number(msg.id)) {
        html += `
          <div class="msg-edit-box">
            <input class="msg-edit-input" id="edit-input-${msg.id}" type="text" value="${escapeAttr(msg.content)}" />
            <div class="msg-edit-hint">
              escape to <button type="button" data-cancel-edit="1">cancel</button> · enter to <button type="button" data-save-edit="${msg.id}">save</button>
            </div>
          </div>
        `;
      } else if (msg.content) {
        html += `<div class="msg-body">${renderMarkdown(msg.content)}${msg.edited ? `<span class="msg-edited-tag">(edited)</span>` : ""}${grouped ? receiptHtml : ""}</div>`;
      } else if (grouped && receiptHtml) {
        html += `<div class="msg-body">${receiptHtml}</div>`;
      }

      // Offline LAN GIF Embed with Hover Favorite Star & Lightbox Zoom
      if (msg.gif_url && isSafeMediaUrl(msg.gif_url)) {
        const gUrl = escapeAttr(msg.gif_url);
        const isFav = isGifFavoritedByUrl(msg.gif_url);
        html += `
          <div class="msg-gif-wrap">
            <img class="msg-gif-img" src="${gUrl}" alt="LAN GIF" data-lightbox-src="${gUrl}" data-lightbox-dl="${gUrl}" data-lightbox-name="netpys-gif" data-lightbox-gif="1" />
            <span class="msg-gif-badge">GIF</span>
            <button type="button" class="gif-star-btn ${isFav ? "is-fav" : ""}" data-fav-gif-url="${gUrl}" title="${isFav ? "Remove from Favorite GIFs" : "Add to Favorite GIFs"}" aria-label="Favorite GIF">
              <svg width="15" height="15"><use href="${isFav ? "#icon-star-filled" : "#icon-star"}"/></svg>
            </button>
          </div>
        `;
      }

      // Custom Server Sticker Embed
      if (msg.sticker && isSafeMediaUrl(msg.sticker.url)) {
        const sUrl = escapeAttr(msg.sticker.url);
        const sName = escapeAttr(msg.sticker.name || "Sticker");
        html += `
          <div class="msg-sticker-wrap">
            <img class="msg-sticker-img" src="${sUrl}" alt="${sName}" title="${sName}" data-lightbox-src="${sUrl}" data-lightbox-dl="${sUrl}" data-lightbox-name="${sName}" />
          </div>
        `;
      }

      // Scoped Attachment with Direct Download & 10s Undo Delete Option
      if (msg.attachment && isSafeMediaUrl(msg.attachment.url)) {
        html += renderAttachmentHtml(msg.attachment, msg);
      }

      // Interactive Poll
      if (msg.poll) {
        html += renderPollHtml(msg.poll);
      }

      // Reactions
      if (msg.reactions && msg.reactions.length > 0) {
        const groupedRx = new Map();
        msg.reactions.forEach((r) => {
          if (!groupedRx.has(r.emoji)) groupedRx.set(r.emoji, { count: 0, mine: false });
          const g = groupedRx.get(r.emoji);
          g.count++;
          if (state.user && Number(r.user_id) === Number(state.user.id)) g.mine = true;
        });
        html += `<div class="msg-reactions">`;
        for (const [emoji, info] of groupedRx.entries()) {
          html += `<button class="reaction-btn ${info.mine ? "reacted" : ""}" type="button" data-action="quick-react" data-msg-id="${msg.id}" data-emoji="${escapeAttr(emoji)}"><span>${escapeHtml(emoji)}</span><span>${info.count}</span></button>`;
        }
        html += `</div>`;
      }

      // WhatsApp-style Seen By Footer
      if (dm && latestDmSeenMsgId !== null && Number(msg.id) === latestDmSeenMsgId) {
        const seenLabel = latestDmSeenAt ? `Seen ${formatSeenTimestamp(latestDmSeenAt)}` : "Seen";
        html += `
          <button type="button" class="msg-seen-by-row is-dm-seen" data-seen-msg-id="${msg.id}" title="View message info">
            <span class="msg-seen-check"><svg width="14" height="14"><use href="#icon-check-double"/></svg></span>
            <span class="msg-seen-label">${escapeHtml(seenLabel)}</span>
          </button>
        `;
      } else if (isServerChat && watermarkReadersByMsg.has(Number(msg.id))) {
        const wmReaders = watermarkReadersByMsg.get(Number(msg.id));
        const shown = wmReaders.slice(0, 4);
        const firstNames = shown.slice(0, 2).map((r) => readerDisplayName(r, true).split(" ")[0]);
        const extraCount = wmReaders.length - firstNames.length;
        const namesLabel =
          extraCount > 0
            ? `Seen by ${firstNames.join(", ")} +${extraCount}`
            : `Seen by ${firstNames.join(", ")}`;
        html += `
          <button type="button" class="msg-seen-by-row" data-seen-msg-id="${msg.id}" title="View who saw this message">
            <span class="msg-seen-check"><svg width="13" height="13"><use href="#icon-check-double"/></svg></span>
            <span class="msg-seen-avatars">${shown.map((r) => renderMiniSeenAvatar(r, true)).join("")}</span>
            <span class="msg-seen-label">${escapeHtml(namesLabel)}</span>
          </button>
        `;
      }

      html += `</div>`;
      prevMsg = msg;
    }

    feed.innerHTML = html;
    bindAudioPlayersInFeed();

    if (state.editingMsgId) {
      const inp = $(`edit-input-${state.editingMsgId}`);
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    }

    if (scrollBottom) {
      if (smoothScroll && typeof feed.scrollTo === "function") {
        requestAnimationFrame(() => {
          feed.scrollTo({ top: feed.scrollHeight, behavior: "smooth" });
        });
      } else {
        feed.scrollTop = feed.scrollHeight;
      }
    }
  }

  function renderAttachmentHtml(att, msg = null) {
    const url = escapeAttr(att.url);
    const dlUrl = escapeAttr(att.download_url || att.url);
    const fname = escapeHtml(att.filename);
    const fsize = escapeHtml(formatBytes(att.filesize));
    const ftype = att.filetype || "";
    const canDel = Boolean(att.id && canDeleteChannelFile(att, msg));

    const dlBtn = `
      <a class="msg-att-dl-btn" href="${dlUrl}" download="${escapeAttr(att.filename)}" title="Download ${escapeAttr(att.filename)}">
        <svg width="17" height="17"><use href="#icon-download"/></svg>
        <span>Download</span>
      </a>
    `;

    const delBtn = canDel
      ? `
      <button type="button" class="msg-att-del-btn" data-delete-file="${escapeAttr(att.id)}" data-delete-filename="${escapeAttr(att.filename)}" title="Delete file from server (10s Undo)" aria-label="Delete ${escapeAttr(att.filename)}">
        <svg width="14" height="14"><use href="#icon-trash"/></svg>
      </button>
      `
      : "";

    const actionGroup = `<div class="msg-att-actions">${dlBtn}${delBtn}</div>`;

    if (ftype.startsWith("image/")) {
      return `
        <div class="msg-attachment">
          <div class="msg-att-media-wrap">
            <img class="msg-att-img" src="${url}" alt="${escapeAttr(att.filename)}" data-lightbox-src="${url}" data-lightbox-dl="${dlUrl}" data-lightbox-name="${escapeAttr(att.filename)}" />
            <div class="msg-att-media-bar">
              <div class="msg-att-media-meta">
                <div class="msg-att-card-name">${fname}</div>
                <div class="msg-att-card-size">${fsize}</div>
              </div>
              ${actionGroup}
            </div>
          </div>
        </div>
      `;
    }
    if (ftype.startsWith("video/")) {
      return `
        <div class="msg-attachment">
          <div class="msg-att-media-wrap">
            <video class="msg-att-video" src="${url}" controls playsinline preload="metadata"></video>
            <div class="msg-att-media-bar">
              <div class="msg-att-media-meta">
                <div class="msg-att-card-name">${fname}</div>
                <div class="msg-att-card-size">${fsize}</div>
              </div>
              ${actionGroup}
            </div>
          </div>
        </div>
      `;
    }
    if (ftype.startsWith("audio/")) {
      return `
        <div class="lc-audio-player" data-audio-player="1">
          <audio class="hidden" src="${url}" preload="metadata"></audio>
          <div class="lc-audio-top">
            <div class="lc-audio-title-wrap">
              <svg width="16" height="16"><use href="#icon-music"/></svg>
              <span class="lc-audio-name" title="${escapeAttr(att.filename)}">${fname}</span>
              <span class="lc-audio-size">${fsize}</span>
            </div>
            ${actionGroup}
          </div>
          <div class="lc-audio-controls">
            <button type="button" class="lc-audio-play-btn" data-audio-play="1" aria-label="Play audio">
              <svg width="15" height="15"><use href="#icon-play"/></svg>
            </button>
            <span class="lc-audio-time" data-audio-time="1">0:00 / 0:00</span>
            <div class="lc-audio-scrub" data-audio-scrub="1" role="slider" aria-label="Seek audio">
              <div class="lc-audio-track"><div class="lc-audio-fill" data-audio-fill="1"></div></div>
            </div>
            <button type="button" class="lc-audio-mute-btn" data-audio-mute="1" title="Mute / Unmute" aria-label="Toggle Mute">
              <svg width="15" height="15"><use href="#icon-speaker"/></svg>
            </button>
          </div>
        </div>
      `;
    }
    return `
      <div class="msg-attachment">
        <div class="msg-att-card">
          <svg class="msg-att-card-icon" width="24" height="24"><use href="#icon-file"/></svg>
          <div class="msg-att-card-info">
            <div class="msg-att-card-name">${fname}</div>
            <div class="msg-att-card-size">${fsize}</div>
          </div>
          ${actionGroup}
        </div>
      </div>
    `;
  }

  function renderPollHtml(poll) {
    const votes = poll.votes || {};
    const total = Object.values(votes).reduce((acc, arr) => acc + (arr ? arr.length : 0), 0);
    let optsHtml = "";
    (poll.options || []).forEach((opt, idx) => {
      const voters = votes[String(idx)] || [];
      const pct = total > 0 ? Math.round((voters.length / total) * 100) : 0;
      const voted = state.user && voters.includes(state.user.id);
      optsHtml += `
        <button class="poll-opt ${voted ? "voted" : ""}" type="button" data-poll-id="${poll.id}" data-poll-opt="${idx}">
          <span class="poll-opt-fill" style="width:${pct}%"></span>
          <span class="poll-opt-label">
            ${voted ? `<svg width="14" height="14" style="color:var(--accent)"><use href="#icon-check"/></svg>` : ""}
            <span>${escapeHtml(opt)}</span>
          </span>
          <span class="poll-opt-stats">${voters.length} · ${pct}%</span>
        </button>
      `;
    });
    return `
      <div class="poll-card">
        <div class="poll-head"><svg width="16" height="16"><use href="#icon-poll"/></svg><span>${escapeHtml(poll.question)}</span></div>
        <div class="poll-options">${optsHtml}</div>
        <div class="poll-footer"><span>${total} ${total === 1 ? "vote" : "votes"}</span><span>Click any option to vote</span></div>
      </div>
    `;
  }

  function renderTypingIndicator() {
    const now = Date.now();
    const active = Object.values(state.typingUsers).filter((t) => t.expires > now).map((t) => t.name);
    const el = $("typing-indicator");
    if (active.length === 0) {
      el.classList.add("hidden");
      return;
    }
    $("typing-text").textContent = active.length === 1 ? `${active[0]} is typing...` : `${active.slice(0, 2).join(", ")} are typing...`;
    el.classList.remove("hidden");
  }

  // =========================================================================
  // SEND MESSAGE, SLASH COMMANDS & SCOPED CHANNEL ATTACHMENTS
  // =========================================================================
  async function handleSendMessage() {
    if (!state.activeChannelId) return;
    const input = $("composer-input");
    let text = input.value.trim();
    if (!text && !state.pendingAttachment) return;

    $("slash-palette").classList.add("hidden");

    // Local slash commands
    if (text === "/clear") {
      input.value = "";
      autoGrowComposer();
      state.messages = [];
      renderMessages(false);
      showToast("Cleared local view", "info");
      return;
    }

    let pollPayload = null;
    if (text.startsWith("/poll ")) {
      const parts = text.slice(6).split("|").map((s) => s.trim()).filter(Boolean);
      if (parts.length < 3) {
        showToast("Format: /poll Question? | Option 1 | Option 2", "danger");
        return;
      }
      pollPayload = { question: parts[0], options: parts.slice(1, 7) };
      text = `Created a poll: **${parts[0]}**`;
    } else if (text.startsWith("/roll")) {
      const spec = (text.split(/\s+/)[1] || "1d6").toLowerCase();
      const match = spec.match(/^(\d{1,2})d(\d{1,3})$/);
      const count = match ? Math.min(20, Math.max(1, parseInt(match[1], 10))) : 1;
      const sides = match ? Math.min(1000, Math.max(2, parseInt(match[2], 10))) : 6;
      const rolls = Array.from({ length: count }, () => Math.floor(Math.random() * sides) + 1);
      const sum = rolls.reduce((a, b) => a + b, 0);
      text = `Rolled **${count}d${sides}**: \`[${rolls.join(", ")}]\` → **${sum}**`;
    } else if (text === "/coin") {
      const flip = Math.random() < 0.5 ? "Heads" : "Tails";
      text = `Flipped a coin → **${flip}**`;
    } else if (text.startsWith("/shrug")) {
      text = `${text.slice(6).trim()} ¯\\_(ツ)_/¯`.trim();
    } else if (text.startsWith("/me ")) {
      text = `*${text.slice(4).trim()}*`;
    }

    input.value = "";
    autoGrowComposer();

    const replyId = state.replyingTo ? state.replyingTo.id : null;
    const replyPreview = state.replyingTo ? { ...state.replyingTo } : null;
    const attachment = state.pendingAttachment ? { ...state.pendingAttachment } : null;
    cancelReply();
    clearPendingAttachment();

    if (state.demoMode) {
      const msg = {
        id: ++demoNextId,
        channel_id: state.activeChannelId,
        user_id: state.user.id,
        display_name: displayNameOf(state.user),
        username: state.user.username,
        discriminator: state.user.discriminator,
        avatar_color: state.user.avatar_color,
        content: text,
        reply_to_id: replyId,
        reply_preview: replyPreview,
        attachment: attachment,
        pinned: 0,
        edited: 0,
        created_at: Math.floor(Date.now() / 1000),
        reactions: [],
        poll: pollPayload
          ? {
              id: ++demoNextId,
              message_id: demoNextId - 1,
              question: pollPayload.question,
              options: pollPayload.options,
              votes: Object.fromEntries(pollPayload.options.map((_, i) => [String(i), []])),
              closed: 0,
            }
          : null,
      };
      if (msg.poll) msg.poll.message_id = msg.id;
      if (!demoStore.messagesByChannel[state.activeChannelId]) demoStore.messagesByChannel[state.activeChannelId] = [];
      demoStore.messagesByChannel[state.activeChannelId].push(msg);
      state.messages.push(msg);
      renderMessages(true, { smooth: true, animateMsgId: msg.id });
      return;
    }

    try {
      await api("/api/messages", {
        method: "POST",
        body: {
          channel_id: state.activeChannelId,
          content: text,
          reply_to_id: replyId,
          attachment_file_id: attachment ? attachment.id : null,
          poll: pollPayload,
        },
      });
    } catch (err) {
      showToast(err.message, "danger");
    }
  }

  async function handleChatFileSelect(file) {
    if (!file || !state.activeChannelId) return;
    if (state.demoMode) {
      const blobUrl = URL.createObjectURL(file);
      state.pendingAttachment = {
        id: ++demoNextId,
        filename: file.name,
        filesize: file.size,
        filetype: file.type || "application/octet-stream",
        url: blobUrl,
        download_url: blobUrl,
        uploader_id: state.user.id,
        display_name: displayNameOf(state.user),
        created_at: Math.floor(Date.now() / 1000),
      };
      $("pending-att-name").textContent = `${file.name} (${formatBytes(file.size)})`;
      $("pending-attachment-bar").classList.remove("hidden");
      showToast("File staged for this conversation (unlimited size)", "success");
      return;
    }

    const progBox = $("chat-upload-progress");
    const progLabel = $("upload-prog-label");
    const progPct = $("upload-prog-pct");
    const progFill = $("upload-prog-fill");
    progBox.classList.remove("hidden");
    progLabel.textContent = `Encrypting & uploading ${file.name} (${formatBytes(file.size)})...`;
    progPct.textContent = "0%";
    progFill.style.width = "0%";

    try {
      const data = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/files/upload", true);
        xhr.withCredentials = true;
        xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
        xhr.setRequestHeader("X-File-Name", encodeURIComponent(file.name));
        xhr.setRequestHeader("X-Channel-Id", String(state.activeChannelId));

        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable && ev.total > 0) {
            const pct = Math.min(100, Math.round((ev.loaded / ev.total) * 100));
            progPct.textContent = `${pct}% · ${formatBytes(ev.loaded)} / ${formatBytes(ev.total)}`;
            progFill.style.width = `${pct}%`;
          }
        };
        xhr.onload = () => {
          let parsed = {};
          try { parsed = JSON.parse(xhr.responseText || "{}"); } catch (_) {}
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(parsed);
          } else {
            reject(new Error(parsed.error || `Upload failed (${xhr.status})`));
          }
        };
        xhr.onerror = () => reject(new Error("Network error while uploading file"));
        xhr.send(file);
      });

      state.pendingAttachment = data.file;
      $("pending-att-name").textContent = `${data.file.filename} (${formatBytes(data.file.filesize)}) · Encrypted`;
      $("pending-attachment-bar").classList.remove("hidden");
      showToast("Encrypted file attached — send message to share", "success");
    } catch (err) {
      showToast(err.message, "danger");
    } finally {
      progBox.classList.add("hidden");
      progFill.style.width = "0%";
    }
  }

  function clearPendingAttachment() {
    state.pendingAttachment = null;
    $("pending-attachment-bar").classList.add("hidden");
    $("chat-file-input").value = "";
  }

  function cancelReply() {
    state.replyingTo = null;
    $("reply-preview-bar").classList.add("hidden");
  }

  function autoGrowComposer() {
    const el = $("composer-input");
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }

  // =========================================================================
  // SCOPED CHANNEL / DM FILES MODAL (NO GLOBAL VAULT)
  // =========================================================================
  function canDeleteChannelFile(fileObj, msg = null) {
    if (!state.user || !fileObj) return false;
    const uploaderId = fileObj.uploader_id ?? msg?.user_id;
    if (uploaderId && Number(uploaderId) === Number(state.user.id)) return true;
    const srv = getActiveServer();
    if (srv && canManageServer(srv)) return true;
    return false;
  }

  function removeFileRowFromModal(fileId) {
    const list = $("channel-files-list");
    if (!list) return;
    const row = list.querySelector(`[data-file-row-id="${CSS.escape(String(fileId))}"]`);
    if (row) row.remove();
    if (!list.querySelector(".channel-file-row")) {
      list.innerHTML = `
        <div class="empty-state">
          <svg width="34" height="34"><use href="#icon-paperclip"/></svg>
          <p>No files have been sent in this conversation yet.</p>
        </div>
      `;
    }
  }

  const pendingDemoFileDeletions = new Map();

  async function deleteServerFile(fileId, filename = "file") {
    const fid = Number(fileId);
    if (!fid) return;
    const labelName = String(filename || "file");
    const activeChId = Number(state.activeChannelId);

    if (state.demoMode) {
      const chMsgs = demoStore.messagesByChannel[activeChId] || [];
      const affected = [];
      chMsgs.forEach((m) => {
        if (m.attachment && Number(m.attachment.id) === fid) {
          affected.push({ msg: m, attachment: m.attachment });
          m.attachment = null;
        }
      });
      state.messages.forEach((m) => {
        if (m.attachment && Number(m.attachment.id) === fid) {
          if (!affected.some((a) => a.msg === m)) affected.push({ msg: m, attachment: m.attachment });
          m.attachment = null;
        }
      });
      renderMessages(false);
      removeFileRowFromModal(fid);

      const timer = setTimeout(() => {
        pendingDemoFileDeletions.delete(fid);
        affected.forEach(({ msg }) => {
          msg.attachment_file_id = null;
        });
      }, 10000);
      pendingDemoFileDeletions.set(fid, { timer, affected, channelId: activeChId });

      showToast("", "warning", {
        title: "Deleting File",
        countdownSeconds: 10,
        actionLabel: "Undo",
        formatMessage: (secs) => `"${labelName}" will be permanently deleted from this device in ${secs}s.`,
        onAction: () => {
          const rec = pendingDemoFileDeletions.get(fid);
          if (!rec) {
            showToast("Undo window already expired.", "danger");
            return;
          }
          clearTimeout(rec.timer);
          pendingDemoFileDeletions.delete(fid);
          rec.affected.forEach(({ msg, attachment }) => {
            msg.attachment = attachment;
            msg.attachment_file_id = fid;
          });
          if (Number(state.activeChannelId) === rec.channelId) {
            renderMessages(false);
            if (!$("channelFilesModal")?.classList.contains("hidden")) {
              openChannelFilesModal();
            }
          }
          showToast(`"${labelName}" was restored before deletion.`, "success", { title: "File Restored" });
        },
      });
      return;
    }

    try {
      const res = await api(`/api/files/${fid}`, { method: "DELETE" });
      const undoToken = res.undo_token || "";
      const undoSecs = Number(res.undo_seconds) || 10;
      const resolvedName = res.filename || labelName;

      // Immediately hide attachment in local chat & shared files modal while 10s timer runs on server
      const detached = [];
      state.messages.forEach((m) => {
        if (m.attachment && Number(m.attachment.id) === fid) {
          detached.push({ msg: m, attachment: m.attachment });
          m.attachment = null;
        }
      });
      if (detached.length > 0) renderMessages(false);
      removeFileRowFromModal(fid);

      showToast("", "warning", {
        title: "Deleting File",
        countdownSeconds: undoSecs,
        actionLabel: "Undo",
        formatMessage: (secs) => `"${resolvedName}" will be permanently deleted from this device in ${secs}s.`,
        onAction: async () => {
          try {
            const restored = await api(`/api/files/${fid}/undo`, {
              method: "POST",
              body: { undo_token: undoToken },
            });
            const restoredFile = restored.file;
            if (restoredFile) {
              const msgIdSet = new Set((restored.message_ids || []).map((id) => Number(id)));
              state.messages.forEach((m) => {
                if (Number(m.attachment_file_id) === fid || msgIdSet.has(Number(m.id))) {
                  m.attachment = restoredFile;
                  m.attachment_file_id = fid;
                }
              });
              renderMessages(false);
            } else if (detached.length > 0) {
              detached.forEach(({ msg, attachment }) => {
                msg.attachment = attachment;
              });
              renderMessages(false);
            }
            if (!$("channelFilesModal")?.classList.contains("hidden")) {
              openChannelFilesModal();
            }
            showToast(`"${resolvedName}" was restored before disk deletion.`, "success", { title: "File Restored" });
          } catch (undoErr) {
            showToast(undoErr.message || "Could not restore file", "danger");
          }
        },
      });
    } catch (err) {
      showToast(err.message || "Failed to delete file", "danger");
    }
  }

  async function openChannelFilesModal() {
    if (!state.activeChannelId) return;
    const dm = getActiveDm();
    const ch = state.channels.find((c) => Number(c.id) === Number(state.activeChannelId));
    $("channel-files-title").textContent = dm
      ? `Files in DM with ${displayNameOf(dm)}`
      : `Files in #${ch ? ch.name : "channel"}`;

    let files = [];
    if (state.demoMode) {
      const msgs = demoStore.messagesByChannel[state.activeChannelId] || [];
      files = msgs.filter((m) => m.attachment).map((m) => ({
        ...m.attachment,
        uploader_id: m.attachment.uploader_id ?? m.user_id,
        display_name: m.display_name || displayNameOf(state.user),
      })).reverse();
    } else {
      try {
        const data = await api(`/api/channels/${state.activeChannelId}/files`);
        files = data.files || [];
      } catch (err) {
        showToast(err.message, "danger");
        return;
      }
    }

    const list = $("channel-files-list");
    if (files.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <svg width="34" height="34"><use href="#icon-paperclip"/></svg>
          <p>No files have been sent in this conversation yet.</p>
        </div>
      `;
    } else {
      list.innerHTML = files.map((f) => {
        const safeUrl = isSafeMediaUrl(f.url) ? escapeAttr(f.url) : "#";
        const safeDl = isSafeMediaUrl(f.download_url || f.url) ? escapeAttr(f.download_url || f.url) : "#";
        const isImg = (f.filetype || "").startsWith("image/");
        const canDel = Boolean(f.id && canDeleteChannelFile(f));
        return `
          <div class="channel-file-row" data-file-row-id="${escapeAttr(f.id)}">
            <div class="channel-file-left">
              <div class="channel-file-thumb">
                ${isImg ? `<img src="${safeUrl}" alt="${escapeAttr(f.filename)}" data-lightbox-src="${safeUrl}" data-lightbox-dl="${safeDl}" data-lightbox-name="${escapeAttr(f.filename)}" />` : `<svg width="20" height="20"><use href="#icon-file"/></svg>`}
              </div>
              <div class="msg-att-card-info">
                <div class="msg-att-card-name">${escapeHtml(f.filename)}</div>
                <div class="msg-att-card-size">${escapeHtml(formatBytes(f.filesize))} · Shared by ${escapeHtml(f.display_name || f.username || "Member")}</div>
              </div>
            </div>
            <div class="channel-file-actions">
              <a class="msg-att-dl-btn" href="${safeDl}" download="${escapeAttr(f.filename)}">
                <svg width="17" height="17"><use href="#icon-download"/></svg>
                <span>Download</span>
              </a>
              ${canDel ? `
                <button type="button" class="msg-att-del-btn" data-delete-file="${escapeAttr(f.id)}" data-delete-filename="${escapeAttr(f.filename)}" title="Delete file from server (10s Undo)" aria-label="Delete ${escapeAttr(f.filename)}">
                  <svg width="14" height="14"><use href="#icon-trash"/></svg>
                </button>
              ` : ""}
            </div>
          </div>
        `;
      }).join("");
    }
    openModal("channelFilesModal");
  }

  // =========================================================================
  // PRE-CALL SERVER & BROWSER PERMISSION MODAL (VOICE + VIDEO AUTHORIZATION)
  // =========================================================================
  function isServerCallAuthorized(serverId) {
    if (!serverId) return true; // DMs always permitted between DM participants
    const srv = getServerById(serverId);
    if (!srv) return true;
    if (canManageServer(srv)) return true;
    if (!srv.require_call_permission) return true;
    return Boolean(srv.my_can_call);
  }

  function showCallPermRequestBanner(req) {
    state.rtc.pendingCallPermReq = req;
    const dn = displayNameOf(req.user);
    $("call-perm-req-avatar").textContent = initials(dn);
    $("call-perm-req-avatar").style.background = req.user?.avatar_color || "#5865F2";
    $("call-perm-req-name").textContent = dn;
    const kind = req.call_type === "video" ? "Video & Voice" : "Voice";
    $("call-perm-req-desc").textContent = `Requested ${kind} call permission in ${req.server_name || "server"}`;
    $("call-perm-request-banner").classList.remove("hidden");
  }

  function hideCallPermRequestBanner() {
    state.rtc.pendingCallPermReq = null;
    $("call-perm-request-banner").classList.add("hidden");
  }

  function stopCallPermPreview(keepStream = false) {
    if (state.callPerm.previewTimer) {
      clearInterval(state.callPerm.previewTimer);
      state.callPerm.previewTimer = null;
    }
    if (state.callPerm.previewCtx) {
      state.callPerm.previewCtx.close().catch(() => {});
      state.callPerm.previewCtx = null;
    }
    $("perm-mic-meter-fill").style.width = "0%";
    const pv = $("perm-preview-video");
    pv.srcObject = null;
    pv.classList.add("hidden");
    $("perm-preview-placeholder").classList.remove("hidden");
    if (!keepStream && state.callPerm.previewStream) {
      state.callPerm.previewStream.getTracks().forEach((t) => t.stop());
      state.callPerm.previewStream = null;
    }
  }

  function closeCallPermissionModal(keepStream = false) {
    stopCallPermPreview(keepStream);
    state.callPerm.open = false;
    closeModal("callPermissionModal");
  }

  function openCallPermissionModal(channelId, title, isDm = false, dmPeerId = null, preferredVideo = false, serverId = null) {
    stopCallPermPreview(false);
    const ch = state.channels.find((c) => Number(c.id) === Number(channelId));
    const resolvedServerId = isDm ? null : (serverId || (ch ? Number(ch.server_id) : state.activeServerId));

    state.callPerm.open = true;
    state.callPerm.channelId = Number(channelId);
    state.callPerm.serverId = resolvedServerId;
    state.callPerm.title = title;
    state.callPerm.isDm = Boolean(isDm);
    state.callPerm.dmPeerId = dmPeerId;
    state.callPerm.preferredVideo = Boolean(preferredVideo);
    state.callPerm.micGranted = false;
    state.callPerm.camGranted = false;
    state.callPerm.serverRequested = false;

    $("call-perm-title").textContent = title || "Voice & Video";
    $("call-perm-sub").textContent = isDm
      ? "Allow mic and camera access to start a call."
      : "Allow mic and camera access to join.";
    const dn = displayNameOf(state.user);
    $("perm-preview-avatar").textContent = initials(dn);
    $("perm-preview-avatar").style.background = state.user?.avatar_color || "#5865F2";
    $("perm-preview-caption").textContent = preferredVideo
      ? "Allow camera to preview video"
      : "Camera off";
    $("call-perm-error").classList.add("hidden");

    refreshCallPermModalState();
    openModal("callPermissionModal");
  }

  function refreshCallPermModalState() {
    const cp = state.callPerm;
    const srvCard = $("call-perm-server-card");
    const srvAllowed = cp.isDm ? true : isServerCallAuthorized(cp.serverId);

    if (cp.isDm || !cp.serverId) {
      srvCard.classList.add("hidden");
    } else {
      srvCard.classList.remove("hidden");
      const srv = getServerById(cp.serverId);
      const pill = $("call-perm-server-pill");
      const desc = $("call-perm-server-desc");
      const actions = $("call-perm-server-actions");
      const reqBtn = $("btn-request-server-call-perm");

      if (srvAllowed) {
        pill.textContent = "Allowed";
        pill.className = "perm-pill granted";
        desc.textContent = srv?.require_call_permission
          ? "You are authorized by this server to join voice and video calls."
          : "This server allows all members to join voice and video calls automatically.";
        actions.classList.add("hidden");
      } else if (cp.serverRequested) {
        pill.textContent = "Waiting for Admin/Mod";
        pill.className = "perm-pill pending";
        desc.textContent = "Permission request sent! As soon as an Admin or Mod approves you, the Join buttons below will unlock automatically.";
        actions.classList.remove("hidden");
        reqBtn.disabled = true;
        reqBtn.querySelector("span").textContent = "Permission Requested...";
      } else {
        pill.textContent = "Permission Required";
        pill.className = "perm-pill denied";
        desc.textContent = `${srv?.name || "This server"} requires Admin or Mod permission before members can chat using voice or video calling.`;
        actions.classList.remove("hidden");
        reqBtn.disabled = false;
        reqBtn.querySelector("span").textContent = "Ask Server Admin / Mod for Call Permission";
      }
    }

    const micPill = $("call-perm-mic-pill");
    micPill.textContent = cp.micGranted ? "Mic: Granted" : "Mic: Ask";
    micPill.className = `perm-pill ${cp.micGranted ? "granted" : "pending"}`;

    const camPill = $("call-perm-cam-pill");
    camPill.textContent = cp.camGranted ? "Cam: Granted" : "Cam: Ask";
    camPill.className = `perm-pill ${cp.camGranted ? "granted" : "pending"}`;

    $("btn-join-voice-confirmed").disabled = !srvAllowed;
    $("btn-join-video-confirmed").disabled = !srvAllowed;
  }

  async function requestCallPermDevices(wantVideo) {
    const errEl = $("call-perm-error");
    errEl.classList.add("hidden");

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      errEl.textContent = "This browser blocked mic/camera access. Open via HTTPS (or localhost) for full mic/camera, or join in Listen-Only mode.";
      errEl.classList.remove("hidden");
      return null;
    }

    stopCallPermPreview(false);
    try {
      const constraints = {
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: wantVideo
          ? { width: { ideal: 640, max: 960 }, height: { ideal: 360, max: 540 }, frameRate: { ideal: 20, max: 24 }, facingMode: state.rtc.facingMode }
          : false,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      state.callPerm.previewStream = stream;
      state.callPerm.micGranted = stream.getAudioTracks().length > 0;
      state.callPerm.camGranted = stream.getVideoTracks().length > 0;

      if (state.callPerm.camGranted) {
        const pv = $("perm-preview-video");
        pv.srcObject = stream;
        pv.classList.remove("hidden");
        pv.play().catch(() => {});
        $("perm-preview-placeholder").classList.add("hidden");
      } else {
        $("perm-preview-caption").textContent = "Microphone granted — speak to test your mic level";
      }

      // Live mic level meter
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx && stream.getAudioTracks().length > 0) {
          const ctx = new AudioCtx();
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          state.callPerm.previewCtx = ctx;
          const buf = new Uint8Array(analyser.frequencyBinCount);
          state.callPerm.previewTimer = setInterval(() => {
            analyser.getByteFrequencyData(buf);
            let sum = 0;
            for (let i = 0; i < buf.length; i++) sum += buf[i];
            const pct = Math.min(100, Math.round((sum / buf.length) * 1.9));
            $("perm-mic-meter-fill").style.width = `${pct}%`;
          }, 90);
        }
      } catch (_) {}

      refreshCallPermModalState();
      return stream;
    } catch (err) {
      errEl.textContent = err?.name === "NotAllowedError"
        ? "Permission denied in browser prompt. Please allow Microphone/Camera in Safari/Browser settings to speak or share video."
        : `Device access error: ${err?.message || "No microphone/camera available"}`;
      errEl.classList.remove("hidden");
      refreshCallPermModalState();
      return null;
    }
  }

  async function requestServerCallPermissionAction() {
    const cp = state.callPerm;
    if (!cp.channelId || cp.isDm) return;

    if (state.demoMode) {
      cp.serverRequested = true;
      refreshCallPermModalState();
      showToast("Call permission request sent to Server Admin (Maya Lin)...", "info");
      setTimeout(() => {
        const srv = getServerById(cp.serverId);
        if (srv) srv.my_can_call = 1;
        cp.serverRequested = false;
        showToast(`Maya Lin approved your Voice & Video call permission in ${srv?.name || "server"}!`, "success");
        playChime("voice");
        if (state.callPerm.open && Number(state.callPerm.serverId) === Number(cp.serverId)) {
          refreshCallPermModalState();
        }
      }, 1800);
      return;
    }

    try {
      const res = await api("/api/rtc/permission/request", {
        method: "POST",
        body: { channel_id: cp.channelId, video: cp.preferredVideo },
      });
      cp.serverRequested = true;
      refreshCallPermModalState();
      showToast(res.message || "Call permission request sent to Server Admins & Mods", "info");
    } catch (err) {
      showToast(err.message, "danger");
    }
  }

  async function confirmJoinFromPermModal(wantVideo) {
    const cp = state.callPerm;
    if (!cp.channelId) return;
    if (!cp.isDm && !isServerCallAuthorized(cp.serverId)) {
      showToast("Please request Server Admin/Mod call permission first", "danger");
      return;
    }

    // Acquire permissions directly inside the user click gesture if not already granted
    let stream = cp.previewStream;
    const needVideoTrack = wantVideo && (!stream || stream.getVideoTracks().length === 0);
    const needAudioTrack = !stream || stream.getAudioTracks().length === 0;
    if ((needAudioTrack || needVideoTrack) && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      stream = await requestCallPermDevices(wantVideo);
    }

    const chId = cp.channelId;
    const title = cp.title;
    const isDm = cp.isDm;
    const dmPeerId = cp.dmPeerId;
    const handedStream = state.callPerm.previewStream;
    state.callPerm.previewStream = null;
    closeCallPermissionModal(true);

    await joinRtcCall(chId, title, isDm, dmPeerId, wantVideo, handedStream);
  }

  // =========================================================================
  // DIRECT P2P WEBRTC AUDIO & VIDEO CALL ENGINE (ZERO IPAD SERVER MEDIA LOAD)
  // =========================================================================
  async function joinRtcCall(channelId, title, isDm = false, dmPeerId = null, startVideo = false, preAcquiredStream = null) {
    channelId = Number(channelId);
    if (state.rtc.channelId && Number(state.rtc.channelId) !== channelId) {
      await leaveRtcCall(true);
    }

    state.rtc.channelId = channelId;
    state.rtc.title = title;
    state.rtc.isDm = isDm;
    state.rtc.dmPeerId = dmPeerId;
    state.rtc.muted = false;
    state.rtc.deafened = false;
    state.rtc.videoOn = Boolean(startVideo);
    hideIncomingCallBanner();
    playChime("voice");

    // Reuse pre-authorized stream from permission modal or acquire fresh
    let mediaNotice = "";
    if (preAcquiredStream) {
      stopLocalMedia();
      if (!startVideo) {
        preAcquiredStream.getVideoTracks().forEach((t) => {
          t.stop();
          preAcquiredStream.removeTrack(t);
        });
      }
      state.rtc.localStream = preAcquiredStream;
      state.rtc.videoOn = Boolean(startVideo && preAcquiredStream.getVideoTracks().length > 0);
      preAcquiredStream.getAudioTracks().forEach((t) => { t.enabled = !state.rtc.muted; });
      setupLocalVad(preAcquiredStream);
    } else {
      await acquireLocalMedia(startVideo).then((msg) => { mediaNotice = msg; });
    }

    const noticeEl = $("rtc-media-notice");
    if (mediaNotice) {
      noticeEl.textContent = mediaNotice;
      noticeEl.classList.remove("hidden");
    } else {
      noticeEl.classList.add("hidden");
    }

    const myPeerInfo = {
      id: state.user.id,
      display_name: displayNameOf(state.user),
      username: state.user.username,
      avatar_color: state.user.avatar_color,
      muted: state.rtc.muted,
      video: state.rtc.videoOn,
    };

    if (state.demoMode) {
      const existing = (state.rtc.rooms[String(channelId)] || []).filter((p) => Number(p.id) !== Number(state.user.id));
      let simPeer = existing[0];
      if (!simPeer) {
        const dmPeer = isDm ? state.allUsers.find((u) => Number(u.id) === Number(dmPeerId)) : state.allUsers.find((u) => Number(u.id) !== Number(state.user.id));
        if (dmPeer) {
          simPeer = {
            id: dmPeer.id,
            display_name: displayNameOf(dmPeer),
            username: dmPeer.username,
            avatar_color: dmPeer.avatar_color,
            muted: false,
            video: false,
          };
        }
      }
      const roomList = [myPeerInfo];
      if (simPeer) {
        roomList.push(simPeer);
        state.rtc.peers[simPeer.id] = { info: simPeer, pc: null, stream: null, iceQueue: [], speaking: false };
      }
      state.rtc.rooms[String(channelId)] = roomList;
      startDemoSpeakingLoop();
      renderRtcStage();
      updateVoiceDock();
      renderSidebar();
      showToast(`Connected to ${title} (Direct P2P Demo)`, "success");
      return;
    }

    try {
      const res = await api("/api/rtc/join", {
        method: "POST",
        body: { channel_id: channelId, video: state.rtc.videoOn, muted: state.rtc.muted },
      });
      const existingPeers = res.peers || [];
      state.rtc.rooms[String(channelId)] = [myPeerInfo, ...existingPeers];

      // Establish direct P2P RTCPeerConnections with peers already in the room
      for (const peer of existingPeers) {
        await connectToRtcPeer(peer, true);
      }

      // If starting a DM call, ring the other participant
      if (isDm && dmPeerId && existingPeers.length === 0) {
        await api("/api/rtc/signal", {
          method: "POST",
          body: {
            channel_id: channelId,
            target_user_id: dmPeerId,
            signal_type: "ring",
            payload: { video: startVideo, title: displayNameOf(state.user) },
          },
        });
        showToast("Ringing peer directly over Wi-Fi...", "info");
      }

      renderRtcStage();
      updateVoiceDock();
      renderSidebar();
    } catch (err) {
      await leaveRtcCall(true);
      if (err.code === "CALL_PERMISSION_REQUIRED") {
        const srv = getServerById(err.data?.server_id);
        if (srv) srv.my_can_call = 0;
        openCallPermissionModal(channelId, title, isDm, dmPeerId, startVideo, err.data?.server_id || null);
      }
      showToast(err.message, "danger");
    }
  }

  async function acquireLocalMedia(wantVideo) {
    stopLocalMedia();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      state.rtc.videoOn = false;
      return "Browser is in non-secure HTTP context — joined in Listen-Only P2P mode (mic/camera require localhost or HTTPS on mobile Safari).";
    }
    try {
      const constraints = {
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: wantVideo
          ? { width: { ideal: 640, max: 960 }, height: { ideal: 360, max: 540 }, frameRate: { ideal: 20, max: 24 }, facingMode: state.rtc.facingMode }
          : false,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      state.rtc.localStream = stream;
      state.rtc.videoOn = Boolean(wantVideo && stream.getVideoTracks().length > 0);
      stream.getAudioTracks().forEach((t) => { t.enabled = !state.rtc.muted; });
      setupLocalVad(stream);
      return "";
    } catch (err) {
      if (wantVideo) {
        try {
          const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          state.rtc.localStream = audioStream;
          state.rtc.videoOn = false;
          setupLocalVad(audioStream);
          return "Camera unavailable — connected with microphone audio only.";
        } catch (_) {}
      }
      state.rtc.videoOn = false;
      return "Microphone/camera permission not granted — joined in Listen-Only mode.";
    }
  }

  function stopLocalMedia() {
    if (state.rtc.vadTimer) {
      clearInterval(state.rtc.vadTimer);
      state.rtc.vadTimer = null;
    }
    if (state.rtc.audioCtx) {
      state.rtc.audioCtx.close().catch(() => {});
      state.rtc.audioCtx = null;
      state.rtc.localAnalyser = null;
    }
    if (state.rtc.localStream) {
      state.rtc.localStream.getTracks().forEach((t) => t.stop());
      state.rtc.localStream = null;
    }
    state.rtc.localSpeaking = false;
  }

  function cleanupPeerEntry(entry) {
    if (!entry) return;
    if (entry.vadTimer) clearInterval(entry.vadTimer);
    if (entry.audioCtx) entry.audioCtx.close().catch(() => {});
    try { entry.pc?.close(); } catch (_) {}
  }

  function setupLocalVad(stream) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx || stream.getAudioTracks().length === 0) return;
      const ctx = new AudioCtx();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      state.rtc.audioCtx = ctx;
      state.rtc.localAnalyser = analyser;
      const buf = new Uint8Array(analyser.frequencyBinCount);
      state.rtc.vadTimer = setInterval(() => {
        if (!state.rtc.localAnalyser || state.rtc.muted) {
          if (state.rtc.localSpeaking) {
            state.rtc.localSpeaking = false;
            updateSpeakingClasses();
          }
          return;
        }
        state.rtc.localAnalyser.getByteFrequencyData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i];
        const speaking = sum / buf.length > 18;
        if (speaking !== state.rtc.localSpeaking) {
          state.rtc.localSpeaking = speaking;
          updateSpeakingClasses();
        }
      }, 180);
    } catch (_) {}
  }

  function setupRemoteVad(entry) {
    try {
      if (entry.vadTimer || !entry.stream || entry.stream.getAudioTracks().length === 0) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const src = ctx.createMediaStreamSource(entry.stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      entry.audioCtx = ctx;
      const buf = new Uint8Array(analyser.frequencyBinCount);
      entry.vadTimer = setInterval(() => {
        analyser.getByteFrequencyData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i];
        const speaking = sum / buf.length > 16;
        if (speaking !== entry.speaking) {
          entry.speaking = speaking;
          updateSpeakingClasses();
        }
      }, 200);
    } catch (_) {}
  }

  function startDemoSpeakingLoop() {
    if (state.rtc.demoSpeakTimer) clearInterval(state.rtc.demoSpeakTimer);
    state.rtc.demoSpeakTimer = setInterval(() => {
      if (!state.demoMode || !state.rtc.channelId) return;
      Object.values(state.rtc.peers).forEach((p) => {
        p.speaking = Math.random() > 0.55;
      });
      updateSpeakingClasses();
    }, 1100);
  }

  function updateSpeakingClasses() {
    const myTile = document.querySelector(`.rtc-tile[data-rtc-uid="${state.user?.id}"]`);
    if (myTile) myTile.classList.toggle("is-speaking", state.rtc.localSpeaking);
    Object.entries(state.rtc.peers).forEach(([uid, peer]) => {
      const el = document.querySelector(`.rtc-tile[data-rtc-uid="${uid}"]`);
      if (el) el.classList.toggle("is-speaking", Boolean(peer.speaking));
    });
  }

  function createPeerConnection(peerInfo) {
    // Zero external STUN/TURN — pure local LAN host ICE candidates (0% internet, 0% server media relay)
    const pc = new RTCPeerConnection({ iceServers: [] });
    const entry = { info: peerInfo, pc, stream: new MediaStream(), iceQueue: [], speaking: false, audioCtx: null, vadTimer: null };
    state.rtc.peers[peerInfo.id] = entry;

    if (state.rtc.localStream) {
      state.rtc.localStream.getTracks().forEach((track) => {
        pc.addTrack(track, state.rtc.localStream);
      });
    }

    pc.onicecandidate = (ev) => {
      if (ev.candidate && state.rtc.channelId && !state.demoMode) {
        api("/api/rtc/signal", {
          method: "POST",
          body: {
            channel_id: state.rtc.channelId,
            target_user_id: peerInfo.id,
            signal_type: "ice",
            payload: ev.candidate,
          },
        }).catch(() => {});
      }
    };

    pc.ontrack = (ev) => {
      const addIfMissing = (track) => {
        if (!entry.stream.getTracks().some((existing) => existing.id === track.id)) {
          entry.stream.addTrack(track);
        }
      };
      if (ev.streams[0]) {
        ev.streams[0].getTracks().forEach(addIfMissing);
      } else if (ev.track) {
        addIfMissing(ev.track);
      }
      if (entry.stream.getAudioTracks().length > 0) {
        setupRemoteVad(entry);
      }
      renderRtcStage();
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed" || pc.connectionState === "closed") {
        pc.close();
      }
    };

    return entry;
  }

  async function connectToRtcPeer(peerInfo, shouldOffer) {
    if (Number(peerInfo.id) === Number(state.user.id)) return;
    let entry = state.rtc.peers[peerInfo.id];
    if (!entry) entry = createPeerConnection(peerInfo);
    else entry.info = peerInfo;

    if (shouldOffer) {
      try {
        const offer = await entry.pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
        await entry.pc.setLocalDescription(offer);
        await api("/api/rtc/signal", {
          method: "POST",
          body: {
            channel_id: state.rtc.channelId,
            target_user_id: peerInfo.id,
            signal_type: "offer",
            payload: offer,
          },
        });
      } catch (_) {}
    }
    renderRtcStage();
  }

  async function handleRtcPeerJoined({ channel_id, peer }) {
    const key = String(channel_id);
    const list = (state.rtc.rooms[key] || []).filter((p) => Number(p.id) !== Number(peer.id));
    list.push(peer);
    state.rtc.rooms[key] = list;
    renderSidebar();

    if (Number(state.rtc.channelId) === Number(channel_id) && Number(peer.id) !== Number(state.user.id)) {
      const shouldOffer = Number(state.user.id) > Number(peer.id);
      await connectToRtcPeer(peer, shouldOffer);
      playChime("voice");
    }
  }

  function handleRtcPeerLeft({ channel_id, user_id }) {
    const key = String(channel_id);
    if (state.rtc.rooms[key]) {
      state.rtc.rooms[key] = state.rtc.rooms[key].filter((p) => Number(p.id) !== Number(user_id));
      if (state.rtc.rooms[key].length === 0) delete state.rtc.rooms[key];
    }
    if (Number(state.rtc.channelId) === Number(channel_id) && state.rtc.peers[user_id]) {
      cleanupPeerEntry(state.rtc.peers[user_id]);
      delete state.rtc.peers[user_id];
      renderRtcStage();
    }
    renderSidebar();
  }

  function handleRtcPeerState({ channel_id, user_id, muted, video }) {
    const key = String(channel_id);
    (state.rtc.rooms[key] || []).forEach((p) => {
      if (Number(p.id) === Number(user_id)) {
        p.muted = muted;
        p.video = video;
      }
    });
    if (state.rtc.peers[user_id]) {
      state.rtc.peers[user_id].info.muted = muted;
      state.rtc.peers[user_id].info.video = video;
      renderRtcStage();
    }
  }

  async function handleRtcSignal(d) {
    const { channel_id, from_user_id, from_display_name, from_avatar_color, signal_type, payload } = d;

    if (signal_type === "ring") {
      if (Number(state.rtc.channelId) === Number(channel_id)) return;
      state.rtc.incomingCall = {
        channel_id,
        from_user_id,
        display_name: from_display_name,
        avatar_color: from_avatar_color || "#5865F2",
        video: Boolean(payload?.video),
      };
      $("incoming-call-avatar").textContent = initials(from_display_name);
      $("incoming-call-avatar").style.background = from_avatar_color || "#5865F2";
      $("incoming-call-name").textContent = from_display_name;
      $("incoming-call-type").textContent = payload?.video ? "Incoming P2P Video Call..." : "Incoming P2P Voice Call...";
      $("incoming-call-banner").classList.remove("hidden");
      playChime("ring");
      return;
    }

    if (signal_type === "decline") {
      showToast(`${from_display_name} declined the call`, "info");
      return;
    }

    if (Number(state.rtc.channelId) !== Number(channel_id)) return;

    let entry = state.rtc.peers[from_user_id];
    if (!entry) {
      const peerInfo = { id: from_user_id, display_name: from_display_name, username: from_display_name, avatar_color: from_avatar_color || "#5865F2", muted: false, video: false };
      entry = createPeerConnection(peerInfo);
    }

    try {
      if (signal_type === "offer") {
        await entry.pc.setRemoteDescription(new RTCSessionDescription(payload));
        while (entry.iceQueue.length) {
          await entry.pc.addIceCandidate(new RTCIceCandidate(entry.iceQueue.shift()));
        }
        const answer = await entry.pc.createAnswer();
        await entry.pc.setLocalDescription(answer);
        await api("/api/rtc/signal", {
          method: "POST",
          body: { channel_id, target_user_id: from_user_id, signal_type: "answer", payload: answer },
        });
      } else if (signal_type === "answer") {
        await entry.pc.setRemoteDescription(new RTCSessionDescription(payload));
        while (entry.iceQueue.length) {
          await entry.pc.addIceCandidate(new RTCIceCandidate(entry.iceQueue.shift()));
        }
      } else if (signal_type === "ice" && payload) {
        if (entry.pc.remoteDescription) {
          await entry.pc.addIceCandidate(new RTCIceCandidate(payload));
        } else {
          entry.iceQueue.push(payload);
        }
      }
    } catch (_) {}
  }

  function hideIncomingCallBanner() {
    state.rtc.incomingCall = null;
    $("incoming-call-banner").classList.add("hidden");
  }

  async function toggleRtcMute() {
    state.rtc.muted = !state.rtc.muted;
    if (state.rtc.localStream) {
      state.rtc.localStream.getAudioTracks().forEach((t) => { t.enabled = !state.rtc.muted; });
    }
    playChime(state.rtc.muted ? "mute" : "unmute");
    syncMyRtcState();
  }

  async function attachLocalVideoTrack(facingMode) {
    const camStream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640, max: 960 }, height: { ideal: 360, max: 540 }, frameRate: { ideal: 20, max: 24 }, facingMode },
    });
    const vTrack = camStream.getVideoTracks()[0];
    if (!state.rtc.localStream) {
      state.rtc.localStream = new MediaStream();
    }
    state.rtc.localStream.getVideoTracks().forEach((t) => {
      t.stop();
      state.rtc.localStream.removeTrack(t);
    });
    state.rtc.localStream.addTrack(vTrack);
    state.rtc.videoOn = true;

    for (const [uid, entry] of Object.entries(state.rtc.peers)) {
      if (!entry.pc) continue;
      const sender = entry.pc.getSenders().find((s) => s.track && s.track.kind === "video");
      if (sender) {
        await sender.replaceTrack(vTrack);
      } else {
        entry.pc.addTrack(vTrack, state.rtc.localStream);
        const offer = await entry.pc.createOffer();
        await entry.pc.setLocalDescription(offer);
        await api("/api/rtc/signal", {
          method: "POST",
          body: { channel_id: state.rtc.channelId, target_user_id: Number(uid), signal_type: "offer", payload: offer },
        }).catch(() => {});
      }
    }
  }

  async function toggleRtcCamera() {
    const nextVideo = !state.rtc.videoOn;
    if (nextVideo) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showToast("Camera requires localhost or HTTPS in this browser", "danger");
        return;
      }
      try {
        await attachLocalVideoTrack(state.rtc.facingMode);
      } catch (_) {
        showToast("Could not access camera — check browser camera permission", "danger");
        return;
      }
    } else {
      state.rtc.videoOn = false;
      if (state.rtc.localStream) {
        state.rtc.localStream.getVideoTracks().forEach((t) => {
          t.stop();
          state.rtc.localStream.removeTrack(t);
        });
      }
    }
    syncMyRtcState();
  }

  async function flipRtcCamera() {
    if (!state.rtc.videoOn || !navigator.mediaDevices?.getUserMedia) return;
    const nextFacing = state.rtc.facingMode === "user" ? "environment" : "user";
    try {
      await attachLocalVideoTrack(nextFacing);
      state.rtc.facingMode = nextFacing;
      renderRtcStage();
    } catch (_) {
      showToast("Only one camera available on this device", "info");
    }
  }

  function toggleRtcDeafen() {
    state.rtc.deafened = !state.rtc.deafened;
    document.querySelectorAll("#rtc-video-grid video[data-remote-media='1'], #rtc-video-grid audio[data-remote-media='1']").forEach((el) => {
      el.muted = state.rtc.deafened;
    });
    playChime(state.rtc.deafened ? "deafen" : "undeafen");
    renderRtcControls();
  }

  function syncMyRtcState() {
    if (state.rtc.channelId) {
      const list = state.rtc.rooms[String(state.rtc.channelId)] || [];
      list.forEach((p) => {
        if (Number(p.id) === Number(state.user.id)) {
          p.muted = state.rtc.muted;
          p.video = state.rtc.videoOn;
        }
      });
      if (!state.demoMode) {
        api("/api/rtc/state", {
          method: "POST",
          body: { channel_id: state.rtc.channelId, muted: state.rtc.muted, video: state.rtc.videoOn },
        }).catch(() => {});
      }
    }
    renderRtcStage();
    updateVoiceDock();
  }

  async function leaveRtcCall(silent = false) {
    const cid = state.rtc.channelId;
    if (state.rtc.demoSpeakTimer) {
      clearInterval(state.rtc.demoSpeakTimer);
      state.rtc.demoSpeakTimer = null;
    }
    Object.values(state.rtc.peers).forEach(cleanupPeerEntry);
    state.rtc.peers = {};
    stopLocalMedia();

    if (cid) {
      const key = String(cid);
      if (state.rtc.rooms[key] && state.user) {
        state.rtc.rooms[key] = state.rtc.rooms[key].filter((p) => Number(p.id) !== Number(state.user.id));
        if (state.rtc.rooms[key].length === 0) delete state.rtc.rooms[key];
      }
      if (!state.demoMode) {
        api("/api/rtc/leave", { method: "POST", body: { channel_id: cid } }).catch(() => {});
      }
    }

    state.rtc.channelId = null;
    state.rtc.title = "";
    state.rtc.expanded = false;
    state.rtc.videoOn = false;
    state.rtc.muted = false;
    state.rtc.deafened = false;

    renderRtcStage();
    updateVoiceDock();
    renderSidebar();
    if (!silent && cid) {
      playChime("voice_leave");
      showToast("Disconnected from P2P call", "info");
    }
  }

  function renderRtcStage() {
    const stage = $("rtc-call-stage");
    if (!state.rtc.channelId) {
      stage.classList.add("hidden");
      stage.classList.remove("is-expanded");
      $("message-feed").classList.remove("hidden");
      return;
    }
    stage.classList.remove("hidden");
    stage.classList.toggle("is-expanded", state.rtc.expanded);
    $("message-feed").classList.toggle("hidden", state.rtc.expanded);
    $("rtc-stage-title").textContent = state.rtc.title || "P2P Call";

    const grid = $("rtc-video-grid");
    grid.innerHTML = "";

    // Tile 1: Local User
    const myName = displayNameOf(state.user);
    const localTile = document.createElement("div");
    localTile.className = `rtc-tile ${state.rtc.localSpeaking ? "is-speaking" : ""}`;
    localTile.dataset.rtcUid = String(state.user.id);

    const hasLocalVid = state.rtc.videoOn && state.rtc.localStream && state.rtc.localStream.getVideoTracks().length > 0;
    if (hasLocalVid) {
      const vid = document.createElement("video");
      vid.autoplay = true;
      vid.playsInline = true;
      vid.muted = true;
      if (state.rtc.facingMode === "user") vid.className = "is-mirror";
      vid.srcObject = state.rtc.localStream;
      localTile.appendChild(vid);
      vid.play().catch(() => {});
    } else {
      localTile.innerHTML = `<div class="rtc-tile-avatar">${renderAvatarHtml(state.user, "size-64", { serverContext: !state.rtc.isDm })}</div>`;
    }
    const myLbl = document.createElement("div");
    myLbl.className = "rtc-tile-label";
    myLbl.innerHTML = `<span>${escapeHtml(myName)} (You)</span>${state.rtc.muted ? `<span class="rtc-tile-muted"><svg width="13" height="13"><use href="#icon-mic-off"/></svg></span>` : ""}`;
    localTile.appendChild(myLbl);
    grid.appendChild(localTile);

    // Remote Peer Tiles
    Object.entries(state.rtc.peers).forEach(([uid, entry]) => {
      const peerObj = getUserById(uid) || entry.info;
      const pName = (!state.rtc.isDm && peerObj.nickname) || displayNameOf(peerObj);
      const tile = document.createElement("div");
      tile.className = `rtc-tile ${entry.speaking ? "is-speaking" : ""}`;
      tile.dataset.rtcUid = String(uid);

      const hasRemoteVid = entry.stream && entry.stream.getVideoTracks().some((t) => t.readyState === "live" && t.enabled);
      if (hasRemoteVid) {
        const vid = document.createElement("video");
        vid.autoplay = true;
        vid.playsInline = true;
        vid.muted = state.rtc.deafened;
        vid.dataset.remoteMedia = "1";
        vid.srcObject = entry.stream;
        tile.appendChild(vid);
        vid.play().catch(() => {});
      } else {
        tile.innerHTML = `<div class="rtc-tile-avatar">${renderAvatarHtml(peerObj, "size-64", { serverContext: !state.rtc.isDm })}</div>`;
        if (entry.stream && entry.stream.getAudioTracks().length > 0) {
          const aud = document.createElement("audio");
          aud.autoplay = true;
          aud.muted = state.rtc.deafened;
          aud.dataset.remoteMedia = "1";
          aud.srcObject = entry.stream;
          tile.appendChild(aud);
          aud.play().catch(() => {});
        }
      }

      const lbl = document.createElement("div");
      lbl.className = "rtc-tile-label";
      lbl.innerHTML = `<span>${escapeHtml(pName)}</span>${entry.info.muted ? `<span class="rtc-tile-muted"><svg width="13" height="13"><use href="#icon-mic-off"/></svg></span>` : ""}`;
      tile.appendChild(lbl);
      grid.appendChild(tile);
    });

    renderRtcControls();
  }

  function renderRtcControls() {
    const micBtn = $("btn-rtc-mic");
    micBtn.classList.toggle("is-muted", state.rtc.muted);
    micBtn.innerHTML = `<svg width="19" height="19"><use href="${state.rtc.muted ? "#icon-mic-off" : "#icon-mic"}"/></svg>`;

    const camBtn = $("btn-rtc-cam");
    camBtn.classList.toggle("is-active", state.rtc.videoOn);
    camBtn.innerHTML = `<svg width="19" height="19"><use href="${state.rtc.videoOn ? "#icon-video" : "#icon-video-off"}"/></svg>`;

    $("btn-rtc-flip").classList.toggle("hidden", !state.rtc.videoOn);

    const deafBtn = $("btn-rtc-deafen");
    deafBtn.classList.toggle("is-muted", state.rtc.deafened);
  }

  function updateVoiceDock() {
    const bar = $("voice-status-bar");
    if (!state.rtc.channelId) {
      bar.classList.add("hidden");
      return;
    }
    bar.classList.remove("hidden");
    $("voice-status-heading").textContent = state.rtc.videoOn ? "P2P Video Connected" : "P2P Voice Connected";
    $("voice-status-label").textContent = state.rtc.title;

    const dMic = $("btn-dock-mic");
    dMic.classList.toggle("is-muted", state.rtc.muted);
    dMic.innerHTML = `<svg width="17" height="17"><use href="${state.rtc.muted ? "#icon-mic-off" : "#icon-mic"}"/></svg>`;

    const dCam = $("btn-dock-cam");
    dCam.innerHTML = `<svg width="17" height="17"><use href="${state.rtc.videoOn ? "#icon-video" : "#icon-video-off"}"/></svg>`;
  }

  // =========================================================================
  // MEMBER LIST (COLUMN 4) & USER POPOUT
  // =========================================================================
  function renderMembersList() {
    const container = $("member-list-content");
    if (state.activeServerId === null) {
      container.innerHTML = "";
      return;
    }
    const online = state.activeMembers.filter((m) => m.status !== "offline");
    const offline = state.activeMembers.filter((m) => m.status === "offline");

    const renderGroup = (title, list, isOffline) => {
      if (list.length === 0) return "";
      let html = `<div class="member-group-label">${title} — ${list.length}</div>`;
      for (const m of list) {
        const dn = m.nickname || displayNameOf(m);
        const roleStyle = getMemberRoleStyle(m, state.activeServerId);
        const styledName = renderStyledRoleName(dn, roleStyle, { showIcon: true, iconSize: 13 });
        const staffTag = !roleStyle?.icon && (m.is_owner || m.role === "admin")
          ? `<span class="owner-crown" title="Server Admin"><svg width="14" height="14"><use href="#icon-crown"/></svg></span>`
          : !roleStyle?.icon && m.role === "mod"
          ? `<span class="role-badge mod">MOD</span>`
          : "";
        const subStatus = [m.custom_status_emoji, m.custom_status].filter(Boolean).join(" ").trim();
        const showLastSeen = isOffline || (m.status !== "online" && !subStatus);
        const statusLine = showLastSeen
          ? formatLastSeen(resolveLastSeenTs(m), m.status)
          : (subStatus || handleOf(m));
        html += `
          <div class="member-row ${isOffline ? "is-offline" : ""}" data-user-popout="${m.id}">
            ${renderAvatarHtml(m, "size-32", { status: m.status, cutout: "cutout-members" })}
            <div class="member-row-info">
              <div class="member-row-name">${styledName}${staffTag}</div>
              <div class="member-row-status ${showLastSeen ? "is-last-seen" : ""}">${escapeHtml(statusLine)}</div>
            </div>
          </div>
        `;
      }
      return html;
    };

    container.innerHTML = renderGroup("Online", online, false) + renderGroup("Offline", offline, true);
  }

  function buildRolePillsHtml(profile) {
    if (state.activeServerId === null) return "";
    const mem = state.activeMembers.find((m) => Number(m.id) === Number(profile.id)) || profile;
    const roleKey = mem.is_owner || mem.role === "admin" ? "admin" : mem.role === "mod" ? "mod" : "member";
    const styles = getServerRoleStyles(state.activeServerId);
    const pills = [];
    const rs = styles[roleKey] || styles.member;
    const dotColor = rs.color || (roleKey === "admin" ? "#F0B232" : roleKey === "mod" ? "#818CF8" : "#949BA4");
    pills.push(`
      <span class="role-pill-chip" style="border-color:${escapeAttr(dotColor)}55;">
        <span class="role-pill-dot" style="background:${escapeAttr(dotColor)};"></span>
        ${rs.icon ? renderRoleIconSvg(rs.icon, dotColor, 12) : ""}
        <span>${escapeHtml(rs.label || roleKey.toUpperCase())}</span>
      </span>
    `);
    if (mem.can_call || roleKey !== "member") {
      pills.push(`
        <span class="role-pill-chip">
          <span class="role-pill-dot" style="background:#23A55A;"></span>
          <span>Voice &amp; Video</span>
        </span>
      `);
    }
    return pills.join("");
  }

  function hydratePopoutCard(profile) {
    if (!profile) return;
    const pop = $("user-popout");
    const dn = (state.activeServerId !== null && (profile.nickname || profile.server_profile?.nickname)) || displayNameOf(profile);
    const merged = {
      ...profile,
      nickname: profile.nickname || profile.server_profile?.nickname || "",
      server_avatar_url: profile.server_avatar_url || profile.server_profile?.server_avatar_url || "",
    };

    applyCardProfileTheme(pop, $("popout-effect-layer"), merged);
    applyBannerStyle($("popout-banner"), merged);

    $("popout-avatar-slot").innerHTML = renderAvatarHtml(merged, "size-80", {
      status: merged.status || "offline",
      statusSize: "lg",
      cutout: "cutout-popout",
    });

    const badgesHtml = renderBadgesHtml(merged.badges);
    const badgesBar = $("popout-badges-bar");
    badgesBar.innerHTML = badgesHtml;
    badgesBar.classList.toggle("hidden", !badgesHtml);

    const roleStyle = state.activeServerId !== null ? getMemberRoleStyle(merged, state.activeServerId) : null;
    $("popout-display-name").innerHTML = renderStyledRoleName(dn, roleStyle, { showIcon: true, iconSize: 15 });

    const globalDn = displayNameOf(merged);
    const handleSuffix = merged.nickname && merged.nickname !== globalDn ? ` · ${globalDn}` : ` · #${merged.discriminator || "0001"}`;
    $("popout-handle").textContent = `${handleOf(merged)}${handleSuffix}`;

    const pronounsEl = $("popout-pronouns");
    if (merged.pronouns) {
      pronounsEl.textContent = merged.pronouns;
      pronounsEl.classList.remove("hidden");
    } else {
      pronounsEl.classList.add("hidden");
    }

    const roleEl = $("popout-role-badge");
    if (merged.is_owner || merged.role === "admin") {
      roleEl.textContent = "ADMIN";
      roleEl.className = "role-badge admin";
    } else if (merged.role === "mod") {
      roleEl.textContent = "MOD";
      roleEl.className = "role-badge mod";
    } else {
      roleEl.className = "role-badge hidden";
    }

    const cs = $("popout-custom-status");
    const csText = [merged.custom_status_emoji, merged.custom_status].filter(Boolean).join(" ").trim();
    if (csText) {
      cs.textContent = csText;
      cs.classList.remove("hidden");
    } else {
      cs.classList.add("hidden");
    }

    const popLs = $("popout-last-seen");
    if (popLs) {
      const isOnline = merged.status === "online";
      popLs.className = `popout-last-seen ${isOnline ? "is-online" : ""}`;
      popLs.innerHTML = isOnline
        ? `<span class="presence-live-dot"></span><span>Online</span>`
        : escapeHtml(formatLastSeen(resolveLastSeenTs(merged), merged.status));
      popLs.classList.remove("hidden");
    }

    $("popout-bio").innerHTML = merged.bio ? renderMarkdown(merged.bio) : `<span style="color:var(--text-muted);">No bio set yet.</span>`;

    const rolesHtml = buildRolePillsHtml(merged);
    $("popout-roles-section").classList.toggle("hidden", !rolesHtml);
    $("popout-roles-list").innerHTML = rolesHtml;

    const noteVal = merged.note !== undefined ? merged.note : (state.userNotes[String(merged.id)] || "");
    const noteInput = $("popout-note-input");
    noteInput.value = noteVal;
    noteInput.dataset.uid = String(merged.id);
    $("popout-note-saved").classList.add("hidden");

    const isMe = state.user && Number(merged.id) === Number(state.user.id);
    $("popout-quick-msg-form").classList.toggle("hidden", isMe);
    if (!isMe) {
      $("popout-quick-msg-input").placeholder = `Message ${handleOf(merged)}`;
      $("popout-quick-msg-input").value = "";
      $("popout-quick-msg-form").dataset.uid = String(merged.id);
    }

    $("popout-actions").classList.toggle("hidden", isMe);
    if (!isMe) {
      const rel = state.friends.find((f) => Number(f.id) === Number(merged.id));
      $("popout-btn-dm").dataset.uid = merged.id;
      $("popout-btn-call").dataset.uid = merged.id;
      const frBtn = $("popout-btn-friend");
      frBtn.dataset.uid = merged.id;
      if (rel?.rel_status === "accepted") frBtn.textContent = "Friends";
      else if (rel?.rel_status === "pending_out") frBtn.textContent = "Requested";
      else if (rel?.rel_status === "pending_in") frBtn.textContent = "Accept";
      else frBtn.textContent = "Add Friend";
    }
  }

  function showUserPopout(userId, anchorEl) {
    const u = getUserById(userId);
    if (!u) return;
    state.popoutUserId = Number(userId);
    hydratePopoutCard(u);

    const pop = $("user-popout");
    openFloatingSurface(pop);
    const rect = anchorEl.getBoundingClientRect();
    const popW = Math.min(340, window.innerWidth - 24);
    const popH = Math.min(pop.offsetHeight || 480, window.innerHeight - 24);
    let left = rect.right + 12;
    if (left + popW > window.innerWidth - 8) left = Math.max(12, rect.left - popW - 12);
    let top = rect.top;
    if (top + popH > window.innerHeight - 12) top = Math.max(12, window.innerHeight - popH - 12);
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;

    if (!state.demoMode) {
      const qs = state.activeServerId ? `?server_id=${state.activeServerId}` : "";
      api(`/api/users/${userId}/profile${qs}`).then((res) => {
        if (res?.profile && Number(state.popoutUserId) === Number(userId)) {
          if (res.profile.note !== undefined) state.userNotes[String(userId)] = res.profile.note;
          hydratePopoutCard({ ...u, ...res.profile });
        }
      }).catch(() => {});
    }
  }

  function computeMutualServers(targetUid) {
    if (!state.demoMode) return [];
    return state.servers.filter((srv) => {
      const members = demoStore.membersByServer[srv.id] || [];
      return members.some((m) => Number(m.id) === Number(targetUid));
    });
  }

  function setFullProfileTab(tab) {
    document.querySelectorAll("[data-fptab]").forEach((b) => b.classList.toggle("active", b.dataset.fptab === tab));
    const infoPanel = $("full-prof-panel-info");
    const mutualPanel = $("full-prof-panel-mutual");
    infoPanel.classList.toggle("hidden", tab !== "info");
    mutualPanel.classList.toggle("hidden", tab !== "mutual");
    triggerPanelTransition(tab === "info" ? infoPanel : mutualPanel, "m3-shared-axis-in");
  }

  function hydrateFullProfileModal(profile, mutualServers = []) {
    if (!profile) return;
    const merged = {
      ...profile,
      nickname: profile.nickname || profile.server_profile?.nickname || "",
      server_avatar_url: profile.server_avatar_url || profile.server_profile?.server_avatar_url || "",
    };
    const dn = (state.activeServerId !== null && merged.nickname) || displayNameOf(merged);

    applyCardProfileTheme($("full-profile-card"), $("full-prof-effect-layer"), merged);
    applyBannerStyle($("full-prof-banner"), merged);

    $("full-prof-avatar-slot").innerHTML = renderAvatarHtml(merged, "size-96", {
      status: merged.status || "offline",
      statusSize: "lg",
      cutout: "cutout-popout",
    });

    const badgesHtml = renderBadgesHtml(merged.badges);
    $("full-prof-badges").innerHTML = badgesHtml;
    $("full-prof-badges").classList.toggle("hidden", !badgesHtml);

    const roleStyle = state.activeServerId !== null ? getMemberRoleStyle(merged, state.activeServerId) : null;
    $("full-prof-display-name").innerHTML = renderStyledRoleName(dn, roleStyle, { showIcon: true, iconSize: 18 });
    $("full-prof-handle").textContent = `${handleOf(merged)} · #${merged.discriminator || "0001"}`;

    const pronounsEl = $("full-prof-pronouns");
    if (merged.pronouns) {
      pronounsEl.textContent = merged.pronouns;
      pronounsEl.classList.remove("hidden");
    } else {
      pronounsEl.classList.add("hidden");
    }

    const roleEl = $("full-prof-role-badge");
    if (merged.is_owner || merged.role === "admin") {
      roleEl.textContent = "ADMIN";
      roleEl.className = "role-badge admin";
    } else if (merged.role === "mod") {
      roleEl.textContent = "MOD";
      roleEl.className = "role-badge mod";
    } else {
      roleEl.className = "role-badge hidden";
    }

    const cs = $("full-prof-custom-status");
    const csText = [merged.custom_status_emoji, merged.custom_status].filter(Boolean).join(" ").trim();
    if (csText) {
      cs.textContent = csText;
      cs.classList.remove("hidden");
    } else {
      cs.classList.add("hidden");
    }

    const fullLs = $("full-prof-last-seen");
    if (fullLs) {
      const isOnline = merged.status === "online";
      fullLs.className = `popout-last-seen ${isOnline ? "is-online" : ""}`;
      fullLs.innerHTML = isOnline
        ? `<span class="presence-live-dot"></span><span>Online</span>`
        : escapeHtml(formatLastSeen(resolveLastSeenTs(merged), merged.status));
      fullLs.classList.remove("hidden");
    }

    $("full-prof-bio").innerHTML = merged.bio ? renderMarkdown(merged.bio) : `<span style="color:var(--text-muted);">No bio set yet.</span>`;
    $("full-prof-since").textContent = merged.created_at ? formatDateHeader(merged.created_at) : "NetPyS Member";

    const rolesHtml = buildRolePillsHtml(merged);
    $("full-prof-roles-section").classList.toggle("hidden", !rolesHtml);
    $("full-prof-roles-list").innerHTML = rolesHtml;

    const noteVal = merged.note !== undefined ? merged.note : (state.userNotes[String(merged.id)] || "");
    const noteInp = $("full-prof-note-input");
    noteInp.value = noteVal;
    noteInp.dataset.uid = String(merged.id);
    $("full-prof-note-saved").classList.add("hidden");

    const isMe = state.user && Number(merged.id) === Number(state.user.id);
    $("full-prof-btn-dm").classList.toggle("hidden", isMe);
    $("full-prof-btn-call").classList.toggle("hidden", isMe);
    $("full-prof-btn-friend").classList.toggle("hidden", isMe);
    $("full-prof-btn-edit").classList.toggle("hidden", !isMe);

    if (!isMe) {
      const rel = state.friends.find((f) => Number(f.id) === Number(merged.id));
      $("full-prof-btn-dm").dataset.uid = merged.id;
      $("full-prof-btn-call").dataset.uid = merged.id;
      const frBtn = $("full-prof-btn-friend");
      frBtn.dataset.uid = merged.id;
      if (rel?.rel_status === "accepted") frBtn.textContent = "Friends";
      else if (rel?.rel_status === "pending_out") frBtn.textContent = "Requested";
      else if (rel?.rel_status === "pending_in") frBtn.textContent = "Accept";
      else frBtn.textContent = "Add Friend";
    }

    const mutuals = Array.isArray(mutualServers) ? mutualServers : [];
    $("full-prof-mutual-count").textContent = String(mutuals.length);
    const mList = $("full-prof-mutual-list");
    if (mutuals.length === 0) {
      mList.innerHTML = `<div class="empty-state" style="padding:28px 14px;"><p>No mutual servers yet.</p></div>`;
    } else {
      mList.innerHTML = mutuals.map((s) => {
        const iconInner = isSafeMediaUrl(s.icon_url)
          ? `<img src="${escapeAttr(s.icon_url)}" alt="${escapeAttr(s.name)}" />`
          : escapeHtml(s.icon || initials(s.name));
        return `
          <button type="button" class="mutual-server-row" data-mutual-srv="${s.id}">
            <div class="mutual-server-icon" style="background:${escapeAttr(s.banner_color || "#5865F2")}">${iconInner}</div>
            <div class="mutual-server-meta">
              <strong>${escapeHtml(s.name)}</strong>
              <span>${escapeHtml(s.nickname ? `Nickname: ${s.nickname}` : (s.description || "NetPyS Server"))}</span>
            </div>
          </button>
        `;
      }).join("");
    }
  }

  async function openFullProfileModal(userId) {
    const u = getUserById(userId);
    if (!u) return;
    closeFloatingSurface("user-popout");
    state.fullProfileUserId = Number(userId);
    setFullProfileTab("info");

    const localMutuals = state.demoMode ? computeMutualServers(userId) : [];
    hydrateFullProfileModal(u, localMutuals);
    openModal("fullProfileModal");

    if (!state.demoMode) {
      try {
        const qs = state.activeServerId ? `?server_id=${state.activeServerId}` : "";
        const res = await api(`/api/users/${userId}/profile${qs}`);
        if (res?.profile && Number(state.fullProfileUserId) === Number(userId)) {
          if (res.profile.note !== undefined) state.userNotes[String(userId)] = res.profile.note;
          hydrateFullProfileModal({ ...u, ...res.profile }, res.profile.mutual_servers || []);
        }
      } catch (_) {}
    }
  }

  async function saveUserNote(targetUid, noteText, hintEl) {
    const uid = Number(targetUid);
    if (!uid) return;
    const clean = String(noteText || "").trim().slice(0, 400);
    state.userNotes[String(uid)] = clean;
    if (!state.demoMode) {
      try {
        await api(`/api/users/${uid}/note`, { method: "PUT", body: { note: clean } });
      } catch (err) {
        showToast(err.message, "danger");
        return;
      }
    }
    if (hintEl) {
      hintEl.classList.remove("hidden");
      setTimeout(() => hintEl.classList.add("hidden"), 1800);
    }
  }

  async function sendQuickPopoutMessage(targetUid, content) {
    const text = String(content || "").trim();
    if (!text) return;
    closeFloatingSurface("user-popout");
    await openDirectMessage(targetUid, false);
    if (!state.activeChannelId) return;
    if (state.demoMode) {
      const dmMsg = {
        id: ++demoNextId,
        channel_id: state.activeChannelId,
        user_id: state.user.id,
        display_name: displayNameOf(state.user),
        username: state.user.username,
        discriminator: state.user.discriminator,
        avatar_color: state.user.avatar_color,
        avatar_url: state.user.avatar_url || "",
        avatar_decoration: state.user.avatar_decoration || "",
        content: text,
        created_at: Math.floor(Date.now() / 1000),
        pinned: 0,
        edited: 0,
        reactions: [],
        poll: null,
        reply_preview: null,
        attachment: null,
      };
      if (!demoStore.messagesByChannel[state.activeChannelId]) demoStore.messagesByChannel[state.activeChannelId] = [];
      demoStore.messagesByChannel[state.activeChannelId].push(dmMsg);
      state.messages = demoStore.messagesByChannel[state.activeChannelId].slice();
      renderMessages(true);
      showToast("Direct message sent", "success");
      return;
    }
    try {
      await api("/api/messages", { method: "POST", body: { channel_id: state.activeChannelId, content: text } });
      showToast("Direct message sent", "success");
    } catch (err) {
      showToast(err.message, "danger");
    }
  }

  // =========================================================================
  // FRIENDS & DIRECT MESSAGES
  // =========================================================================
  function renderFriendsView() {
    const pendingIn = state.friends.filter((f) => f.rel_status === "pending_in").length;
    const badge = $("pending-badge");
    badge.textContent = String(pendingIn);
    badge.classList.toggle("hidden", pendingIn === 0);

    document.querySelectorAll(".friends-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.ftab === state.activeFriendsTab);
    });

    const body = $("friends-body");
    if (state.activeFriendsTab === "add") {
      body.innerHTML = `
        <div class="add-friend-panel">
          <h3>Add Friend on Wi-Fi</h3>
          <p>Enter their NetPyS @username or Display Name to connect.</p>
          <form id="form-add-friend" class="add-friend-bar">
            <input id="add-friend-input" type="text" placeholder="e.g. @maya_lin" required />
            <button type="submit" class="btn-primary compact">Send Request</button>
          </form>
        </div>
      `;
      $("form-add-friend").addEventListener("submit", async (e) => {
        e.preventDefault();
        const val = $("add-friend-input").value.trim();
        if (!val) return;
        await sendFriendRequest({ username: val });
        $("add-friend-input").value = "";
      });
      return;
    }

    let list = [];
    let label = "";
    if (state.activeFriendsTab === "online") {
      list = state.friends.filter((f) => f.rel_status === "accepted" && f.status !== "offline");
      label = `Online — ${list.length}`;
    } else if (state.activeFriendsTab === "all") {
      list = state.friends.filter((f) => f.rel_status === "accepted");
      label = `All Friends — ${list.length}`;
    } else if (state.activeFriendsTab === "pending") {
      list = state.friends.filter((f) => f.rel_status === "pending_in" || f.rel_status === "pending_out");
      label = `Pending — ${list.length}`;
    } else {
      list = state.allUsers.filter((u) => Number(u.id) !== Number(state.user?.id));
      label = `Registered Users on LAN — ${list.length}`;
    }

    if (list.length === 0) {
      body.innerHTML = `<div class="friends-section-label">${label}</div><div class="empty-state"><svg width="36" height="36"><use href="#icon-members"/></svg><p>Nothing to show here yet.</p></div>`;
      return;
    }

    body.innerHTML = `<div class="friends-section-label">${label}</div>` + list.map((u) => {
      const dn = displayNameOf(u);
      const rel = state.friends.find((f) => Number(f.id) === Number(u.id));
      const relStatus = u.rel_status || rel?.rel_status || null;
      let actions = "";
      if (relStatus === "pending_in") {
        actions = `
          <button class="round-action-btn accept" type="button" data-friend-accept="${u.id}" title="Accept"><svg width="18" height="18"><use href="#icon-check"/></svg></button>
          <button class="round-action-btn danger" type="button" data-friend-remove="${u.id}" title="Decline"><svg width="16" height="16"><use href="#icon-close"/></svg></button>
        `;
      } else if (relStatus === "pending_out") {
        actions = `<button class="round-action-btn danger" type="button" data-friend-remove="${u.id}" title="Cancel Request"><svg width="16" height="16"><use href="#icon-close"/></svg></button>`;
      } else if (relStatus === "accepted") {
        actions = `
          <button class="round-action-btn" type="button" data-open-dm="${u.id}" title="Message"><svg width="17" height="17"><use href="#icon-chat"/></svg></button>
          <button class="round-action-btn" type="button" data-call-dm="${u.id}" title="Voice Call"><svg width="17" height="17"><use href="#icon-phone"/></svg></button>
          <button class="round-action-btn danger" type="button" data-friend-remove="${u.id}" title="Remove Friend"><svg width="16" height="16"><use href="#icon-trash"/></svg></button>
        `;
      } else {
        actions = `
          <button class="round-action-btn" type="button" data-open-dm="${u.id}" title="Direct Message"><svg width="17" height="17"><use href="#icon-chat"/></svg></button>
          <button class="round-action-btn accept" type="button" data-friend-add="${u.id}" title="Add Friend"><svg width="17" height="17"><use href="#icon-invite"/></svg></button>
        `;
      }
      const cs = [u.custom_status_emoji, u.custom_status].filter(Boolean).join(" ").trim();
      const isOfflineLike = u.status !== "online";
      const subText = isOfflineLike
        ? formatLastSeen(resolveLastSeenTs(u), u.status)
        : (cs || statusLabel(u.status));
      return `
        <div class="friend-row">
          <div class="friend-row-left" data-user-popout="${u.id}">
            ${renderAvatarHtml(u, "size-40", { status: u.status, cutout: "cutout-stage", serverContext: false })}
            <div>
              <div><span class="friend-row-name">${escapeHtml(dn)}</span><span class="friend-row-discrim">${escapeHtml(handleOf(u))}</span></div>
              <div class="friend-row-sub ${isOfflineLike ? "is-last-seen" : ""}">${escapeHtml(subText)}</div>
            </div>
          </div>
          <div class="friend-row-actions">${actions}</div>
        </div>
      `;
    }).join("");
  }

  async function openDirectMessage(peerId, startVoiceCall = false) {
    peerId = Number(peerId);
    if (state.demoMode) {
      let dm = state.dms.find((d) => Number(d.peer_id) === peerId);
      if (!dm) {
        const peer = state.allUsers.find((u) => Number(u.id) === peerId);
        if (!peer) return;
        dm = {
          id: ++demoNextId, type: "dm", peer_id: peer.id, peer_display_name: displayNameOf(peer),
          peer_username: peer.username, peer_discriminator: peer.discriminator,
          peer_avatar_color: peer.avatar_color, peer_banner_color: peer.banner_color,
          peer_status: peer.status, peer_last_seen: peer.last_seen || 0, peer_custom_status: peer.custom_status, peer_bio: peer.bio,
        };
        state.dms.unshift(dm);
        demoStore.messagesByChannel[dm.id] = [];
        demoStore.readsByChannel[dm.id] = [];
      }
      await selectChannel(dm.id);
      if (startVoiceCall) openCallPermissionModal(dm.id, `DM Call · ${displayNameOf(dm)}`, true, dm.peer_id, false, null);
      return;
    }

    try {
      const data = await api("/api/dms/open", { method: "POST", body: { peer_id: peerId } });
      if (!state.dms.some((d) => Number(d.id) === Number(data.dm.id))) {
        state.dms.unshift(data.dm);
      }
      await selectChannel(data.dm.id);
      if (startVoiceCall) openCallPermissionModal(data.dm.id, `DM Call · ${displayNameOf(data.dm)}`, true, data.dm.peer_id, false, null);
    } catch (err) {
      showToast(err.message, "danger");
    }
  }

  async function sendFriendRequest(payload) {
    if (state.demoMode) {
      const target = payload.user_id
        ? state.allUsers.find((u) => Number(u.id) === Number(payload.user_id))
        : state.allUsers.find((u) => u.username.toLowerCase() === String(payload.username).replace(/^@/, "").toLowerCase() || u.display_name.toLowerCase() === String(payload.username).toLowerCase());
      if (!target || target.id === state.user.id) {
        showToast("User not found on LAN", "danger");
        return;
      }
      state.friends = state.friends.filter((f) => f.id !== target.id);
      state.friends.push({ ...target, rel_status: "pending_out" });
      showToast(`Friend request sent to ${displayNameOf(target)}`, "success");
      renderFriendsView();
      return;
    }
    try {
      await api("/api/friends/request", { method: "POST", body: payload });
      showToast("Friend request sent", "success");
      await refreshBootstrapSilent();
    } catch (err) {
      showToast(err.message, "danger");
    }
  }

  // =========================================================================
  // DISCOVER ALL CREATED LAN SERVERS & ADMIN/MOD ACCESS CONTROL
  // =========================================================================
  async function loadDiscoverServers() {
    if (state.demoMode) {
      state.discoverServers = demoStore.discover.slice();
      renderDiscoverGrid();
      return;
    }
    try {
      const data = await api("/api/servers/discover");
      state.discoverServers = data.servers || [];
      renderDiscoverGrid();
    } catch (err) {
      showToast(err.message, "danger");
    }
  }

  function renderDiscoverGrid() {
    const grid = $("discover-grid");
    if (state.discoverServers.length === 0) {
      grid.innerHTML = `<div class="empty-state"><svg width="36" height="36"><use href="#icon-compass"/></svg><p>No servers have been created on this Wi-Fi network yet.</p></div>`;
      return;
    }
    grid.innerHTML = state.discoverServers.map((s) => {
      const isApproval = Boolean(s.require_approval);
      const badgeHtml = isApproval
        ? `<span class="discover-access-badge approval"><svg width="11" height="11"><use href="#icon-lock"/></svg>Admin / Mod Approval</span>`
        : `<span class="discover-access-badge open"><svg width="11" height="11"><use href="#icon-unlock"/></svg>Open Auto-Join</span>`;

      let actionBtn = "";
      if (s.joined) {
        actionBtn = `<button class="btn-ghost" type="button" data-discover-open="${s.id}">Open Server</button>`;
      } else if (s.pending_request) {
        actionBtn = `<button class="btn-ghost" type="button" disabled>Pending Approval</button>`;
      } else if (isApproval) {
        actionBtn = `<button class="btn-primary compact" type="button" data-discover-join="${s.id}">Request to Join</button>`;
      } else {
        actionBtn = `<button class="btn-primary green compact" type="button" data-discover-join="${s.id}">Join Automatically</button>`;
      }

      let bannerStyle = `background-color:${escapeAttr(s.banner_color || "#5865F2")};`;
      if (isSafeMediaUrl(s.banner_url)) {
        bannerStyle += `background-image:url("${escapeAttr(s.banner_url)}");background-size:cover;background-position:center;`;
      } else if (isSafeCssGradient(s.banner_gradient)) {
        bannerStyle += `background-image:${escapeAttr(s.banner_gradient)};`;
      }
      const iconInner = isSafeMediaUrl(s.icon_url)
        ? `<img src="${escapeAttr(s.icon_url)}" alt="${escapeAttr(s.name)}" />`
        : escapeHtml(s.icon || initials(s.name));

      return `
        <div class="discover-card">
          <div class="discover-banner" style="${bannerStyle}">
            <div class="discover-icon-badge">${iconInner}</div>
          </div>
          <div class="discover-card-body">
            <h4>${escapeHtml(s.name)}</h4>
            <div class="discover-card-meta-row">
              ${badgeHtml}
              <span class="discover-owner-tag">Host: ${escapeHtml(s.owner_display_name || s.owner_username || "Admin")}</span>
            </div>
            <p>${escapeHtml(s.description || "NetPyS Wi-Fi community server.")}</p>
            <div class="discover-card-foot">
              <span>${s.member_count || 1} ${(s.member_count || 1) === 1 ? "member" : "members"}</span>
              ${actionBtn}
            </div>
          </div>
        </div>
      `;
    }).join("");
  }

  async function joinServerAction(payload) {
    if (state.demoMode) {
      const target = payload.server_id
        ? demoStore.discover.find((s) => Number(s.id) === Number(payload.server_id))
        : demoStore.discover.find((s) => s.invite_code.toUpperCase() === String(payload.invite_code || "").toUpperCase());
      if (!target) {
        showToast("Server or invite code not found", "danger");
        return;
      }
      if (target.joined) {
        selectServer(target.id);
        return;
      }
      if (target.require_approval) {
        target.pending_request = 1;
        showToast(`Join request sent to ${target.name} Admins & Mods`, "info");
        renderDiscoverGrid();
        return;
      }
      // Open Auto-Join!
      target.joined = 1;
      target.member_count += 1;
      const newSrv = { ...target, owner_id: 6, my_role: "member", pending_requests_count: 0 };
      state.servers.push(newSrv);
      const chId = ++demoNextId;
      state.channels.push(
        { id: chId, server_id: target.id, name: "general", type: "text", category: "TEXT CHANNELS", topic: target.description },
        { id: ++demoNextId, server_id: target.id, name: "Voice Room", type: "voice", category: "VOICE CHANNELS", topic: "Direct P2P room" }
      );
      demoStore.membersByServer[target.id] = [
        { ...state.allUsers[5], role: "admin", is_owner: true },
        { ...state.user, role: "member", is_owner: false },
      ];
      demoStore.messagesByChannel[chId] = [{
        id: ++demoNextId, channel_id: chId, user_id: state.allUsers[5].id,
        display_name: state.allUsers[5].display_name, username: state.allUsers[5].username,
        discriminator: state.allUsers[5].discriminator, avatar_color: state.allUsers[5].avatar_color,
        content: `Welcome to **${target.name}**! Auto-join is enabled here.`,
        created_at: Math.floor(Date.now() / 1000), pinned: 0, edited: 0, reactions: [], poll: null, reply_preview: null, attachment: null,
      }];
      closeModal("serverModal");
      renderGuildRail();
      await selectServer(target.id);
      showToast(`Joined ${target.name} automatically!`, "success");
      return;
    }

    try {
      const data = await api("/api/servers/join", { method: "POST", body: payload });
      closeModal("serverModal");
      if (data.status === "pending") {
        showToast(data.message || "Join request sent to server Admins & Mods", "info");
        if (state.activeView === "discover") loadDiscoverServers();
        return;
      }
      if (!state.servers.some((s) => Number(s.id) === Number(data.server.id))) {
        state.servers.push(data.server);
      }
      (data.channels || []).forEach((ch) => {
        if (!state.channels.some((c) => Number(c.id) === Number(ch.id))) state.channels.push(ch);
      });
      renderGuildRail();
      await selectServer(data.server.id);
      showToast(`Joined ${data.server.name}`, "success");
    } catch (err) {
      showToast(err.message, "danger");
    }
  }

  // =========================================================================
  // SERVER SETTINGS & ADMIN/MOD ACCESS MODAL
  // =========================================================================
  async function openServerSettingsModal(initialTab = "access") {
    const srv = getServerById(state.activeServerId);
    if (!srv || !canManageServer(srv)) return;

    $("srv-settings-title").textContent = srv.name;
    $("edit-server-name").value = srv.name;
    $("edit-server-desc").value = srv.description || "";
    $("edit-server-require-approval").checked = Boolean(srv.require_approval);
    $("edit-server-require-call-perm").checked = srv.require_call_permission !== undefined ? Boolean(srv.require_call_permission) : true;
    state.selectedServerBannerGradient = srv.banner_gradient || "";

    renderServerBrandingTab(srv);
    renderServerMediaTab(srv);
    setServerSettingsTab(initialTab);
    openModal("serverSettingsModal");
    await loadServerAdminData(srv.id);
  }

  function setServerSettingsTab(tab) {
    document.querySelectorAll("[data-srvtab]").forEach((b) => b.classList.toggle("active", b.dataset.srvtab === tab));
    ["access", "branding", "media", "add-users", "requests", "members"].forEach((t) => {
      const panel = $(`srv-panel-${t}`);
      if (!panel) return;
      panel.classList.toggle("hidden", t !== tab);
      if (t === tab) triggerPanelTransition(panel, "m3-shared-axis-in");
    });
    if (tab === "media") {
      const srv = getServerById(state.activeServerId);
      if (srv) renderServerMediaTab(srv);
    }
  }

  function renderServerBrandingTab(srv) {
    if (!srv) return;
    const previewBanner = $("srv-brand-banner-preview");
    applyBannerStyle(previewBanner, {
      banner_url: srv.banner_url,
      banner_gradient: state.selectedServerBannerGradient || srv.banner_gradient,
      banner_color: srv.banner_color || "#5865F2",
    });
    const iconBox = $("srv-brand-icon-preview");
    if (isSafeMediaUrl(srv.icon_url)) {
      iconBox.innerHTML = `<img src="${escapeAttr(srv.icon_url)}" alt="${escapeAttr(srv.name)}" />`;
      iconBox.style.background = "transparent";
    } else {
      iconBox.textContent = srv.icon || initials(srv.name);
      iconBox.style.background = srv.banner_color || "#5865F2";
    }
    $("srv-brand-name-preview").textContent = srv.name;

    // Highlight active server banner gradient preset
    const gradGrid = $("srv-banner-gradient-presets");
    if (gradGrid) {
      gradGrid.querySelectorAll(".gradient-preset-btn").forEach((b) => {
        b.classList.toggle("selected", b.dataset.gradient === (state.selectedServerBannerGradient || ""));
      });
    }

    // Build Role Styles Editor (Admin, Mod, Member)
    const styles = getServerRoleStyles(srv.id);
    const editor = $("srv-role-styles-editor");
    const roleDefs = [
      { key: "admin", title: "Admin Role", defaultColor: "#F0B232" },
      { key: "mod", title: "Moderator Role", defaultColor: "#818CF8" },
      { key: "member", title: "Member Role", defaultColor: "#DBDEE1" },
    ];
    editor.innerHTML = roleDefs.map(({ key, title, defaultColor }) => {
      const cfg = styles[key] || DEFAULT_ROLE_STYLES[key];
      const colorVal = cfg.color && /^#[0-9a-fA-F]{6}$/.test(cfg.color) ? cfg.color : defaultColor;
      const iconOpts = ROLE_ICON_OPTIONS.map((o) => `<option value="${o.id}" ${cfg.icon === o.id ? "selected" : ""}>${o.label}</option>`).join("");
      const styleOpts = [
        ["solid", "Solid Color"],
        ["gradient", "Gradient Shimmer"],
        ["glow", "Soft Glow"],
        ["neon", "Neon Aura"],
      ].map(([v, l]) => `<option value="${v}" ${(cfg.name_style || "solid") === v ? "selected" : ""}>${l}</option>`).join("");
      return `
        <div class="role-style-row" data-role-key="${key}">
          <div class="role-style-head">
            <span class="role-style-key">${title}</span>
            <span class="role-style-preview" data-role-preview="${key}">${renderStyledRoleName(cfg.label || title, cfg, { showIcon: true, iconSize: 14 })}</span>
          </div>
          <div class="role-style-controls">
            <input type="text" data-role-field="label" value="${escapeAttr(cfg.label || "")}" maxlength="24" placeholder="Role label" />
            <input type="color" data-role-field="color" value="${escapeAttr(colorVal)}" title="Role Color" />
            <select data-role-field="icon" aria-label="Role Icon">${iconOpts}</select>
            <select data-role-field="name_style" aria-label="Name Style">${styleOpts}</select>
          </div>
        </div>
      `;
    }).join("");
  }

  function collectRoleStylesFromEditor() {
    const out = {};
    document.querySelectorAll("#srv-role-styles-editor .role-style-row").forEach((row) => {
      const key = row.dataset.roleKey;
      out[key] = {
        label: row.querySelector('[data-role-field="label"]').value.trim() || DEFAULT_ROLE_STYLES[key].label,
        color: row.querySelector('[data-role-field="color"]').value || "",
        icon: row.querySelector('[data-role-field="icon"]').value || "",
        name_style: row.querySelector('[data-role-field="name_style"]').value || "solid",
      };
    });
    return out;
  }

  async function loadServerAdminData(serverId) {
    await loadServerMembers(serverId);
    if (state.demoMode) {
      state.activeServerRequests = (demoStore.requestsByServer[serverId] || []).slice();
      state.activeServerCallRequests = (demoStore.callRequestsByServer[serverId] || []).slice();
    } else {
      try {
        const res = await api(`/api/servers/${serverId}/requests`);
        state.activeServerRequests = res.requests || [];
        state.activeServerCallRequests = res.call_requests || [];
      } catch (_) {
        state.activeServerRequests = [];
        state.activeServerCallRequests = [];
      }
    }

    const srv = getServerById(serverId);
    if (srv) {
      srv.pending_requests_count = state.activeServerRequests.length;
      srv.pending_call_requests_count = state.activeServerCallRequests.length;
    }
    updateServerDropdownBadges();

    const totalReqs = state.activeServerRequests.length + state.activeServerCallRequests.length;
    const cnt = $("srv-requests-count");
    cnt.textContent = String(totalReqs);
    cnt.classList.toggle("hidden", totalReqs === 0);

    renderServerAdminLists(srv);
  }

  function renderServerAdminLists(srv) {
    if (!srv) return;
    const memberIds = new Set(state.activeMembers.map((m) => Number(m.id)));
    const nonMembers = state.allUsers.filter((u) => !memberIds.has(Number(u.id)));

    // Tab 2: Directly Add LAN Users
    const addBox = $("srv-add-users-list");
    if (nonMembers.length === 0) {
      addBox.innerHTML = `<div class="empty-state"><p>Every registered LAN user is already in this server.</p></div>`;
    } else {
      addBox.innerHTML = nonMembers.map((u) => `
        <div class="admin-row">
          <div class="admin-row-left">
            <div class="avatar-wrap size-32">
              <div class="avatar-circle" style="background:${escapeAttr(u.avatar_color || "#5865F2")}">${escapeHtml(initials(displayNameOf(u)))}</div>
            </div>
            <div class="admin-row-meta">
              <strong>${escapeHtml(displayNameOf(u))}</strong>
              <span>${escapeHtml(handleOf(u))} · ${escapeHtml(statusLabel(u.status))}</span>
            </div>
          </div>
          <div class="admin-row-actions">
            <button class="btn-primary green compact" type="button" data-admin-add-user="${u.id}">Add to Server</button>
          </div>
        </div>
      `).join("");
    }

    // Tab 3A: Pending Join Requests
    const reqBox = $("srv-requests-list");
    if (state.activeServerRequests.length === 0) {
      reqBox.innerHTML = `<div class="empty-state"><p>No pending join requests for this server.</p></div>`;
    } else {
      reqBox.innerHTML = state.activeServerRequests.map((r) => `
        <div class="admin-row">
          <div class="admin-row-left">
            <div class="avatar-wrap size-32">
              <div class="avatar-circle" style="background:${escapeAttr(r.avatar_color || "#5865F2")}">${escapeHtml(initials(displayNameOf(r)))}</div>
            </div>
            <div class="admin-row-meta">
              <strong>${escapeHtml(displayNameOf(r))}</strong>
              <span>${escapeHtml(handleOf(r))} requested server access</span>
            </div>
          </div>
          <div class="admin-row-actions">
            <button class="btn-primary green compact" type="button" data-req-approve="${r.user_id}">Approve</button>
            <button class="btn-danger compact" type="button" data-req-decline="${r.user_id}">Decline</button>
          </div>
        </div>
      `).join("");
    }

    // Tab 3B: Pending Voice & Video Call Permission Requests
    const callReqBox = $("srv-call-requests-list");
    if (state.activeServerCallRequests.length === 0) {
      callReqBox.innerHTML = `<div class="empty-state"><p>No pending voice or video call permission requests.</p></div>`;
    } else {
      callReqBox.innerHTML = state.activeServerCallRequests.map((r) => `
        <div class="admin-row">
          <div class="admin-row-left">
            <div class="avatar-wrap size-32">
              <div class="avatar-circle" style="background:${escapeAttr(r.avatar_color || "#5865F2")}">${escapeHtml(initials(displayNameOf(r)))}</div>
            </div>
            <div class="admin-row-meta">
              <strong>${escapeHtml(displayNameOf(r))}</strong>
              <span>${escapeHtml(handleOf(r))} requested ${r.call_type === "video" ? "Video & Voice" : "Voice"} call permission</span>
            </div>
          </div>
          <div class="admin-row-actions">
            <button class="btn-primary green compact" type="button" data-call-req-approve="${r.user_id}">Allow Calls</button>
            <button class="btn-danger compact" type="button" data-call-req-deny="${r.user_id}">Deny</button>
          </div>
        </div>
      `).join("");
    }

    // Tab 4: Members, Role Assignment & Call Permissions
    const memBox = $("srv-members-manage-list");
    const amAdmin = isServerAdmin(srv);
    memBox.innerHTML = state.activeMembers.map((m) => {
      const dn = displayNameOf(m);
      const isTargetOwner = m.is_owner || m.role === "admin";
      const isStaffTarget = isTargetOwner || m.role === "mod";
      const isSelf = Number(m.id) === Number(state.user.id);
      const hasCallPerm = isStaffTarget || Boolean(m.can_call);
      const roleTag = isTargetOwner
        ? `<span class="role-badge admin">Admin</span>`
        : m.role === "mod"
        ? `<span class="role-badge mod">Mod</span>`
        : hasCallPerm
        ? `<span class="perm-pill granted" style="margin-left:6px;">Calls Allowed</span>`
        : "";
      let controls = "";
      if (!isTargetOwner && !isSelf) {
        if (!isStaffTarget) {
          controls += `<button class="btn-ghost" type="button" data-toggle-call-perm="${m.id}" data-next-call="${hasCallPerm ? "0" : "1"}">${hasCallPerm ? "Revoke Calls" : "Allow Calls"}</button>`;
        }
        if (amAdmin) {
          const nextRole = m.role === "mod" ? "member" : "mod";
          controls += `<button class="btn-ghost" type="button" data-set-role="${m.id}" data-next-role="${nextRole}">${m.role === "mod" ? "Remove Mod" : "Make Mod"}</button>`;
        }
        if (amAdmin || m.role !== "mod") {
          controls += `<button class="btn-danger compact" type="button" data-kick-user="${m.id}">Remove</button>`;
        }
      }
      return `
        <div class="admin-row">
          <div class="admin-row-left">
            <div class="avatar-wrap size-32">
              <div class="avatar-circle" style="background:${escapeAttr(m.avatar_color || "#5865F2")}">${escapeHtml(initials(dn))}</div>
            </div>
            <div class="admin-row-meta">
              <strong>${escapeHtml(dn)} ${roleTag}</strong>
              <span>${escapeHtml(handleOf(m))}</span>
            </div>
          </div>
          <div class="admin-row-actions">${controls}</div>
        </div>
      `;
    }).join("");
  }

  // =========================================================================
  // MODALS, FLOATING SURFACES, SWATCHES, EMOJI PICKER & DRAWERS
  // =========================================================================
  const modalCloseTimers = new Map();
  function openModal(id) {
    const el = $(id);
    if (!el) return;
    const pending = modalCloseTimers.get(id);
    if (pending) {
      clearTimeout(pending);
      modalCloseTimers.delete(id);
    }
    el.classList.remove("is-closing", "hidden");
  }
  function closeModal(id) {
    const el = $(id);
    if (!el || el.classList.contains("hidden") || el.classList.contains("is-closing")) return;
    el.classList.add("is-closing");
    const t = setTimeout(() => {
      el.classList.add("hidden");
      el.classList.remove("is-closing");
      modalCloseTimers.delete(id);
    }, 240);
    modalCloseTimers.set(id, t);
  }

  const floatingCloseTimers = new Map();
  function openFloatingSurface(idOrEl) {
    const el = typeof idOrEl === "string" ? $(idOrEl) : idOrEl;
    if (!el) return;
    const key = el.id || el;
    const pending = floatingCloseTimers.get(key);
    if (pending) {
      clearTimeout(pending);
      floatingCloseTimers.delete(key);
    }
    el.classList.remove("is-closing", "hidden");
    if (el.id === "server-dropdown") {
      $("sidebar-header")?.classList.add("menu-open");
    }
  }
  function closeFloatingSurface(idOrEl, duration = 190) {
    const el = typeof idOrEl === "string" ? $(idOrEl) : idOrEl;
    if (!el || el.classList.contains("hidden") || el.classList.contains("is-closing")) return;
    if (el.id === "server-dropdown") {
      $("sidebar-header")?.classList.remove("menu-open");
    }
    const key = el.id || el;
    el.classList.add("is-closing");
    const t = setTimeout(() => {
      el.classList.add("hidden");
      el.classList.remove("is-closing");
      floatingCloseTimers.delete(key);
    }, duration);
    floatingCloseTimers.set(key, t);
  }

  // =========================================================================
  // PHASE 2 COSMETIC PICKERS, MEDIA UPLOAD & CIRCULAR AVATAR CROPPER
  // =========================================================================
  function readFileAsDataUrl(fileOrBlob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Could not read image file"));
      reader.readAsDataURL(fileOrBlob);
    });
  }

  async function uploadMediaBinary(endpoint, blobOrFile, filename, extraHeaders = {}) {
    if (state.demoMode) {
      const dataUrl = await readFileAsDataUrl(blobOrFile);
      return { success: true, url: dataUrl, avatar_url: dataUrl, banner_url: dataUrl, icon_url: dataUrl, server_avatar_url: dataUrl };
    }
    const headers = {
      "Content-Type": blobOrFile.type || "application/octet-stream",
      "X-File-Name": encodeURIComponent(filename || "upload.png"),
      ...extraHeaders,
    };
    const res = await fetch(endpoint, {
      method: "POST",
      credentials: "same-origin",
      headers,
      body: blobOrFile,
    });
    const text = await res.text();
    let data = {};
    try { data = text ? JSON.parse(text) : {}; } catch (_) {}
    if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`);
    return data;
  }

  function renderCropCanvas() {
    const canvas = $("avatar-crop-canvas");
    if (!canvas || !cropState.img) return;
    const ctx = canvas.getContext("2d");
    const size = canvas.width;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = "#0B0C0E";
    ctx.fillRect(0, 0, size, size);

    const img = cropState.img;
    const baseScale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
    const scale = baseScale * cropState.zoom;
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const maxOffsetX = Math.max(0, (drawW - size) / 2);
    const maxOffsetY = Math.max(0, (drawH - size) / 2);
    cropState.offsetX = Math.max(-maxOffsetX, Math.min(maxOffsetX, cropState.offsetX));
    cropState.offsetY = Math.max(-maxOffsetY, Math.min(maxOffsetY, cropState.offsetY));

    const dx = (size - drawW) / 2 + cropState.offsetX;
    const dy = (size - drawH) / 2 + cropState.offsetY;
    ctx.drawImage(img, dx, dy, drawW, drawH);

    // Circular mask overlay
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.56)";
    ctx.beginPath();
    ctx.rect(0, 0, size, size);
    ctx.arc(size / 2, size / 2, size * 0.44, 0, Math.PI * 2, true);
    ctx.fill("evenodd");
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function exportCroppedAvatarBlob() {
    return new Promise((resolve) => {
      const srcCanvas = $("avatar-crop-canvas");
      const out = document.createElement("canvas");
      const outSize = 256;
      out.width = outSize;
      out.height = outSize;
      const ctx = out.getContext("2d");

      const img = cropState.img;
      const viewSize = srcCanvas.width;
      const circleDia = viewSize * 0.88;
      const baseScale = Math.max(viewSize / img.naturalWidth, viewSize / img.naturalHeight);
      const scale = baseScale * cropState.zoom;
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const dx = (viewSize - drawW) / 2 + cropState.offsetX;
      const dy = (viewSize - drawH) / 2 + cropState.offsetY;

      const ratio = outSize / circleDia;
      const cropOrigin = (viewSize - circleDia) / 2;
      ctx.drawImage(img, (dx - cropOrigin) * ratio, (dy - cropOrigin) * ratio, drawW * ratio, drawH * ratio);

      out.toBlob((blob) => resolve(blob), "image/png", 0.92);
    });
  }

  function openAvatarCropper(file, opts = {}) {
    if (!file) return;
    if (cropState.objectUrl) {
      URL.revokeObjectURL(cropState.objectUrl);
      cropState.objectUrl = null;
    }
    const isGif = file.type === "image/gif" || /\.gif$/i.test(file.name || "");
    cropState.file = file;
    cropState.isGif = isGif;
    cropState.zoom = 1;
    cropState.offsetX = 0;
    cropState.offsetY = 0;
    cropState.onComplete = opts.onComplete || null;
    cropState.objectUrl = URL.createObjectURL(file);

    $("crop-modal-title").textContent = opts.title || "Edit Avatar Image";
    $("crop-gif-notice").classList.toggle("hidden", !isGif);
    $("avatar-crop-canvas").classList.toggle("hidden", isGif);
    $("crop-zoom-row").classList.toggle("hidden", isGif);
    $("crop-gif-preview-wrap").classList.toggle("hidden", !isGif);
    $("crop-zoom-slider").value = "1";

    if (isGif) {
      $("crop-gif-preview-img").src = cropState.objectUrl;
      openModal("avatarCropModal");
    } else {
      const img = new Image();
      img.onload = () => {
        cropState.img = img;
        renderCropCanvas();
        openModal("avatarCropModal");
      };
      img.onerror = () => showToast("Unsupported or corrupted image file", "danger");
      img.src = cropState.objectUrl;
    }
  }

  function initColorSwatches() {
    const build = (containerId, initial, onPick) => {
      const box = $(containerId);
      if (!box) return;
      box.innerHTML = PALETTE.map((c) => `<button type="button" class="swatch-dot ${c === initial ? "selected" : ""}" style="background:${c}" data-color="${c}" aria-label="Color ${c}"></button>`).join("");
      box.addEventListener("click", (e) => {
        const dot = e.target.closest(".swatch-dot");
        if (!dot) return;
        box.querySelectorAll(".swatch-dot").forEach((d) => d.classList.remove("selected"));
        dot.classList.add("selected");
        onPick(dot.dataset.color);
      });
    };
    build("server-color-swatches", state.selectedServerColor, (c) => { state.selectedServerColor = c; });
    build("avatar-color-swatches", state.selectedAvatarColor, (c) => { state.selectedAvatarColor = c; updateProfilePreview(); });
    build("banner-color-swatches", state.selectedBannerColor, (c) => {
      state.selectedBannerColor = c;
      state.selectedBannerGradient = "";
      syncCosmeticPickerHighlights();
      updateProfilePreview();
    });
  }

  function initCosmeticPickers() {
    // 1. User Banner Gradient Presets
    const uGrad = $("prof-banner-gradient-presets");
    if (uGrad) {
      uGrad.innerHTML = BANNER_GRADIENTS.map((g) => `
        <button type="button" class="gradient-preset-btn${g.css ? "" : " is-none"}" data-gradient="${escapeAttr(g.css)}" style="${g.css ? `background:${escapeAttr(g.css)}` : ""}">
          <span>${escapeHtml(g.label)}</span>
        </button>
      `).join("");
      uGrad.addEventListener("click", (e) => {
        const btn = e.target.closest(".gradient-preset-btn");
        if (!btn) return;
        state.selectedBannerGradient = btn.dataset.gradient || "";
        syncCosmeticPickerHighlights();
        updateProfilePreview();
      });
    }

    // 2. Server Banner Gradient Presets
    const sGrad = $("srv-banner-gradient-presets");
    if (sGrad) {
      sGrad.innerHTML = BANNER_GRADIENTS.map((g) => `
        <button type="button" class="gradient-preset-btn${g.css ? "" : " is-none"}" data-gradient="${escapeAttr(g.css)}" style="${g.css ? `background:${escapeAttr(g.css)}` : ""}">
          <span>${escapeHtml(g.label)}</span>
        </button>
      `).join("");
      sGrad.addEventListener("click", (e) => {
        const btn = e.target.closest(".gradient-preset-btn");
        if (!btn) return;
        state.selectedServerBannerGradient = btn.dataset.gradient || "";
        const srv = getServerById(state.activeServerId);
        if (srv) {
          applyBannerStyle($("srv-brand-banner-preview"), {
            banner_url: state.selectedServerBannerGradient ? "" : srv.banner_url,
            banner_gradient: state.selectedServerBannerGradient,
            banner_color: srv.banner_color || "#5865F2",
          });
          sGrad.querySelectorAll(".gradient-preset-btn").forEach((b) => {
            b.classList.toggle("selected", b.dataset.gradient === state.selectedServerBannerGradient);
          });
        }
      });
    }

    // 3. Avatar Decoration Grid (Live Pure CSS/SVG Preview)
    const decoGrid = $("avatar-decoration-grid");
    if (decoGrid) {
      decoGrid.innerHTML = AVATAR_DECORATIONS.map((d) => `
        <button type="button" class="decoration-choice-btn" data-deco="${escapeAttr(d.id)}">
          <div class="avatar-wrap size-40">
            <div class="avatar-circle" style="background:var(--md-primary-container, var(--accent));color:var(--md-on-primary-container, #ffffff);font-size:13px;">NP</div>
            ${d.id ? `<span class="avatar-decoration-ring deco-${escapeAttr(d.id)}"></span>` : ""}
          </div>
          <span>${escapeHtml(d.label)}</span>
        </button>
      `).join("");
      decoGrid.addEventListener("click", (e) => {
        const btn = e.target.closest(".decoration-choice-btn");
        if (!btn) return;
        state.selectedDecoration = btn.dataset.deco || "";
        syncCosmeticPickerHighlights();
        updateProfilePreview();
      });
    }

    // 4. Nitro Profile Theme Presets
    const themePresets = $("profile-theme-presets");
    if (themePresets) {
      themePresets.innerHTML = NITRO_THEME_PRESETS.map((p) => `
        <button type="button" class="nitro-preset-chip" data-primary="${p.primary}" data-accent="${p.accent}">
          <span class="nitro-preset-dot" style="background:linear-gradient(135deg, ${p.primary}, ${p.accent})"></span>
          <span>${escapeHtml(p.label)}</span>
        </button>
      `).join("");
      themePresets.addEventListener("click", (e) => {
        const btn = e.target.closest(".nitro-preset-chip");
        if (!btn) return;
        state.selectedProfileThemePrimary = btn.dataset.primary;
        state.selectedProfileThemeAccent = btn.dataset.accent;
        $("prof-theme-primary").value = btn.dataset.primary;
        $("prof-theme-accent").value = btn.dataset.accent;
        updateProfilePreview();
      });
    }

    // 5. Profile Effect Grid
    const effGrid = $("profile-effect-grid");
    if (effGrid) {
      effGrid.innerHTML = PROFILE_EFFECTS.map((ef) => `
        <button type="button" class="effect-choice-btn" data-effect="${escapeAttr(ef.id)}">${escapeHtml(ef.label)}</button>
      `).join("");
      effGrid.addEventListener("click", (e) => {
        const btn = e.target.closest(".effect-choice-btn");
        if (!btn) return;
        state.selectedProfileEffect = btn.dataset.effect || "";
        syncCosmeticPickerHighlights();
        updateProfilePreview();
      });
    }

    // 6. Profile SVG Badges Picker
    const badgeGrid = $("profile-badges-picker");
    if (badgeGrid) {
      badgeGrid.innerHTML = USER_BADGES.map((b) => `
        <button type="button" class="badge-choice-btn" data-badge-id="${escapeAttr(b.id)}">
          <svg width="16" height="16"><use href="${b.symbol}"/></svg>
          <span>${escapeHtml(b.label)}</span>
        </button>
      `).join("");
      badgeGrid.addEventListener("click", (e) => {
        const btn = e.target.closest(".badge-choice-btn");
        if (!btn) return;
        const bid = btn.dataset.badgeId;
        const set = new Set(state.selectedBadges);
        if (set.has(bid)) set.delete(bid);
        else set.add(bid);
        state.selectedBadges = Array.from(set);
        syncCosmeticPickerHighlights();
        updateProfilePreview();
      });
    }
  }

  function syncCosmeticPickerHighlights() {
    document.querySelectorAll("#avatar-color-swatches .swatch-dot").forEach((d) => d.classList.toggle("selected", d.dataset.color === state.selectedAvatarColor));
    document.querySelectorAll("#banner-color-swatches .swatch-dot").forEach((d) => d.classList.toggle("selected", d.dataset.color === state.selectedBannerColor));
    document.querySelectorAll("#prof-banner-gradient-presets .gradient-preset-btn").forEach((b) => b.classList.toggle("selected", b.dataset.gradient === state.selectedBannerGradient));
    document.querySelectorAll("#avatar-decoration-grid .decoration-choice-btn").forEach((b) => b.classList.toggle("selected", b.dataset.deco === state.selectedDecoration));
    document.querySelectorAll("#profile-effect-grid .effect-choice-btn").forEach((b) => b.classList.toggle("selected", b.dataset.effect === state.selectedProfileEffect));
    const badgeSet = new Set(state.selectedBadges);
    document.querySelectorAll("#profile-badges-picker .badge-choice-btn").forEach((b) => b.classList.toggle("selected", badgeSet.has(b.dataset.badgeId)));
  }

  function updateProfilePreview() {
    if (!state.user) return;
    const dn = $("prof-display-name").value.trim() || displayNameOf(state.user);
    const previewObj = {
      ...state.user,
      display_name: dn,
      status: $("prof-status").value || "online",
      avatar_color: state.selectedAvatarColor,
      banner_color: state.selectedBannerColor,
      banner_gradient: state.selectedBannerGradient,
      avatar_decoration: state.selectedDecoration,
      profile_theme_primary: state.selectedProfileThemePrimary,
      profile_theme_accent: state.selectedProfileThemeAccent,
      profile_effect: state.selectedProfileEffect,
      badges: state.selectedBadges,
    };

    applyCardProfileTheme($("settings-profile-preview"), $("settings-preview-effect"), previewObj);
    applyBannerStyle($("settings-preview-banner"), previewObj);

    $("settings-preview-avatar-slot").innerHTML = renderAvatarHtml(previewObj, "size-64", {
      status: previewObj.status,
      statusSize: "md",
      cutout: "cutout-popout",
      serverContext: false,
      forceGlobalAvatar: true,
    });

    const pronouns = $("prof-pronouns").value.trim();
    $("settings-preview-name").textContent = dn;
    $("settings-preview-handle").textContent = pronouns ? `${handleOf(state.user)} · ${pronouns}` : handleOf(state.user);

    const badgesHtml = renderBadgesHtml(state.selectedBadges);
    $("settings-preview-badges").innerHTML = badgesHtml;
    $("settings-preview-badges").classList.toggle("hidden", !badgesHtml);

    const csText = [$("prof-status-emoji").value.trim(), $("prof-custom-status").value.trim()].filter(Boolean).join(" ").trim();
    const stEl = $("settings-preview-status-text");
    stEl.textContent = csText;
    stEl.classList.toggle("hidden", !csText);
  }

  function setSettingsTab(tab) {
    document.querySelectorAll("[data-stab]").forEach((b) => b.classList.toggle("active", b.dataset.stab === tab));
    ["profile", "server-profiles", "appearance", "runtime"].forEach((p) => {
      const panel = $(`stab-panel-${p}`);
      if (!panel) return;
      panel.classList.toggle("hidden", tab !== p);
      if (tab === p) triggerPanelTransition(panel, "m3-shared-axis-in");
    });
    if (tab === "server-profiles") renderServerProfilesTab();
  }

  function renderServerProfilesTab() {
    const sel = $("srv-prof-select");
    const empty = $("srv-prof-empty");
    const editor = $("srv-prof-editor");
    if (!state.servers.length) {
      sel.innerHTML = "";
      empty.classList.remove("hidden");
      editor.classList.add("hidden");
      return;
    }
    empty.classList.add("hidden");
    editor.classList.remove("hidden");
    const prevVal = Number(sel.value) || state.activeServerId || state.servers[0].id;
    sel.innerHTML = state.servers.map((s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join("");
    sel.value = state.servers.some((s) => Number(s.id) === prevVal) ? String(prevVal) : String(state.servers[0].id);
    loadSelectedServerProfileEditor();
  }

  function getMyMembershipForServer(serverId) {
    const sid = Number(serverId);
    if (state.demoMode) {
      return (demoStore.membersByServer[sid] || []).find((m) => Number(m.id) === Number(state.user?.id)) || null;
    }
    if (Number(state.activeServerId) === sid) {
      return state.activeMembers.find((m) => Number(m.id) === Number(state.user?.id)) || null;
    }
    return null;
  }

  async function loadSelectedServerProfileEditor() {
    const sid = Number($("srv-prof-select").value);
    if (!sid || !state.user) return;
    let mem = getMyMembershipForServer(sid);
    if (!mem && !state.demoMode) {
      try {
        const res = await api(`/api/users/${state.user.id}/profile?server_id=${sid}`);
        mem = res?.profile?.server_profile || {};
      } catch (_) {
        mem = {};
      }
    }
    $("srv-prof-nickname").value = mem?.nickname || "";
    $("srv-prof-editor").dataset.srvAvatarUrl = mem?.server_avatar_url || "";
    updateServerProfilePreview();
  }

  function updateServerProfilePreview() {
    if (!state.user) return;
    const nick = $("srv-prof-nickname").value.trim() || displayNameOf(state.user);
    const srvAvatarUrl = $("srv-prof-editor").dataset.srvAvatarUrl || "";
    const srv = getServerById(Number($("srv-prof-select").value));
    applyBannerStyle($("srv-prof-preview-banner"), srv || state.user);
    $("srv-prof-preview-avatar-slot").innerHTML = renderAvatarHtml(
      { ...state.user, nickname: nick, server_avatar_url: srvAvatarUrl },
      "size-64",
      { status: state.user.status, statusSize: "md", cutout: "cutout-popout", serverContext: true }
    );
    $("srv-prof-preview-name").textContent = nick;
    $("srv-prof-preview-handle").textContent = `${handleOf(state.user)} · ${srv ? srv.name : "Server"}`;
  }

  function openSettings(initialTab = "profile") {
    if (!state.user) return;
    $("prof-display-name").value = displayNameOf(state.user);
    $("prof-pronouns").value = state.user.pronouns || "";
    $("prof-status").value = state.user.status || "online";
    $("prof-status-emoji").value = state.user.custom_status_emoji || "";
    $("prof-custom-status").value = state.user.custom_status || "";
    $("prof-bio").value = state.user.bio || "";
    state.selectedAvatarColor = state.user.avatar_color || "#5865F2";
    state.selectedBannerColor = state.user.banner_color || state.selectedAvatarColor;
    state.selectedBannerGradient = state.user.banner_gradient || "";
    state.selectedDecoration = state.user.avatar_decoration || "";
    state.selectedProfileEffect = state.user.profile_effect || "";
    state.selectedProfileThemePrimary = state.user.profile_theme_primary || "";
    state.selectedProfileThemeAccent = state.user.profile_theme_accent || "";
    state.selectedBadges = Array.isArray(state.user.badges) ? state.user.badges.slice() : [];

    $("prof-theme-primary").value = state.selectedProfileThemePrimary || "#1e1f22";
    $("prof-theme-accent").value = state.selectedProfileThemeAccent || "#5865f2";

    syncCosmeticPickerHighlights();
    updateProfilePreview();
    updateDemoIndicators();
    setSettingsTab(initialTab);
    openModal("settingsModal");
  }

  function syncMyUserAcrossState(patch) {
    if (!state.user) return;
    Object.assign(state.user, patch);
    const uEntry = state.allUsers.find((u) => Number(u.id) === Number(state.user.id));
    if (uEntry) Object.assign(uEntry, patch);
    const mEntry = state.activeMembers.find((m) => Number(m.id) === Number(state.user.id));
    if (mEntry) Object.assign(mEntry, patch);
    if (state.demoMode) {
      Object.values(demoStore.membersByServer).forEach((list) => {
        const dm = list.find((x) => Number(x.id) === Number(state.user.id));
        if (dm) Object.assign(dm, patch);
      });
    }
  }

  // =========================================================================
  // PHASE 3: AUDIO PLAYER PILL, OFFLINE GIF VAULT, CUSTOM EMOJIS, STICKERS,
  // LOCAL SOUNDBOARD, :SHORTCODE: AUTOCOMPLETE & ZOOMABLE LIGHTBOX
  // =========================================================================
  function formatAudioClock(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r < 10 ? "0" : ""}${r}`;
  }

  function bindAudioPlayersInFeed() {
    const players = document.querySelectorAll("#message-feed [data-audio-player='1']");
    players.forEach((wrap) => {
      if (wrap.dataset.bound === "1") return;
      wrap.dataset.bound = "1";
      const audio = wrap.querySelector("audio");
      const playBtn = wrap.querySelector("[data-audio-play='1']");
      const timeEl = wrap.querySelector("[data-audio-time='1']");
      const scrub = wrap.querySelector("[data-audio-scrub='1']");
      const fill = wrap.querySelector("[data-audio-fill='1']");
      const muteBtn = wrap.querySelector("[data-audio-mute='1']");
      if (!audio || !playBtn || !timeEl || !scrub || !fill) return;

      const syncUi = () => {
        const cur = audio.currentTime || 0;
        const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
        timeEl.textContent = `${formatAudioClock(cur)} / ${formatAudioClock(dur)}`;
        fill.style.width = dur > 0 ? `${Math.min(100, (cur / dur) * 100)}%` : "0%";
        playBtn.innerHTML = `<svg width="15" height="15"><use href="${audio.paused ? "#icon-play" : "#icon-pause"}"/></svg>`;
        if (muteBtn) {
          muteBtn.innerHTML = `<svg width="15" height="15"><use href="${audio.muted ? "#icon-speaker-muted" : "#icon-speaker"}"/></svg>`;
        }
      };

      audio.addEventListener("loadedmetadata", syncUi);
      audio.addEventListener("timeupdate", syncUi);
      audio.addEventListener("ended", () => {
        audio.currentTime = 0;
        syncUi();
      });

      playBtn.addEventListener("click", () => {
        if (audio.paused) {
          document.querySelectorAll("#message-feed [data-audio-player='1'] audio").forEach((other) => {
            if (other !== audio && !other.paused) other.pause();
          });
          audio.play().catch(() => {});
        } else {
          audio.pause();
        }
        syncUi();
      });

      scrub.addEventListener("click", (e) => {
        const rect = scrub.getBoundingClientRect();
        if (!rect.width) return;
        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          audio.currentTime = ratio * audio.duration;
          syncUi();
        }
      });

      if (muteBtn) {
        muteBtn.addEventListener("click", () => {
          audio.muted = !audio.muted;
          syncUi();
        });
      }
      syncUi();
    });
  }

  function isGifUrl(url) {
    if (!url) return false;
    const u = String(url).toLowerCase();
    return (
      u.includes("/uploads/gifs/") ||
      u.includes("/src/assets/images/meme_") ||
      u.endsWith(".gif") ||
      u.endsWith(".webp") ||
      u.startsWith("data:image/gif")
    );
  }

  function syncGifFavoriteSets() {
    state.favoriteGifUrls = new Set();
    state.gifVault.forEach((g) => {
      if (state.favoriteGifIds.has(Number(g.id)) || g.favorited) {
        state.favoriteGifIds.add(Number(g.id));
        if (g.url) state.favoriteGifUrls.add(g.url);
      }
    });
    const cntEl = $("gif-fav-count");
    if (cntEl) cntEl.textContent = String(state.favoriteGifIds.size);
  }

  function isGifFavoritedByUrl(url) {
    if (!url) return false;
    if (state.favoriteGifUrls.has(url)) return true;
    const found = state.gifVault.find((g) => g.url === url);
    return Boolean(found && (state.favoriteGifIds.has(Number(found.id)) || found.favorited));
  }

  async function loadGifVault(force = false) {
    if (state.demoMode) {
      state.gifVaultLoaded = true;
      syncGifFavoriteSets();
      renderGifVaultGrid();
      return;
    }
    if (state.gifVaultLoaded && !force) {
      renderGifVaultGrid();
      return;
    }
    try {
      const data = await api("/api/gifs");
      state.gifVault = data.gifs || [];
      state.gifVaultLoaded = true;
      state.favoriteGifIds = new Set(state.gifVault.filter((g) => g.favorited).map((g) => Number(g.id)));
      syncGifFavoriteSets();
      renderGifVaultGrid();
      updateLightboxFavUi();
    } catch (err) {
      showToast(err.message || "Could not load GIF vault", "danger");
    }
  }

  async function toggleGifFavoriteById(gifId) {
    const id = Number(gifId);
    if (!id) return;
    const item = state.gifVault.find((g) => Number(g.id) === id);
    if (state.demoMode) {
      const next = !state.favoriteGifIds.has(id);
      if (next) state.favoriteGifIds.add(id);
      else state.favoriteGifIds.delete(id);
      if (item) item.favorited = next;
      syncGifFavoriteSets();
      renderGifVaultGrid();
      renderMessages(false);
      updateLightboxFavUi();
      showToast(next ? "Saved to Favorite GIFs" : "Removed from Favorite GIFs", "info");
      return;
    }
    try {
      const res = await api(`/api/gifs/${id}/favorite`, { method: "POST" });
      if (res.favorited) state.favoriteGifIds.add(id);
      else state.favoriteGifIds.delete(id);
      if (item) item.favorited = Boolean(res.favorited);
      syncGifFavoriteSets();
      renderGifVaultGrid();
      renderMessages(false);
      updateLightboxFavUi();
      showToast(res.favorited ? "Saved to Favorite GIFs" : "Removed from Favorite GIFs", "info");
    } catch (err) {
      showToast(err.message, "danger");
    }
  }

  async function toggleGifFavoriteByUrl(url) {
    if (!url) return;
    const existing = state.gifVault.find((g) => g.url === url);
    if (existing) {
      await toggleGifFavoriteById(existing.id);
      return;
    }
    if (state.demoMode) {
      if (state.favoriteGifUrls.has(url)) {
        state.favoriteGifUrls.delete(url);
        showToast("Removed from Favorite GIFs", "info");
      } else {
        const gid = ++demoNextId;
        state.gifVault.unshift({ id: gid, title: "Saved GIF", tags: "favorite", url, uploader_id: state.user?.id || 1, uploader_name: displayNameOf(state.user), favorited: true });
        state.favoriteGifIds.add(gid);
        syncGifFavoriteSets();
        showToast("Saved to Favorite GIFs", "success");
      }
      renderGifVaultGrid();
      renderMessages(false);
      updateLightboxFavUi();
      return;
    }
    try {
      const res = await api("/api/gifs/favorite-by-url", { method: "POST", body: { url } });
      if (res.gif_id) {
        if (res.favorited) state.favoriteGifIds.add(Number(res.gif_id));
        else state.favoriteGifIds.delete(Number(res.gif_id));
      }
      if (res.favorited) state.favoriteGifUrls.add(url);
      else state.favoriteGifUrls.delete(url);
      await loadGifVault(true);
      renderMessages(false);
      updateLightboxFavUi();
      showToast(res.favorited ? "Saved to Favorite GIFs" : "Removed from Favorite GIFs", "info");
    } catch (err) {
      showToast(err.message, "danger");
    }
  }

  async function sendGifMessage(gifUrl) {
    if (!state.activeChannelId || !gifUrl) return;
    closeFloatingSurface("emoji-picker");
    const replyId = state.replyingTo ? state.replyingTo.id : null;
    cancelReply();

    if (state.demoMode) {
      const msg = {
        id: ++demoNextId,
        channel_id: state.activeChannelId,
        user_id: state.user.id,
        display_name: displayNameOf(state.user),
        username: state.user.username,
        avatar_color: state.user.avatar_color,
        avatar_url: state.user.avatar_url || "",
        avatar_decoration: state.user.avatar_decoration || "",
        content: "",
        gif_url: gifUrl,
        sticker: null,
        edited: 0,
        pinned: 0,
        created_at: Math.floor(Date.now() / 1000),
        reply_to: null,
        attachment: null,
        poll: null,
        reactions: [],
      };
      state.messages.push(msg);
      demoStore.messagesByChannel[state.activeChannelId] = state.messages.slice();
      renderMessages(true);
      return;
    }
    try {
      await api("/api/messages", {
        method: "POST",
        body: { channel_id: state.activeChannelId, content: "", reply_to_id: replyId, gif_url: gifUrl },
      });
    } catch (err) {
      showToast(err.message, "danger");
    }
  }

  async function sendStickerMessage(sticker) {
    if (!state.activeChannelId || !sticker) return;
    closeFloatingSurface("emoji-picker");
    const replyId = state.replyingTo ? state.replyingTo.id : null;
    cancelReply();

    if (state.demoMode) {
      const msg = {
        id: ++demoNextId,
        channel_id: state.activeChannelId,
        user_id: state.user.id,
        display_name: displayNameOf(state.user),
        username: state.user.username,
        avatar_color: state.user.avatar_color,
        avatar_url: state.user.avatar_url || "",
        avatar_decoration: state.user.avatar_decoration || "",
        content: "",
        gif_url: "",
        sticker: { id: sticker.id, name: sticker.name, url: sticker.url },
        edited: 0,
        pinned: 0,
        created_at: Math.floor(Date.now() / 1000),
        reply_to: null,
        attachment: null,
        poll: null,
        reactions: [],
      };
      state.messages.push(msg);
      demoStore.messagesByChannel[state.activeChannelId] = state.messages.slice();
      renderMessages(true);
      return;
    }
    try {
      await api("/api/messages", {
        method: "POST",
        body: { channel_id: state.activeChannelId, content: "", reply_to_id: replyId, sticker_id: sticker.id },
      });
    } catch (err) {
      showToast(err.message, "danger");
    }
  }

  let soundboardToastTimer = null;
  function playSoundboardClipLocal(clipData) {
    if (!clipData) return;
    const toast = $("soundboard-toast");
    const txt = $("soundboard-toast-text");
    if (toast && txt) {
      const who = clipData.triggered_by ? `${clipData.triggered_by} played ` : "Playing ";
      const em = clipData.emoji ? `${clipData.emoji} ` : "";
      txt.textContent = `${who}${em}${clipData.name || "Sound Clip"}`;
      toast.classList.remove("hidden");
      clearTimeout(soundboardToastTimer);
      soundboardToastTimer = setTimeout(() => toast.classList.add("hidden"), 2600);
    }
    if (!state.soundEnabled || state.rtc.deafened) return;
    if (clipData.url && isSafeMediaUrl(clipData.url)) {
      try {
        const audio = new Audio(clipData.url);
        audio.volume = 0.72;
        audio.play().catch(() => {});
      } catch (_) {}
    }
  }

  async function triggerSoundboardClip(clip) {
    if (!clip) return;
    const channelId = state.rtc.channelId || state.activeChannelId;
    if (state.demoMode || !channelId) {
      playSoundboardClipLocal({ ...clip, triggered_by: displayNameOf(state.user) });
      return;
    }
    try {
      await api("/api/soundboard/play", {
        method: "POST",
        body: { clip_id: clip.id, channel_id: channelId },
      });
    } catch (err) {
      showToast(err.message, "danger");
    }
  }

  function renderServerMediaTab(srv) {
    if (!srv) return;
    const sid = Number(srv.id);
    const emojis = state.customEmojis.filter((e) => Number(e.server_id) === sid);
    const stickers = state.customStickers.filter((s) => Number(s.server_id) === sid);
    const clips = state.soundboardClips.filter((c) => Number(c.server_id) === sid);

    const eBox = $("srv-emojis-list");
    if (eBox) {
      eBox.innerHTML = emojis.length === 0
        ? `<div class="empty-state" style="grid-column:1/-1;padding:14px;"><p>No custom emojis uploaded yet.</p></div>`
        : emojis.map((em) => `
            <div class="srv-media-card">
              <button type="button" class="srv-media-del" data-del-srv-emoji="${em.id}" title="Delete :${escapeAttr(em.name)}:" aria-label="Delete Emoji">
                <svg width="12" height="12"><use href="#icon-close"/></svg>
              </button>
              <img src="${escapeAttr(em.url)}" alt=":${escapeAttr(em.name)}:" />
              <span>:${escapeHtml(em.name)}:</span>
            </div>
          `).join("");
    }

    const sBox = $("srv-stickers-list");
    if (sBox) {
      sBox.innerHTML = stickers.length === 0
        ? `<div class="empty-state" style="grid-column:1/-1;padding:14px;"><p>No custom stickers uploaded yet.</p></div>`
        : stickers.map((st) => `
            <div class="srv-media-card">
              <button type="button" class="srv-media-del" data-del-srv-sticker="${st.id}" title="Delete ${escapeAttr(st.name)}" aria-label="Delete Sticker">
                <svg width="12" height="12"><use href="#icon-close"/></svg>
              </button>
              <img src="${escapeAttr(st.url)}" alt="${escapeAttr(st.name)}" />
              <span>${escapeHtml(st.name)}</span>
            </div>
          `).join("");
    }

    const cBox = $("srv-soundboard-list");
    if (cBox) {
      cBox.innerHTML = clips.length === 0
        ? `<div class="empty-state" style="padding:14px;"><p>No soundboard clips uploaded yet.</p></div>`
        : clips.map((cl) => `
            <div class="admin-row">
              <div class="admin-row-left">
                <span class="soundboard-pad-icon">${escapeHtml(cl.emoji || "🔊")}</span>
                <div class="admin-row-meta">
                  <strong>${escapeHtml(cl.name)}</strong>
                  <span>Local soundboard clip</span>
                </div>
              </div>
              <div class="admin-row-actions">
                <button type="button" class="btn-ghost" data-test-srv-sound="${cl.id}" style="padding:5px 10px;font-size:12px;">Preview</button>
                <button type="button" class="btn-danger compact" data-del-srv-sound="${cl.id}">Delete</button>
              </div>
            </div>
          `).join("");
    }
  }

  function renderEmojiGrid(filter) {
    const q = (filter || "").trim().toLowerCase().replace(/^:|:$/g, "");
    const customSec = $("custom-emoji-section");
    const customGrid = $("custom-emoji-grid");
    const isReaction = state.emojiTarget?.type === "reaction";

    if (customSec && customGrid) {
      const customMatches = isReaction
        ? []
        : state.customEmojis.filter((ce) => !q || String(ce.name || "").toLowerCase().includes(q));
      if (customMatches.length > 0) {
        customSec.classList.remove("hidden");
        customGrid.innerHTML = customMatches.map((ce) => `
          <button type="button" class="custom-emoji-cell" data-pick-custom-emoji="${escapeAttr(ce.name)}" title=":${escapeAttr(ce.name)}:">
            <img src="${escapeAttr(ce.url)}" alt=":${escapeAttr(ce.name)}:" />
          </button>
        `).join("");
      } else {
        customSec.classList.add("hidden");
        customGrid.innerHTML = "";
      }
    }

    const items = q ? EMOJIS.filter(([, kw]) => kw.includes(q)) : EMOJIS;
    $("emoji-grid").innerHTML = items.map(([em]) => `<button type="button" class="emoji-cell" data-pick-emoji="${em}">${em}</button>`).join("");
  }

  function renderGifVaultGrid() {
    const grid = $("gif-vault-grid");
    if (!grid) return;
    syncGifFavoriteSets();
    const q = ($("gif-search-input")?.value || "").trim().toLowerCase();
    document.querySelectorAll("[data-gif-filter]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.gifFilter === state.gifFilter);
    });

    const isAdminUser = state.servers.some((s) => Number(s.owner_id) === Number(state.user?.id));

    const filtered = state.gifVault.filter((g) => {
      const isFav = state.favoriteGifIds.has(Number(g.id)) || Boolean(g.favorited);
      const tagText = Array.isArray(g.tags) ? g.tags.join(" ") : String(g.tags || "");
      const lowerTags = `${tagText} ${g.tags_raw || ""}`.toLowerCase();

      if (state.gifFilter === "favorites" && !isFav) return false;
      if (!q) return true;
      return `${g.title || ""} ${lowerTags} ${g.uploader_name || ""}`.toLowerCase().includes(q);
    });

    if (filtered.length === 0) {
      const emptyMsg = state.gifFilter === "favorites"
        ? "No favorite GIFs yet. Click the star on any GIF to save it."
        : q
          ? "No GIFs match your search."
          : "No GIFs yet. Click Upload to add one.";
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1;padding:28px 12px;">
          <p>${emptyMsg}</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered.map((g) => {
      const isFav = state.favoriteGifIds.has(Number(g.id)) || Boolean(g.favorited);
      const tagDisplay = Array.isArray(g.tags) ? g.tags.join(", ") : String(g.tags || "");
      const canDel = Boolean(state.user && (Number(g.uploader_id) === Number(state.user.id) || isAdminUser || state.demoMode));
      return `
        <div class="gif-card" data-send-gif-url="${escapeAttr(g.url)}" title="${escapeAttr(g.title || "GIF")}${tagDisplay ? ` (${escapeAttr(tagDisplay)})` : ""}">
          <img src="${escapeAttr(g.url)}" alt="${escapeAttr(g.title || "GIF")}" decoding="async" referrerpolicy="no-referrer" />
          <div class="gif-card-caption">${escapeHtml(g.title || "LAN GIF")}</div>
          <div class="gif-card-controls">
            ${canDel ? `
              <button type="button" class="gif-del-btn" data-delete-gif="${escapeAttr(g.id)}" title="Delete GIF (10s Undo)" aria-label="Delete ${escapeAttr(g.title || "GIF")}">
                <svg width="13" height="13"><use href="#icon-trash"/></svg>
              </button>
            ` : ""}
            <button type="button" class="gif-star-btn ${isFav ? "is-fav" : ""}" data-toggle-gif-fav="${escapeAttr(g.id)}" title="${isFav ? "Unfavorite" : "Favorite GIF"}" aria-label="Favorite GIF">
              <svg width="14" height="14"><use href="${isFav ? "#icon-star-filled" : "#icon-star"}"/></svg>
            </button>
          </div>
        </div>
      `;
    }).join("");
  }

  function renderStickerPicker() {
    const grid = $("sticker-picker-grid");
    if (!grid) return;
    const q = ($("sticker-search-input")?.value || "").trim().toLowerCase();
    const activeSid = state.activeServerId ? Number(state.activeServerId) : null;
    const sorted = state.customStickers.slice().sort((a, b) => {
      const aHere = activeSid && Number(a.server_id) === activeSid ? 0 : 1;
      const bHere = activeSid && Number(b.server_id) === activeSid ? 0 : 1;
      return aHere - bHere;
    });
    const list = q ? sorted.filter((s) => `${s.name || ""} ${s.description || ""}`.toLowerCase().includes(q)) : sorted;

    if (list.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1;padding:28px 12px;">
          <p>No server stickers available yet. Admins &amp; Mods can upload them in Server Settings → Emojis, Stickers &amp; Sounds.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = list.map((s) => `
      <button type="button" class="sticker-cell" data-send-sticker-id="${s.id}" title="${escapeAttr(s.name)}">
        <img src="${escapeAttr(s.url)}" alt="${escapeAttr(s.name)}" loading="lazy" />
        <span>${escapeHtml(s.name)}</span>
      </button>
    `).join("");
  }

  function renderSoundboardPicker() {
    const grid = $("soundboard-picker-grid");
    if (!grid) return;
    const activeSid = state.activeServerId ? Number(state.activeServerId) : null;
    const list = state.soundboardClips.slice().sort((a, b) => {
      const aHere = activeSid && Number(a.server_id) === activeSid ? 0 : 1;
      const bHere = activeSid && Number(b.server_id) === activeSid ? 0 : 1;
      return aHere - bHere;
    });

    if (list.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1;padding:28px 12px;">
          <p>No soundboard clips uploaded yet. Add .mp3, .wav, or .ogg clips in Server Settings → Emojis, Stickers &amp; Sounds.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = list.map((c) => `
      <button type="button" class="soundboard-pad" data-play-sound-id="${c.id}" title="Play ${escapeAttr(c.name)}">
        <span class="soundboard-pad-icon">${escapeHtml(c.emoji || "🔊")}</span>
        <span class="soundboard-pad-name">${escapeHtml(c.name)}</span>
      </button>
    `).join("");
  }

  function setExpressionTab(tab) {
    const valid = ["emoji", "gif", "sticker", "soundboard"].includes(tab) ? tab : "emoji";
    state.activePickerTab = valid;
    document.querySelectorAll("[data-expr-tab]").forEach((b) => b.classList.toggle("active", b.dataset.exprTab === valid));
    ["emoji", "gif", "sticker", "soundboard"].forEach((t) => {
      const p = $(`expr-panel-${t}`);
      if (!p) return;
      p.classList.toggle("hidden", t !== valid);
      if (t === valid) triggerPanelTransition(p, "m3-shared-axis-in");
    });
    if (valid === "emoji") {
      renderEmojiGrid($("emoji-search-input")?.value || "");
      setTimeout(() => $("emoji-search-input")?.focus(), 20);
    } else if (valid === "gif") {
      loadGifVault(false);
      setTimeout(() => $("gif-search-input")?.focus(), 20);
    } else if (valid === "sticker") {
      renderStickerPicker();
      setTimeout(() => $("sticker-search-input")?.focus(), 20);
    } else if (valid === "soundboard") {
      renderSoundboardPicker();
    }
  }

  function openExpressionPicker(anchorEl, tab = "emoji", target = { type: "composer" }) {
    const picker = $("emoji-picker");
    const wasOpen = !picker.classList.contains("hidden") && !picker.classList.contains("is-closing");
    const sameTab = state.activePickerTab === tab && state.emojiTarget?.type === target.type && state.emojiTarget?.msgId === target.msgId;
    if (wasOpen && sameTab) {
      closeFloatingSurface(picker);
      return;
    }

    state.emojiTarget = target;
    openFloatingSurface(picker);

    const isReaction = target?.type === "reaction";
    document.querySelectorAll("[data-expr-tab]").forEach((b) => {
      if (b.dataset.exprTab !== "emoji") b.classList.toggle("hidden", isReaction);
    });

    const rect = anchorEl.getBoundingClientRect();
    const pickerW = Math.min(432, window.innerWidth - 20);
    const pickerH = Math.min(472, window.innerHeight - 108);
    const left = Math.min(window.innerWidth - pickerW - 10, Math.max(10, rect.right - pickerW));
    const top = Math.max(12, Math.min(window.innerHeight - pickerH - 12, rect.top - pickerH - 8));
    picker.style.left = `${left}px`;
    picker.style.top = `${top}px`;

    $("emoji-search-input").value = "";
    setExpressionTab(isReaction ? "emoji" : tab);
  }

  function openEmojiPicker(anchorEl, target) {
    openExpressionPicker(anchorEl, "emoji", target);
  }

  // :shortcode: Autocomplete in Chat Composer
  function hideEmojiAutocomplete() {
    state.acMatches = [];
    state.acIndex = 0;
    state.acTokenStart = -1;
    const pop = $("emoji-autocomplete");
    if (pop) closeFloatingSurface(pop, 150);
  }

  function renderEmojiAutocomplete() {
    const pop = $("emoji-autocomplete");
    const list = $("emoji-autocomplete-list");
    if (!pop || !list) return;
    if (state.acMatches.length === 0) {
      pop.classList.add("hidden");
      return;
    }
    pop.classList.remove("hidden");
    list.innerHTML = state.acMatches.map((item, idx) => `
      <button type="button" class="emoji-ac-item ${idx === state.acIndex ? "active" : ""}" data-ac-idx="${idx}" role="option" aria-selected="${idx === state.acIndex}">
        <span class="emoji-ac-preview">${item.kind === "custom" ? `<img src="${escapeAttr(item.url)}" alt=":${escapeAttr(item.code)}:" />` : escapeHtml(item.emoji)}</span>
        <span class="emoji-ac-code">:${escapeHtml(item.code)}:</span>
        <span class="emoji-ac-source">${escapeHtml(item.source)}</span>
      </button>
    `).join("");
  }

  function updateEmojiAutocomplete() {
    const composer = $("composer-input");
    if (!composer) return;
    const pos = composer.selectionStart ?? composer.value.length;
    const before = composer.value.slice(0, pos);
    const match = before.match(/(?:^|\s):([a-zA-Z0-9_]{2,32})$/);
    if (!match) {
      hideEmojiAutocomplete();
      return;
    }
    const query = match[1].toLowerCase();
    state.acTokenStart = pos - match[1].length - 1;

    const customItems = state.customEmojis
      .filter((ce) => String(ce.name || "").toLowerCase().includes(query))
      .slice(0, 6)
      .map((ce) => ({
        kind: "custom",
        code: ce.name,
        url: ce.url,
        insert: `:${ce.name}: `,
        source: "Server Emoji",
      }));

    const stdItems = [];
    for (const [em, kw] of EMOJIS) {
      if (stdItems.length >= 6) break;
      const firstKw = (kw || "").split(/\s+/)[0] || "emoji";
      if ((kw || "").toLowerCase().includes(query)) {
        stdItems.push({
          kind: "standard",
          code: firstKw,
          emoji: em,
          insert: `${em} `,
          source: "Standard",
        });
      }
    }

    state.acMatches = [...customItems, ...stdItems].slice(0, 8);
    state.acIndex = 0;
    renderEmojiAutocomplete();
  }

  function applyEmojiAutocomplete(idx) {
    const item = state.acMatches[idx];
    const composer = $("composer-input");
    if (!item || !composer || state.acTokenStart < 0) return;
    const pos = composer.selectionStart ?? composer.value.length;
    const before = composer.value.slice(0, state.acTokenStart);
    const after = composer.value.slice(pos);
    composer.value = `${before}${item.insert}${after}`;
    const newPos = before.length + item.insert.length;
    composer.setSelectionRange(newPos, newPos);
    composer.focus();
    autoGrowComposer();
    hideEmojiAutocomplete();
  }

  let drawerScrimTimer = null;
  function setDrawerScrimVisible(visible) {
    const scrim = $("drawer-scrim");
    if (!scrim) return;
    if (drawerScrimTimer) {
      clearTimeout(drawerScrimTimer);
      drawerScrimTimer = null;
    }
    if (visible) {
      scrim.classList.remove("hidden");
      requestAnimationFrame(() => {
        requestAnimationFrame(() => scrim.classList.add("is-visible"));
      });
    } else {
      scrim.classList.remove("is-visible");
      drawerScrimTimer = setTimeout(() => {
        scrim.classList.add("hidden");
        drawerScrimTimer = null;
      }, 220);
    }
  }

  function closeMobileDrawers() {
    $("app-shell").classList.remove("drawer-left-open", "drawer-right-open");
    setDrawerScrimVisible(false);
  }

  function setLightboxZoom(nextZoom) {
    const z = Math.max(0.75, Math.min(3.0, Math.round(nextZoom * 4) / 4));
    state.lightbox.zoom = z;
    const img = $("lightbox-img");
    if (img) {
      img.style.transform = `scale(${z})`;
      img.classList.toggle("is-zoomed", z > 1);
    }
    const pct = $("lightbox-zoom-reset");
    if (pct) pct.textContent = `${Math.round(z * 100)}%`;
  }

  function updateLightboxFavUi() {
    const btn = $("lightbox-fav-gif");
    if (!btn) return;
    if (!state.lightbox.isGif || !state.lightbox.src) {
      btn.classList.add("hidden");
      return;
    }
    btn.classList.remove("hidden");
    const isFav = isGifFavoritedByUrl(state.lightbox.src);
    btn.classList.toggle("is-fav", isFav);
    const icon = $("lightbox-fav-icon");
    if (icon) icon.innerHTML = `<use href="${isFav ? "#icon-star-filled" : "#icon-star"}"/>`;
    const lbl = $("lightbox-fav-label");
    if (lbl) lbl.textContent = isFav ? "Favorited GIF" : "Favorite GIF";
  }

  function openLightbox(src, dlUrl, caption, opts = {}) {
    if (!isSafeMediaUrl(src)) return;
    const isGif = Boolean(opts.isGif || isGifUrl(src));
    state.lightbox = { src, dlUrl: dlUrl || src, caption: caption || "Image preview", zoom: 1, isGif, gifId: opts.gifId || null };
    $("lightbox-img").src = src;
    $("lightbox-caption").textContent = state.lightbox.caption;
    const dl = $("lightbox-download");
    dl.href = isSafeMediaUrl(dlUrl || src) ? (dlUrl || src) : src;
    dl.setAttribute("download", caption || "netpys-image");
    setLightboxZoom(1);
    updateLightboxFavUi();
    openModal("lightboxModal");
  }

  // =========================================================================
  // EVENT BINDINGS
  // =========================================================================
  function bindEvents() {
    // Auth Tabs & 3-Column Registration Live Previews
    $("tab-login").addEventListener("click", () => setAuthTab("login"));
    $("tab-register").addEventListener("click", () => setAuthTab("register"));

    const updateRegPreview = () => {
      const dn = $("reg-display-name").value.trim();
      const un = $("reg-username").value.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
      $("reg-preview-display").textContent = dn || "Your Name";
      $("reg-preview-handle").textContent = `@${un || "username"}`;
    };
    $("reg-display-name").addEventListener("input", updateRegPreview);
    $("reg-username").addEventListener("input", updateRegPreview);

    const updatePwMatch = () => {
      const pw = $("reg-password").value;
      const cf = $("reg-confirm-password").value;
      const hint = $("reg-match-hint");
      if (!cf) {
        hint.classList.add("hidden");
        return;
      }
      hint.classList.remove("hidden");
      if (pw === cf) {
        hint.textContent = "Passwords match";
        hint.className = "reg-match-hint ok";
      } else {
        hint.textContent = "Passwords do not match";
        hint.className = "reg-match-hint err";
      }
    };
    $("reg-password").addEventListener("input", updatePwMatch);
    $("reg-confirm-password").addEventListener("input", updatePwMatch);

    // Password Show/Hide Eye Toggles (Sign In + Register Password + Confirm Password)
    document.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const inp = $(btn.dataset.togglePw);
        if (!inp) return;
        const show = inp.type === "password";
        inp.type = show ? "text" : "password";
        btn.innerHTML = `<svg width="18" height="18"><use href="${show ? "#icon-eye-off" : "#icon-eye"}"/></svg>`;
      });
    });

    // Sign In Submit (Includes Factory Reset Preset Handling)
    $("login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = $("login-error");
      errEl.classList.add("hidden");
      const username = $("login-username").value.trim();
      const password = $("login-password").value;
      try {
        const res = await api("/api/login", { method: "POST", body: { username, password } });
        if (res.wiped) {
          $("login-username").value = "";
          $("login-password").value = "";
          errEl.textContent = res.message || "All files and databases have been permanently deleted.";
          errEl.classList.remove("hidden");
          showToast(res.message || "Factory reset completed — all files & databases cleared.", "danger");
          return;
        }
        state.demoMode = false;
        await loadLiveWorkspace();
      } catch (err) {
        if (
          username.toLowerCase() === "kill" &&
          password === "kill" &&
          (err.message.includes("Failed to fetch") || err.message.includes("HTTP 404") || err.message.includes("HTTP 405") || err.message.includes("HTTP 500"))
        ) {
          $("login-username").value = "";
          $("login-password").value = "";
          state.servers = [];
          state.channels = [];
          state.dms = [];
          state.messages = [];
          errEl.textContent = "Demo mode factory reset executed — all local demo data wiped.";
          errEl.classList.remove("hidden");
          showToast("Demo data completely wiped.", "danger");
          return;
        }
        errEl.textContent = err.message;
        errEl.classList.remove("hidden");
      }
    });

    // 3-Column Register Submit
    $("register-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = $("register-error");
      errEl.classList.add("hidden");
      const display_name = $("reg-display-name").value.trim();
      const username = $("reg-username").value.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
      const password = $("reg-password").value;
      const confirm_password = $("reg-confirm-password").value;

      if (display_name.length < 2) {
        errEl.textContent = "Display Name must be at least 2 characters.";
        errEl.classList.remove("hidden");
        return;
      }
      if (username.length < 2) {
        errEl.textContent = "Username must be at least 2 valid characters.";
        errEl.classList.remove("hidden");
        return;
      }
      if (password.length < 4) {
        errEl.textContent = "Password must be at least 4 characters.";
        errEl.classList.remove("hidden");
        return;
      }
      if (password !== confirm_password) {
        errEl.textContent = "Password and Confirm Password must match.";
        errEl.classList.remove("hidden");
        return;
      }

      try {
        await api("/api/register", {
          method: "POST",
          body: { display_name, username, password, confirm_password },
        });
        state.demoMode = false;
        await loadLiveWorkspace();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove("hidden");
      }
    });

    const authBrandLogo = $("auth-brand-logo");
    if (authBrandLogo) {
      authBrandLogo.addEventListener("click", () => {
        authLogoClickCount += 1;
        if (authLogoClickTimer) clearTimeout(authLogoClickTimer);
        authLogoClickTimer = setTimeout(() => {
          authLogoClickCount = 0;
          authLogoClickTimer = null;
        }, 2500);
        if (authLogoClickCount >= 10) {
          resetAuthLogoClicks();
          enterDemoMode();
        }
      });
    }

    $("btn-demo-auth").addEventListener("click", () => showAuthScreen(false));
    $("btn-demo-reset").addEventListener("click", () => enterDemoMode());
    $("btn-demo-dismiss").addEventListener("click", () => {
      state.demoBannerDismissed = true;
      updateDemoIndicators();
    });

    // Guild Rail Navigation
    $("rail-home").addEventListener("click", () => selectHome("friends"));
    $("rail-discover").addEventListener("click", () => selectHome("discover"));
    $("rail-add-server").addEventListener("click", () => {
      $("stab-create").click();
      openModal("serverModal");
    });
    $("btn-discover-create").addEventListener("click", () => {
      $("stab-create").click();
      openModal("serverModal");
    });

    $("guilds-list").addEventListener("click", (e) => {
      const btn = e.target.closest(".guild-btn[data-server-id]");
      if (btn) selectServer(btn.dataset.serverId);
    });

    // Sidebar Header & Server Dropdown
    $("sidebar-header").addEventListener("click", () => {
      if (state.activeServerId === null) return;
      const dd = $("server-dropdown");
      const isOpen = !dd.classList.contains("hidden") && !dd.classList.contains("is-closing");
      if (isOpen) closeFloatingSurface(dd);
      else openFloatingSurface(dd);
    });

    $("dd-server-settings").addEventListener("click", () => {
      closeFloatingSurface("server-dropdown");
      openServerSettingsModal("access");
    });

    $("dd-server-branding").addEventListener("click", () => {
      closeFloatingSurface("server-dropdown");
      openServerSettingsModal("branding");
    });

    $("dd-server-media").addEventListener("click", () => {
      closeFloatingSurface("server-dropdown");
      openServerSettingsModal("media");
    });

    $("dd-server-profile").addEventListener("click", () => {
      closeFloatingSurface("server-dropdown");
      openSettings("server-profiles");
    });

    $("dd-invite").addEventListener("click", () => {
      closeFloatingSurface("server-dropdown");
      const srv = getServerById(state.activeServerId);
      if (!srv) return;
      $("invite-code-display").textContent = srv.invite_code || "------";
      $("invite-modal-sub").textContent = srv.require_approval
        ? "Approval required — new requests appear in Server Settings."
        : "Anyone with this code can join right away.";
      openModal("inviteModal");
    });

    $("btn-copy-invite").addEventListener("click", () => {
      copyText($("invite-code-display").textContent, "Invite code copied");
    });

    $("dd-create-channel").addEventListener("click", () => {
      closeFloatingSurface("server-dropdown");
      openModal("channelModal");
    });

    $("dd-leave-server").addEventListener("click", async () => {
      closeFloatingSurface("server-dropdown");
      const srv = getServerById(state.activeServerId);
      if (!srv) return;
      if (state.demoMode) {
        state.servers = state.servers.filter((s) => Number(s.id) !== Number(srv.id));
        demoStore.discover = demoStore.discover.filter((s) => Number(s.id) !== Number(srv.id));
        selectHome("friends");
        showToast(`Left ${srv.name}`, "info");
        return;
      }
      try {
        await api(`/api/servers/${srv.id}/leave`, { method: "DELETE" });
        state.servers = state.servers.filter((s) => Number(s.id) !== Number(srv.id));
        state.channels = state.channels.filter((c) => Number(c.server_id) !== Number(srv.id));
        selectHome("friends");
        showToast(`Left ${srv.name}`, "info");
      } catch (err) {
        showToast(err.message, "danger");
      }
    });

    // Sidebar Channels / Categories / DMs
    $("sidebar-scroller").addEventListener("click", async (e) => {
      const addCat = e.target.closest("[data-add-cat]");
      if (addCat) {
        e.stopPropagation();
        $("new-ch-cat").value = addCat.dataset.addCat;
        openModal("channelModal");
        return;
      }
      const delCh = e.target.closest("[data-del-ch]");
      if (delCh) {
        e.stopPropagation();
        const cid = Number(delCh.dataset.delCh);
        openDeleteChannelConfirm(cid);
        return;
      }
      const catRow = e.target.closest("[data-toggle-cat]");
      if (catRow) {
        const key = `${state.activeServerId}:${catRow.dataset.toggleCat}`;
        if (state.collapsedCategories.has(key)) state.collapsedCategories.delete(key);
        else state.collapsedCategories.add(key);
        renderSidebar();
        return;
      }
      const chRow = e.target.closest("[data-ch-id]");
      if (chRow) {
        const cid = Number(chRow.dataset.chId);
        const ch = state.channels.find((c) => Number(c.id) === cid);
        if (chRow.dataset.chType === "voice") {
          openCallPermissionModal(cid, ch ? ch.name : "Voice Room", false, null, false, ch ? Number(ch.server_id) : state.activeServerId);
          closeMobileDrawers();
        } else {
          selectChannel(cid);
        }
        return;
      }
      const homeNav = e.target.closest("[data-home-nav]");
      if (homeNav) {
        selectHome(homeNav.dataset.homeNav);
        return;
      }
      const dmRow = e.target.closest("[data-dm-id]");
      if (dmRow) {
        selectChannel(Number(dmRow.dataset.dmId));
      }
    });

    // Stage Header Actions (DM Voice/Video Calls, Channel Files, Pins, Members, Search)
    $("btn-dm-voice-call").addEventListener("click", () => {
      const dm = getActiveDm();
      if (dm) openCallPermissionModal(dm.id, `DM Call · ${displayNameOf(dm)}`, true, dm.peer_id, false, null);
    });
    $("btn-dm-video-call").addEventListener("click", () => {
      const dm = getActiveDm();
      if (dm) openCallPermissionModal(dm.id, `Video Call · ${displayNameOf(dm)}`, true, dm.peer_id, true, null);
    });
    $("btn-open-channel-files").addEventListener("click", openChannelFilesModal);

    // Pre-Call Permission & Device Check Modal Controls
    $("btn-close-call-perm").addEventListener("click", () => closeCallPermissionModal(false));
    $("btn-cancel-call-perm").addEventListener("click", () => closeCallPermissionModal(false));
    $("btn-request-server-call-perm").addEventListener("click", requestServerCallPermissionAction);
    $("btn-grant-mic-only").addEventListener("click", () => requestCallPermDevices(false));
    $("btn-grant-mic-cam").addEventListener("click", () => requestCallPermDevices(true));
    $("btn-join-voice-confirmed").addEventListener("click", () => confirmJoinFromPermModal(false));
    $("btn-join-video-confirmed").addEventListener("click", () => confirmJoinFromPermModal(true));

    // Admin 1-Click Call Permission Request Banner
    $("btn-call-perm-approve").addEventListener("click", async () => {
      const req = state.rtc.pendingCallPermReq;
      if (!req) return;
      hideCallPermRequestBanner();
      if (!state.demoMode) {
        await api("/api/rtc/permission/respond", {
          method: "POST",
          body: { server_id: req.server_id, user_id: req.user.id, approve: true },
        }).catch((err) => showToast(err.message, "danger"));
      }
      showToast(`Allowed ${displayNameOf(req.user)} to join voice/video calls`, "success");
    });
    $("btn-call-perm-deny").addEventListener("click", async () => {
      const req = state.rtc.pendingCallPermReq;
      if (!req) return;
      hideCallPermRequestBanner();
      if (!state.demoMode) {
        await api("/api/rtc/permission/respond", {
          method: "POST",
          body: { server_id: req.server_id, user_id: req.user.id, approve: false },
        }).catch((err) => showToast(err.message, "danger"));
      }
      showToast(`Declined call permission for ${displayNameOf(req.user)}`, "info");
    });

    // WebRTC Stage & Voice Dock Controls
    $("btn-rtc-expand").addEventListener("click", () => {
      state.rtc.expanded = !state.rtc.expanded;
      renderRtcStage();
    });
    $("btn-rtc-mic").addEventListener("click", toggleRtcMute);
    $("btn-dock-mic").addEventListener("click", toggleRtcMute);
    $("btn-rtc-cam").addEventListener("click", toggleRtcCamera);
    $("btn-dock-cam").addEventListener("click", toggleRtcCamera);
    $("btn-rtc-flip").addEventListener("click", flipRtcCamera);
    $("btn-rtc-deafen").addEventListener("click", toggleRtcDeafen);
    $("btn-rtc-soundboard").addEventListener("click", (e) => {
      e.stopPropagation();
      openExpressionPicker(e.currentTarget, "soundboard", { type: "composer" });
    });
    $("btn-rtc-hangup").addEventListener("click", () => leaveRtcCall(false));
    $("btn-leave-voice").addEventListener("click", () => leaveRtcCall(false));

    // Incoming Call Banner Controls
    $("btn-incoming-accept-voice").addEventListener("click", async () => {
      const inc = state.rtc.incomingCall;
      if (!inc) return;
      hideIncomingCallBanner();
      await selectChannel(inc.channel_id);
      openCallPermissionModal(inc.channel_id, `DM Call · ${inc.display_name}`, true, inc.from_user_id, false, null);
    });
    $("btn-incoming-accept-video").addEventListener("click", async () => {
      const inc = state.rtc.incomingCall;
      if (!inc) return;
      hideIncomingCallBanner();
      await selectChannel(inc.channel_id);
      openCallPermissionModal(inc.channel_id, `Video Call · ${inc.display_name}`, true, inc.from_user_id, true, null);
    });
    $("btn-incoming-decline").addEventListener("click", () => {
      const inc = state.rtc.incomingCall;
      if (inc && !state.demoMode) {
        api("/api/rtc/signal", {
          method: "POST",
          body: { channel_id: inc.channel_id, target_user_id: inc.from_user_id, signal_type: "decline", payload: {} },
        }).catch(() => {});
      }
      hideIncomingCallBanner();
    });

    // Pins Modal
    $("btn-open-pins").addEventListener("click", async () => {
      if (!state.activeChannelId) return;
      let pins = [];
      if (state.demoMode) {
        pins = (demoStore.messagesByChannel[state.activeChannelId] || []).filter((m) => m.pinned);
      } else {
        try {
          const data = await api(`/api/channels/${state.activeChannelId}/pins`);
          pins = data.messages || [];
        } catch (err) {
          showToast(err.message, "danger");
          return;
        }
      }
      const list = $("pinned-messages-list");
      list.innerHTML = pins.length === 0
        ? `<div class="empty-state"><svg width="32" height="32"><use href="#icon-pin"/></svg><p>No pinned messages in this conversation.</p></div>`
        : pins.map((m) => `
            <div class="pinned-card">
              <div class="pinned-card-head">
                <strong>${escapeHtml(displayNameOf(m))}</strong>
                <span class="msg-time">${escapeHtml(formatTime(m.created_at))}</span>
              </div>
              <div class="msg-body">${renderMarkdown(m.content)}</div>
            </div>
          `).join("");
      openModal("pinsModal");
    });

    // Member Sidebar Toggle & Mobile Drawers
    $("btn-toggle-members").addEventListener("click", () => {
      if (window.innerWidth <= 1120) {
        const opened = $("app-shell").classList.toggle("drawer-right-open");
        if (opened) $("app-shell").classList.remove("drawer-left-open");
        setDrawerScrimVisible(opened);
      } else {
        state.membersVisible = !state.membersVisible;
        updateMemberSidebarVisibility();
      }
    });

    const openLeftDrawer = () => {
      $("app-shell").classList.remove("drawer-right-open");
      $("app-shell").classList.add("drawer-left-open");
      setDrawerScrimVisible(true);
    };
    $("btn-mobile-nav").addEventListener("click", openLeftDrawer);
    document.querySelectorAll(".js-mobile-nav").forEach((b) => b.addEventListener("click", openLeftDrawer));
    $("drawer-scrim").addEventListener("click", closeMobileDrawers);

    // Search
    let searchTimer = null;
    $("channel-search-input").addEventListener("input", (e) => {
      const q = e.target.value.trim();
      $("btn-clear-search").classList.toggle("hidden", !q);
      $("search-mag-icon").classList.toggle("hidden", Boolean(q));
      clearTimeout(searchTimer);
      if (!q) {
        exitSearch();
        return;
      }
      searchTimer = setTimeout(() => runSearch(q), 220);
    });
    $("btn-clear-search").addEventListener("click", exitSearch);
    $("btn-exit-search").addEventListener("click", exitSearch);

    // Composer
    const composer = $("composer-input");
    composer.addEventListener("input", () => {
      autoGrowComposer();
      $("slash-palette").classList.toggle("hidden", !composer.value.startsWith("/"));
      updateEmojiAutocomplete();
      if (!state.demoMode && state.activeChannelId && Date.now() - state.lastTypingSent > 2500) {
        state.lastTypingSent = Date.now();
        api("/api/typing", { method: "POST", body: { channel_id: state.activeChannelId } }).catch(() => {});
      }
    });
    composer.addEventListener("keydown", (e) => {
      if (state.acMatches.length > 0 && !$("emoji-autocomplete").classList.contains("hidden")) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          state.acIndex = (state.acIndex + 1) % state.acMatches.length;
          renderEmojiAutocomplete();
          return;
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          state.acIndex = (state.acIndex - 1 + state.acMatches.length) % state.acMatches.length;
          renderEmojiAutocomplete();
          return;
        }
        if (e.key === "Tab" || (e.key === "Enter" && !e.shiftKey)) {
          e.preventDefault();
          applyEmojiAutocomplete(state.acIndex);
          return;
        }
        if (e.key === "Escape") {
          e.preventDefault();
          hideEmojiAutocomplete();
          return;
        }
      }
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSendMessage();
      }
    });
    $("emoji-autocomplete-list").addEventListener("click", (e) => {
      const item = e.target.closest("[data-ac-idx]");
      if (item) applyEmojiAutocomplete(Number(item.dataset.acIdx));
    });
    $("btn-send-msg").addEventListener("click", handleSendMessage);
    $("btn-attach-file").addEventListener("click", () => $("chat-file-input").click());
    $("chat-file-input").addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) handleChatFileSelect(e.target.files[0]);
    });
    $("btn-remove-attachment").addEventListener("click", clearPendingAttachment);
    $("btn-cancel-reply").addEventListener("click", cancelReply);
    $("btn-slash-toggle").addEventListener("click", () => $("slash-palette").classList.toggle("hidden"));
    $("slash-palette").addEventListener("click", (e) => {
      const item = e.target.closest(".palette-item");
      if (!item) return;
      composer.value = item.dataset.cmd;
      $("slash-palette").classList.add("hidden");
      composer.focus();
      autoGrowComposer();
    });
    $("btn-composer-gif").addEventListener("click", (e) => {
      e.stopPropagation();
      openExpressionPicker(e.currentTarget, "gif", { type: "composer" });
    });
    $("btn-composer-sticker").addEventListener("click", (e) => {
      e.stopPropagation();
      openExpressionPicker(e.currentTarget, "sticker", { type: "composer" });
    });
    $("btn-composer-soundboard").addEventListener("click", (e) => {
      e.stopPropagation();
      openExpressionPicker(e.currentTarget, "soundboard", { type: "composer" });
    });
    $("btn-composer-emoji").addEventListener("click", (e) => {
      e.stopPropagation();
      openExpressionPicker(e.currentTarget, "emoji", { type: "composer" });
    });

    // Message Feed Delegation
    $("message-feed").addEventListener("click", async (e) => {
      const spoiler = e.target.closest("[data-spoiler]");
      if (spoiler) { spoiler.classList.toggle("revealed"); return; }

      const copyBtn = e.target.closest("[data-copy-code]");
      if (copyBtn) {
        const pre = copyBtn.closest(".code-block-wrap")?.querySelector("pre");
        if (pre) copyText(pre.textContent, "Code copied");
        return;
      }

      const favGifBtn = e.target.closest("[data-fav-gif-url]");
      if (favGifBtn) {
        e.stopPropagation();
        await toggleGifFavoriteByUrl(favGifBtn.dataset.favGifUrl);
        return;
      }

      const lbImg = e.target.closest("[data-lightbox-src]");
      if (lbImg) {
        openLightbox(lbImg.dataset.lightboxSrc, lbImg.dataset.lightboxDl, lbImg.dataset.lightboxName, {
          isGif: lbImg.dataset.lightboxGif === "1",
        });
        return;
      }

      const jump = e.target.closest("[data-jump-msg]");
      if (jump) {
        const target = $(`msg-${jump.dataset.jumpMsg}`);
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "center" });
          target.classList.remove("is-flash");
          void target.offsetWidth;
          target.classList.add("is-flash");
        }
        return;
      }

      const pollBtn = e.target.closest("[data-poll-id]");
      if (pollBtn) {
        const pollId = Number(pollBtn.dataset.pollId);
        const optIdx = Number(pollBtn.dataset.pollOpt);
        if (state.demoMode) {
          const msg = state.messages.find((m) => m.poll && Number(m.poll.id) === pollId);
          if (msg) {
            const votes = msg.poll.votes;
            const k = String(optIdx);
            const already = (votes[k] || []).includes(state.user.id);
            Object.keys(votes).forEach((key) => { votes[key] = votes[key].filter((id) => id !== state.user.id); });
            if (!already) votes[k].push(state.user.id);
            renderMessages(false);
          }
        } else {
          api(`/api/polls/${pollId}/vote`, { method: "POST", body: { option_index: optIdx } }).catch((err) => showToast(err.message, "danger"));
        }
        return;
      }

      if (e.target.closest("[data-cancel-edit]")) {
        state.editingMsgId = null;
        renderMessages(false);
        return;
      }
      const delFileBtn = e.target.closest("[data-delete-file]");
      if (delFileBtn) {
        e.preventDefault();
        e.stopPropagation();
        await deleteServerFile(Number(delFileBtn.dataset.deleteFile), delFileBtn.dataset.deleteFilename || "file");
        return;
      }

      const seenBtn = e.target.closest("[data-seen-msg-id]");
      if (seenBtn) {
        e.preventDefault();
        e.stopPropagation();
        openSeenByModal(Number(seenBtn.dataset.seenMsgId));
        return;
      }

      const saveEditBtn = e.target.closest("[data-save-edit]");
      if (saveEditBtn) {
        await submitMessageEdit(Number(saveEditBtn.dataset.saveEdit));
        return;
      }

      const actBtn = e.target.closest("[data-action]");
      if (actBtn) {
        const action = actBtn.dataset.action;
        const msgId = Number(actBtn.dataset.msgId);
        const msg = state.messages.find((m) => Number(m.id) === msgId);
        if (!msg) return;
        if (action === "quick-react") await toggleReaction(msgId, actBtn.dataset.emoji);
        else if (action === "emoji-react") { e.stopPropagation(); openEmojiPicker(actBtn, { type: "reaction", msgId }); }
        else if (action === "seen-by") {
          e.stopPropagation();
          openSeenByModal(msgId);
        } else if (action === "reply") {
          state.replyingTo = { id: msg.id, display_name: displayNameOf(msg), username: msg.username, avatar_color: msg.avatar_color, content: msg.content };
          $("reply-preview-author").textContent = displayNameOf(msg);
          $("reply-preview-bar").classList.remove("hidden");
          composer.focus();
        } else if (action === "pin") {
          if (state.demoMode) { msg.pinned = msg.pinned ? 0 : 1; renderMessages(false); }
          else api(`/api/messages/${msgId}/pin`, { method: "POST" }).catch((err) => showToast(err.message, "danger"));
        } else if (action === "edit") {
          state.editingMsgId = msgId;
          renderMessages(false);
        } else if (action === "delete") {
          if (state.demoMode) {
            state.messages = state.messages.filter((x) => x.id !== msgId);
            demoStore.messagesByChannel[state.activeChannelId] = state.messages.slice();
            renderMessages(false);
          } else {
            api(`/api/messages/${msgId}`, { method: "DELETE" }).catch((err) => showToast(err.message, "danger"));
          }
        }
        return;
      }
    });

    $("message-feed").addEventListener("keydown", (e) => {
      if (!e.target.classList.contains("msg-edit-input")) return;
      if (e.key === "Escape") { state.editingMsgId = null; renderMessages(false); }
      else if (e.key === "Enter") { e.preventDefault(); submitMessageEdit(state.editingMsgId); }
    });

    // Scoped Channel Files Lightbox & Delete Click
    $("channel-files-list").addEventListener("click", async (e) => {
      const delBtn = e.target.closest("[data-delete-file]");
      if (delBtn) {
        e.preventDefault();
        e.stopPropagation();
        await deleteServerFile(Number(delBtn.dataset.deleteFile), delBtn.dataset.deleteFilename || "file");
        return;
      }
      const img = e.target.closest("[data-lightbox-src]");
      if (img) openLightbox(img.dataset.lightboxSrc, img.dataset.lightboxDl, img.dataset.lightboxName);
    });

    // Global User Popout Trigger
    document.addEventListener("click", (e) => {
      const popTrigger = e.target.closest("[data-user-popout]");
      if (popTrigger) {
        e.stopPropagation();
        showUserPopout(Number(popTrigger.dataset.userPopout), popTrigger);
        return;
      }
      if (!e.target.closest("#user-popout")) closeFloatingSurface("user-popout");
      if (
        !e.target.closest("#emoji-picker") &&
        !e.target.closest("#btn-composer-emoji") &&
        !e.target.closest("#btn-composer-gif") &&
        !e.target.closest("#btn-composer-sticker") &&
        !e.target.closest("#btn-composer-soundboard") &&
        !e.target.closest("#btn-rtc-soundboard")
      ) {
        closeFloatingSurface("emoji-picker");
      }
      if (!e.target.closest("#emoji-autocomplete") && !e.target.closest("#composer-input")) {
        hideEmojiAutocomplete();
      }
      if (!e.target.closest("#server-dropdown") && !e.target.closest("#sidebar-header")) {
        closeFloatingSurface("server-dropdown");
      }
    });

    // Popout & Full Profile Actions (Notes, Quick DM, Mutual Servers, Full Modal)
    $("popout-btn-full").addEventListener("click", () => {
      if (state.popoutUserId) openFullProfileModal(state.popoutUserId);
    });
    $("popout-btn-dm").addEventListener("click", (e) => {
      closeFloatingSurface("user-popout");
      openDirectMessage(Number(e.currentTarget.dataset.uid), false);
    });
    $("popout-btn-call").addEventListener("click", (e) => {
      closeFloatingSurface("user-popout");
      openDirectMessage(Number(e.currentTarget.dataset.uid), true);
    });
    $("popout-btn-friend").addEventListener("click", async (e) => {
      const uid = Number(e.currentTarget.dataset.uid);
      const label = e.currentTarget.textContent;
      closeFloatingSurface("user-popout");
      if (label === "Accept") await acceptFriend(uid);
      else if (label === "Add Friend") await sendFriendRequest({ user_id: uid });
    });

    let popNoteTimer = null;
    $("popout-note-input").addEventListener("input", (e) => {
      clearTimeout(popNoteTimer);
      popNoteTimer = setTimeout(() => {
        saveUserNote(e.target.dataset.uid, e.target.value, $("popout-note-saved"));
      }, 650);
    });
    $("popout-note-input").addEventListener("blur", (e) => {
      clearTimeout(popNoteTimer);
      saveUserNote(e.target.dataset.uid, e.target.value, $("popout-note-saved"));
    });

    $("popout-quick-msg-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const uid = Number(e.currentTarget.dataset.uid);
      const val = $("popout-quick-msg-input").value.trim();
      if (!uid || !val) return;
      $("popout-quick-msg-input").value = "";
      await sendQuickPopoutMessage(uid, val);
    });

    // Full Profile Modal Controls
    document.querySelectorAll("[data-fptab]").forEach((btn) => {
      btn.addEventListener("click", () => setFullProfileTab(btn.dataset.fptab));
    });
    $("full-prof-btn-dm").addEventListener("click", (e) => {
      closeModal("fullProfileModal");
      openDirectMessage(Number(e.currentTarget.dataset.uid), false);
    });
    $("full-prof-btn-call").addEventListener("click", (e) => {
      closeModal("fullProfileModal");
      openDirectMessage(Number(e.currentTarget.dataset.uid), true);
    });
    $("full-prof-btn-friend").addEventListener("click", async (e) => {
      const uid = Number(e.currentTarget.dataset.uid);
      const label = e.currentTarget.textContent;
      if (label === "Accept") await acceptFriend(uid);
      else if (label === "Add Friend") await sendFriendRequest({ user_id: uid });
      closeModal("fullProfileModal");
    });
    $("full-prof-btn-edit").addEventListener("click", () => {
      closeModal("fullProfileModal");
      openSettings("profile");
    });
    let fullNoteTimer = null;
    $("full-prof-note-input").addEventListener("input", (e) => {
      clearTimeout(fullNoteTimer);
      fullNoteTimer = setTimeout(() => {
        saveUserNote(e.target.dataset.uid, e.target.value, $("full-prof-note-saved"));
      }, 650);
    });
    $("full-prof-note-input").addEventListener("blur", (e) => {
      clearTimeout(fullNoteTimer);
      saveUserNote(e.target.dataset.uid, e.target.value, $("full-prof-note-saved"));
    });
    $("full-prof-mutual-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-mutual-srv]");
      if (!btn) return;
      closeModal("fullProfileModal");
      selectServer(Number(btn.dataset.mutualSrv));
    });

    // Circular Avatar Cropper Modal Controls (Mouse + Touch Pan & Zoom)
    const cropCanvas = $("avatar-crop-canvas");
    const startCropDrag = (x, y) => { cropState.dragging = true; cropState.lastX = x; cropState.lastY = y; };
    const moveCropDrag = (x, y) => {
      if (!cropState.dragging) return;
      cropState.offsetX += x - cropState.lastX;
      cropState.offsetY += y - cropState.lastY;
      cropState.lastX = x;
      cropState.lastY = y;
      renderCropCanvas();
    };
    const endCropDrag = () => { cropState.dragging = false; };
    cropCanvas.addEventListener("mousedown", (e) => startCropDrag(e.clientX, e.clientY));
    window.addEventListener("mousemove", (e) => moveCropDrag(e.clientX, e.clientY));
    window.addEventListener("mouseup", endCropDrag);
    cropCanvas.addEventListener("touchstart", (e) => {
      if (e.touches[0]) { e.preventDefault(); startCropDrag(e.touches[0].clientX, e.touches[0].clientY); }
    }, { passive: false });
    cropCanvas.addEventListener("touchmove", (e) => {
      if (e.touches[0]) { e.preventDefault(); moveCropDrag(e.touches[0].clientX, e.touches[0].clientY); }
    }, { passive: false });
    cropCanvas.addEventListener("touchend", endCropDrag);

    $("crop-zoom-slider").addEventListener("input", (e) => {
      cropState.zoom = Number(e.target.value) || 1;
      renderCropCanvas();
    });
    $("crop-reset-btn").addEventListener("click", () => {
      cropState.zoom = 1;
      cropState.offsetX = 0;
      cropState.offsetY = 0;
      $("crop-zoom-slider").value = "1";
      renderCropCanvas();
    });
    $("crop-apply-btn").addEventListener("click", async () => {
      const cb = cropState.onComplete;
      if (!cb) { closeModal("avatarCropModal"); return; }
      const btn = $("crop-apply-btn");
      btn.disabled = true;
      btn.textContent = "Saving...";
      try {
        if (cropState.isGif) {
          await cb(cropState.file, cropState.file.name || "avatar.gif");
        } else {
          const blob = await exportCroppedAvatarBlob();
          await cb(blob, "avatar.png");
        }
        closeModal("avatarCropModal");
      } catch (err) {
        showToast(err.message || "Failed to save image", "danger");
      } finally {
        btn.disabled = false;
        btn.textContent = "Apply & Save";
      }
    });

    // Friends Tabs & Actions
    document.querySelectorAll(".friends-tab").forEach((b) => {
      b.addEventListener("click", () => {
        const changed = state.activeFriendsTab !== b.dataset.ftab;
        state.activeFriendsTab = b.dataset.ftab;
        renderFriendsView();
        if (changed) triggerPanelTransition($("friends-body"), "m3-shared-axis-in");
      });
    });
    $("friends-body").addEventListener("click", async (e) => {
      const openDm = e.target.closest("[data-open-dm]");
      if (openDm) { openDirectMessage(Number(openDm.dataset.openDm), false); return; }
      const callDm = e.target.closest("[data-call-dm]");
      if (callDm) { openDirectMessage(Number(callDm.dataset.callDm), true); return; }
      const acc = e.target.closest("[data-friend-accept]");
      if (acc) { await acceptFriend(Number(acc.dataset.friendAccept)); return; }
      const add = e.target.closest("[data-friend-add]");
      if (add) { await sendFriendRequest({ user_id: Number(add.dataset.friendAdd) }); return; }
      const rem = e.target.closest("[data-friend-remove]");
      if (rem) { await removeFriend(Number(rem.dataset.friendRemove)); }
    });

    // Discover LAN Servers Actions
    $("discover-grid").addEventListener("click", (e) => {
      const openBtn = e.target.closest("[data-discover-open]");
      if (openBtn) { selectServer(Number(openBtn.dataset.discoverOpen)); return; }
      const joinBtn = e.target.closest("[data-discover-join]");
      if (joinBtn) { joinServerAction({ server_id: Number(joinBtn.dataset.discoverJoin) }); }
    });
    $("btn-discover-join-code").addEventListener("click", () => {
      const code = $("discover-invite-input").value.trim().toUpperCase();
      if (!code) return;
      joinServerAction({ invite_code: code });
      $("discover-invite-input").value = "";
    });

    // Create / Join Server Modal
    $("stab-create").addEventListener("click", () => {
      $("stab-create").classList.add("active");
      $("stab-join").classList.remove("active");
      $("form-create-server").classList.remove("hidden");
      $("form-join-server").classList.add("hidden");
      triggerPanelTransition($("form-create-server"), "m3-shared-axis-in");
    });
    $("stab-join").addEventListener("click", () => {
      $("stab-join").classList.add("active");
      $("stab-create").classList.remove("active");
      $("form-join-server").classList.remove("hidden");
      $("form-create-server").classList.add("hidden");
      triggerPanelTransition($("form-join-server"), "m3-shared-axis-in");
    });
    $("form-create-server").addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = $("new-server-name").value.trim();
      const description = $("new-server-desc").value.trim();
      const require_approval = $("new-server-require-approval").checked;
      const require_call_permission = $("new-server-require-call-perm").checked;
      if (!name) return;

      if (state.demoMode) {
        const srvId = ++demoNextId;
        const chId = ++demoNextId;
        const code = Math.random().toString(36).slice(2, 8).toUpperCase();
        const srv = {
          id: srvId, name, icon: initials(name), description,
          banner_color: state.selectedServerColor, owner_id: state.user.id,
          invite_code: code, require_approval: require_approval ? 1 : 0,
          require_call_permission: require_call_permission ? 1 : 0,
          my_role: "admin", my_can_call: 1, pending_requests_count: 0, pending_call_requests_count: 0,
        };
        state.servers.push(srv);
        state.channels.push(
          { id: chId, server_id: srvId, name: "general", type: "text", category: "TEXT CHANNELS", topic: description || `Welcome to ${name}` },
          { id: ++demoNextId, server_id: srvId, name: "Voice & Video", type: "voice", category: "VOICE CHANNELS", topic: "Direct P2P WebRTC room" }
        );
        demoStore.membersByServer[srvId] = [{ ...state.user, role: "admin", can_call: 1, is_owner: true }];
        demoStore.requestsByServer[srvId] = [];
        demoStore.callRequestsByServer[srvId] = [];
        demoStore.messagesByChannel[chId] = [];
        demoStore.discover.unshift({
          ...srv, owner_display_name: displayNameOf(state.user), owner_username: state.user.username,
          member_count: 1, joined: 1, pending_request: 0,
        });
        $("new-server-name").value = "";
        $("new-server-desc").value = "";
        closeModal("serverModal");
        renderGuildRail();
        await selectServer(srvId);
        showToast(`Created ${name}`, "success");
        return;
      }

      try {
        const data = await api("/api/servers", {
          method: "POST",
          body: { name, description, banner_color: state.selectedServerColor, require_approval, require_call_permission },
        });
        state.servers.push(data.server);
        (data.channels || []).forEach((c) => state.channels.push(c));
        $("new-server-name").value = "";
        $("new-server-desc").value = "";
        closeModal("serverModal");
        renderGuildRail();
        await selectServer(data.server.id);
        showToast(`Created ${data.server.name}`, "success");
      } catch (err) {
        showToast(err.message, "danger");
      }
    });

    $("form-join-server").addEventListener("submit", (e) => {
      e.preventDefault();
      const code = $("join-invite-code").value.trim().toUpperCase();
      if (code) joinServerAction({ invite_code: code });
      $("join-invite-code").value = "";
    });

    // Server Settings & Access Control Modal Events
    document.querySelectorAll("[data-srvtab]").forEach((btn) => {
      btn.addEventListener("click", () => setServerSettingsTab(btn.dataset.srvtab));
    });

    $("form-server-settings").addEventListener("submit", async (e) => {
      e.preventDefault();
      const srv = getServerById(state.activeServerId);
      if (!srv) return;
      const name = $("edit-server-name").value.trim();
      const description = $("edit-server-desc").value.trim();
      const require_approval = $("edit-server-require-approval").checked;
      const require_call_permission = $("edit-server-require-call-perm").checked;

      if (state.demoMode) {
        srv.name = name || srv.name;
        srv.description = description;
        srv.require_approval = require_approval ? 1 : 0;
        srv.require_call_permission = require_call_permission ? 1 : 0;
        const disc = demoStore.discover.find((d) => Number(d.id) === Number(srv.id));
        if (disc) {
          disc.name = srv.name;
          disc.description = srv.description;
          disc.require_approval = srv.require_approval;
        }
        renderGuildRail();
        renderSidebar();
        showToast("Server settings saved", "success");
        return;
      }

      try {
        await api(`/api/servers/${srv.id}/settings`, {
          method: "PUT",
          body: { name, description, require_approval, require_call_permission },
        });
        srv.name = name || srv.name;
        srv.description = description;
        srv.require_approval = require_approval ? 1 : 0;
        srv.require_call_permission = require_call_permission ? 1 : 0;
        renderGuildRail();
        renderSidebar();
        showToast("Server settings saved", "success");
      } catch (err) {
        showToast(err.message, "danger");
      }
    });

    $("serverSettingsModal").addEventListener("click", async (e) => {
      const srvId = state.activeServerId;
      if (!srvId) return;

      const addBtn = e.target.closest("[data-admin-add-user]");
      if (addBtn) {
        const uid = Number(addBtn.dataset.adminAddUser);
        if (state.demoMode) {
          const u = state.allUsers.find((x) => Number(x.id) === uid);
          if (u) {
            demoStore.membersByServer[srvId].push({ ...u, role: "member", can_call: 0, is_owner: false });
            demoStore.requestsByServer[srvId] = (demoStore.requestsByServer[srvId] || []).filter((r) => Number(r.user_id) !== uid);
            const disc = demoStore.discover.find((d) => Number(d.id) === Number(srvId));
            if (disc) disc.member_count = demoStore.membersByServer[srvId].length;
            showToast(`Added ${displayNameOf(u)} to server`, "success");
            await loadServerAdminData(srvId);
          }
          return;
        }
        try {
          await api(`/api/servers/${srvId}/members/add`, { method: "POST", body: { user_id: uid } });
          showToast("User added to server", "success");
          await loadServerAdminData(srvId);
        } catch (err) { showToast(err.message, "danger"); }
        return;
      }

      const appBtn = e.target.closest("[data-req-approve]");
      if (appBtn) {
        const uid = Number(appBtn.dataset.reqApprove);
        if (state.demoMode) {
          const u = state.allUsers.find((x) => Number(x.id) === uid);
          if (u) demoStore.membersByServer[srvId].push({ ...u, role: "member", can_call: 0, is_owner: false });
          demoStore.requestsByServer[srvId] = (demoStore.requestsByServer[srvId] || []).filter((r) => Number(r.user_id) !== uid);
          showToast("Join request approved", "success");
          await loadServerAdminData(srvId);
          return;
        }
        try {
          await api(`/api/servers/${srvId}/requests/approve`, { method: "POST", body: { user_id: uid } });
          showToast("Join request approved", "success");
          await loadServerAdminData(srvId);
        } catch (err) { showToast(err.message, "danger"); }
        return;
      }

      const decBtn = e.target.closest("[data-req-decline]");
      if (decBtn) {
        const uid = Number(decBtn.dataset.reqDecline);
        if (state.demoMode) {
          demoStore.requestsByServer[srvId] = (demoStore.requestsByServer[srvId] || []).filter((r) => Number(r.user_id) !== uid);
          showToast("Join request declined", "info");
          await loadServerAdminData(srvId);
          return;
        }
        try {
          await api(`/api/servers/${srvId}/requests/decline`, { method: "POST", body: { user_id: uid } });
          showToast("Join request declined", "info");
          await loadServerAdminData(srvId);
        } catch (err) { showToast(err.message, "danger"); }
        return;
      }

      const callAppBtn = e.target.closest("[data-call-req-approve]");
      if (callAppBtn) {
        const uid = Number(callAppBtn.dataset.callReqApprove);
        if (state.demoMode) {
          const m = (demoStore.membersByServer[srvId] || []).find((x) => Number(x.id) === uid);
          if (m) m.can_call = 1;
          demoStore.callRequestsByServer[srvId] = (demoStore.callRequestsByServer[srvId] || []).filter((r) => Number(r.user_id) !== uid);
          showToast("Voice & video call permission granted", "success");
          await loadServerAdminData(srvId);
          return;
        }
        try {
          await api("/api/rtc/permission/respond", { method: "POST", body: { server_id: srvId, user_id: uid, approve: true } });
          showToast("Voice & video call permission granted", "success");
          await loadServerAdminData(srvId);
        } catch (err) { showToast(err.message, "danger"); }
        return;
      }

      const callDenyBtn = e.target.closest("[data-call-req-deny]");
      if (callDenyBtn) {
        const uid = Number(callDenyBtn.dataset.callReqDeny);
        if (state.demoMode) {
          demoStore.callRequestsByServer[srvId] = (demoStore.callRequestsByServer[srvId] || []).filter((r) => Number(r.user_id) !== uid);
          showToast("Call permission request declined", "info");
          await loadServerAdminData(srvId);
          return;
        }
        try {
          await api("/api/rtc/permission/respond", { method: "POST", body: { server_id: srvId, user_id: uid, approve: false } });
          showToast("Call permission request declined", "info");
          await loadServerAdminData(srvId);
        } catch (err) { showToast(err.message, "danger"); }
        return;
      }

      const toggleCallBtn = e.target.closest("[data-toggle-call-perm]");
      if (toggleCallBtn) {
        const uid = Number(toggleCallBtn.dataset.toggleCallPerm);
        const allow = toggleCallBtn.dataset.nextCall === "1";
        if (state.demoMode) {
          const m = (demoStore.membersByServer[srvId] || []).find((x) => Number(x.id) === uid);
          if (m) m.can_call = allow ? 1 : 0;
          demoStore.callRequestsByServer[srvId] = (demoStore.callRequestsByServer[srvId] || []).filter((r) => Number(r.user_id) !== uid);
          showToast(allow ? "Call permission allowed" : "Call permission revoked", "success");
          await loadServerAdminData(srvId);
          return;
        }
        try {
          await api(`/api/servers/${srvId}/call-permission`, { method: "POST", body: { user_id: uid, can_call: allow } });
          showToast(allow ? "Call permission allowed" : "Call permission revoked", "success");
          await loadServerAdminData(srvId);
        } catch (err) { showToast(err.message, "danger"); }
        return;
      }

      const roleBtn = e.target.closest("[data-set-role]");
      if (roleBtn) {
        const uid = Number(roleBtn.dataset.setRole);
        const role = roleBtn.dataset.nextRole;
        if (state.demoMode) {
          const m = (demoStore.membersByServer[srvId] || []).find((x) => Number(x.id) === uid);
          if (m) {
            m.role = role;
            if (role === "mod") m.can_call = 1;
          }
          showToast(`Updated role to ${role.toUpperCase()}`, "success");
          await loadServerAdminData(srvId);
          return;
        }
        try {
          await api(`/api/servers/${srvId}/role`, { method: "POST", body: { user_id: uid, role } });
          showToast(`Updated role to ${role.toUpperCase()}`, "success");
          await loadServerAdminData(srvId);
        } catch (err) { showToast(err.message, "danger"); }
        return;
      }

      const kickBtn = e.target.closest("[data-kick-user]");
      if (kickBtn) {
        const uid = Number(kickBtn.dataset.kickUser);
        if (state.demoMode) {
          demoStore.membersByServer[srvId] = (demoStore.membersByServer[srvId] || []).filter((x) => Number(x.id) !== uid);
          showToast("Removed member from server", "info");
          await loadServerAdminData(srvId);
          return;
        }
        try {
          await api(`/api/servers/${srvId}/kick`, { method: "POST", body: { user_id: uid } });
          showToast("Removed member from server", "info");
          await loadServerAdminData(srvId);
        } catch (err) { showToast(err.message, "danger"); }
        return;
      }

      const delEmojiBtn = e.target.closest("[data-del-srv-emoji]");
      if (delEmojiBtn) {
        const eid = Number(delEmojiBtn.dataset.delSrvEmoji);
        const removed = state.customEmojis.find((x) => Number(x.id) === eid);
        let undoToken = "";
        let undoSecs = 10;
        if (state.demoMode) {
          state.customEmojis = state.customEmojis.filter((x) => Number(x.id) !== eid);
        } else {
          try {
            const res = await api(`/api/servers/${srvId}/emojis/${eid}`, { method: "DELETE" });
            undoToken = res.undo_token || "";
            undoSecs = Number(res.undo_seconds) || 10;
            state.customEmojis = state.customEmojis.filter((x) => Number(x.id) !== eid);
          } catch (err) { showToast(err.message, "danger"); return; }
        }
        renderServerMediaTab(getServerById(srvId));
        renderEmojiGrid($("emoji-search-input")?.value || "");
        const emojiName = removed?.name ? `:${removed.name}:` : "Custom emoji";
        showToast("", "warning", {
          title: "Deleting Emoji File",
          countdownSeconds: undoSecs,
          actionLabel: "Undo",
          formatMessage: (secs) => `${emojiName} will be permanently deleted from this device in ${secs}s.`,
          onAction: async () => {
            if (state.demoMode) {
              if (removed && !state.customEmojis.some((x) => Number(x.id) === eid)) state.customEmojis.push(removed);
            } else {
              try {
                const res = await api("/api/files/undo-delete", { method: "POST", body: { undo_token: undoToken } });
                if (res.emoji && !state.customEmojis.some((x) => Number(x.id) === Number(res.emoji.id))) {
                  state.customEmojis.push(res.emoji);
                }
              } catch (err) { showToast(err.message || "Undo window expired", "danger"); return; }
            }
            renderServerMediaTab(getServerById(srvId));
            renderEmojiGrid($("emoji-search-input")?.value || "");
            showToast(`${emojiName} restored.`, "success", { title: "File Restored" });
          },
        });
        return;
      }

      const delStickerBtn = e.target.closest("[data-del-srv-sticker]");
      if (delStickerBtn) {
        const sid = Number(delStickerBtn.dataset.delSrvSticker);
        const removed = state.customStickers.find((x) => Number(x.id) === sid);
        let undoToken = "";
        let undoSecs = 10;
        if (state.demoMode) {
          state.customStickers = state.customStickers.filter((x) => Number(x.id) !== sid);
        } else {
          try {
            const res = await api(`/api/servers/${srvId}/stickers/${sid}`, { method: "DELETE" });
            undoToken = res.undo_token || "";
            undoSecs = Number(res.undo_seconds) || 10;
            state.customStickers = state.customStickers.filter((x) => Number(x.id) !== sid);
          } catch (err) { showToast(err.message, "danger"); return; }
        }
        renderServerMediaTab(getServerById(srvId));
        renderStickerPicker();
        const stickerName = removed?.name || "Sticker";
        showToast("", "warning", {
          title: "Deleting Sticker File",
          countdownSeconds: undoSecs,
          actionLabel: "Undo",
          formatMessage: (secs) => `"${stickerName}" will be permanently deleted from this device in ${secs}s.`,
          onAction: async () => {
            if (state.demoMode) {
              if (removed && !state.customStickers.some((x) => Number(x.id) === sid)) state.customStickers.unshift(removed);
            } else {
              try {
                const res = await api("/api/files/undo-delete", { method: "POST", body: { undo_token: undoToken } });
                if (res.sticker && !state.customStickers.some((x) => Number(x.id) === Number(res.sticker.id))) {
                  state.customStickers.unshift(res.sticker);
                }
              } catch (err) { showToast(err.message || "Undo window expired", "danger"); return; }
            }
            renderServerMediaTab(getServerById(srvId));
            renderStickerPicker();
            showToast(`"${stickerName}" restored.`, "success", { title: "File Restored" });
          },
        });
        return;
      }

      const testSoundBtn = e.target.closest("[data-test-srv-sound]");
      if (testSoundBtn) {
        const cid = Number(testSoundBtn.dataset.testSrvSound);
        const clip = state.soundboardClips.find((x) => Number(x.id) === cid);
        if (clip) playSoundboardClipLocal(clip);
        return;
      }

      const delSoundBtn = e.target.closest("[data-del-srv-sound]");
      if (delSoundBtn) {
        const cid = Number(delSoundBtn.dataset.delSrvSound);
        const removed = state.soundboardClips.find((x) => Number(x.id) === cid);
        let undoToken = "";
        let undoSecs = 10;
        if (state.demoMode) {
          state.soundboardClips = state.soundboardClips.filter((x) => Number(x.id) !== cid);
        } else {
          try {
            const res = await api(`/api/servers/${srvId}/soundboard/${cid}`, { method: "DELETE" });
            undoToken = res.undo_token || "";
            undoSecs = Number(res.undo_seconds) || 10;
            state.soundboardClips = state.soundboardClips.filter((x) => Number(x.id) !== cid);
          } catch (err) { showToast(err.message, "danger"); return; }
        }
        renderServerMediaTab(getServerById(srvId));
        renderSoundboardPicker();
        const clipName = removed?.name || "Soundboard clip";
        showToast("", "warning", {
          title: "Deleting Audio File",
          countdownSeconds: undoSecs,
          actionLabel: "Undo",
          formatMessage: (secs) => `"${clipName}" will be permanently deleted from this device in ${secs}s.`,
          onAction: async () => {
            if (state.demoMode) {
              if (removed && !state.soundboardClips.some((x) => Number(x.id) === cid)) state.soundboardClips.unshift(removed);
            } else {
              try {
                const res = await api("/api/files/undo-delete", { method: "POST", body: { undo_token: undoToken } });
                if (res.clip && !state.soundboardClips.some((x) => Number(x.id) === Number(res.clip.id))) {
                  state.soundboardClips.unshift(res.clip);
                }
              } catch (err) { showToast(err.message || "Undo window expired", "danger"); return; }
            }
            renderServerMediaTab(getServerById(srvId));
            renderSoundboardPicker();
            showToast(`"${clipName}" restored.`, "success", { title: "File Restored" });
          },
        });
      }
    });

    // Server Settings -> Emojis, Stickers & Local Soundboard Upload Forms
    $("btn-pick-srv-emoji").addEventListener("click", () => $("input-srv-emoji-file").click());
    $("input-srv-emoji-file").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      state.pendingSrvEmojiFile = file || null;
      $("btn-pick-srv-emoji").textContent = file ? file.name.slice(0, 18) : "Choose Image";
      if (file && !$("input-srv-emoji-name").value.trim()) {
        $("input-srv-emoji-name").value = file.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 32);
      }
    });
    $("form-upload-server-emoji").addEventListener("submit", async (e) => {
      e.preventDefault();
      const srv = getServerById(state.activeServerId);
      const file = state.pendingSrvEmojiFile;
      const name = $("input-srv-emoji-name").value.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
      if (!srv || !file) { showToast("Choose an image file first", "danger"); return; }
      if (name.length < 2) { showToast("Shortcode must be at least 2 letters/numbers", "danger"); return; }
      try {
        if (state.demoMode) {
          const dataUrl = await readFileAsDataUrl(file);
          state.customEmojis.push({ id: ++demoNextId, server_id: srv.id, name, url: dataUrl });
        } else {
          const res = await uploadMediaBinary(`/api/servers/${srv.id}/emojis`, file, file.name, { "X-Name": encodeURIComponent(name) });
          if (res.emoji) state.customEmojis.push(res.emoji);
        }
        state.pendingSrvEmojiFile = null;
        $("input-srv-emoji-file").value = "";
        $("input-srv-emoji-name").value = "";
        $("btn-pick-srv-emoji").textContent = "Choose Image";
        renderServerMediaTab(srv);
        renderEmojiGrid($("emoji-search-input")?.value || "");
        showToast(`Added :${name}: custom emoji`, "success");
      } catch (err) {
        showToast(err.message, "danger");
      }
    });

    $("btn-pick-srv-sticker").addEventListener("click", () => $("input-srv-sticker-file").click());
    $("input-srv-sticker-file").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      state.pendingSrvStickerFile = file || null;
      $("btn-pick-srv-sticker").textContent = file ? file.name.slice(0, 18) : "Choose Image";
      if (file && !$("input-srv-sticker-name").value.trim()) {
        $("input-srv-sticker-name").value = file.name.replace(/\.[^.]+$/, "").slice(0, 36);
      }
    });
    $("form-upload-server-sticker").addEventListener("submit", async (e) => {
      e.preventDefault();
      const srv = getServerById(state.activeServerId);
      const file = state.pendingSrvStickerFile;
      const name = $("input-srv-sticker-name").value.trim();
      if (!srv || !file) { showToast("Choose a sticker image first", "danger"); return; }
      if (!name) { showToast("Enter a sticker name", "danger"); return; }
      try {
        if (state.demoMode) {
          const dataUrl = await readFileAsDataUrl(file);
          state.customStickers.push({ id: ++demoNextId, server_id: srv.id, name, description: "", url: dataUrl });
        } else {
          const res = await uploadMediaBinary(`/api/servers/${srv.id}/stickers`, file, file.name, { "X-Name": encodeURIComponent(name) });
          if (res.sticker) state.customStickers.push(res.sticker);
        }
        state.pendingSrvStickerFile = null;
        $("input-srv-sticker-file").value = "";
        $("input-srv-sticker-name").value = "";
        $("btn-pick-srv-sticker").textContent = "Choose Image";
        renderServerMediaTab(srv);
        renderStickerPicker();
        showToast(`Uploaded sticker "${name}"`, "success");
      } catch (err) {
        showToast(err.message, "danger");
      }
    });

    $("btn-pick-srv-sound").addEventListener("click", () => $("input-srv-sound-file").click());
    $("input-srv-sound-file").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      state.pendingSrvSoundFile = file || null;
      $("btn-pick-srv-sound").textContent = file ? file.name.slice(0, 18) : "Choose Audio";
      if (file && !$("input-srv-sound-name").value.trim()) {
        $("input-srv-sound-name").value = file.name.replace(/\.[^.]+$/, "").slice(0, 36);
      }
    });
    $("form-upload-server-sound").addEventListener("submit", async (e) => {
      e.preventDefault();
      const srv = getServerById(state.activeServerId);
      const file = state.pendingSrvSoundFile;
      const name = $("input-srv-sound-name").value.trim();
      const emoji = $("input-srv-sound-emoji").value.trim() || "🔊";
      if (!srv || !file) { showToast("Choose an .mp3, .wav, or .ogg audio clip first", "danger"); return; }
      if (!name) { showToast("Enter a sound name", "danger"); return; }
      try {
        if (state.demoMode) {
          const dataUrl = await readFileAsDataUrl(file);
          state.soundboardClips.push({ id: ++demoNextId, server_id: srv.id, name, emoji, url: dataUrl });
        } else {
          const res = await uploadMediaBinary(`/api/servers/${srv.id}/soundboard`, file, file.name, {
            "X-Name": encodeURIComponent(name),
            "X-Emoji": encodeURIComponent(emoji),
          });
          if (res.clip) state.soundboardClips.push(res.clip);
        }
        state.pendingSrvSoundFile = null;
        $("input-srv-sound-file").value = "";
        $("input-srv-sound-name").value = "";
        $("input-srv-sound-emoji").value = "";
        $("btn-pick-srv-sound").textContent = "Choose Audio";
        renderServerMediaTab(srv);
        renderSoundboardPicker();
        showToast(`Added "${name}" to Soundboard`, "success");
      } catch (err) {
        showToast(err.message, "danger");
      }
    });

    // Server Branding & Role Aesthetics Controls
    $("btn-upload-server-icon").addEventListener("click", () => $("input-server-icon-file").click());
    $("input-server-icon-file").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      const srv = getServerById(state.activeServerId);
      if (!file || !srv) return;
      openAvatarCropper(file, {
        title: `Server Icon · ${srv.name}`,
        onComplete: async (blob, fname) => {
          const res = await uploadMediaBinary(`/api/servers/${srv.id}/icon`, blob, fname);
          srv.icon_url = res.icon_url || res.url || "";
          if (state.demoMode) {
            const d = demoStore.discover.find((x) => Number(x.id) === Number(srv.id));
            if (d) d.icon_url = srv.icon_url;
          }
          renderServerBrandingTab(srv);
          renderGuildRail();
          showToast("Server icon updated", "success");
        },
      });
    });

    $("btn-clear-server-icon").addEventListener("click", async () => {
      const srv = getServerById(state.activeServerId);
      if (!srv) return;
      if (!state.demoMode) {
        await api(`/api/servers/${srv.id}/settings`, { method: "PUT", body: { clear_icon: true } }).catch((err) => showToast(err.message, "danger"));
      } else {
        const d = demoStore.discover.find((x) => Number(x.id) === Number(srv.id));
        if (d) d.icon_url = "";
      }
      srv.icon_url = "";
      renderServerBrandingTab(srv);
      renderGuildRail();
      showToast("Server icon removed", "info");
    });

    $("btn-upload-server-banner").addEventListener("click", () => $("input-server-banner-file").click());
    $("input-server-banner-file").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      const srv = getServerById(state.activeServerId);
      if (!file || !srv) return;
      try {
        const res = await uploadMediaBinary(`/api/servers/${srv.id}/banner`, file, file.name || "banner.png");
        srv.banner_url = res.banner_url || res.url || "";
        if (state.demoMode) {
          const d = demoStore.discover.find((x) => Number(x.id) === Number(srv.id));
          if (d) d.banner_url = srv.banner_url;
        }
        renderServerBrandingTab(srv);
        renderSidebar();
        showToast("Server banner updated", "success");
      } catch (err) {
        showToast(err.message, "danger");
      }
    });

    $("btn-clear-server-banner").addEventListener("click", async () => {
      const srv = getServerById(state.activeServerId);
      if (!srv) return;
      state.selectedServerBannerGradient = "";
      if (!state.demoMode) {
        await api(`/api/servers/${srv.id}/settings`, { method: "PUT", body: { clear_banner: true, banner_gradient: "" } }).catch((err) => showToast(err.message, "danger"));
      } else {
        const d = demoStore.discover.find((x) => Number(x.id) === Number(srv.id));
        if (d) { d.banner_url = ""; d.banner_gradient = ""; }
      }
      srv.banner_url = "";
      srv.banner_gradient = "";
      renderServerBrandingTab(srv);
      renderSidebar();
      showToast("Server banner removed", "info");
    });

    $("srv-role-styles-editor").addEventListener("input", (e) => {
      const row = e.target.closest(".role-style-row");
      if (!row) return;
      const key = row.dataset.roleKey;
      const cfg = {
        label: row.querySelector('[data-role-field="label"]').value.trim() || DEFAULT_ROLE_STYLES[key].label,
        color: row.querySelector('[data-role-field="color"]').value || "",
        icon: row.querySelector('[data-role-field="icon"]').value || "",
        name_style: row.querySelector('[data-role-field="name_style"]').value || "solid",
      };
      const prev = row.querySelector(`[data-role-preview="${key}"]`);
      if (prev) prev.innerHTML = renderStyledRoleName(cfg.label, cfg, { showIcon: true, iconSize: 14 });
    });

    $("btn-save-role-styles").addEventListener("click", async () => {
      const srv = getServerById(state.activeServerId);
      if (!srv) return;
      const roleStyles = collectRoleStylesFromEditor();
      srv.banner_gradient = state.selectedServerBannerGradient || "";
      srv.role_styles = roleStyles;
      state.serverRoleStyles[String(srv.id)] = roleStyles;

      if (state.demoMode) {
        const d = demoStore.discover.find((x) => Number(x.id) === Number(srv.id));
        if (d) d.banner_gradient = srv.banner_gradient;
        renderSidebar();
        renderMessages(false);
        renderMembersList();
        showToast("Server branding & role styles saved", "success");
        return;
      }

      try {
        await api(`/api/servers/${srv.id}/settings`, {
          method: "PUT",
          body: { banner_gradient: srv.banner_gradient },
        });
        await api(`/api/servers/${srv.id}/role-styles`, {
          method: "PUT",
          body: { role_styles: roleStyles },
        });
        renderSidebar();
        renderMessages(false);
        renderMembersList();
        showToast("Server branding & role styles saved", "success");
      } catch (err) {
        showToast(err.message, "danger");
      }
    });

    // Create Channel Modal
    $("form-create-channel").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!state.activeServerId) return;
      const type = document.querySelector('input[name="ctype"]:checked').value;
      const name = $("new-ch-name").value.trim();
      const category = $("new-ch-cat").value.trim();
      const topic = $("new-ch-topic").value.trim();
      if (!name) return;

      if (state.demoMode) {
        const ch = { id: ++demoNextId, server_id: state.activeServerId, name, type, category: category || "TEXT CHANNELS", topic };
        state.channels.push(ch);
        demoStore.messagesByChannel[ch.id] = [];
        closeModal("channelModal");
        $("new-ch-name").value = "";
        $("new-ch-topic").value = "";
        renderSidebar();
        if (type !== "voice") selectChannel(ch.id);
        return;
      }

      try {
        const data = await api("/api/channels", {
          method: "POST",
          body: { server_id: state.activeServerId, name, type, category, topic },
        });
        if (!state.channels.some((c) => Number(c.id) === Number(data.channel.id))) state.channels.push(data.channel);
        closeModal("channelModal");
        $("new-ch-name").value = "";
        $("new-ch-topic").value = "";
        renderSidebar();
        if (type !== "voice") selectChannel(data.channel.id);
      } catch (err) {
        showToast(err.message, "danger");
      }
    });

    // User Dock & Settings Modal
    $("btn-toggle-sound").addEventListener("click", () => {
      applySoundEnabled(!state.soundEnabled, true);
      syncPreferencesToServer();
      if (state.soundEnabled) playChime("unmute", true);
      showToast(state.soundEnabled ? "UI & notification sounds enabled" : "UI & notification sounds muted", "info");
    });

    $("btn-quick-theme")?.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleUniversalThemeSheet();
    });
    document.querySelectorAll(".js-open-theme-sheet").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleUniversalThemeSheet();
      });
    });
    $("btn-close-uts")?.addEventListener("click", () => closeUniversalThemeSheet());
    document.addEventListener("click", (e) => {
      const sheet = $("universal-theme-sheet");
      if (!sheet || sheet.classList.contains("hidden")) return;
      if (sheet.contains(e.target) || e.target.closest("#btn-quick-theme, .js-open-theme-sheet")) return;
      closeUniversalThemeSheet();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeUniversalThemeSheet();
    });
    $("btn-open-settings").addEventListener("click", () => openSettings("profile"));
    $("user-dock-profile").addEventListener("click", () => openSettings("profile"));
    $("prof-display-name").addEventListener("input", updateProfilePreview);
    $("prof-pronouns").addEventListener("input", updateProfilePreview);
    $("prof-status").addEventListener("change", updateProfilePreview);
    $("prof-status-emoji").addEventListener("input", updateProfilePreview);
    $("prof-custom-status").addEventListener("input", updateProfilePreview);

    $("prof-theme-primary").addEventListener("input", (e) => {
      state.selectedProfileThemePrimary = e.target.value;
      if (!state.selectedProfileThemeAccent) state.selectedProfileThemeAccent = $("prof-theme-accent").value;
      updateProfilePreview();
    });
    $("prof-theme-accent").addEventListener("input", (e) => {
      state.selectedProfileThemeAccent = e.target.value;
      if (!state.selectedProfileThemePrimary) state.selectedProfileThemePrimary = $("prof-theme-primary").value;
      updateProfilePreview();
    });
    $("btn-reset-profile-theme").addEventListener("click", () => {
      state.selectedProfileThemePrimary = "";
      state.selectedProfileThemeAccent = "";
      $("prof-theme-primary").value = "#1e1f22";
      $("prof-theme-accent").value = "#5865f2";
      updateProfilePreview();
    });

    // Profile Avatar & Banner Upload / Remove
    $("btn-upload-avatar").addEventListener("click", () => $("input-avatar-file").click());
    $("input-avatar-file").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      openAvatarCropper(file, {
        title: "Crop Your Avatar",
        onComplete: async (blob, fname) => {
          const res = await uploadMediaBinary("/api/profile/avatar", blob, fname);
          const url = res.avatar_url || res.url || "";
          syncMyUserAcrossState({ avatar_url: url });
          updateProfilePreview();
          renderAll();
          showToast("Avatar updated", "success");
        },
      });
    });

    $("btn-clear-avatar").addEventListener("click", async () => {
      if (!state.demoMode) {
        try {
          await api("/api/profile", { method: "POST", body: { clear_avatar: true } });
        } catch (err) {
          showToast(err.message, "danger");
          return;
        }
      }
      syncMyUserAcrossState({ avatar_url: "" });
      updateProfilePreview();
      renderAll();
      showToast("Avatar removed", "info");
    });

    $("btn-upload-banner").addEventListener("click", () => $("input-banner-file").click());
    $("input-banner-file").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      try {
        const res = await uploadMediaBinary("/api/profile/banner", file, file.name || "banner.png");
        const url = res.banner_url || res.url || "";
        syncMyUserAcrossState({ banner_url: url });
        updateProfilePreview();
        renderAll();
        showToast("Profile banner updated", "success");
      } catch (err) {
        showToast(err.message, "danger");
      }
    });

    $("btn-clear-banner").addEventListener("click", async () => {
      if (!state.demoMode) {
        try {
          await api("/api/profile", { method: "POST", body: { clear_banner: true } });
        } catch (err) {
          showToast(err.message, "danger");
          return;
        }
      }
      syncMyUserAcrossState({ banner_url: "" });
      updateProfilePreview();
      renderAll();
      showToast("Banner image removed", "info");
    });

    document.querySelectorAll("[data-stab]").forEach((btn) => {
      btn.addEventListener("click", () => setSettingsTab(btn.dataset.stab));
    });

    $("form-profile-settings").addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        display_name: $("prof-display-name").value.trim(),
        pronouns: $("prof-pronouns").value.trim(),
        status: $("prof-status").value,
        custom_status_emoji: $("prof-status-emoji").value.trim(),
        custom_status: $("prof-custom-status").value.trim(),
        bio: $("prof-bio").value.trim(),
        avatar_color: state.selectedAvatarColor,
        banner_color: state.selectedBannerColor,
        banner_gradient: state.selectedBannerGradient,
        avatar_decoration: state.selectedDecoration,
        profile_theme_primary: state.selectedProfileThemePrimary,
        profile_theme_accent: state.selectedProfileThemeAccent,
        profile_effect: state.selectedProfileEffect,
        badges: state.selectedBadges,
      };
      if (state.demoMode) {
        syncMyUserAcrossState(payload);
        renderAll();
        showToast("Profile cosmetics saved", "success");
        return;
      }
      try {
        const res = await api("/api/profile", { method: "POST", body: payload });
        syncMyUserAcrossState(res?.user || payload);
        renderAll();
        showToast("Profile cosmetics saved", "success");
      } catch (err) {
        showToast(err.message, "danger");
      }
    });

    // Per-Server Profiles Tab Controls
    $("srv-prof-select").addEventListener("change", loadSelectedServerProfileEditor);
    $("srv-prof-nickname").addEventListener("input", updateServerProfilePreview);

    $("btn-upload-srv-avatar").addEventListener("click", () => $("input-srv-avatar-file").click());
    $("input-srv-avatar-file").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      const sid = Number($("srv-prof-select").value);
      if (!file || !sid) return;
      openAvatarCropper(file, {
        title: "Crop Per-Server Avatar",
        onComplete: async (blob, fname) => {
          const res = await uploadMediaBinary(`/api/servers/${sid}/my-avatar`, blob, fname);
          const url = res.server_avatar_url || res.url || "";
          $("srv-prof-editor").dataset.srvAvatarUrl = url;
          const mem = getMyMembershipForServer(sid);
          if (mem) mem.server_avatar_url = url;
          if (Number(state.activeServerId) === sid) {
            const am = state.activeMembers.find((m) => Number(m.id) === Number(state.user.id));
            if (am) am.server_avatar_url = url;
          }
          updateServerProfilePreview();
          renderMessages(false);
          renderMembersList();
          showToast("Server avatar saved", "success");
        },
      });
    });

    $("btn-clear-srv-avatar").addEventListener("click", async () => {
      const sid = Number($("srv-prof-select").value);
      if (!sid) return;
      if (!state.demoMode) {
        try {
          await api(`/api/servers/${sid}/my-profile`, { method: "PUT", body: { clear_avatar: true } });
        } catch (err) {
          showToast(err.message, "danger");
          return;
        }
      }
      $("srv-prof-editor").dataset.srvAvatarUrl = "";
      const mem = getMyMembershipForServer(sid);
      if (mem) mem.server_avatar_url = "";
      if (Number(state.activeServerId) === sid) {
        const am = state.activeMembers.find((m) => Number(m.id) === Number(state.user.id));
        if (am) am.server_avatar_url = "";
      }
      updateServerProfilePreview();
      renderMessages(false);
      renderMembersList();
      showToast("Reset to global avatar for this server", "info");
    });

    $("btn-save-srv-profile").addEventListener("click", async () => {
      const sid = Number($("srv-prof-select").value);
      if (!sid) return;
      const nickname = $("srv-prof-nickname").value.trim();
      if (!state.demoMode) {
        try {
          await api(`/api/servers/${sid}/my-profile`, { method: "PUT", body: { nickname } });
        } catch (err) {
          showToast(err.message, "danger");
          return;
        }
      }
      const mem = getMyMembershipForServer(sid);
      if (mem) mem.nickname = nickname;
      if (Number(state.activeServerId) === sid) {
        const am = state.activeMembers.find((m) => Number(m.id) === Number(state.user.id));
        if (am) am.nickname = nickname;
      }
      updateServerProfilePreview();
      renderMessages(false);
      renderMembersList();
      showToast("Server profile saved", "success");
    });

    // Appearance, Universal Color Spectrum & AMOLED Black Controls
    document.querySelectorAll(".theme-card, .m3-mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.themeChoice;
        applyTheme(target);
        syncPreferencesToServer();
        showToast(
          target === "amoled" ? "True #000000 AMOLED Black enabled" : "Surface mode updated",
          "success",
          { title: target === "amoled" ? "AMOLED Black" : "Material You" }
        );
      });
    });

    const toggleAmoledMode = (enableAmoled) => {
      const nextTheme = enableAmoled ? "amoled" : (lastNonAmoledTheme === "light" ? "light" : "dark");
      applyTheme(nextTheme);
      syncPreferencesToServer();
      showToast(
        enableAmoled ? "True #000000 AMOLED Black active across NetPyS" : `Switched back to ${nextTheme === "light" ? "Material Light" : "Material Dark"}`,
        "success",
        { title: enableAmoled ? "AMOLED Black" : "Surface Mode" }
      );
    };

    $("appearance-amoled-toggle")?.addEventListener("change", (e) => {
      toggleAmoledMode(Boolean(e.target.checked));
    });

    $("uts-tile-amoled")?.addEventListener("click", () => {
      toggleAmoledMode(state.preferences.theme !== "amoled");
    });

    $("uts-tile-light")?.addEventListener("click", () => {
      const nextMode = state.preferences.theme === "light" ? "dark" : "light";
      applyTheme(nextMode);
      syncPreferencesToServer();
      showToast(
        nextMode === "light" ? "Switched to Material Light" : "Switched to Material Dark",
        "info",
        { title: "Surface Mode" }
      );
    });

    document.querySelectorAll(".m3-style-btn, .uts-style-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        const style = btn.dataset.colorStyle || "tonal";
        const nextMode = GRADIENT_THEME_SEEDS[state.preferences.theme] ? "dark" : state.preferences.theme;
        state.preferences.color_style = style;
        if (nextMode !== state.preferences.theme) {
          applyTheme(nextMode);
        } else {
          applyMaterialYouPalette(state.preferences.seed_color, state.preferences.theme, state.preferences.tint_level, true, style);
        }
        syncPreferencesToServer();
        showToast(`Color style changed to ${style.charAt(0).toUpperCase() + style.slice(1)}`, "info", { title: "Universal Colors" });
      });
    });

    document.querySelectorAll(".m3-tint-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const level = btn.dataset.tintLevel || "balanced";
        const nextMode = GRADIENT_THEME_SEEDS[state.preferences.theme] ? "dark" : state.preferences.theme;
        if (nextMode !== state.preferences.theme) {
          state.preferences.tint_level = level;
          applyTheme(nextMode);
        } else {
          applyMaterialYouPalette(state.preferences.seed_color, state.preferences.theme, level, true, state.preferences.color_style);
        }
        syncPreferencesToServer();
        showToast(`Surface tint set to ${level}`, "info", { title: "Material You" });
      });
    });

    let seedSyncTimer = null;
    const handleLiveColorChange = (hex) => {
      const cleanHex = normalizeHexColor(hex, DEFAULT_M3_SEED);
      if (state.preferences.color_style === "monochrome") {
        state.preferences.color_style = "tonal";
      }
      const nextMode = GRADIENT_THEME_SEEDS[state.preferences.theme] ? "dark" : state.preferences.theme;
      if (nextMode !== state.preferences.theme) {
        applyTheme(nextMode, true, cleanHex);
      } else {
        applyMaterialYouPalette(cleanHex, state.preferences.theme, state.preferences.tint_level, true, state.preferences.color_style);
      }
      clearTimeout(seedSyncTimer);
      seedSyncTimer = setTimeout(() => syncPreferencesToServer(), 320);
    };

    $("m3-custom-seed-input")?.addEventListener("input", (e) => handleLiveColorChange(e.target.value));
    $("uts-color-input")?.addEventListener("input", (e) => handleLiveColorChange(e.target.value));

    const handleHueSlide = (e) => {
      const deg = Number(e.target.value) || 0;
      const liveHex = hslToHex(deg, 74, 56);
      handleLiveColorChange(liveHex);
    };
    $("m3-hue-slider")?.addEventListener("input", handleHueSlide);
    $("uts-hue-slider")?.addEventListener("input", handleHueSlide);

    $("m3-custom-hex-text")?.addEventListener("input", (e) => {
      const raw = e.target.value.trim();
      if (/^#?[0-9a-fA-F]{6}$/.test(raw)) {
        handleLiveColorChange(raw);
      }
    });

    const previewNotification = () => {
      const modeText = state.preferences.theme === "amoled" ? "AMOLED" : (state.preferences.theme === "light" ? "Light" : "Dark");
      showToast(
        `${modeText} · ${state.preferences.seed_color}. Swipe to dismiss.`,
        "info",
        { title: "New Message", app: "NetPyS", time: "now", duration: 4800 }
      );
    };

    $("btn-preview-notif")?.addEventListener("click", previewNotification);
    $("uts-btn-test-notif")?.addEventListener("click", previewNotification);

    $("uts-btn-full-settings")?.addEventListener("click", () => {
      closeUniversalThemeSheet();
      if (state.user) {
        openSettings("appearance");
      } else {
        showToast("Sign in or open Demo Mode for all settings.", "info", { title: "Theme" });
      }
    });

    $("btn-m3-reset")?.addEventListener("click", () => {
      state.preferences.tint_level = "balanced";
      state.preferences.color_style = "tonal";
      applyTheme("dark", true, DEFAULT_M3_SEED);
      syncPreferencesToServer();
      showToast("Theme reset to default.", "success", { title: "Theme" });
    });

    document.querySelectorAll("[data-density-choice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyDensity(btn.dataset.densityChoice);
        syncPreferencesToServer();
        showToast(`${btn.dataset.densityChoice === "compact" ? "Compact" : "Cozy"} mode`, "info");
      });
    });

    let fontSyncTimer = null;
    $("appearance-font-slider").addEventListener("input", (e) => {
      applyFontSize(Number(e.target.value));
      clearTimeout(fontSyncTimer);
      fontSyncTimer = setTimeout(() => syncPreferencesToServer(), 400);
    });

    $("appearance-animate-gifs").addEventListener("change", (e) => {
      applyAnimateGifs(e.target.checked);
      syncPreferencesToServer();
      showToast(e.target.checked ? "GIFs set to auto-play" : "GIFs play on hover", "info");
    });

    $("appearance-ui-sounds").addEventListener("change", (e) => {
      applySoundEnabled(e.target.checked, true);
      syncPreferencesToServer();
      if (e.target.checked) playChime("unmute", true);
      showToast(e.target.checked ? "Sounds enabled" : "Sounds muted", "info");
    });

    document.querySelectorAll("[data-test-sound]").forEach((btn) => {
      btn.addEventListener("click", () => {
        playChime(btn.dataset.testSound, true);
      });
    });

    $("btn-settings-toggle-demo").addEventListener("click", () => {
      closeModal("settingsModal");
      if (state.demoMode) showAuthScreen(false);
    });
    $("btn-settings-reset-demo").addEventListener("click", () => {
      closeModal("settingsModal");
      if (state.demoMode) enterDemoMode();
    });

    $("btn-logout").addEventListener("click", async () => {
      closeModal("settingsModal");
      stopPresenceHeartbeat();
      await leaveRtcCall(true);
      if (state.sse) { state.sse.close(); state.sse = null; }
      if (!state.demoMode) {
        await api("/api/logout", { method: "POST" }).catch(() => {});
      }
      state.demoMode = false;
      state.user = null;
      showAuthScreen(false);
    });

    // Unified Expression Picker (Emojis, Custom Emojis, LAN GIF Vault, Stickers, Soundboard)
    document.querySelectorAll("[data-expr-tab]").forEach((btn) => {
      btn.addEventListener("click", () => setExpressionTab(btn.dataset.exprTab));
    });

    $("emoji-search-input").addEventListener("input", (e) => renderEmojiGrid(e.target.value));
    $("emoji-grid").addEventListener("click", async (e) => {
      const cell = e.target.closest("[data-pick-emoji]");
      if (!cell) return;
      const emoji = cell.dataset.pickEmoji;
      closeFloatingSurface("emoji-picker");
      if (state.emojiTarget?.type === "composer") {
        composer.value += emoji;
        composer.focus();
        autoGrowComposer();
      } else if (state.emojiTarget?.type === "reaction") {
        await toggleReaction(state.emojiTarget.msgId, emoji);
      }
    });

    $("custom-emoji-grid").addEventListener("click", (e) => {
      const cell = e.target.closest("[data-pick-custom-emoji]");
      if (!cell) return;
      const code = cell.dataset.pickCustomEmoji;
      closeFloatingSurface("emoji-picker");
      composer.value += `:${code}: `;
      composer.focus();
      autoGrowComposer();
    });

    // Offline LAN GIF Vault Controls
    $("gif-search-input").addEventListener("input", () => renderGifVaultGrid());
    document.querySelectorAll("[data-gif-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.gifFilter = btn.dataset.gifFilter;
        renderGifVaultGrid();
      });
    });

    $("btn-toggle-gif-upload").addEventListener("click", () => {
      $("form-upload-gif").classList.toggle("hidden");
    });
    $("btn-cancel-gif-upload").addEventListener("click", () => {
      $("form-upload-gif").classList.add("hidden");
      state.pendingGifFile = null;
      $("input-gif-file").value = "";
      $("gif-upload-filename").textContent = "No file selected";
    });
    $("btn-pick-gif-file").addEventListener("click", () => $("input-gif-file").click());
    $("input-gif-file").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      state.pendingGifFile = file || null;
      $("gif-upload-filename").textContent = file ? file.name : "No file selected";
      if (file && !$("gif-upload-title").value.trim()) {
        $("gif-upload-title").value = file.name.replace(/\.[^.]+$/, "").slice(0, 64);
      }
    });

    $("form-upload-gif").addEventListener("submit", async (e) => {
      e.preventDefault();
      const file = state.pendingGifFile;
      const title = $("gif-upload-title").value.trim();
      const tags = $("gif-upload-tags").value.trim();
      if (!file) { showToast("Choose a .gif or .webp file first", "danger"); return; }
      if (!title) { showToast("Enter a title for this GIF", "danger"); return; }
      const btn = $("btn-submit-gif-upload");
      btn.disabled = true;
      btn.textContent = "Uploading...";
      try {
        if (state.demoMode) {
          const dataUrl = await readFileAsDataUrl(file);
          state.gifVault.unshift({
            id: ++demoNextId,
            title,
            tags,
            url: dataUrl,
            uploader_id: state.user?.id || 1,
            uploader_name: displayNameOf(state.user),
            favorited: false,
          });
        } else {
          const res = await uploadMediaBinary("/api/gifs/upload", file, file.name, {
            "X-Title": encodeURIComponent(title),
            "X-Tags": encodeURIComponent(tags),
          });
          if (res.gif) state.gifVault.unshift(res.gif);
        }
        state.pendingGifFile = null;
        $("input-gif-file").value = "";
        $("gif-upload-filename").textContent = "No file selected";
        $("gif-upload-title").value = "";
        $("gif-upload-tags").value = "";
        $("form-upload-gif").classList.add("hidden");
        state.gifFilter = "all";
        renderGifVaultGrid();
        showToast(`Added "${title}" to LAN GIF Vault`, "success");
      } catch (err) {
        showToast(err.message, "danger");
      } finally {
        btn.disabled = false;
        btn.textContent = "Add to LAN Vault";
      }
    });

    $("gif-vault-grid").addEventListener("click", async (e) => {
      const delBtn = e.target.closest("[data-delete-gif]");
      if (delBtn) {
        e.stopPropagation();
        const gid = Number(delBtn.dataset.deleteGif);
        const removedIdx = state.gifVault.findIndex((x) => Number(x.id) === gid);
        const removed = removedIdx >= 0 ? state.gifVault[removedIdx] : null;
        if (!removed) return;
        let undoToken = "";
        let undoSecs = 10;
        if (state.demoMode) {
          state.gifVault = state.gifVault.filter((x) => Number(x.id) !== gid);
        } else {
          try {
            const res = await api(`/api/gifs/${gid}`, { method: "DELETE" });
            undoToken = res.undo_token || "";
            undoSecs = Number(res.undo_seconds) || 10;
            state.gifVault = state.gifVault.filter((x) => Number(x.id) !== gid);
          } catch (err) {
            showToast(err.message || "Could not delete GIF", "danger");
            return;
          }
        }
        renderGifVaultGrid();
        const gTitle = removed.title || "GIF";
        showToast("", "warning", {
          title: "Deleting GIF File",
          countdownSeconds: undoSecs,
          actionLabel: "Undo",
          formatMessage: (secs) => `"${gTitle}" will be permanently deleted from this device in ${secs}s.`,
          onAction: async () => {
            if (state.demoMode) {
              if (!state.gifVault.some((x) => Number(x.id) === gid)) {
                state.gifVault.splice(Math.min(removedIdx, state.gifVault.length), 0, removed);
              }
            } else {
              try {
                const res = await api("/api/files/undo-delete", { method: "POST", body: { undo_token: undoToken } });
                if (res.gif && !state.gifVault.some((x) => Number(x.id) === Number(res.gif.id))) {
                  state.gifVault.unshift(res.gif);
                }
              } catch (err) {
                showToast(err.message || "Undo window expired", "danger");
                return;
              }
            }
            renderGifVaultGrid();
            showToast(`"${gTitle}" restored.`, "success", { title: "File Restored" });
          },
        });
        return;
      }
      const starBtn = e.target.closest("[data-toggle-gif-fav]");
      if (starBtn) {
        e.stopPropagation();
        await toggleGifFavoriteById(Number(starBtn.dataset.toggleGifFav));
        return;
      }
      const card = e.target.closest("[data-send-gif-url]");
      if (card) {
        await sendGifMessage(card.dataset.sendGifUrl);
      }
    });

    // Stickers Picker Controls
    $("sticker-search-input").addEventListener("input", () => renderStickerPicker());
    $("sticker-picker-grid").addEventListener("click", async (e) => {
      const cell = e.target.closest("[data-send-sticker-id]");
      if (!cell) return;
      const st = state.customStickers.find((x) => Number(x.id) === Number(cell.dataset.sendStickerId));
      if (st) await sendStickerMessage(st);
    });

    // Local Soundboard Picker Controls
    $("soundboard-picker-grid").addEventListener("click", async (e) => {
      const pad = e.target.closest("[data-play-sound-id]");
      if (!pad) return;
      const clip = state.soundboardClips.find((x) => Number(x.id) === Number(pad.dataset.playSoundId));
      if (clip) await triggerSoundboardClip(clip);
    });

    // Upgraded Lightbox Zoom & Favorite GIF Controls
    $("lightbox-zoom-in").addEventListener("click", () => setLightboxZoom(state.lightbox.zoom + 0.25));
    $("lightbox-zoom-out").addEventListener("click", () => setLightboxZoom(state.lightbox.zoom - 0.25));
    $("lightbox-zoom-reset").addEventListener("click", () => setLightboxZoom(1));
    $("lightbox-img").addEventListener("click", () => {
      setLightboxZoom(state.lightbox.zoom > 1 ? 1 : 2);
    });
    $("lightbox-fav-gif").addEventListener("click", async () => {
      if (state.lightbox.src) await toggleGifFavoriteByUrl(state.lightbox.src);
    });

    // Channel Deletion Confirmation
    const confirmDelChBtn = $("btn-confirm-delete-channel");
    if (confirmDelChBtn) {
      confirmDelChBtn.addEventListener("click", async () => {
        const cid = Number(state.pendingDeleteChannelId);
        if (!cid) {
          closeModal("deleteChannelModal");
          return;
        }
        const ch = state.channels.find((c) => Number(c.id) === cid);
        if (isLastTextChannel(ch)) {
          state.pendingDeleteChannelId = null;
          closeModal("deleteChannelModal");
          showToast("Cannot delete the last text channel in a server", "warning");
          return;
        }
        const chName = ch ? ch.name : "channel";
        const srvId = ch ? Number(ch.server_id) : Number(state.activeServerId);

        confirmDelChBtn.disabled = true;
        confirmDelChBtn.textContent = "Deleting...";
        try {
          if (state.demoMode) {
            state.channels = state.channels.filter((c) => Number(c.id) !== cid);
            if (demoStore?.messagesByChannel) delete demoStore.messagesByChannel[cid];
            if (Number(state.activeChannelId) === cid) {
              const fallback = state.channels.find((c) => Number(c.server_id) === srvId && c.type !== "voice");
              if (fallback) selectChannel(fallback.id);
              else selectHome("friends");
            }
            renderSidebar();
            showToast(`Deleted #${chName}`, "info");
          } else {
            await api(`/api/channels/${cid}`, { method: "DELETE" });
            state.channels = state.channels.filter((c) => Number(c.id) !== cid);
            if (Number(state.activeChannelId) === cid) {
              const fallback = state.channels.find((c) => Number(c.server_id) === srvId && c.type !== "voice");
              if (fallback) selectChannel(fallback.id);
              else selectHome("friends");
            }
            renderSidebar();
            showToast(`Deleted #${chName}`, "info");
          }
          state.pendingDeleteChannelId = null;
          closeModal("deleteChannelModal");
        } catch (err) {
          showToast(err.message || "Failed to delete channel", "danger");
        } finally {
          confirmDelChBtn.disabled = false;
          confirmDelChBtn.textContent = "Delete Channel";
        }
      });
    }

    // Modal Closers
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.dataset.closeModal === "deleteChannelModal") state.pendingDeleteChannelId = null;
        closeModal(btn.dataset.closeModal);
      });
    });
    document.querySelectorAll(".modal-backdrop").forEach((bd) => {
      bd.addEventListener("click", (e) => {
        if (e.target === bd) {
          if (bd.id === "callPermissionModal") closeCallPermissionModal(false);
          else {
            if (bd.id === "deleteChannelModal") state.pendingDeleteChannelId = null;
            bd.classList.add("hidden");
          }
        }
      });
    });

    // Periodic typing expiration cleanup
    setInterval(renderTypingIndicator, 1000);
  }

  function isLastTextChannel(ch) {
    if (!ch || (ch.type || "text") !== "text" || !ch.server_id) return false;
    const textChannels = state.channels.filter(
      (c) => Number(c.server_id) === Number(ch.server_id) && (c.type || "text") === "text"
    );
    return textChannels.length <= 1;
  }

  function openDeleteChannelConfirm(cid) {
    const ch = state.channels.find((c) => Number(c.id) === Number(cid));
    if (!ch) return;
    if (isLastTextChannel(ch)) {
      showToast("Cannot delete the last text channel in a server", "warning");
      return;
    }
    const srv = getServerById(ch.server_id);
    state.pendingDeleteChannelId = Number(ch.id);

    const nameEl = $("delete-channel-name");
    const srvEl = $("delete-channel-server");
    const iconEl = $("delete-channel-type-icon");
    if (nameEl) nameEl.textContent = ch.name || "channel";
    if (srvEl) srvEl.textContent = srv ? `in ${srv.name}` : "Server Channel";
    if (iconEl) {
      const href = ch.type === "voice" ? "#icon-speaker" : (ch.type === "announcement" ? "#icon-megaphone" : "#icon-hash");
      iconEl.innerHTML = `<use href="${href}"/>`;
    }
    const btn = $("btn-confirm-delete-channel");
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Delete Channel";
    }
    openModal("deleteChannelModal");
  }

  async function toggleReaction(msgId, emoji) {
    if (state.demoMode) {
      const m = state.messages.find((x) => Number(x.id) === Number(msgId));
      if (!m) return;
      const idx = m.reactions.findIndex((r) => Number(r.user_id) === Number(state.user.id) && r.emoji === emoji);
      if (idx >= 0) m.reactions.splice(idx, 1);
      else m.reactions.push({ user_id: state.user.id, emoji });
      renderMessages(false);
      return;
    }
    try {
      await api(`/api/messages/${msgId}/reactions`, { method: "POST", body: { emoji } });
    } catch (err) {
      showToast(err.message, "danger");
    }
  }

  async function submitMessageEdit(msgId) {
    const inp = $(`edit-input-${msgId}`);
    if (!inp) return;
    const content = inp.value.trim();
    if (!content) return;
    state.editingMsgId = null;
    if (state.demoMode) {
      const m = state.messages.find((x) => Number(x.id) === Number(msgId));
      if (m) { m.content = content; m.edited = 1; }
      renderMessages(false);
      return;
    }
    try {
      await api(`/api/messages/${msgId}`, { method: "PUT", body: { content } });
    } catch (err) {
      showToast(err.message, "danger");
    }
  }

  async function acceptFriend(uid) {
    if (state.demoMode) {
      const f = state.friends.find((x) => Number(x.id) === uid);
      if (f) f.rel_status = "accepted";
      renderFriendsView();
      renderSidebar();
      showToast("Friend request accepted", "success");
      return;
    }
    try {
      await api("/api/friends/accept", { method: "POST", body: { user_id: uid } });
      await refreshBootstrapSilent();
      showToast("Friend request accepted", "success");
    } catch (err) {
      showToast(err.message, "danger");
    }
  }

  async function removeFriend(uid) {
    if (state.demoMode) {
      state.friends = state.friends.filter((x) => Number(x.id) !== uid);
      renderFriendsView();
      renderSidebar();
      return;
    }
    try {
      await api(`/api/friends/${uid}`, { method: "DELETE" });
      await refreshBootstrapSilent();
    } catch (err) {
      showToast(err.message, "danger");
    }
  }

  async function runSearch(q) {
    if (!state.activeChannelId) return;
    state.isSearching = true;
    state.searchQuery = q;
    if (state.demoMode) {
      const all = demoStore.messagesByChannel[state.activeChannelId] || [];
      const ql = q.toLowerCase();
      state.messages = all.filter((m) => (m.content || "").toLowerCase().includes(ql) || displayNameOf(m).toLowerCase().includes(ql));
    } else {
      try {
        const data = await api(`/api/search?channel_id=${state.activeChannelId}&q=${encodeURIComponent(q)}`);
        state.messages = data.results || [];
      } catch (err) {
        showToast(err.message, "danger");
        return;
      }
    }
    $("search-results-count").textContent = `${state.messages.length} matches for "${q}"`;
    $("search-results-bar").classList.remove("hidden");
    renderMessages(false);
  }

  function exitSearch() {
    $("channel-search-input").value = "";
    $("btn-clear-search").classList.add("hidden");
    $("search-mag-icon").classList.remove("hidden");
    $("search-results-bar").classList.add("hidden");
    if (state.isSearching && state.activeChannelId) {
      selectChannel(state.activeChannelId);
    }
  }

  function handlePageUnloadPresence() {
    if (state.demoMode || !state.user) return;
    if (state.rtc.channelId && navigator.sendBeacon) {
      navigator.sendBeacon("/api/rtc/leave", new Blob([JSON.stringify({ channel_id: state.rtc.channelId })], { type: "application/json" }));
    }
    if (state.offlineBeaconSent) return;
    state.offlineBeaconSent = true;
    stopPresenceHeartbeat();
    if (state.sse) {
      try { state.sse.close(); } catch (_) {}
      state.sse = null;
    }
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/presence/offline", new Blob(["{}"], { type: "application/json" }));
    }
  }

  window.addEventListener("pagehide", handlePageUnloadPresence);
  window.addEventListener("beforeunload", handlePageUnloadPresence);

  window.addEventListener("pageshow", () => {
    if (state.demoMode || !state.user) return;
    state.offlineBeaconSent = false;
    if (!state.sse || state.sse.readyState === EventSource.CLOSED) {
      connectSSE();
    }
    startPresenceHeartbeat();
    pingPresence();
  });

  document.addEventListener("visibilitychange", () => {
    if (state.demoMode || !state.user) return;
    if (document.visibilityState === "visible") {
      state.offlineBeaconSent = false;
      if (!state.sse || state.sse.readyState === EventSource.CLOSED) {
        connectSSE();
      }
      startPresenceHeartbeat();
      pingPresence();
    }
  });

  document.addEventListener("DOMContentLoaded", boot);
})();
