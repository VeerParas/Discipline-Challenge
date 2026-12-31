// Cycle order for each day card when the user clicks it.
const cycle = ["unattempted", "success", "failed"];

// localStorage keys keep each part of the challenge persistent across reloads.
const STORAGE_KEY = "disciplineChallenge21DayStates";
const FAILED_ITEMS_KEY = "disciplineChallenge21DayFailedItems";
const TASK_CHECKS_KEY = "disciplineChallenge21DayTaskChecks";
const TASK_LABELS_KEY = "disciplineChallenge21DayTaskLabels";
const VISIT_STREAK_KEY = "disciplineChallengeVisitStreak";
const PROGRESS_NOTES_KEY = "disciplineChallenge21DayProgressNotes";
const DASHBOARD_TASKS_KEY = "disciplineChallengeManualDashboardTasks";
const START_DATE_KEY = "disciplineChallengeStartDate";

// Study and Exercise focused tasks (for progress graph)
const STUDY_EXERCISE_TASKS = ["60+ Pushups", "30 Squats and Stretching", "2+ Hours study", "9k Steps walking"];

const DEFAULT_DAILY_TASKS = [
  "Wake up before 8",
  "No phone immediately after waking up",
  "60+ Pushups",
  "30 Squats and Stretching",
  "Cold bath",
  "Warm water",
  "Face Ice Rolling",
  "2+ Hours study",
  "Calm mind",
  "9k Steps walking",
  "No Sugar, No Junk food",
  "Sleep before 12",
];

const styles = {
  unattempted: "bg-slate-700 text-slate-100",
  success: "bg-green-500 text-white",
  failed: "bg-red-500 text-white",
};

const labels = {
  unattempted: "Unattempted",
  success: "Success",
  failed: "Failed",
};

// In-memory app state. These arrays mirror what is saved in localStorage.
const dayStates = Array.from({ length: 21 }, () => "unattempted");
const taskChecks = Array.from({ length: 21 }, () => Array.from({ length: DEFAULT_DAILY_TASKS.length }, () => false));
const failedItems = Array.from({ length: 21 }, () => Array.from({ length: DEFAULT_DAILY_TASKS.length }, () => false));
const dailyTaskLabels = [...DEFAULT_DAILY_TASKS];
const progressNotes = Array.from({ length: 21 }, () => []);

// Cache frequently used DOM nodes once so the rest of the file can work with them directly.
const grid = document.getElementById("challengeGrid");
const activeStreakCountEl = document.getElementById("activeStreakCount");
const visitStreakCountEl = document.getElementById("visitStreakCount");
const currentDayLabel = document.getElementById("currentDayLabel");
const currentDateLabel = document.getElementById("currentDateLabel");
const currentTimeLabel = document.getElementById("currentTimeLabel");
const dailyQuoteEl = document.getElementById("dailyQuote");
const exportBtn = document.getElementById("exportBtn");
const importBtn = document.getElementById("importBtn");
const fileImportInput = document.getElementById("fileImportInput");
const resetBtn = document.getElementById("resetBtn");
const ongoingTaskCountEl = document.getElementById("ongoingTaskCount");
const completedTaskCountEl = document.getElementById("completedTaskCount");
const futureTaskCountEl = document.getElementById("futureTaskCount");
const ongoingTaskListEl = document.getElementById("ongoingTaskList");
const completedTaskListEl = document.getElementById("completedTaskList");
const futureTaskListEl = document.getElementById("futureTaskList");
const ongoingTaskInput = document.getElementById("ongoingTaskInput");
const futureTaskInput = document.getElementById("futureTaskInput");
const addOngoingTaskBtn = document.getElementById("addOngoingTaskBtn");
const addFutureTaskBtn = document.getElementById("addFutureTaskBtn");

const dayDashboardModal = document.getElementById("dayDashboardModal");
const dayDashboardClose = document.getElementById("dayDashboardClose");
const dayDashboardTitle = document.getElementById("dayDashboardTitle");
const dayDashboardStatus = document.getElementById("dayDashboardStatus");
const dayDashboardProgress = document.getElementById("dayDashboardProgress");
const dayDashboardStreak = document.getElementById("dayDashboardStreak");
const dayProgressDonut = document.getElementById("dayProgressDonut");
const dayDonutPercent = document.getElementById("dayDonutPercent");
const dayTaskCountLabel = document.getElementById("dayTaskCountLabel");
const dayTaskChecklist = document.getElementById("dayTaskChecklist");
const progressNoteInput = document.getElementById("progressNoteInput");
const progressNotesList = document.getElementById("progressNotesList");

const slipModal = document.getElementById("slipModal");
const slipModalDayNumber = document.getElementById("slipModalDayNumber");
const failedItemsList = document.getElementById("failedItemsList");
const slipModalCancel = document.getElementById("slipModalCancel");
const slipModalSave = document.getElementById("slipModalSave");
const motivationToast = document.getElementById("motivationToast");
const progressTankFill = document.getElementById("progressTankFill");
const tankSuccessText = document.getElementById("tankSuccessText");
const progressPushQuoteEl = document.getElementById("progressPushQuote");
const backgroundAudio = document.getElementById("backgroundAudio");
const musicToggleBtn = document.getElementById("musicToggleBtn");

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
});

const weekdayFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
});

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});

const cardDateFormatter = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "long",
});

let challengeStartDate = new Date(2026, 5, 14);

const motivationMessages = [
  "System online. Focus, execute, repeat.",
  "Precision over hesitation. Keep moving.",
  "Momentum builds from the next decision.",
  "Discipline is the interface. Act through it.",
  "You do not need a louder signal. You need a cleaner move.",
];

const progressPushMessages = [
  "You can do it. Just push yourself.",
  "One more step today, one big win tomorrow.",
  "Stay sharp. Stay consistent.",
  "No excuses. Keep moving forward.",
  "Discipline now, results later.",
  "Small daily wins build unstoppable momentum.",
  "Your future self is counting on this rep.",
];

const failureEncouragementMessages = [
  "One slip doesn't define your journey. Tomorrow is a new chance to shine. 💪",
  "Failures are stepping stones to greatness. Get back on track. 🚀",
  "You're not defined by one bad day. Your consistency matters. Keep going. 🔥",
  "This setback is just a setup for your comeback. You've got this! 💯",
  "Discipline is about trying again after you fall. Rise up. 🏆",
  "Every champion has faced defeats. This is your training. 🌟",
  "The struggle is part of the story. Your comeback starts now. 💪",
];

let activeFailedDayIndex = null;
let activeDashboardDayIndex = null;
let motivationToastTimer = null;
let pendingCardAnimation = null;
let progressPushQuoteIndex = 0;
let celebrationDropIntervalId = null;
let dashboardTasks = {
  ongoing: [],
  completed: [],
  future: [],
};

// Rotate the small motivational line shown beside the progress tank.
function rotateProgressPushQuote() {
  if (!progressPushQuoteEl || progressPushMessages.length === 0) return;

  progressPushQuoteEl.textContent = progressPushMessages[progressPushQuoteIndex];
  progressPushQuoteIndex = (progressPushQuoteIndex + 1) % progressPushMessages.length;
}

// Normalize a date to midnight so day-based comparisons ignore the current time.
function getStartOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// Return whole-day distance between two dates.
function getDayDifference(olderDate, newerDate) {
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  const older = getStartOfDay(olderDate);
  const newer = getStartOfDay(newerDate);
  return Math.round((newer - older) / millisecondsPerDay);
}

// Track how many consecutive calendar days the app has been opened.
function updateVisitStreak(now = new Date()) {
  const visitStreakCountNode = document.getElementById("visitStreakCount");
  if (!visitStreakCountNode) return;

  const todayIso = getStartOfDay(now).toISOString();
  let streak = 1;
  let lastVisitIso = todayIso;

  const saved = localStorage.getItem(VISIT_STREAK_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (typeof parsed?.streak === "number" && typeof parsed?.lastVisit === "string") {
        const lastVisitDate = new Date(parsed.lastVisit);
        const dayDifference = getDayDifference(lastVisitDate, now);

        if (dayDifference <= 0) {
          streak = parsed.streak;
          lastVisitIso = parsed.lastVisit;
        } else if (dayDifference === 1) {
          streak = parsed.streak + 1;
        } else {
          streak = 1;
        }
      }
    } catch {
      // Ignore malformed data and reset streak.
    }
  }

  if (getDayDifference(new Date(lastVisitIso), now) > 0) {
    lastVisitIso = todayIso;
  }

  localStorage.setItem(
    VISIT_STREAK_KEY,
    JSON.stringify({
      streak,
      lastVisit: lastVisitIso,
    })
  );

  visitStreakCountNode.textContent = String(streak);
}

// Each challenge card date is offset from the stored challenge start date.
function getCardDate(dayIndex) {
  const date = new Date(challengeStartDate);
  date.setDate(challengeStartDate.getDate() + dayIndex);
  return date;
}

function isBeforeToday(date, now = new Date()) {
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return date < todayStart;
}

function showMotivationToast() {
  if (!motivationToast) return;

  const message = motivationMessages[Math.floor(Math.random() * motivationMessages.length)];
  motivationToast.innerHTML = `
    <div class="min-w-min border border-slate-200 rounded-lg bg-white p-4 text-sm text-slate-700 shadow-lg">
      <p class="text-sm font-medium text-slate-900">${message}</p>
    </div>
  `;

  motivationToast.classList.remove("hidden");
  motivationToast.classList.add("jarvis-toast-enter");

  if (motivationToastTimer) {
    clearTimeout(motivationToastTimer);
  }

  motivationToastTimer = setTimeout(() => {
    motivationToast.classList.add("hidden");
    motivationToast.classList.remove("jarvis-toast-enter");
  }, 2400);
}

function showFailureEncouragement() {
  if (!motivationToast) return;

  const message = failureEncouragementMessages[Math.floor(Math.random() * failureEncouragementMessages.length)];
  motivationToast.innerHTML = `
    <div class="min-w-min border border-amber-300 rounded-lg bg-amber-50 p-4 text-sm shadow-lg">
      <p class="text-sm font-medium text-amber-900">${message}</p>
    </div>
  `;

  motivationToast.classList.remove("hidden");
  motivationToast.classList.add("jarvis-toast-enter");

  if (motivationToastTimer) {
    clearTimeout(motivationToastTimer);
  }

  motivationToastTimer = setTimeout(() => {
    motivationToast.classList.add("hidden");
    motivationToast.classList.remove("jarvis-toast-enter");
  }, 3500);
}

function saveDayStates() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(dayStates));
}

function saveFailedItems() {
  localStorage.setItem(FAILED_ITEMS_KEY, JSON.stringify(failedItems));
}

function saveTaskChecks() {
  localStorage.setItem(TASK_CHECKS_KEY, JSON.stringify(taskChecks));
}

function saveTaskLabels() {
  localStorage.setItem(TASK_LABELS_KEY, JSON.stringify(dailyTaskLabels));
}

function saveChallengeStartDate() {
  localStorage.setItem(START_DATE_KEY, challengeStartDate.toISOString());
}

// Loaders hydrate the in-memory state from localStorage while guarding against malformed data.
function loadChallengeStartDate() {
  const saved = localStorage.getItem(START_DATE_KEY);
  if (!saved) return;

  const parsed = new Date(saved);
  if (Number.isNaN(parsed.getTime())) return;

  challengeStartDate = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

function loadDayStates() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return;

  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || parsed.length !== dayStates.length) return;

    parsed.forEach((state, index) => {
      dayStates[index] = cycle.includes(state) ? state : "unattempted";
    });
  } catch {
    // Ignore invalid data and keep defaults.
  }
}

function loadFailedItems() {
  const saved = localStorage.getItem(FAILED_ITEMS_KEY);
  if (!saved) return;

  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || parsed.length !== failedItems.length) return;

    parsed.forEach((dayItems, dayIndex) => {
      if (!Array.isArray(dayItems) || dayItems.length !== DEFAULT_DAILY_TASKS.length) return;
      dayItems.forEach((isMissed, itemIndex) => {
        failedItems[dayIndex][itemIndex] = Boolean(isMissed);
      });
    });
  } catch {
    // Ignore invalid data and keep defaults.
  }
}

function loadTaskChecks() {
  const saved = localStorage.getItem(TASK_CHECKS_KEY);
  if (!saved) return;

  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || parsed.length !== taskChecks.length) return;

    parsed.forEach((dayTasks, dayIndex) => {
      if (!Array.isArray(dayTasks) || dayTasks.length !== DEFAULT_DAILY_TASKS.length) return;
      dayTasks.forEach((checked, taskIndex) => {
        taskChecks[dayIndex][taskIndex] = Boolean(checked);
      });
    });
  } catch {
    // Ignore invalid data and keep defaults.
  }
}

function loadTaskLabels() {
  const saved = localStorage.getItem(TASK_LABELS_KEY);
  if (!saved) return;

  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || parsed.length !== dailyTaskLabels.length) return;

    parsed.forEach((label, index) => {
      if (typeof label === "string") {
        const cleanLabel = label.trim();
        dailyTaskLabels[index] = cleanLabel.length > 0 ? cleanLabel : DEFAULT_DAILY_TASKS[index];
      }
    });
  } catch {
    // Ignore invalid data and keep defaults.
  }
}

function loadProgressNotes() {
  const saved = localStorage.getItem(PROGRESS_NOTES_KEY);
  if (!saved) return;

  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || parsed.length !== progressNotes.length) return;

    parsed.forEach((notes, index) => {
      if (Array.isArray(notes)) {
        progressNotes[index] = notes.filter(n => typeof n === "string");
      }
    });
  } catch {
    // Ignore invalid data and keep defaults.
  }
}

function saveProgressNotes() {
  localStorage.setItem(PROGRESS_NOTES_KEY, JSON.stringify(progressNotes));
}

function saveDashboardTasks() {
  localStorage.setItem(DASHBOARD_TASKS_KEY, JSON.stringify(dashboardTasks));
}

function loadDashboardTasks() {
  const saved = localStorage.getItem(DASHBOARD_TASKS_KEY);
  if (!saved) return;

  try {
    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== "object") return;

    const ongoing = Array.isArray(parsed.ongoing) ? parsed.ongoing : [];
    const completed = Array.isArray(parsed.completed) ? parsed.completed : [];
    const future = Array.isArray(parsed.future) ? parsed.future : [];

    dashboardTasks = {
      ongoing: ongoing.filter((item) => typeof item === "string" && item.trim().length > 0),
      completed: completed.filter((item) => typeof item === "string" && item.trim().length > 0),
      future: future.filter((item) => typeof item === "string" && item.trim().length > 0),
    };
  } catch {
    // Ignore invalid saved dashboard data.
  }
}

// Notes are per-day freeform text entries shown in the dashboard modal.
function renderProgressNotes(dayIndex) {
  if (!progressNotesList) return;

  progressNotesList.innerHTML = "";
  const notes = progressNotes[dayIndex] || [];

  notes.forEach((note, noteIndex) => {
    const noteEl = document.createElement("div");
    noteEl.className = "flex items-start gap-2 text-xs text-blue-200 p-1.5 bg-slate-800/50 rounded";
    
    const pointEl = document.createElement("span");
    pointEl.className = "mt-0.5 text-blue-400 font-bold flex-shrink-0";
    pointEl.textContent = "•";
    
    const textEl = document.createElement("span");
    textEl.className = "flex-1 break-words";
    textEl.textContent = note;
    
    const deleteBtn = document.createElement("button");
    deleteBtn.className = "ml-1 text-blue-400 hover:text-red-400 flex-shrink-0 text-xs font-semibold px-1";
    deleteBtn.textContent = "✕";
    deleteBtn.type = "button";
    deleteBtn.addEventListener("click", () => {
      progressNotes[dayIndex].splice(noteIndex, 1);
      saveProgressNotes();
      renderProgressNotes(dayIndex);
    });
    
    noteEl.appendChild(pointEl);
    noteEl.appendChild(textEl);
    noteEl.appendChild(deleteBtn);
    progressNotesList.appendChild(noteEl);
  });
}

function addProgressNote(dayIndex, note) {
  if (!progressNotes[dayIndex]) {
    progressNotes[dayIndex] = [];
  }
  progressNotes[dayIndex].push(note);
  saveProgressNotes();
  renderProgressNotes(dayIndex);
}

// Task progress is derived from the checklist, not stored separately.
function getTaskProgress(dayIndex) {
  // Count all tasks, not just study/exercise
  let completedCount = 0;
  const totalCount = DEFAULT_DAILY_TASKS.length;
  
  for (let taskIndex = 0; taskIndex < DEFAULT_DAILY_TASKS.length; taskIndex++) {
    // Task is completed if it's checked and not marked as failed
    if (taskChecks[dayIndex][taskIndex] && !failedItems[dayIndex][taskIndex]) {
      completedCount++;
    }
  }
  
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  
  return { completed: completedCount, total: totalCount, percent };
}

// Keep all progress displays in the dashboard modal in sync with the current checklist.
function updateDashboardTaskProgress(dayIndex) {
  const { completed, total, percent } = getTaskProgress(dayIndex);

  if (dayDashboardProgress) {
    dayDashboardProgress.textContent = `${completed} / ${total} (${percent}%)`;
  }

  if (dayDonutPercent) {
    dayDonutPercent.textContent = `${percent}%`;
  }

  if (dayTaskCountLabel) {
    dayTaskCountLabel.textContent = `${completed} / ${total}`;
  }

  if (dayProgressDonut) {
    dayProgressDonut.style.setProperty("--progress", `${percent}%`);
  }
}

// Build the editable checklist shown inside the per-day dashboard modal.
function renderDayTaskChecklist(dayIndex) {
  if (!dayTaskChecklist) return;

  dayTaskChecklist.innerHTML = "";

  dailyTaskLabels.forEach((task, taskIndex) => {
    const row = document.createElement("label");
    row.className = "task-row";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = taskChecks[dayIndex][taskIndex];
    checkbox.setAttribute("aria-label", task);
    checkbox.className = "h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500";

    const textInput = document.createElement("input");
    textInput.type = "text";
    textInput.value = task;
    textInput.className = "w-full rounded border border-blue-500/20 bg-slate-900/70 px-2 py-1 text-sm text-blue-100";

    textInput.addEventListener("input", () => {
      const nextLabel = textInput.value.trim();
      // Empty edits fall back to the original default task label.
      dailyTaskLabels[taskIndex] = nextLabel.length > 0 ? nextLabel : DEFAULT_DAILY_TASKS[taskIndex];
      checkbox.setAttribute("aria-label", dailyTaskLabels[taskIndex]);
      saveTaskLabels();
    });

    checkbox.addEventListener("change", () => {
      taskChecks[dayIndex][taskIndex] = checkbox.checked;
      saveTaskChecks();
      updateDashboardTaskProgress(dayIndex);
    });

    row.appendChild(checkbox);
    row.appendChild(textInput);
    dayTaskChecklist.appendChild(row);
  });
}

// Update the live clock and auto-mark past untouched days as failed.
function updateCurrentDateTime() {
  const now = new Date();

  if (currentDayLabel) {
    currentDayLabel.textContent = weekdayFormatter.format(now);
  }

  if (currentDateLabel) {
    currentDateLabel.textContent = dateFormatter.format(now);
  }

  if (currentTimeLabel) {
    currentTimeLabel.textContent = timeFormatter.format(now);
  }

  let changed = false;

  dayStates.forEach((state, index) => {
    if (state === "unattempted" && isBeforeToday(getCardDate(index), now)) {
      dayStates[index] = "failed";
      changed = true;
    }
  });

  if (changed) {
    saveDayStates();
    renderTaskStatusDashboard();
  }
}

// Render one of the three dashboard task columns and wire drag/edit/complete actions.
function renderTaskList(listEl, items, emptyText, sourceKey) {
  if (!listEl) return;
  listEl.innerHTML = "";

  if (items.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.className = "text-xs opacity-80";
    emptyItem.textContent = emptyText;
    listEl.appendChild(emptyItem);
    return;
  }

  items.forEach((item, index) => {
    const li = document.createElement("li");
    li.className = "group flex items-center justify-between gap-2 rounded border border-white/10 bg-slate-900/40 px-2 py-1 cursor-move";
    li.draggable = true;

    li.addEventListener("dragstart", (event) => {
      if (!event.dataTransfer) return;
      event.dataTransfer.setData("text/plain", String(index));
      event.dataTransfer.effectAllowed = "move";
      li.classList.add("opacity-50");
    });

    li.addEventListener("dragover", (event) => {
      event.preventDefault();
      li.classList.add("border-emerald-400/70");
    });

    li.addEventListener("dragleave", () => {
      li.classList.remove("border-emerald-400/70");
    });

    li.addEventListener("drop", (event) => {
      event.preventDefault();
      li.classList.remove("border-emerald-400/70");

      if (!event.dataTransfer) return;
      const fromIndex = Number(event.dataTransfer.getData("text/plain"));
      const toIndex = index;
      if (Number.isNaN(fromIndex) || fromIndex === toIndex) return;

      const sourceList = dashboardTasks[sourceKey];
      const [movedTask] = sourceList.splice(fromIndex, 1);
      if (!movedTask) return;
      sourceList.splice(toIndex, 0, movedTask);

      saveDashboardTasks();
      renderTaskStatusDashboard();
    });

    li.addEventListener("dragend", () => {
      li.classList.remove("opacity-50");
      li.classList.remove("border-emerald-400/70");
    });

    const text = document.createElement("span");
    text.textContent = item;
    text.className = "cursor-pointer flex-1 hover:text-blue-300 transition";
    
    // Edit functionality
    text.addEventListener("click", () => {
      const input = document.createElement("input");
      input.type = "text";
      input.value = item;
      input.className = "flex-1 px-2 py-1 text-xs border border-blue-400 rounded bg-slate-800 text-white outline-none focus:border-blue-300";
      
      li.replaceChild(input, text);
      input.focus();
      input.select();
      
      const saveEdit = () => {
        const newValue = input.value.trim();
        if (newValue && newValue !== item) {
          dashboardTasks[sourceKey][index] = newValue;
          saveDashboardTasks();
          renderTaskStatusDashboard();
        } else {
          li.replaceChild(text, input);
        }
      };
      
      input.addEventListener("blur", saveEdit);
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          saveEdit();
        } else if (e.key === "Escape") {
          li.replaceChild(text, input);
        }
      });
    });

    li.appendChild(text);

    const actions = document.createElement("div");
    actions.className = "ml-2 flex items-center gap-2";

    if (sourceKey !== "completed") {
      const completeBtn = document.createElement("button");
      completeBtn.type = "button";
      completeBtn.className = "rounded border border-green-400/40 bg-green-700/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-green-100 hover:bg-green-700/50";
      completeBtn.textContent = sourceKey === "future" ? "Let's Start" : "Done";
      completeBtn.addEventListener("click", () => {
        const sourceList = dashboardTasks[sourceKey];
        const [doneTask] = sourceList.splice(index, 1);
        if (doneTask) {
          const destinationKey = sourceKey === "future" ? "ongoing" : "completed";
          dashboardTasks[destinationKey].unshift(doneTask);
          saveDashboardTasks();
          renderTaskStatusDashboard();
        }
      });
      actions.appendChild(completeBtn);
    }

    if (sourceKey === "completed") {
      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "rounded px-1 text-sm font-bold leading-none text-red-300 opacity-0 transition-opacity duration-150 hover:text-red-200 group-hover:opacity-100 group-focus-within:opacity-100";
      deleteBtn.setAttribute("aria-label", `Delete ${item}`);
      deleteBtn.textContent = "×";
      deleteBtn.addEventListener("click", () => {
        dashboardTasks[sourceKey].splice(index, 1);
        saveDashboardTasks();
        renderTaskStatusDashboard();
      });
      actions.appendChild(deleteBtn);
    }

    li.appendChild(actions);

    listEl.appendChild(li);
  });
}

// Refresh all three dashboard task columns and their counters.
function renderTaskStatusDashboard() {
  if (ongoingTaskCountEl) ongoingTaskCountEl.textContent = String(dashboardTasks.ongoing.length);
  if (completedTaskCountEl) completedTaskCountEl.textContent = String(dashboardTasks.completed.length);
  if (futureTaskCountEl) futureTaskCountEl.textContent = String(dashboardTasks.future.length);

  renderTaskList(futureTaskListEl, dashboardTasks.future, "No future tasks", "future");
  renderTaskList(ongoingTaskListEl, dashboardTasks.ongoing, "No ongoing tasks", "ongoing");
  renderTaskList(completedTaskListEl, dashboardTasks.completed, "No completed tasks yet", "completed");
}

function addDashboardTask(sourceKey, rawValue) {
  const value = rawValue.trim();
  if (!value) return;

  dashboardTasks[sourceKey].push(value);
  saveDashboardTasks();
  renderTaskStatusDashboard();
}

// When a day is failed, this modal lets the user record which specific habits were missed.
function renderFailedItemsChecklist(dayIndex) {
  if (!failedItemsList) return;

  failedItemsList.innerHTML = "";

  dailyTaskLabels.forEach((label, itemIndex) => {
    const row = document.createElement("label");
    row.className = "flex items-center gap-3 rounded border border-blue-500/20 px-2 py-2";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "h-4 w-4 rounded border-slate-300 text-red-500 focus:ring-red-500";

    // Pre-select what was not completed in that day unless user saved custom choices.
    const hasSavedSelection = failedItems[dayIndex].some(Boolean);
    checkbox.checked = hasSavedSelection ? failedItems[dayIndex][itemIndex] : !taskChecks[dayIndex][itemIndex];

    checkbox.addEventListener("change", () => {
      failedItems[dayIndex][itemIndex] = checkbox.checked;
    });

    const text = document.createElement("span");
    text.className = "text-sm text-blue-100";
    text.textContent = `${itemIndex + 1}. ${label}`;

    row.appendChild(checkbox);
    row.appendChild(text);
    failedItemsList.appendChild(row);
  });
}

function openSlipModal(dayIndex) {
  if (!slipModal || !slipModalDayNumber) return;

  activeFailedDayIndex = dayIndex;
  slipModalDayNumber.textContent = String(dayIndex + 1);
  renderFailedItemsChecklist(dayIndex);
  slipModal.classList.remove("hidden");
  slipModal.classList.add("flex");
}

function closeSlipModal() {
  if (!slipModal) return;

  slipModal.classList.add("hidden");
  slipModal.classList.remove("flex");
  activeFailedDayIndex = null;
}

function saveActiveFailedItems() {
  if (activeFailedDayIndex === null) {
    closeSlipModal();
    return;
  }

  saveFailedItems();
  closeSlipModal();
}

let activeSuccessDayIndex = null;

// Success-day modal mirrors the daily checklist so the user can confirm what was completed.
function renderSuccessTasksChecklist(dayIndex) {
  const successTasksList = document.getElementById("successTasksList");
  if (!successTasksList) return;

  successTasksList.innerHTML = "";

  dailyTaskLabels.forEach((label, itemIndex) => {
    const row = document.createElement("label");
    row.className = "flex items-center gap-3 rounded border border-green-500/20 px-2 py-2 cursor-pointer hover:bg-green-900/20";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "h-4 w-4 rounded border-slate-300 text-green-500 focus:ring-green-500";
    checkbox.checked = taskChecks[dayIndex][itemIndex] || false;

    checkbox.addEventListener("change", () => {
      taskChecks[dayIndex][itemIndex] = checkbox.checked;
    });

    const text = document.createElement("span");
    text.className = "text-sm text-green-100";
    text.textContent = `${itemIndex + 1}. ${label}`;

    row.appendChild(checkbox);
    row.appendChild(text);
    successTasksList.appendChild(row);
  });
}

function openSuccessTasksModal(dayIndex) {
  const successTasksModal = document.getElementById("successTasksModal");
  const successTasksDayNumber = document.getElementById("successTasksDayNumber");
  if (!successTasksModal) return;

  activeSuccessDayIndex = dayIndex;
  successTasksDayNumber.textContent = String(dayIndex + 1);
  renderSuccessTasksChecklist(dayIndex);
  
  const customInput = document.getElementById("customSuccessTaskInput");
  if (customInput) customInput.value = "";

  successTasksModal.classList.remove("hidden");
  successTasksModal.classList.add("flex");
}

function closeSuccessTasksModal() {
  const successTasksModal = document.getElementById("successTasksModal");
  if (!successTasksModal) return;

  successTasksModal.classList.add("hidden");
  successTasksModal.classList.remove("flex");
  activeSuccessDayIndex = null;
}

function saveActiveSuccessTasks() {
  if (activeSuccessDayIndex === null) {
    closeSuccessTasksModal();
    return;
  }

  // Save task checks
  saveTaskChecks();

  // Dashboard task text is user-managed only via dashboard inputs/editing.
  closeSuccessTasksModal();
}

// Count only the trailing run of success days.
function calculateActiveStreak(states) {
  let streak = 0;

  for (let i = states.length - 1; i >= 0; i--) {
    if (states[i] === "success") {
      streak += 1;
      continue;
    }

    break;
  }

  return streak;
}

function updateActiveStreakDisplay() {
  if (!activeStreakCountEl) return;
  activeStreakCountEl.textContent = String(calculateActiveStreak(dayStates));
}

function updateProgressTank() {
  if (!progressTankFill || !tankSuccessText) return;
  
  // Calculate overall progress based on task completion with weightage
  // Study/Exercise tasks: 2x weight, Other tasks: 1x weight
  
  let totalWeight = 0;
  let completedWeight = 0;
  
  // Calculate weights for all days and tasks
  for (let dayIndex = 0; dayIndex < 21; dayIndex++) {
    for (let taskIndex = 0; taskIndex < DEFAULT_DAILY_TASKS.length; taskIndex++) {
      const taskLabel = dailyTaskLabels[taskIndex];
      // Study and Exercise tasks have 2x weight
      const weight = STUDY_EXERCISE_TASKS.includes(taskLabel) ? 2 : 1;
      totalWeight += weight;
      
      // Task is completed if it's checked and not marked as failed
      if (taskChecks[dayIndex][taskIndex] && !failedItems[dayIndex][taskIndex]) {
        completedWeight += weight;
      }
    }
  }
  
  // Calculate progress percentage with weighting
  const progressPercent = totalWeight > 0 ? (completedWeight / totalWeight) * 100 : 0;
  
  progressTankFill.style.height = progressPercent + "%";
  
  if (progressPercent === 100) {
    tankSuccessText.classList.remove("opacity-0");
    tankSuccessText.classList.add("opacity-100");
  } else {
    tankSuccessText.classList.add("opacity-0");
    tankSuccessText.classList.remove("opacity-100");
  }

}

// Show the full celebration state only when every day has been completed successfully.
function checkAndShowCelebration() {
  const celebrationModal = document.getElementById("celebrationModal");
  if (!celebrationModal) return;
  
  // Check if all 21 days are marked as success
  const allCompleted = dayStates.every(state => state === "success");
  
  if (allCompleted) {
    document.body.classList.add("celebration-active");
    startPageCelebrationDrops();
    celebrationModal.classList.remove("hidden");
    celebrationModal.classList.add("flex");
    createConfetti();
  } else {
    document.body.classList.remove("celebration-active");
    stopPageCelebrationDrops();
  }
}

function startPageCelebrationDrops() {
  const layer = document.getElementById("celebrationLayer");
  if (!layer || celebrationDropIntervalId !== null) return;

  const drops = ["🎉", "🎊", "🍫", "🍬", "🍭", "🏆", "✨", "⭐", "🔥", "💪"];

  celebrationDropIntervalId = setInterval(() => {
    const drop = document.createElement("span");
    drop.className = "celebration-drop";
    drop.textContent = drops[Math.floor(Math.random() * drops.length)];
    drop.style.left = `${Math.random() * 100}%`;
    drop.style.fontSize = `${18 + Math.random() * 24}px`;
    drop.style.animationDuration = `${2.6 + Math.random() * 2.4}s`;
    layer.appendChild(drop);

    setTimeout(() => {
      drop.remove();
    }, 5500);
  }, 180);
}

function stopPageCelebrationDrops() {
  const layer = document.getElementById("celebrationLayer");
  if (celebrationDropIntervalId !== null) {
    clearInterval(celebrationDropIntervalId);
    celebrationDropIntervalId = null;
  }
  if (layer) {
    layer.innerHTML = "";
  }
}

function createConfetti() {
  const confettiContainer = document.getElementById("confetti");
  if (!confettiContainer) return;
  confettiContainer.innerHTML = "";
  
  const emojis = ["🎉", "🎊", "🏆", "⭐", "🌟", "✨", "🚀", "💪", "🔥", "👏", "🎯", "💎"];
  
  for (let i = 0; i < 50; i++) {
    const confetti = document.createElement("div");
    const emoji = emojis[Math.floor(Math.random() * emojis.length)];
    confetti.textContent = emoji;
    confetti.style.position = "absolute";
    confetti.style.left = Math.random() * 100 + "%";
    confetti.style.top = "-20px";
    confetti.style.fontSize = Math.random() * 20 + 20 + "px";
    confetti.style.animation = `fall ${2 + Math.random() * 2}s linear forwards`;
    confetti.style.pointerEvents = "none";
    confettiContainer.appendChild(confetti);
  }
}

// Advance a card through the three visual states.
function nextState(current) {
  const idx = cycle.indexOf(current);
  return cycle[(idx + 1) % cycle.length];
}

function calculateDayProgress(state) {
  if (state === "success") return 1;
  if (state === "failed") return 0.5;
  return 0;
}

function getProgressLabel(state) {
  if (state === "success") return "Completed";
  if (state === "failed") return "Marked failed";
  return "Not started";
}

function getDashboardDetails(index) {
  const state = dayStates[index];
  const streakUntilDay = calculateActiveStreak(dayStates.slice(0, index + 1));
  const taskProgress = getTaskProgress(index);

  return {
    title: `Day ${index + 1}`,
    status: labels[state],
    progress: `${taskProgress.completed} / ${taskProgress.total} (${taskProgress.percent}%)`,
    streak: String(streakUntilDay),
  };
}

// Populate and open the per-day dashboard modal.
function openDayDashboard(dayIndex) {
  if (!dayDashboardModal) return;

  activeDashboardDayIndex = dayIndex;
  showMotivationToast();
  const dashboard = getDashboardDetails(dayIndex);

  if (dayDashboardTitle) dayDashboardTitle.textContent = dashboard.title;
  if (dayDashboardStatus) dayDashboardStatus.textContent = dashboard.status;
  if (dayDashboardProgress) dayDashboardProgress.textContent = dashboard.progress;
  if (dayDashboardStreak) dayDashboardStreak.textContent = dashboard.streak;

  renderDayTaskChecklist(dayIndex);
  updateDashboardTaskProgress(dayIndex);
  renderProgressNotes(dayIndex);
  
  if (progressNoteInput) progressNoteInput.value = "";

  dayDashboardModal.classList.remove("hidden");
  dayDashboardModal.classList.add("flex");
}

function closeDayDashboard() {
  if (!dayDashboardModal) return;

  dayDashboardModal.classList.add("hidden");
  dayDashboardModal.classList.remove("flex");
  activeDashboardDayIndex = null;
}

function resetChallenge() {
  if (!confirm("Are you sure you want to reset the challenge? Challenge progress will be lost, but dashboard tasks will be kept. Day 1 will start from today.")) {
    return;
  }

  // Clear localStorage
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(FAILED_ITEMS_KEY);
  localStorage.removeItem(TASK_CHECKS_KEY);
  localStorage.removeItem(TASK_LABELS_KEY);
  localStorage.removeItem(PROGRESS_NOTES_KEY);
  localStorage.removeItem(VISIT_STREAK_KEY);

  // Reset all arrays
  for (let i = 0; i < dayStates.length; i++) {
    dayStates[i] = "unattempted";
    progressNotes[i] = [];
    for (let j = 0; j < taskChecks[i].length; j++) {
      taskChecks[i][j] = false;
      failedItems[i][j] = false;
    }
  }

  // Reset daily task labels to defaults
  for (let i = 0; i < dailyTaskLabels.length; i++) {
    dailyTaskLabels[i] = DEFAULT_DAILY_TASKS[i];
  }

  // Update challenge start date to today
  const today = new Date();
  challengeStartDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  saveChallengeStartDate();

  // Close any open modals
  closeDayDashboard();
  closeSlipModal();

  // Refresh UI
  updateCurrentDateTime();
  updateVisitStreak();
  render();
  displayDailyQuote();
}

// Main renderer for the 21 day cards and all derived dashboard widgets.
function render() {
  if (!grid) return;

  grid.innerHTML = "";

  dayStates.forEach((state, index) => {
    const card = document.createElement("article");
    card.className = [
      "jarvis-card relative rounded-xl p-5 pr-10 pb-6 text-left",
      "transition-transform duration-150 hover:-translate-y-0.5",
      "focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-slate-500",
      styles[state],
    ].join(" ");

    const cardDate = cardDateFormatter.format(getCardDate(index));

    card.innerHTML = `
      <div class="flex flex-col gap-1">
        <h2 class="text-lg font-bold sm:text-xl">Day ${index + 1}</h2>
        <p class="text-xs font-semibold uppercase tracking-[0.15em]">${cardDate}</p>
      </div>
      <button
        type="button"
        data-open-day="${index}"
        aria-label="Open Day ${index + 1} dashboard"
        class="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full border border-blue-300 bg-blue-100 text-blue-600 hover:bg-blue-200 transition focus:outline-none focus:ring-2 focus:ring-blue-400"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" class="h-4 w-4 fill-none stroke-current stroke-2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M14 5h5v5" />
          <path stroke-linecap="round" stroke-linejoin="round" d="M10 14 19 5" />
          <path stroke-linecap="round" stroke-linejoin="round" d="M19 14v5h-5" />
          <path stroke-linecap="round" stroke-linejoin="round" d="M5 10v9h9" />
        </svg>
      </button>
    `;

    if (pendingCardAnimation && pendingCardAnimation.index === index) {
      if (pendingCardAnimation.state === "success") {
        card.classList.add("card-celebration");
      } else if (pendingCardAnimation.state === "failed") {
        card.classList.add("card-failed-state");
      }
    }

    card.addEventListener("click", () => {
      // Clicking a card cycles the day state and then re-renders the whole grid.
      dayStates[index] = nextState(dayStates[index]);
      const newState = dayStates[index];
      saveDayStates();

      // Defer animation to the newly rendered card element.
      pendingCardAnimation = { index, state: newState };

      render();

      if (activeDashboardDayIndex === index) {
        openDayDashboard(index);
      }

      if (newState === "success") {
        openSuccessTasksModal(index);
      } else if (newState === "failed") {
        showFailureEncouragement();
      }
    });

    const openButton = card.querySelector("[data-open-day]");
    if (openButton) {
      openButton.addEventListener("click", (event) => {
        event.stopPropagation();
        openDayDashboard(index);
      });
    }

    grid.appendChild(card);
  });

  pendingCardAnimation = null;

  updateActiveStreakDisplay();
  updateProgressTank();
  renderTaskStatusDashboard();
  
  // Check if all days are completed
  checkAndShowCelebration();
}

function displayDailyQuote() {
  if (!dailyQuoteEl) return;
  const quote = motivationMessages[Math.floor(Math.random() * motivationMessages.length)];
  dailyQuoteEl.textContent = `"${quote}"`;
}

if (slipModalCancel) {
  slipModalCancel.addEventListener("click", closeSlipModal);
}

if (slipModalSave) {
  slipModalSave.addEventListener("click", saveActiveFailedItems);
}

if (slipModal) {
  slipModal.addEventListener("click", (event) => {
    if (event.target === slipModal) {
      closeSlipModal();
    }
  });
}

const successTasksModal = document.getElementById("successTasksModal");
const successTasksCancel = document.getElementById("successTasksCancel");
const successTasksSave = document.getElementById("successTasksSave");
const customSuccessTaskInput = document.getElementById("customSuccessTaskInput");

if (successTasksCancel) {
  successTasksCancel.addEventListener("click", closeSuccessTasksModal);
}

if (successTasksSave) {
  successTasksSave.addEventListener("click", saveActiveSuccessTasks);
}

if (successTasksModal) {
  successTasksModal.addEventListener("click", (event) => {
    if (event.target === successTasksModal) {
      closeSuccessTasksModal();
    }
  });
}

if (customSuccessTaskInput) {
  customSuccessTaskInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      saveActiveSuccessTasks();
    }
  });
}

if (dayDashboardClose) {
  dayDashboardClose.addEventListener("click", closeDayDashboard);
}

if (dayDashboardModal) {
  dayDashboardModal.addEventListener("click", (event) => {
    if (event.target === dayDashboardModal) {
      closeDayDashboard();
    }
  });
}

if (progressNoteInput) {
  progressNoteInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && activeDashboardDayIndex !== null) {
      const note = progressNoteInput.value.trim();
      if (note) {
        addProgressNote(activeDashboardDayIndex, note);
        progressNoteInput.value = "";
      }
    }
  });
}

if (addOngoingTaskBtn && ongoingTaskInput) {
  addOngoingTaskBtn.addEventListener("click", () => {
    addDashboardTask("ongoing", ongoingTaskInput.value);
    ongoingTaskInput.value = "";
    ongoingTaskInput.focus();
  });

  ongoingTaskInput.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    addDashboardTask("ongoing", ongoingTaskInput.value);
    ongoingTaskInput.value = "";
  });
}

if (addFutureTaskBtn && futureTaskInput) {
  addFutureTaskBtn.addEventListener("click", () => {
    addDashboardTask("future", futureTaskInput.value);
    futureTaskInput.value = "";
    futureTaskInput.focus();
  });

  futureTaskInput.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    addDashboardTask("future", futureTaskInput.value);
    futureTaskInput.value = "";
  });
}

if (resetBtn) {
  resetBtn.addEventListener("click", resetChallenge);
}

// Export data as JSON
function exportData() {
  const exportObject = {
    timestamp: new Date().toISOString(),
    dayStates,
    taskChecks,
    failedItems,
    dailyTaskLabels,
    progressNotes,
    dashboardTasks: JSON.parse(localStorage.getItem(DASHBOARD_TASKS_KEY) || '{"future":[],"ongoing":[],"completed":[]}'),
    startDate: localStorage.getItem(START_DATE_KEY),
    visitStreak: localStorage.getItem(VISIT_STREAK_KEY),
  };
  
  const dataStr = JSON.stringify(exportObject, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `discipline-challenge-backup-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  console.log('✅ Data exported successfully');
}

// Import data from JSON
function importData(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const importedData = JSON.parse(e.target.result);
      
      // Restore all data
      dayStates.length = 0;
      dayStates.push(...importedData.dayStates);
      
      taskChecks.length = 0;
      taskChecks.push(...importedData.taskChecks);
      
      failedItems.length = 0;
      failedItems.push(...importedData.failedItems);
      
      dailyTaskLabels.length = 0;
      dailyTaskLabels.push(...importedData.dailyTaskLabels);
      
      progressNotes.length = 0;
      progressNotes.push(...importedData.progressNotes);
      
      // Save to localStorage
      saveDayStates();
      saveFailedItems();
      saveTaskChecks();
      saveTaskLabels();
      saveProgressNotes();
      
      if (importedData.startDate) {
        localStorage.setItem(START_DATE_KEY, importedData.startDate);
      }
      if (importedData.visitStreak) {
        localStorage.setItem(VISIT_STREAK_KEY, importedData.visitStreak);
      }
      if (importedData.dashboardTasks) {
        localStorage.setItem(DASHBOARD_TASKS_KEY, JSON.stringify(importedData.dashboardTasks));
      }
      
      // Reload the UI
      location.reload();
      console.log('✅ Data imported successfully');
    } catch (error) {
      console.error('❌ Error importing data:', error);
      alert('Error importing data. Please check the file format.');
    }
  };
  reader.readAsText(file);
}

if (exportBtn) {
  exportBtn.addEventListener("click", exportData);
}

if (importBtn) {
  importBtn.addEventListener("click", () => {
    fileImportInput.click();
  });
}

if (fileImportInput) {
  fileImportInput.addEventListener("change", (e) => {
    if (e.target.files.length > 0) {
      importData(e.target.files[0]);
      e.target.value = ''; // Reset input
    }
  });
}

if (backgroundAudio) {
  backgroundAudio.volume = 0.35;
  backgroundAudio.loop = true;
  backgroundAudio.muted = false;
}

if (musicToggleBtn && backgroundAudio) {
  // Browsers require user interaction before audio can start, so the button controls playback.
  musicToggleBtn.textContent = "Play";
  
  musicToggleBtn.addEventListener("click", async () => {
    if (!backgroundAudio.paused) {
      backgroundAudio.pause();
      musicToggleBtn.textContent = "Play";
      return;
    }

    try {
      backgroundAudio.muted = false;
      await backgroundAudio.play();
      musicToggleBtn.textContent = "Pause";
    } catch (error) {
      console.error("Playback error:", error);
    }
  });
}



// App bootstrap: restore saved state, start timers, and render the initial UI.
const celebrationCloseBtn = document.getElementById("celebrationCloseBtn");
const celebrationModal = document.getElementById("celebrationModal");

if (celebrationCloseBtn) {
  celebrationCloseBtn.addEventListener("click", () => {
    if (celebrationModal) {
      celebrationModal.classList.add("hidden");
      celebrationModal.classList.remove("flex");
    }
  });
}

// Close celebration modal on click outside
if (celebrationModal) {
  celebrationModal.addEventListener("click", (event) => {
    if (event.target === celebrationModal) {
      celebrationModal.classList.add("hidden");
      celebrationModal.classList.remove("flex");
    }
  });
}

loadDayStates();
loadFailedItems();
loadTaskChecks();
loadTaskLabels();
loadProgressNotes();
loadChallengeStartDate();
loadDashboardTasks();
updateCurrentDateTime();
updateVisitStreak();
rotateProgressPushQuote();
setInterval(rotateProgressPushQuote, 5200);
setInterval(updateCurrentDateTime, 1000);
render();
displayDailyQuote();
