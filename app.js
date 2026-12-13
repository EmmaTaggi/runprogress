
// Presentation navigation: home, solution, and takeaways are separate screens.
const homeScreen = document.getElementById("home-screen");
const solutionScreen = document.getElementById("tracker");
const takeawaysScreen = document.getElementById("did-it-work");
function showPresentationScreen(screen) {
  [homeScreen, solutionScreen, takeawaysScreen].forEach(item => item.classList.remove("active"));
  screen.classList.add("active");
  window.scrollTo({top: 0, behavior: "smooth"});
}
document.querySelector(".solution-card").addEventListener("click", event => {
  event.preventDefault();
  showPresentationScreen(solutionScreen);
  history.replaceState(null, "", "#tracker");
});
document.querySelector(".takeaway-card").addEventListener("click", event => {
  event.preventDefault();
  showPresentationScreen(takeawaysScreen);
  history.replaceState(null, "", "#did-it-work");
});
// Use event delegation so the Back Home buttons always work.
document.addEventListener("click", event => {
  const backButton = event.target.closest("[data-back-home]");
  if (!backButton) return;
  event.preventDefault();
  showPresentationScreen(homeScreen);
  history.replaceState(null, "", window.location.pathname + window.location.search + "#home");
});

const STORAGE_KEY = "runprogress-workouts-v1";
const form = document.getElementById("workout-form");
const dateInput = document.getElementById("workout-date");
const message = document.getElementById("form-message");
let workouts = loadWorkouts();

function loadWorkouts() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}
function saveWorkouts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(workouts));
}
function paceFor(workout) {
  return workout.duration / workout.distance;
}
function formatPace(value) {
  if (!Number.isFinite(value) || value <= 0) return "—";
  const minutes = Math.floor(value);
  const seconds = Math.round((value - minutes) * 60);
  return minutes + ":" + String(seconds).padStart(2, "0") + " /km";
}
function formatDuration(value) {
  const totalSeconds = Math.round(value * 60);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes + ":" + String(seconds).padStart(2, "0");
}
function render() {
  const totalDistance = workouts.reduce((sum, w) => sum + w.distance, 0);
  const totalTime = workouts.reduce((sum, w) => sum + w.duration, 0);
  document.getElementById("total-distance").innerHTML = totalDistance.toFixed(1) + " <small>km</small>";
  document.getElementById("total-workouts").textContent = workouts.length;
  document.getElementById("average-pace").textContent = totalDistance ? formatPace(totalTime / totalDistance) : "—";
  document.getElementById("history-count").textContent = workouts.length + (workouts.length === 1 ? " session" : " sessions");
  document.getElementById("chart-total").textContent = totalDistance.toFixed(1) + " km recorded";
  const list = document.getElementById("workout-list");
  const sorted = [...workouts].sort((a, b) => b.date.localeCompare(a.date));
  if (!sorted.length) {
    list.innerHTML = '<tr><td colspan="6" class="empty-row">Your workouts will appear here after you add one.</td></tr>';
  } else {
    list.innerHTML = sorted.map(w => {
      const date = new Date(w.date + "T12:00:00").toLocaleDateString(undefined, {month:"short", day:"numeric", year:"numeric"});
      return '<tr><td>' + date + '</td><td>' + escapeHtml(w.type) + '</td><td>' + w.distance.toFixed(1) + ' km</td><td>' + formatDuration(w.duration) + '</td><td>' + formatPace(paceFor(w)) + '</td><td><button class="delete-button" type="button" data-delete="' + escapeHtml(w.id) + '" aria-label="Delete workout">Delete</button></td></tr>';
    }).join("");
  }
  renderChart();
}
function renderChart() {
  const chart = document.getElementById("weekly-chart");
  const now = new Date();
  const startOfThisWeek = new Date(now);
  startOfThisWeek.setHours(0,0,0,0);
  startOfThisWeek.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const weeks = [];
  for (let i = 5; i >= 0; i--) {
    const start = new Date(startOfThisWeek);
    start.setDate(start.getDate() - i * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const km = workouts.filter(w => {
      const d = new Date(w.date + "T12:00:00");
      return d >= start && d < end;
    }).reduce((sum, w) => sum + w.distance, 0);
    weeks.push({label: start.toLocaleDateString(undefined,{month:"short",day:"numeric"}), km});
  }
  const max = Math.max(1, ...weeks.map(w => w.km));
  chart.innerHTML = weeks.map(w => '<div class="bar-group"><span class="bar-value">' + (w.km ? w.km.toFixed(1) : "") + '</span><div class="bar" style="height:' + (w.km ? Math.max(5, w.km / max * 125) : 3) + 'px"></div><span class="bar-label">' + w.label + '</span></div>').join("");
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
dateInput.value = new Date().toISOString().slice(0,10);
form.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(form);
  const distance = Number(data.get("distance"));
  const minutes = Number(data.get("minutes"));
  const seconds = Number(data.get("seconds"));
  const duration = minutes + seconds / 60;
  if (!Number.isFinite(distance) || distance <= 0 || !Number.isFinite(minutes) || minutes < 0 || !Number.isInteger(minutes) || !Number.isFinite(seconds) || seconds < 0 || seconds > 59 || !Number.isInteger(seconds) || duration <= 0) {
    message.textContent = "Enter a valid distance and time. Seconds must be between 0 and 59.";
    return;
  }
  workouts.push({
    id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()),
    date: String(data.get("date")),
    type: String(data.get("type")),
    distance,
    duration
  });
  saveWorkouts();
  render();
  form.reset();
  dateInput.value = new Date().toISOString().slice(0,10);
  message.textContent = "Workout saved. Nice work!";
});
document.getElementById("workout-list").addEventListener("click", event => {
  const button = event.target.closest("[data-delete]");
  if (!button) return;
  workouts = workouts.filter(w => w.id !== button.dataset.delete);
  saveWorkouts();
  render();
  message.textContent = "Workout deleted.";
});
render();
