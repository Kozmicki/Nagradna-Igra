const screens = {
  welcome: document.querySelector('#welcome-screen'),
  matches: document.querySelector('#matches-screen'),
  email: document.querySelector('#email-screen'),
  thanks: document.querySelector('#thanks-screen')
};
const stepLabel = document.querySelector('#step-indicator');
const progressBar = document.querySelector('#progress .progress-bar');
const matchList = document.querySelector('#matches-list');
const matchesInfo = document.querySelector('#matches-info');
const startButton = document.querySelector('#start-game');
const nextButton = document.querySelector('#to-email');
const previousButton = document.querySelector('#back-to-welcome');
const emailForm = document.querySelector('#email-form');
const emailError = document.querySelector('#email-error');
const submitButton = document.querySelector('#submit-predictions');
const adminLink = document.querySelector('#admin-link');

let matches = [];
let matchDay = '';
let currentMatchIndex = 0;
let predictionsByMatch = new Map();

fetch('/api/admin/session')
  .then(response => {
    if (!response.ok) throw new Error('Provjera administratorske sesije nije uspjela.');
    return response.json();
  })
  .then(session => {
    if (session.authenticated === true) adminLink.classList.remove('d-none');
  })
  .catch(error => console.error(error));

function getLocalDay() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function showScreen(name) {
  Object.entries(screens).forEach(([key, element]) => element.classList.toggle('d-none', key !== name));
  const progress = { welcome: 25, matches: 50, email: 75, thanks: 100 };
  const labels = { welcome: 'DOBRODOŠLI', matches: 'UTAKMICE', email: 'EMAIL', thanks: 'GOTOVO' };
  progressBar.className = `progress-bar step-${name}`;
  stepLabel.textContent = labels[name];
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function formatTime(value) {
  return new Intl.DateTimeFormat('hr-HR', { hour: '2-digit', minute: '2-digit' }).format(new Date(value));
}

function renderMatches() {
  matchList.replaceChildren();
  if (matches.length === 0) {
    matchList.innerHTML = '<div class="empty-state">Trenutačno nema utakmica u ponudi.</div>';
    nextButton.disabled = true;
    return;
  }
  const match = matches[currentMatchIndex];
  const savedPrediction = predictionsByMatch.get(match._id);
  const card = document.createElement('article');
  card.className = `match-card match-slide${match.predictionOpen ? '' : ' match-card-closed'}`;
  card.innerHTML = `
    <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
      <span class="match-meta">UTAKMICA ${String(currentMatchIndex + 1).padStart(2, '0')} / ${matches.length}</span>
      <span class="match-meta">Početak ${formatTime(match.startsAt)}</span>
    </div>
    <div class="d-flex align-items-center justify-content-between gap-2">
      <span class="team-name">${escapeHtml(match.homeTeam)}</span>
      ${match.predictionOpen
        ? `<div class="d-flex align-items-center gap-2">
            <input class="form-control score-input" type="number" min="0" max="99" step="1" inputmode="numeric" aria-label="Golovi ${escapeHtml(match.homeTeam)}" data-side="home" value="${savedPrediction?.home ?? ''}" required>
            <span class="score-separator">:</span>
            <input class="form-control score-input" type="number" min="0" max="99" step="1" inputmode="numeric" aria-label="Golovi ${escapeHtml(match.awayTeam)}" data-side="away" value="${savedPrediction?.away ?? ''}" required>
          </div>`
        : '<span class="badge text-bg-light">Prognoziranje je zatvoreno</span>'
      }
      <span class="team-name text-end">${escapeHtml(match.awayTeam)}</span>
    </div>`;
  matchList.append(card);

  const isLastMatch = currentMatchIndex === matches.length - 1;
  nextButton.disabled = isLastMatch && !match.predictionOpen && predictionsByMatch.size === 0;
  nextButton.textContent = match.predictionOpen
    ? isLastMatch ? 'Prihvati i nastavi na email' : 'Prihvati rezultat i nastavi'
    : isLastMatch ? 'Nastavi na email' : 'Sljedeća utakmica';
  previousButton.textContent = currentMatchIndex === 0 ? 'Natrag' : 'Prethodna utakmica';
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

async function readResponse(response) {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || 'Došlo je do pogreške. Pokušajte ponovno.');
  return body;
}

startButton.addEventListener('click', async () => {
  startButton.disabled = true;
  startButton.textContent = 'Učitavanje…';
  const errorBox = document.querySelector('#matches-error');
  errorBox.classList.add('d-none');
  try {
    matchDay = getLocalDay();
    const result = await readResponse(await fetch(`/api/contest?day=${encodeURIComponent(matchDay)}`));
    matches = result.matches;
    currentMatchIndex = 0;
    predictionsByMatch = new Map();
    renderMatches();
    const hasOpenMatches = matches.some(match => match.predictionOpen);
    matchesInfo.textContent = matches.length > 0 && !hasOpenMatches
      ? 'Sve utakmice koje još nisu počele već su zaključane za prognoziranje.'
      : '';
    matchesInfo.classList.toggle('d-none', !matchesInfo.textContent);
    showScreen('matches');
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.classList.remove('d-none');
    showScreen('matches');
  } finally {
    startButton.disabled = false;
    startButton.innerHTML = 'Započni igru <span aria-hidden="true">→</span>';
  }
});

nextButton.addEventListener('click', () => {
  const match = matches[currentMatchIndex];
  if (!match) return;

  if (match.predictionOpen) {
    const homeInput = matchList.querySelector('[data-side="home"]');
    const awayInput = matchList.querySelector('[data-side="away"]');
    if (
      !homeInput ||
      !awayInput ||
      homeInput.value === '' ||
      awayInput.value === '' ||
      !homeInput.validity.valid ||
      !awayInput.validity.valid
    ) {
      document.querySelector('#matches-error').textContent = 'Unesi rezultat od 0 do 99 za obje ekipe.';
      document.querySelector('#matches-error').classList.remove('d-none');
      (homeInput?.value === '' || !homeInput?.validity.valid ? homeInput : awayInput)?.focus();
      return;
    }
    predictionsByMatch.set(match._id, {
      home: Number(homeInput.value),
      away: Number(awayInput.value)
    });
  }

  document.querySelector('#matches-error').classList.add('d-none');
  if (currentMatchIndex < matches.length - 1) {
    currentMatchIndex += 1;
    renderMatches();
    return;
  }
  if (predictionsByMatch.size > 0) {
    showScreen('email');
    document.querySelector('#participant-email').focus();
  }
});

previousButton.addEventListener('click', () => {
  if (currentMatchIndex > 0) {
    currentMatchIndex -= 1;
    renderMatches();
    return;
  }
  showScreen('welcome');
});
document.querySelector('#back-to-matches').addEventListener('click', () => {
  showScreen('matches');
  renderMatches();
});

emailForm.addEventListener('submit', async event => {
  event.preventDefault();
  emailError.textContent = '';
  if (!emailForm.reportValidity()) return;

  const predictions = matches.filter(match => predictionsByMatch.has(match._id)).map(match => ({
    matchId: match._id,
    ...predictionsByMatch.get(match._id)
  }));
  submitButton.disabled = true;
  submitButton.textContent = 'Šaljem…';
  try {
    const email = document.querySelector('#participant-email').value.trim();
    await readResponse(await fetch('/api/predictions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ day: matchDay, email, predictions })
    }));
    showScreen('thanks');
  } catch (error) {
    emailError.textContent = error.message;
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = 'Pošalji prognoze <span aria-hidden="true">→</span>';
  }
});
