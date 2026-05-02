const STORAGE_KEY = "repquest-state-v5";
const SIDEBAR_STORAGE_KEY = "repquest-sidebar-collapsed";
const AUTH_SESSION_KEY = "repquest-supabase-session";
const SUPABASE_URL = "https://fvonoeotpixcqckjmpft.supabase.co";
const SUPABASE_KEY = "sb_publishable_irP1lg3xT9esnP1vclTr8g_t2NsBGwO";
const SUPABASE_REST_URL = `${SUPABASE_URL}/rest/v1`;
const SUPABASE_AUTH_URL = `${SUPABASE_URL}/auth/v1`;

const companionImages = {
  male: {
    basic: "assets/companion-male-basic.png",
    idle: "assets/companion-male.png",
    headband: "assets/companion-male-headband.png",
    gloves: "assets/companion-male-gloves.png",
    headbandGloves: "assets/companion-male.png",
    ready: "assets/companion-male-coach.png",
    readyHeadband: "assets/companion-male-victory-headband.png",
    readyGloves: "assets/companion-male-victory-gloves.png",
    tired: "assets/companion-male-towel.png",
    tiredHeadband: "assets/companion-male-towel-headband.png",
    tiredGloves: "assets/companion-male-towel-gloves.png",
    celebration: "assets/companion-male-victory.png",
    celebrationHeadband: "assets/companion-male-victory-headband.png",
    celebrationGloves: "assets/companion-male-victory-gloves.png",
  },
  female: {
    basic: "assets/companion-female-basic.png",
    idle: "assets/companion-female.png",
    headband: "assets/companion-female-headband.png",
    gloves: "assets/companion-female-gloves.png",
    headbandGloves: "assets/companion-female.png",
    ready: "assets/companion-female-coach.png",
    readyHeadband: "assets/companion-female-victory-headband.png",
    readyGloves: "assets/companion-female-victory-gloves.png",
    tired: "assets/companion-female-towel.png",
    tiredHeadband: "assets/companion-female-towel-headband.png",
    tiredGloves: "assets/companion-female-towel-gloves.png",
    celebration: "assets/companion-female-victory.png",
    celebrationHeadband: "assets/companion-female-victory-headband.png",
    celebrationGloves: "assets/companion-female-victory-gloves.png",
  },
};

const defaultState = {
  user: null,
  tokens: 0,
  xp: 0,
  streak: 0,
  lastWorkoutDate: null,
  workouts: [],
  purchased: [],
  equipped: [],
  focusExercises: ["bench", "squat", "deadlift", "pullups", "row"],
  maxes: {},
};

const exerciseCatalog = [
  { id: "bench", label: "Bench Press", defaultMax: 60 },
  { id: "squat", label: "Squat", defaultMax: 80 },
  { id: "deadlift", label: "Deadlift", defaultMax: 100 },
  { id: "pullups", label: "Pull-ups", defaultMax: 0 },
  { id: "row", label: "Row", defaultMax: 50 },
  { id: "overhead", label: "Overhead Press", defaultMax: 35 },
  { id: "latpulldown", label: "Lat Pulldown", defaultMax: 55 },
  { id: "legpress", label: "Leg Press", defaultMax: 120 },
  { id: "hipthrust", label: "Hip Thrust", defaultMax: 90 },
  { id: "bulgarian", label: "Bulgarian Split Squat", defaultMax: 24 },
  { id: "rdl", label: "Romanian Deadlift", defaultMax: 70 },
];

const exerciseLabels = Object.fromEntries(exerciseCatalog.map((exercise) => [exercise.id, exercise.label]));
exerciseLabels.cardio = "Cardio";

const cardioIntensityScores = {
  easy: 8,
  steady: 11,
  hard: 15,
};

const shopItems = [
  { id: "headband", slot: "head", name: "Buddy headband", price: 70, icon: "▰", note: "Unlocks the focused buddy look" },
  { id: "gloves", slot: "hands", name: "Grip gloves", price: 95, icon: "◧", note: "Adds the ready-to-lift glove look" },
  { id: "aura", slot: "effect", name: "Level aura", price: 130, icon: "✦", note: "Adds a brighter coach glow" },
  { id: "platform", slot: "platform", name: "Platform glow", price: 160, icon: "▣", note: "Upgrades the stage frame" },
  { id: "goldName", slot: "nameColor", name: "Golden name", price: 180, icon: "Au", note: "Turns your displayed name gold" },
  { id: "nameGlow", slot: "nameEffect", name: "Name glow", price: 210, icon: "✧", note: "Adds a bright glow behind your name" },
];

let state = loadState();
let companionPose = "idle";
let companionPoseTimer = null;
let authSession = loadAuthSession();
let leaderboardRows = [];
let activeLeaderboardGoal = "Overall";
let cloudReady = false;
let workoutDefaultsHydrated = false;

const goalConfigs = {
  Strength: {
    sets: 5,
    reps: 5,
    intensity: 0.84,
    cardioMinutes: 18,
    cardioIntensity: "easy",
    cardioWeight: 0.65,
    volumeWeight: 0.9,
    improvementWeight: 1.45,
    consistencyWeight: 1,
    tokenWeight: 0.28,
    preview: "Strength mode favors heavier sets and PR progress.",
  },
  Mass: {
    sets: 4,
    reps: 10,
    intensity: 0.72,
    cardioMinutes: 22,
    cardioIntensity: "steady",
    cardioWeight: 0.85,
    volumeWeight: 1.18,
    improvementWeight: 1,
    consistencyWeight: 1,
    tokenWeight: 0.3,
    preview: "Mass mode favors productive training volume.",
  },
  Definition: {
    sets: 3,
    reps: 14,
    intensity: 0.6,
    cardioMinutes: 30,
    cardioIntensity: "steady",
    cardioWeight: 1.15,
    volumeWeight: 1,
    improvementWeight: 0.85,
    consistencyWeight: 1.22,
    tokenWeight: 0.31,
    preview: "Definition mode favors controlled reps and consistency.",
  },
  Conditioning: {
    sets: 3,
    reps: 18,
    intensity: 0.52,
    cardioMinutes: 35,
    cardioIntensity: "hard",
    cardioWeight: 1.45,
    volumeWeight: 0.95,
    improvementWeight: 0.8,
    consistencyWeight: 1.45,
    tokenWeight: 0.32,
    preview: "Conditioning mode favors repeatable work and streaks.",
  },
};

const els = {
  appShell: document.querySelector(".app-shell"),
  sidebarToggle: document.querySelector("#sidebarToggle"),
  navTabs: document.querySelectorAll(".nav-tab"),
  views: document.querySelectorAll(".view"),
  pageTitle: document.querySelector("#pageTitle"),
  tokenCount: document.querySelector("#tokenCount"),
  tokenGainPop: document.querySelector("#tokenGainPop"),
  streakCount: document.querySelector("#streakCount"),
  streakUnit: document.querySelector("#streakUnit"),
  levelCount: document.querySelector("#levelCount"),
  miniName: document.querySelector("#miniName"),
  miniGoal: document.querySelector("#miniGoal"),
  miniAvatar: document.querySelector(".avatar-photo"),
  companion: document.querySelector("#companion"),
  companionImage: document.querySelector("#companionImage"),
  companionScene: document.querySelector("#companionScene"),
  xpLabel: document.querySelector("#xpLabel"),
  xpBar: document.querySelector("#xpBar"),
  registerPanel: document.querySelector("#registerPanel"),
  profileForm: document.querySelector("#profileForm"),
  passwordToggles: document.querySelectorAll("[data-password-toggle]"),
  guestButton: document.querySelector("#guestButton"),
  loginForm: document.querySelector("#loginForm"),
  resetPasswordButton: document.querySelector("#resetPasswordButton"),
  profileEditForm: document.querySelector("#profileEditForm"),
  profileAccountAvatar: document.querySelector("#profileAccountAvatar"),
  profileSettingsImage: document.querySelector("#profileSettingsImage"),
  profileSettingsName: document.querySelector("#profileSettingsName"),
  profileSettingsGoal: document.querySelector("#profileSettingsGoal"),
  profileSettingsWorkouts: document.querySelector("#profileSettingsWorkouts"),
  profileSettingsLevel: document.querySelector("#profileSettingsLevel"),
  profileSettingsTokens: document.querySelector("#profileSettingsTokens"),
  logoutButton: document.querySelector("#logoutButton"),
  workoutForm: document.querySelector("#workoutForm"),
  repeatLastButton: document.querySelector("#repeatLastButton"),
  exerciseInput: document.querySelector("#exerciseInput"),
  setsInput: document.querySelector("#setsInput"),
  repsInput: document.querySelector("#repsInput"),
  kgInput: document.querySelector("#kgInput"),
  durationInput: document.querySelector("#durationInput"),
  intensityInput: document.querySelector("#intensityInput"),
  kgLabelText: document.querySelector("#kgLabelText"),
  pullupOptions: document.querySelector("#pullupOptions"),
  focusPicker: document.querySelector("#focusPicker"),
  strengthBars: document.querySelector("#strengthBars"),
  totalVolumeLabel: document.querySelector("#totalVolumeLabel"),
  volumeInfoButton: document.querySelector("#volumeInfoButton"),
  volumeInfoDialog: document.querySelector("#volumeInfoDialog"),
  volumeInfoClose: document.querySelector("#volumeInfoClose"),
  tokenInfoButton: document.querySelector("#tokenInfoButton"),
  tokenInfoDialog: document.querySelector("#tokenInfoDialog"),
  tokenInfoClose: document.querySelector("#tokenInfoClose"),
  topLiftLabel: document.querySelector("#topLiftLabel"),
  lastWorkoutLabel: document.querySelector("#lastWorkoutLabel"),
  activityList: document.querySelector("#activityList"),
  shopGrid: document.querySelector("#shopGrid"),
  wardrobeHero: document.querySelector("#wardrobeHero"),
  wardrobeImage: document.querySelector("#wardrobeImage"),
  wardrobeList: document.querySelector("#wardrobeList"),
  leaderboard: document.querySelector("#leaderboard"),
  leaderboardTabs: document.querySelector("#leaderboardTabs"),
  profileDialog: document.querySelector("#profileDialog"),
  profileDialogClose: document.querySelector("#profileDialogClose"),
  profilePreviewArt: document.querySelector(".profile-preview-art"),
  profilePreviewImage: document.querySelector("#profilePreviewImage"),
  profilePreviewRank: document.querySelector("#profilePreviewRank"),
  profilePreviewName: document.querySelector("#profilePreviewName"),
  profilePreviewGoal: document.querySelector("#profilePreviewGoal"),
  profilePreviewScore: document.querySelector("#profilePreviewScore"),
  profilePreviewLevel: document.querySelector("#profilePreviewLevel"),
  profilePreviewStreak: document.querySelector("#profilePreviewStreak"),
  profilePreviewBars: document.querySelector("#profilePreviewBars"),
  scoreNumber: document.querySelector("#scoreNumber"),
  previewScoreLabel: document.querySelector("#previewScoreLabel"),
  previewXpLabel: document.querySelector("#previewXpLabel"),
  previewTokensLabel: document.querySelector("#previewTokensLabel"),
  previewCoachLabel: document.querySelector("#previewCoachLabel"),
  nextRewardLabel: document.querySelector("#nextRewardLabel"),
  coachStatusLabel: document.querySelector("#coachStatusLabel"),
  toast: document.querySelector("#toast"),
};

function loadState() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return structuredClone(defaultState);

  try {
    const parsed = { ...structuredClone(defaultState), ...JSON.parse(stored) };
    parsed.focusExercises = parsed.focusExercises?.length
      ? parsed.focusExercises
      : structuredClone(defaultState.focusExercises);
    parsed.maxes = { ...structuredClone(defaultState.maxes), ...parsed.maxes };
    parsed.purchased = (parsed.purchased || []).filter((itemId) => shopItems.some((item) => item.id === itemId));
    parsed.equipped = normalizeEquipped(parsed.equipped);
    return parsed;
  } catch {
    return structuredClone(defaultState);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadAuthSession() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_SESSION_KEY)) || null;
  } catch {
    return null;
  }
}

function saveAuthSession(session) {
  authSession = session;
  if (session) localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(AUTH_SESSION_KEY);
}

function authHeaders() {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${authSession?.access_token || SUPABASE_KEY}`,
    "Content-Type": "application/json",
  };
}

async function supabaseFetch(path, options = {}) {
  const response = await fetch(`${SUPABASE_REST_URL}${path}`, {
    ...options,
    headers: {
      ...authHeaders(),
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Supabase request failed: ${response.status}`);
  }

  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function authRequest(path, body) {
  const response = await fetch(`${SUPABASE_AUTH_URL}${path}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.msg || data.error_description || data.error || "Supabase auth failed");
  return data;
}

function getAuthSession(authData) {
  if (authData?.session?.access_token) return authData.session;
  if (authData?.access_token) return authData;
  return null;
}

function stateToProfileRow() {
  return {
    id: authSession?.user?.id,
    name: state.user?.name || "Athlete",
    goal: state.user?.goal || "Strength",
    companion: state.user?.companion || "male",
    focus_exercises: state.focusExercises,
    maxes: state.maxes,
    tokens: state.tokens,
    xp: state.xp,
    streak: state.streak,
    last_workout_date: state.lastWorkoutDate,
    workouts: state.workouts,
    purchased: state.purchased,
    equipped: state.equipped,
    score: getScore(),
    updated_at: new Date().toISOString(),
  };
}

function profileRowToState(row) {
  state = {
    ...structuredClone(defaultState),
    user: {
      id: row.id,
      name: row.name || "Athlete",
      goal: row.goal || "Strength",
      companion: row.companion === "female" ? "female" : "male",
      focusExercises: row.focus_exercises?.length ? row.focus_exercises : structuredClone(defaultState.focusExercises),
    },
    tokens: row.tokens || 0,
    xp: row.xp || 0,
    streak: row.streak || 0,
    lastWorkoutDate: row.last_workout_date || null,
    workouts: Array.isArray(row.workouts) ? row.workouts : [],
    purchased: Array.isArray(row.purchased) ? row.purchased : [],
    equipped: normalizeEquipped(row.equipped),
    focusExercises: row.focus_exercises?.length ? row.focus_exercises : structuredClone(defaultState.focusExercises),
    maxes: { ...structuredClone(defaultState.maxes), ...(row.maxes || {}) },
  };
  saveState();
}

async function saveCloudProfile() {
  if (!authSession?.user?.id || !state.user) return;

  await supabaseFetch("/profiles?on_conflict=id", {
    method: "POST",
    headers: {
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify(stateToProfileRow()),
  });
  cloudReady = true;
}

async function loadCloudProfile() {
  if (!authSession?.user?.id) return false;

  const rows = await supabaseFetch(`/profiles?id=eq.${authSession.user.id}&select=*`);
  if (!rows?.length) return false;
  profileRowToState(rows[0]);
  cloudReady = true;
  return true;
}

async function refreshLeaderboard() {
  try {
    leaderboardRows = await supabaseFetch(
      "/profiles?select=id,name,goal,companion,focus_exercises,maxes,xp,streak,score,equipped&order=score.desc&limit=100",
    );
    cloudReady = true;
  } catch (error) {
    cloudReady = false;
    console.warn("Supabase leaderboard unavailable:", error);
  }
}

async function saveAndSync() {
  saveState();
  try {
    await saveCloudProfile();
    await refreshLeaderboard();
  } catch (error) {
    cloudReady = false;
    console.warn("Supabase save unavailable:", error);
  }
  render();
}

function setSidebarCollapsed(isCollapsed) {
  els.appShell.classList.toggle("sidebar-collapsed", isCollapsed);
  els.sidebarToggle.setAttribute("aria-expanded", String(!isCollapsed));
  els.sidebarToggle.setAttribute("aria-label", isCollapsed ? "Expand sidebar" : "Collapse sidebar");
  localStorage.setItem(SIDEBAR_STORAGE_KEY, String(isCollapsed));
}

function normalizeEquipped(equipped) {
  const equippedIds = Array.isArray(equipped) ? equipped : equipped ? [equipped] : [];
  const validIds = equippedIds.filter((itemId) => shopItems.some((item) => item.id === itemId));
  return [...new Set(validIds)];
}

function isEquipped(itemId, equippedIds = state.equipped) {
  return equippedIds.includes(itemId);
}

function equipItem(item) {
  if (isEquipped(item.id)) {
    state.equipped = state.equipped.filter((itemId) => itemId !== item.id);
    return false;
  }

  if (item.slot === "effect" || item.slot === "platform") {
    state.equipped = normalizeEquipped([...state.equipped, item.id]);
    return true;
  }

  state.equipped = [
    ...state.equipped.filter((itemId) => {
      const equippedItem = shopItems.find((entry) => entry.id === itemId);
      return equippedItem && equippedItem.slot !== item.slot;
    }),
    item.id,
  ];
  return true;
}

function applyEquipmentClasses(element, equippedIds = state.equipped) {
  element.classList.toggle("has-aura", isEquipped("aura", equippedIds));
  element.classList.toggle("has-platform", isEquipped("platform", equippedIds));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    }[char];
  });
}

function getNameCosmeticClasses(equippedIds = state.equipped) {
  return [
    "player-name",
    isEquipped("goldName", equippedIds) ? "name-gold" : "",
    isEquipped("nameGlow", equippedIds) ? "name-glow" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

function applyNameCosmetics(...elements) {
  elements.forEach((element) => {
    if (!element) return;
    element.classList.toggle("name-gold", isEquipped("goldName"));
    element.classList.toggle("name-glow", isEquipped("nameGlow"));
  });
}

function togglePasswordVisibility(button) {
  const field = button.closest(".password-field");
  const input = field?.querySelector('input[type="password"], input[type="text"]');
  if (!input) return;

  const shouldShow = input.type === "password";
  input.type = shouldShow ? "text" : "password";
  button.setAttribute("aria-pressed", String(shouldShow));
  button.setAttribute("aria-label", shouldShow ? "Hide password" : "Show password");
}

function levelFromXp(xp) {
  return Math.max(1, Math.floor(xp / 1000) + 1);
}

function currentLevelProgress(xp) {
  return xp % 1000;
}

function levelUpBonusFor(level) {
  return 50 + level * 10;
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function daysBetween(a, b) {
  const day = 24 * 60 * 60 * 1000;
  return Math.round((new Date(b) - new Date(a)) / day);
}

function getScore() {
  const goalConfig = getGoalConfig();
  const totalVolume = state.workouts.reduce((sum, workout) => {
    if (workout.exercise === "cardio") return sum;
    return sum + workout.sets * workout.reps * workout.kg;
  }, 0);
  const cardioLoad = getCardioLoad();
  const prScore = getFocusExercises().reduce((sum, exercise) => sum + (state.maxes[exercise] || 0), 0);
  return Math.round(
    (totalVolume / 180) * goalConfig.volumeWeight
      + (cardioLoad / 22) * goalConfig.cardioWeight
      + prScore * (0.55 + goalConfig.improvementWeight * 0.2)
      + state.streak * 18 * goalConfig.consistencyWeight
      + state.xp * 0.35,
  );
}

function getGoalConfig(goal = state.user?.goal) {
  return goalConfigs[goal] || goalConfigs.Strength;
}

function getTotalVolume() {
  return state.workouts.reduce((sum, workout) => {
    if (workout.exercise === "cardio") return sum;
    return sum + workout.sets * workout.reps * workout.kg;
  }, 0);
}

function getCardioLoad() {
  return state.workouts.reduce((sum, workout) => {
    if (workout.exercise !== "cardio") return sum;
    return sum + cardioWorkoutLoad(workout);
  }, 0);
}

function cardioWorkoutLoad(workout) {
  return (workout.duration || 0) * (cardioIntensityScores[workout.intensity] || cardioIntensityScores.steady);
}

function getTopLift() {
  const entries = getFocusExercises()
    .map((exercise) => [exercise, state.maxes[exercise] || 0])
    .filter(([, value]) => value > 0);
  if (!entries.length) return null;
  return entries.sort((a, b) => b[1] - a[1])[0];
}

function projectedStreakFor(date) {
  if (!state.lastWorkoutDate) return 1;

  const diff = daysBetween(state.lastWorkoutDate, date);
  if (diff === 0) return state.streak;
  if (diff === 1) return state.streak + 1;
  return 1;
}

function consistencyBonusFor(date) {
  if (!state.lastWorkoutDate) return 12;

  const diff = daysBetween(state.lastWorkoutDate, date);
  if (diff === 0) return 4;
  if (diff === 1) return Math.min(30, (state.streak + 1) * 3);
  return 8;
}

function workoutBestValue(workout) {
  if (workout.exercise === "cardio") return 0;

  if (workout.exercise === "pullups") {
    const load = workout.pullupMode === "weighted" ? workout.addedKg || 0 : 0;
    return Math.round(workout.reps + load / 2);
  }

  return workout.kg;
}

function isLargePrJump(previousMax, workoutBest, exercise) {
  if (exercise === "cardio") return false;
  if (!previousMax || workoutBest <= previousMax) return false;

  const jump = workoutBest - previousMax;
  if (exercise === "pullups") return jump > Math.max(6, previousMax * 0.35);
  return jump > Math.max(12, previousMax * 0.25);
}

function estimateWorkoutReward(workout) {
  const previousMax = state.maxes[workout.exercise] || 0;
  const goalConfig = getGoalConfig();
  const isCardio = workout.exercise === "cardio";
  const isPullups = workout.exercise === "pullups";
  const load = isPullups ? workout.addedKg : workout.kg;
  const workoutBest = workoutBestValue(workout);
  const isPr = !isCardio && workoutBest > previousMax;
  const needsReview = isLargePrJump(previousMax, workoutBest, workout.exercise);
  const fairLoad = needsReview && previousMax
    ? Math.min(load, Math.round(previousMax * 1.15))
    : load;
  const volume = isCardio
    ? Math.round(cardioWorkoutLoad(workout) * goalConfig.cardioWeight)
    : isPullups
    ? workout.sets * workout.reps * Math.max(1, 8 + fairLoad)
    : workout.sets * workout.reps * fairLoad;
  const consistencyBonus = Math.round(consistencyBonusFor(workout.date) * goalConfig.consistencyWeight);
  const improvementBonus = isPr && !needsReview
    ? Math.max(10, Math.round((workoutBest - previousMax) * goalConfig.improvementWeight))
    : 0;
  const volumeXp = Math.round(
    isCardio ? (volume / 22) * goalConfig.cardioWeight : (volume / 180) * goalConfig.volumeWeight,
  );
  const earnedXp = Math.min(90, volumeXp + 18 + improvementBonus + consistencyBonus);
  const earnedTokens = Math.max(4, Math.round(earnedXp * goalConfig.tokenWeight));
  const projectedStreak = projectedStreakFor(workout.date);
  const streakDelta = projectedStreak - state.streak;
  const prDelta = isPr && !needsReview ? Math.max(0, workoutBest - previousMax) : 0;
  const scoreDelta = Math.max(
    1,
    Math.round(
      (isCardio ? (volume / 22) * goalConfig.cardioWeight : (volume / 180) * goalConfig.volumeWeight)
        + prDelta * (0.55 + goalConfig.improvementWeight * 0.2)
        + streakDelta * 18 * goalConfig.consistencyWeight
        + earnedXp * 0.35,
    ),
  );

  return {
    workoutBest,
    isPr,
    volume,
    earnedXp,
    earnedTokens,
    projectedStreak,
    scoreDelta,
    needsReview,
    goalNote: goalConfig.preview,
  };
}

function showView(viewName) {
  if (!state.user && viewName !== "workout") {
    viewName = "workout";
    toast("Create your profile first.");
  }

  document.body.dataset.activeView = viewName;
  els.navTabs.forEach((tab) => {
    const isActive = tab.dataset.view === viewName;
    tab.classList.toggle("active", isActive);
    tab.setAttribute("aria-current", isActive ? "page" : "false");
  });
  els.views.forEach((view) => view.classList.toggle("active", view.id === `${viewName}View`));
}

function getRequestedView() {
  const params = new URLSearchParams(window.location.search);
  const requestedView = params.get("view") || window.location.hash.replace("#", "");
  const isValidView = [...els.navTabs].some((tab) => tab.dataset.view === requestedView);
  return isValidView ? requestedView : "home";
}

function render() {
  const level = levelFromXp(state.xp);
  const progress = currentLevelProgress(state.xp);
  const name = state.user?.name || "Guest";
  const goal = state.user?.goal || "Create profile";
  const companion = state.user?.companion || "male";
  const companionImage = getCompanionImage(companionPose);
  const idleCompanionImage = getCompanionImage("idle");
  const score = getScore();

  els.appShell.classList.toggle("app-locked", !state.user);
  els.pageTitle.textContent = state.user
    ? `Good day, ${firstName(name)}. Build the next rep.`
    : "Create your profile to unlock GymBuddy.";
  els.tokenCount.textContent = state.tokens.toLocaleString("en-US");
  els.streakCount.textContent = state.streak;
  els.streakUnit.textContent = state.streak === 1 ? "day" : "days";
  els.levelCount.textContent = level;
  els.miniName.textContent = name;
  els.miniGoal.textContent = goal;
  applyNameCosmetics(els.miniName, els.profileSettingsName, els.profilePreviewName);
  els.miniAvatar.textContent = state.user ? "" : "A";
  els.miniAvatar.style.backgroundImage = state.user ? `url("${idleCompanionImage}")` : "";
  els.companionImage.src = companionImage;
  els.companionImage.alt = `${companion === "female" ? "Female" : "Male"} GymBuddy fitness buddy`;
  els.xpLabel.textContent = `XP: ${progress} / 1000`;
  els.xpBar.style.width = `${Math.round((progress / 1000) * 100)}%`;
  els.companionScene.dataset.level = level;
  applyEquipmentClasses(els.companion);
  els.registerPanel.style.display = state.user ? "none" : "block";
  els.scoreNumber.textContent = score;
  els.nextRewardLabel.textContent = `${1000 - progress} XP to LVL ${level + 1}`;
  els.coachStatusLabel.textContent = state.streak ? formatStreakLabel(state.streak) : "Ready to start";

  renderExerciseOptions();
  renderBars();
  renderTrainingSnapshot();
  renderActivity();
  renderShop();
  renderWardrobe();
  renderLeaderboard(score);
  renderProfileSettings(level);
  renderWorkoutPreview();
  renderRepeatLastButton();

  if (!state.user) showView("workout");
}

function getFocusExercises() {
  const selected = state.user?.focusExercises || state.focusExercises || defaultState.focusExercises;
  return selected.filter((exercise) => exerciseLabels[exercise]).slice(0, 5);
}

function getCompanionType() {
  return state.user?.companion === "female" ? "female" : "male";
}

function getCompanionImage(pose = "idle") {
  return getCompanionImageFor(getCompanionType(), pose);
}

function getCompanionImageFor(companionType, pose = "idle", equippedIds = state.equipped) {
  const imageSet = companionImages[companionType] || companionImages.male;
  if (pose === "idle") {
    if (isEquipped("headband", equippedIds) && isEquipped("gloves", equippedIds) && imageSet.headbandGloves) return imageSet.headbandGloves;
    if (isEquipped("gloves", equippedIds) && imageSet.gloves) return imageSet.gloves;
    if (isEquipped("headband", equippedIds) && imageSet.headband) return imageSet.headband;
    if (imageSet.basic) return imageSet.basic;
  }
  if (isEquipped("headband", equippedIds) && isEquipped("gloves", equippedIds) && imageSet[`${pose}HeadbandGloves`]) {
    return imageSet[`${pose}HeadbandGloves`];
  }
  if (isEquipped("gloves", equippedIds) && imageSet[`${pose}Gloves`]) return imageSet[`${pose}Gloves`];
  if (isEquipped("headband", equippedIds) && imageSet[`${pose}Headband`]) return imageSet[`${pose}Headband`];
  return imageSet[pose] || imageSet.idle || imageSet.basic;
}

function firstName(name) {
  return name.split(/\s+/)[0] || name;
}

function formatDayCount(days) {
  return `${days} ${days === 1 ? "day" : "days"}`;
}

function formatStreakLabel(streak) {
  return `${formatDayCount(streak)} streak`;
}

function renderStrengthBars(maxes, focusExercises) {
  const maxValue = Math.max(120, ...focusExercises.map((exercise) => maxes[exercise] || 0));
  return focusExercises
    .map((key) => {
      const label = exerciseLabels[key];
      const value = maxes[key] || 0;
      const width = Math.max(4, Math.round((value / maxValue) * 100));
      const unit = key === "pullups" ? "pts" : "kg";
      return `
        <div class="bar-row">
          <header><span>${label}</span><strong>${value}${unit}</strong></header>
          <div class="bar-track"><i style="width:${width}%"></i></div>
        </div>
      `;
    })
    .join("");
}

function renderBars() {
  els.strengthBars.innerHTML = renderStrengthBars(state.maxes, getFocusExercises());
}

function renderExerciseOptions() {
  const current = els.exerciseInput.value;
  const focusExercises = getFocusExercises();
  const hasCurrentExercise = focusExercises.includes(current) || current === "cardio";
  els.exerciseInput.innerHTML = focusExercises
    .map((exercise) => `<option value="${exercise}">${exerciseLabels[exercise]}</option>`)
    .concat('<option value="cardio">Cardio</option>')
    .join("");

  if (hasCurrentExercise) els.exerciseInput.value = current;
  if (state.user && (!workoutDefaultsHydrated || !hasCurrentExercise)) applySuggestedWorkoutDefaults();
}

function renderRepeatLastButton() {
  const lastWorkout = state.workouts[0];
  els.repeatLastButton.hidden = !state.user || !lastWorkout;
  els.repeatLastButton.disabled = !state.user || !lastWorkout;
  if (lastWorkout) {
    els.repeatLastButton.textContent = `Repeat ${exerciseLabels[lastWorkout.exercise] || "Last"}`;
  }
}

function renderTrainingSnapshot() {
  const totalVolume = getTotalVolume();
  const cardioLoad = getCardioLoad();
  const topLift = getTopLift();
  const lastWorkout = state.workouts[0];

  els.totalVolumeLabel.textContent = cardioLoad
    ? `${totalVolume.toLocaleString("en-US")} kg · ${cardioLoad.toLocaleString("en-US")} cardio`
    : `${totalVolume.toLocaleString("en-US")} kg`;
  els.topLiftLabel.textContent = topLift
    ? `${exerciseLabels[topLift[0]]} ${topLift[1]}${topLift[0] === "pullups" ? "pts" : "kg"}`
    : "-";
  els.lastWorkoutLabel.textContent = lastWorkout
    ? lastWorkout.exercise === "cardio"
      ? `${exerciseLabels[lastWorkout.exercise]} ${lastWorkout.duration} min`
      : `${exerciseLabels[lastWorkout.exercise]} ${lastWorkout.sets}x${lastWorkout.reps}`
    : "None";
}

function formatWorkoutDetail(workout) {
  if (workout.exercise === "cardio") {
    return `${workout.duration || 0} min | ${workout.intensity || "steady"}`;
  }

  if (workout.exercise === "pullups") {
    const loadLabel = workout.pullupMode === "weighted" ? `+${workout.addedKg || 0}kg` : "bodyweight";
    return `${workout.sets}x${workout.reps} | ${loadLabel}`;
  }

  return `${workout.sets}x${workout.reps} | ${workout.kg}kg`;
}

function renderActivity() {
  const recent = state.workouts.slice(0, 5);
  if (!recent.length) {
    els.activityList.innerHTML = `<div class="activity-item empty"><strong>No workouts yet</strong><span>Log your first workout to start your streak.</span></div>`;
    return;
  }

  els.activityList.innerHTML = recent
    .map((workout) => {
      const reward = estimateWorkoutReward(workout);
      return `
        <div class="activity-item">
          <div>
            <strong>${exerciseLabels[workout.exercise]}</strong>
            <span>${formatWorkoutDetail(workout)} | Volume score: ${reward.volume}</span>
          </div>
          <time>${formatDate(workout.date)}</time>
        </div>
      `;
    })
    .join("");
}

function formatDate(date) {
  const [year, month, day] = date.split("-");
  return `${day}.${month}.${year}`;
}

function workoutFromForm(form) {
  const data = new FormData(form);
  const exercise = String(data.get("exercise") || getFocusExercises()[0]);
  const pullupMode = String(data.get("pullupMode") || "bodyweight");

  if (exercise === "cardio") {
    return {
      date: todayKey(),
      exercise,
      sets: 1,
      reps: 1,
      kg: 0,
      duration: Number(data.get("duration")) || 20,
      intensity: String(data.get("intensity") || "steady"),
      pullupMode: "weighted",
      addedKg: 0,
    };
  }

  return {
    date: todayKey(),
    exercise,
    sets: Number(data.get("sets")) || 1,
    reps: Number(data.get("reps")) || 1,
    kg: exercise === "pullups" && pullupMode === "bodyweight" ? 0 : Number(data.get("kg")) || 0,
    pullupMode: exercise === "pullups" ? pullupMode : "weighted",
    addedKg: exercise === "pullups" && pullupMode === "weighted" ? Number(data.get("kg")) || 0 : 0,
  };
}

function suggestedWorkoutForExercise(exercise) {
  const max = state.maxes[exercise] || exerciseCatalog.find((item) => item.id === exercise)?.defaultMax || 0;
  const goalConfig = getGoalConfig();

  if (exercise === "cardio") {
    return {
      sets: 1,
      reps: 1,
      kg: 0,
      duration: goalConfig.cardioMinutes,
      intensity: goalConfig.cardioIntensity,
      pullupMode: "weighted",
    };
  }

  if (exercise === "pullups") {
    return {
      sets: goalConfig.sets,
      reps: Math.max(3, Math.round((max || 8) * Math.min(1.15, goalConfig.intensity + 0.08))),
      kg: 0,
      pullupMode: "bodyweight",
    };
  }

  return {
    sets: goalConfig.sets,
    reps: goalConfig.reps,
    kg: Math.max(1, Math.round(max * goalConfig.intensity / 2.5) * 2.5),
    pullupMode: "weighted",
  };
}

function applySuggestedWorkoutDefaults() {
  if (!state.user || !els.exerciseInput.options.length) return;

  const suggestion = suggestedWorkoutForExercise(els.exerciseInput.value);
  const setsInput = els.workoutForm.querySelector('[name="sets"]');
  const repsInput = els.workoutForm.querySelector('[name="reps"]');
  const pullupInput = els.workoutForm.querySelector(`[name="pullupMode"][value="${suggestion.pullupMode}"]`);

  setsInput.value = suggestion.sets;
  repsInput.value = suggestion.reps;
  if (pullupInput) pullupInput.checked = true;
  els.kgInput.value = suggestion.kg;
  els.durationInput.value = suggestion.duration || getGoalConfig().cardioMinutes || 20;
  els.intensityInput.value = suggestion.intensity || "steady";
  syncWorkoutFormForExercise();
  renderWorkoutPreview();
  workoutDefaultsHydrated = true;
}

function syncWorkoutFormForExercise() {
  const isCardio = els.exerciseInput.value === "cardio";
  const isPullups = els.exerciseInput.value === "pullups";
  const mode = new FormData(els.workoutForm).get("pullupMode") || "bodyweight";
  const strengthFields = [els.setsInput, els.repsInput, els.kgInput].map((input) => input.closest("label"));
  const cardioFields = [els.durationInput, els.intensityInput].map((input) => input.closest("label"));

  strengthFields.forEach((field) => {
    field.style.display = isCardio ? "none" : "grid";
  });
  cardioFields.forEach((field) => {
    field.style.display = isCardio ? "grid" : "none";
  });

  els.pullupOptions.style.display = isPullups && !isCardio ? "grid" : "none";
  els.kgLabelText.textContent = isPullups ? "Added kg" : "Kg";
  els.kgInput.disabled = !isCardio && isPullups && mode === "bodyweight";
  els.kgInput.value = !isCardio && isPullups && mode === "bodyweight" ? 0 : els.kgInput.value;
}

function repeatLastWorkout() {
  const lastWorkout = state.workouts[0];
  if (!lastWorkout) {
    toast("No workout to repeat yet.");
    return;
  }

  els.exerciseInput.value = lastWorkout.exercise;
  els.workoutForm.querySelector('[name="sets"]').value = lastWorkout.sets || 1;
  els.workoutForm.querySelector('[name="reps"]').value = lastWorkout.reps || 1;
  els.durationInput.value = lastWorkout.duration || getGoalConfig().cardioMinutes;
  els.intensityInput.value = lastWorkout.intensity || getGoalConfig().cardioIntensity;
  const pullupMode = lastWorkout.pullupMode || "bodyweight";
  const pullupInput = els.workoutForm.querySelector(`[name="pullupMode"][value="${pullupMode}"]`);
  if (pullupInput) pullupInput.checked = true;
  els.kgInput.value = lastWorkout.exercise === "pullups" ? lastWorkout.addedKg || 0 : lastWorkout.kg || 0;
  syncWorkoutFormForExercise();
  renderWorkoutPreview();
  toast("Last workout loaded.");
}

function renderWorkoutPreview() {
  if (!state.user || !els.exerciseInput.options.length) return;

  const workout = workoutFromForm(els.workoutForm);
  const reward = estimateWorkoutReward(workout);
  const exercise = exerciseLabels[workout.exercise];

  els.previewScoreLabel.textContent = `+${reward.scoreDelta}`;
  els.previewXpLabel.textContent = `+${reward.earnedXp} XP`;
  els.previewTokensLabel.textContent = `+${reward.earnedTokens}`;
  els.previewCoachLabel.textContent = reward.isPr
    ? reward.needsReview
      ? `Big PR jump detected for ${exercise}. Log it if true, but bonus progress is scaled down.`
      : workout.exercise === "pullups"
        ? `New PR: ${exercise} ${reward.workoutBest} points. Nice jump.`
        : `New PR: ${exercise} ${reward.workoutBest}kg. Nice jump.`
    : `${reward.goalNote} ${reward.volume.toLocaleString("en-US")} volume score logged.`;
}

function renderShop() {
  els.shopGrid.innerHTML = shopItems
    .map((item) => {
      const owned = state.purchased.includes(item.id);
      const equipped = isEquipped(item.id);
      const canAfford = state.tokens >= item.price;
      const buttonText = equipped ? "Unequip" : owned ? "Equip" : `Buy ${item.price}`;
      return `
        <article class="shop-card">
          <div class="shop-icon">${item.icon}</div>
          <div>
            <strong>${item.name}</strong>
            <span>${owned ? "Unlocked" : `${item.note} · ${item.price} tokens`}</span>
          </div>
          ${equipped ? `<small>Equipped</small>` : ""}
          <button data-shop-id="${item.id}" ${!owned && !canAfford ? 'aria-label="Not enough tokens"' : ""}>${buttonText}</button>
        </article>
      `;
    })
    .join("");
}

function renderWardrobe() {
  els.wardrobeImage.src = getCompanionImage("idle");
  applyEquipmentClasses(els.wardrobeHero);

  if (!state.purchased.length) {
    els.wardrobeList.innerHTML = `
      <div class="wardrobe-empty">
        <strong>No cosmetics yet</strong>
        <span>Earn tokens from workouts, then buy items in the shop.</span>
        <button class="small-button" data-view-target="shop" type="button">Open Shop</button>
      </div>
    `;
    return;
  }

  els.wardrobeList.innerHTML = state.purchased
    .map((itemId) => {
      const item = shopItems.find((entry) => entry.id === itemId);
      if (!item) return "";
      const equipped = isEquipped(item.id);

      return `
        <article class="wardrobe-item">
          <div class="shop-icon">${item.icon}</div>
          <div>
            <strong>${item.name}</strong>
            <span>${item.note}</span>
          </div>
          <button data-wardrobe-id="${item.id}">
            ${equipped ? "Unequip" : "Equip"}
          </button>
        </article>
      `;
    })
    .join("");
}

function currentUserLeaderboardRow(score) {
  if (!state.user) return null;

  return {
    id: authSession?.user?.id || "you",
    name: state.user.name,
    goal: state.user.goal,
    companion: state.user.companion,
    focus_exercises: state.focusExercises,
    maxes: state.maxes,
    xp: state.xp,
    streak: state.streak,
    score,
    equipped: state.equipped,
    isLocalUser: true,
  };
}

function getLeaderboardRowsForDisplay(score) {
  const localRow = currentUserLeaderboardRow(score);
  if (!localRow) return [];

  const rows = leaderboardRows.length ? [...leaderboardRows] : [];
  const userIndex = rows.findIndex((row) => row.id === localRow.id);

  if (userIndex >= 0) rows[userIndex] = { ...rows[userIndex], ...localRow };
  else rows.push(localRow);

  return rows.sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
}

function renderLeaderboard(score) {
  const selectedGoal = activeLeaderboardGoal;
  els.leaderboardTabs.querySelectorAll("[data-leaderboard-goal]").forEach((button) => {
    const isActive = button.dataset.leaderboardGoal === selectedGoal;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  if (!state.user) {
    els.leaderboard.innerHTML = `
      <div class="leader-row empty">
        <div>
          <strong>No ranking yet</strong>
          <span>Create a profile and log workouts to appear here.</span>
        </div>
      </div>
    `;
    return;
  }

  const displayRows = getLeaderboardRowsForDisplay(score);
  const rowsForCategory = selectedGoal === "Overall"
    ? displayRows
    : displayRows.filter((row) => (row.goal || "Strength") === selectedGoal);

  if (displayRows.length) {
    if (!rowsForCategory.length) {
      els.leaderboard.innerHTML = `
        <div class="leader-row empty">
          <div>
            <strong>No ${selectedGoal} ranking yet</strong>
            <span>Profiles in this category appear after they sync workouts.</span>
          </div>
        </div>
      `;
      return;
    }

    els.leaderboard.innerHTML = rowsForCategory
      .map((row, index) => {
        const isYou = row.isLocalUser || row.id === authSession?.user?.id;
        const name = escapeHtml(row.name || "Athlete");
        const goal = escapeHtml(row.goal || "Strength");
        const equippedIds = normalizeEquipped(row.equipped);
        return `
          <button class="leader-row leader-button" data-profile-id="${row.id}" type="button">
            <div>
              <strong>#${index + 1} <span class="${getNameCosmeticClasses(equippedIds)}">${name}</span>${isYou ? " · you" : ""}</strong>
              <span>${goal} · ${formatStreakLabel(row.streak || 0)}</span>
            </div>
            <strong>${Number(row.score || 0).toLocaleString("en-US")}</strong>
          </button>
        `;
      })
      .join("");
    return;
  }
}

function handleLeaderboardCategoryClick(event) {
  const button = event.target.closest("[data-leaderboard-goal]");
  if (!button) return;

  activeLeaderboardGoal = button.dataset.leaderboardGoal;
  renderLeaderboard(getScore());
}

function renderProfileSettings(level) {
  if (!state.user) return;

  els.profileSettingsWorkouts.textContent = state.workouts.length.toLocaleString("en-US");
  els.profileSettingsLevel.textContent = `LVL ${level}`;
  els.profileSettingsTokens.textContent = state.tokens.toLocaleString("en-US");
  syncProfileEditForm();
  updateProfileSettingsPreview();
}

function syncProfileEditForm() {
  if (!state.user || !els.profileEditForm) return;

  els.profileEditForm.querySelector('[name="name"]').value = state.user.name;
  els.profileEditForm.querySelector('[name="goal"]').value = state.user.goal;
  els.profileEditForm.querySelector('[name="companion"]').value = state.user.companion;
}

function updateProfileSettingsPreview() {
  if (!state.user || !els.profileEditForm) return;

  const name = els.profileEditForm.querySelector('[name="name"]').value.trim() || state.user.name;
  const goal = els.profileEditForm.querySelector('[name="goal"]').value || state.user.goal;
  const companion = els.profileEditForm.querySelector('[name="companion"]').value === "female" ? "female" : "male";

  els.profileSettingsImage.src = getCompanionImageFor(companion, "idle");
  els.profileSettingsImage.alt = `${name}'s GymBuddy fitness buddy`;
  els.profileSettingsName.textContent = name;
  applyNameCosmetics(els.profileSettingsName);
  els.profileSettingsGoal.textContent = goal;
  applyEquipmentClasses(els.profileAccountAvatar);
}

async function openLeaderboardProfile(profileId) {
  if (!state.user) return;

  const displayRows = getLeaderboardRowsForDisplay(getScore());
  const rowIndex = displayRows.findIndex((row) => row.id === profileId);
  let row = rowIndex >= 0 ? displayRows[rowIndex] : null;
  if (!row && profileId && profileId !== "you") {
    try {
      const rows = await supabaseFetch(
        `/profiles?id=eq.${profileId}&select=id,name,goal,companion,focus_exercises,maxes,xp,streak,score,equipped`,
      );
      row = rows?.[0] || null;
    } catch (error) {
      console.warn("Unable to load leaderboard profile:", error);
    }
  }
  const isYou = row?.isLocalUser || profileId === "you" || profileId === authSession?.user?.id || !row;
  const equippedIds = normalizeEquipped(row?.equipped || state.equipped);
  const name = row?.name || state.user.name;
  const goal = row?.goal || state.user.goal;
  const companion = row?.companion === "female" ? "female" : state.user.companion;
  const score = Number(row?.score ?? getScore());
  const xp = Number(row?.xp ?? state.xp);
  const streak = Number(row?.streak ?? state.streak);
  const maxes = row?.maxes || state.maxes;
  const focusExercises = row?.focus_exercises?.length ? row.focus_exercises : getFocusExercises();

  els.profilePreviewImage.src = getCompanionImageFor(companion, "idle", equippedIds);
  els.profilePreviewImage.alt = `${name}'s GymBuddy fitness buddy`;
  els.profilePreviewRank.textContent = `Rank #${rowIndex >= 0 ? rowIndex + 1 : 1}`;
  els.profilePreviewName.textContent = `${name}${isYou ? " · you" : ""}`;
  els.profilePreviewName.className = getNameCosmeticClasses(equippedIds);
  els.profilePreviewGoal.textContent = goal;
  els.profilePreviewScore.textContent = score.toLocaleString("en-US");
  els.profilePreviewLevel.textContent = `LVL ${levelFromXp(xp)}`;
  els.profilePreviewStreak.textContent = `${streak}d`;
  els.profilePreviewBars.innerHTML = renderStrengthBars(maxes, focusExercises);
  applyEquipmentClasses(els.profilePreviewArt, equippedIds);
  els.profileDialog.showModal();
}

function toast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  window.setTimeout(() => els.toast.classList.remove("show"), 2400);
}

function showTokenGain(amount, source) {
  if (!els.tokenGainPop || amount <= 0) return;

  els.tokenGainPop.innerHTML = `<strong>+${amount}</strong><span>${source}</span>`;
  els.tokenGainPop.classList.remove("show");
  window.requestAnimationFrame(() => {
    els.tokenGainPop.classList.add("show");
  });
  window.setTimeout(() => els.tokenGainPop.classList.remove("show"), 2800);
}

function showCompanionPose(pose, duration = 2600) {
  window.clearTimeout(companionPoseTimer);
  companionPose = pose;
  els.companionImage.src = getCompanionImage(pose);
  els.companion.classList.toggle("celebrating", pose === "celebration");

  companionPoseTimer = window.setTimeout(() => {
    companionPose = "idle";
    els.companionImage.src = getCompanionImage("idle");
    els.companion.classList.remove("celebrating");
  }, duration);
}

function profileDataFromForm(formElement) {
  const form = new FormData(formElement);
  const focusExercises = form.getAll("focusExercise").map(String);
  if (focusExercises.length !== 5) {
    return null;
  }

  const maxes = {};
  exerciseCatalog.forEach((exercise) => {
    maxes[exercise.id] = focusExercises.includes(exercise.id)
      ? Number(form.get(`max-${exercise.id}`)) || 0
      : 0;
  });

  return {
    user: {
      name: String(form.get("name")).trim() || "Athlete",
      goal: String(form.get("goal")),
      companion: String(form.get("companion")) === "female" ? "female" : "male",
      focusExercises,
    },
    maxes,
    focusExercises,
  };
}

async function handleProfileSubmit(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const profileData = profileDataFromForm(event.currentTarget);
  if (!profileData) {
    toast("Choose exactly 5 focus exercises.");
    return;
  }

  try {
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    let authData = await authRequest("/signup", { email, password });
    let session = getAuthSession(authData);
    if (!session) {
      try {
        authData = await authRequest("/token?grant_type=password", { email, password });
        session = getAuthSession(authData);
      } catch {
        toast("Check your email to confirm your account, then log in.");
        return;
      }
    }
    if (!session) {
      toast("Check your email to confirm your account, then log in.");
      return;
    }
    saveAuthSession(session);
  } catch (error) {
    toast(`Sign up failed: ${error.message}`);
    return;
  }

  state.user = profileData.user;
  state.user.id = authSession.user.id;
  state.focusExercises = profileData.focusExercises;
  state.maxes = profileData.maxes;
  state.tokens = 20;
  workoutDefaultsHydrated = false;
  await saveAndSync();
  showView("profile");
  showCompanionPose("ready", 2600);
  showTokenGain(20, "Register reward");
  toast("Account created. Welcome to your profile.");
}

async function handleLoginSubmit(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);

  try {
    const authData = await authRequest("/token?grant_type=password", {
      email: String(form.get("email") || "").trim(),
      password: String(form.get("password") || ""),
    });
    saveAuthSession(authData);
    const loaded = await loadCloudProfile();
    await refreshLeaderboard();
    render();
    if (loaded) {
      workoutDefaultsHydrated = false;
      showView("home");
      toast("Logged in.");
    } else {
      toast("Logged in, but no GymBuddy profile exists yet.");
      showView("workout");
    }
  } catch (error) {
    toast(`Login failed: ${error.message}`);
  }
}

async function handleResetPassword() {
  const form = new FormData(els.loginForm);
  const email = String(form.get("email") || "").trim();
  if (!email) {
    toast("Enter your email first, then reset password.");
    return;
  }

  try {
    await authRequest("/recover", {
      email,
      redirect_to: window.location.origin,
    });
    toast("Password reset email sent.");
  } catch (error) {
    toast(`Reset failed: ${error.message}`);
  }
}

function handleGuestMode() {
  saveAuthSession(null);
  leaderboardRows = [];
  cloudReady = false;
  state = structuredClone(defaultState);
  state.user = {
    name: "Guest",
    goal: "Strength",
    companion: "male",
    focusExercises: structuredClone(defaultState.focusExercises),
  };
  state.focusExercises = structuredClone(defaultState.focusExercises);
  state.maxes = Object.fromEntries(
    exerciseCatalog.map((exercise) => [
      exercise.id,
      state.focusExercises.includes(exercise.id) ? exercise.defaultMax : 0,
    ]),
  );
  state.tokens = 20;
  state.xp = 0;
  workoutDefaultsHydrated = false;
  saveState();
  render();
  showView("home");
  showCompanionPose("ready", 2200);
  showTokenGain(20, "Register reward");
  toast("Viewing as guest. Progress is saved only in this browser.");
}

async function handleProfileEditSubmit(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);

  state.user = {
    ...state.user,
    name: String(form.get("name")).trim() || "Athlete",
    goal: String(form.get("goal")),
    companion: String(form.get("companion")) === "female" ? "female" : "male",
  };
  workoutDefaultsHydrated = false;
  await saveAndSync();
  showCompanionPose("ready", 2200);
  toast("Profile updated.");
}

async function handleLogout() {
  const shouldReset = window.confirm("Log out and reset all local GymBuddy data on this browser?");
  if (!shouldReset) return;

  if (authSession?.access_token) {
    fetch(`${SUPABASE_AUTH_URL}/logout`, {
      method: "POST",
      headers: authHeaders(),
    }).catch(() => {});
  }
  saveAuthSession(null);
  state = structuredClone(defaultState);
  leaderboardRows = [];
  cloudReady = false;
  workoutDefaultsHydrated = false;
  companionPose = "idle";
  window.clearTimeout(companionPoseTimer);
  localStorage.removeItem(STORAGE_KEY);
  render();
  showView("workout");
  toast("Logged out. Local profile reset.");
}

function enforceFocusLimit(form, checkbox) {
  const selected = form.querySelectorAll("[data-focus-exercise]:checked");
  if (selected.length > 5) {
    checkbox.checked = false;
    toast("Pick 5 focus exercises for balanced progress.");
  }
}

function handleFocusPickerChange(event) {
  const checkbox = event.target.closest("[data-focus-exercise]");
  if (!checkbox) return;

  enforceFocusLimit(event.currentTarget.closest("form"), checkbox);
}

async function handleWorkoutSubmit(event) {
  event.preventDefault();
  if (!state.user) {
    toast("Create your profile first.");
    showView("home");
    return;
  }

  const workout = {
    id: crypto.randomUUID(),
    ...workoutFromForm(event.currentTarget),
  };

  const previousLevel = levelFromXp(state.xp);
  const reward = estimateWorkoutReward(workout);
  updateStreak(workout.date);

  if (reward.isPr && !reward.needsReview) state.maxes[workout.exercise] = reward.workoutBest;
  state.workouts.unshift(workout);
  state.xp += reward.earnedXp;
  state.tokens += reward.earnedTokens;
  const newLevel = levelFromXp(state.xp);
  const leveledUp = newLevel > previousLevel;
  const levelUpBonus = leveledUp ? levelUpBonusFor(newLevel) : 0;
  state.tokens += levelUpBonus;
  await saveAndSync();
  showView("home");
  showTokenGain(reward.earnedTokens + levelUpBonus, leveledUp ? "Training + level reward" : "Training");
  if ((reward.isPr && !reward.needsReview) || leveledUp) showCompanionPose("celebration", 3200);
  else showCompanionPose("tired", 2800);
  toast(
    `${reward.needsReview ? "Big PR jump scaled. " : reward.isPr ? "New PR. " : ""}${leveledUp ? `Level up. +${levelUpBonus} bonus tokens. ` : ""}+${reward.scoreDelta} score, +${reward.earnedXp} XP, +${reward.earnedTokens} tokens.`,
  );
}

function updateStreak(date) {
  if (!state.lastWorkoutDate) {
    state.streak = 1;
    state.lastWorkoutDate = date;
    return 12;
  }

  const diff = daysBetween(state.lastWorkoutDate, date);
  if (diff === 0) return 4;
  if (diff === 1) {
    state.streak += 1;
    state.lastWorkoutDate = date;
    return Math.min(30, state.streak * 3);
  }

  state.streak = 1;
  state.lastWorkoutDate = date;
  return 8;
}

async function handleShopClick(event) {
  const button = event.target.closest("[data-shop-id]");
  if (!button) return;

  const item = shopItems.find((entry) => entry.id === button.dataset.shopId);
  if (!item) return;

  if (!state.purchased.includes(item.id)) {
    if (state.tokens < item.price) {
      toast(`Need ${item.price - state.tokens} more tokens for ${item.name}.`);
      return;
    }
    state.tokens -= item.price;
    state.purchased.push(item.id);
  }
  const equipped = equipItem(item);
  toast(`${item.name} ${equipped ? "equipped" : "unequipped"}.${equipped ? ` Tokens: ${state.tokens}.` : ""}`);

  await saveAndSync();
}

async function handleWardrobeClick(event) {
  const button = event.target.closest("[data-wardrobe-id]");
  if (!button) return;

  const item = shopItems.find((entry) => entry.id === button.dataset.wardrobeId);
  if (!item || !state.purchased.includes(item.id)) return;

  const equipped = equipItem(item);
  await saveAndSync();
  toast(`${item.name} ${equipped ? "equipped" : "unequipped"}.`);
}

async function handleLeaderboardClick(event) {
  const button = event.target.closest("[data-profile-id]");
  if (!button) return;
  await openLeaderboardProfile(button.dataset.profileId);
}

setSidebarCollapsed(localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true");
els.sidebarToggle.addEventListener("click", () => {
  setSidebarCollapsed(!els.appShell.classList.contains("sidebar-collapsed"));
});
els.navTabs.forEach((tab) => tab.addEventListener("click", () => showView(tab.dataset.view)));
els.appShell.addEventListener("click", (event) => {
  const button = event.target.closest("[data-view-target]");
  if (!button) return;
  showView(button.dataset.viewTarget);
});
els.profileForm.addEventListener("submit", handleProfileSubmit);
els.passwordToggles.forEach((button) => {
  button.addEventListener("click", () => togglePasswordVisibility(button));
});
els.guestButton.addEventListener("click", handleGuestMode);
els.loginForm.addEventListener("submit", handleLoginSubmit);
els.resetPasswordButton.addEventListener("click", handleResetPassword);
els.profileEditForm.addEventListener("submit", handleProfileEditSubmit);
els.profileEditForm.addEventListener("input", updateProfileSettingsPreview);
els.profileEditForm.addEventListener("change", updateProfileSettingsPreview);
els.logoutButton.addEventListener("click", handleLogout);
els.repeatLastButton.addEventListener("click", repeatLastWorkout);
els.focusPicker.addEventListener("change", handleFocusPickerChange);
els.workoutForm.addEventListener("submit", handleWorkoutSubmit);
els.workoutForm.addEventListener("input", renderWorkoutPreview);
els.workoutForm.addEventListener("change", (event) => {
  if (event.target === els.exerciseInput) {
    applySuggestedWorkoutDefaults();
    return;
  }
  syncWorkoutFormForExercise();
  renderWorkoutPreview();
});
els.shopGrid.addEventListener("click", handleShopClick);
els.wardrobeList.addEventListener("click", handleWardrobeClick);
els.leaderboardTabs.addEventListener("click", handleLeaderboardCategoryClick);
els.leaderboard.addEventListener("click", handleLeaderboardClick);
els.profileDialogClose.addEventListener("click", () => els.profileDialog.close());
els.volumeInfoButton.addEventListener("click", () => els.volumeInfoDialog.showModal());
els.volumeInfoClose.addEventListener("click", () => els.volumeInfoDialog.close());
els.volumeInfoDialog.addEventListener("click", (event) => {
  if (event.target === els.volumeInfoDialog) els.volumeInfoDialog.close();
});
els.tokenInfoButton.addEventListener("click", () => els.tokenInfoDialog.showModal());
els.tokenInfoClose.addEventListener("click", () => els.tokenInfoDialog.close());
els.tokenInfoDialog.addEventListener("click", (event) => {
  if (event.target === els.tokenInfoDialog) els.tokenInfoDialog.close();
});
async function syncCloudAfterInitialRender() {
  if (authSession?.access_token) {
    try {
      const loaded = await loadCloudProfile();
      if (loaded) render();
    } catch (error) {
      cloudReady = false;
      console.warn("Supabase init unavailable:", error);
    }
  }

  try {
    await refreshLeaderboard();
    render();
  } catch (error) {
    cloudReady = false;
    console.warn("Supabase leaderboard unavailable:", error);
  }
}

function initApp() {
  render();
  showView(getRequestedView());
  syncWorkoutFormForExercise();
  syncCloudAfterInitialRender();
}

initApp();
