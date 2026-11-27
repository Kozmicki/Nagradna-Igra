const loginPanel = document.querySelector('#login-panel');
const dashboard = document.querySelector('#dashboard');
const loginForm = document.querySelector('#login-form');
const matchDayInput = document.querySelector('#match-day');
const matchForm = document.querySelector('#match-form');
const matchList = document.querySelector('#admin-matches');
const messageBox = document.querySelector('#dashboard-message');
const logoutButton = document.querySelector('#logout-button');
const userLink = document.querySelector('#user-link');
const addMatchButton = document.querySelector('#add-match-button');
const winnerDrawStatus = document.querySelector('#winner-draw-status');
const expandedParticipants = new Set();
const winnerDrawsInProgress = new Set();

function localDay() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function showMessage(message, type = 'success') {
  messageBox.textContent = message;
  messageBox.className = `alert alert-${type}`;
}

function toLocalDateTimeInput(value) {
  const date = new Date(value);
  const pad = number => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
    credentials: 'same-origin'
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && url !== '/api/admin/login') showLogin();
    const error = new Error(body.error || 'Došlo je do pogreške.');
    error.status = response.status;
    throw error;
  }
  return body;
}

function showLogin() {
  loginPanel.classList.remove('d-none');
  dashboard.classList.add('d-none');
  logoutButton.classList.add('d-none');
  userLink.classList.add('d-none');
}

function showDashboard() {
  loginPanel.classList.add('d-none');
  dashboard.classList.remove('d-none');
  logoutButton.classList.remove('d-none');
  userLink.classList.remove('d-none');
}

async function loadDashboard() {
  const day = matchDayInput.value;
  const [settings, matchData, leaderboard] = await Promise.all([
    request('/api/admin/settings'),
    request(`/api/admin/matches?day=${encodeURIComponent(day)}`),
    request(`/api/admin/leaderboard?day=${encodeURIComponent(day)}`)
  ]);
  if (matchDayInput.value !== day) return;
  document.querySelector('#close-minutes').value = settings.predictionsCloseMinutes;
  renderMatches(matchData.matches, matchData.entryLocked);
  renderLeaderboard(leaderboard);
  if (!leaderboard.winner && leaderboard.resultsComplete && leaderboard.perfect.length > 0) {
    void drawWinnerAutomatically(day, leaderboard.perfect.map(user => user.email));
  }
}

function renderMatches(matches, entryLocked) {
  document.querySelector('#match-count').textContent = `${matches.length} od 10 utakmica`;
  const atLimit = matches.length >= 10;
  addMatchButton.disabled = atLimit || entryLocked;
  matchForm.querySelectorAll('input').forEach(input => {
    input.disabled = entryLocked || atLimit;
  });
  const entryStatus = document.querySelector('#match-entry-status');
  if (entryLocked) {
    entryStatus.textContent = 'Unos utakmica je zaključan jer je počela najkasnija utakmica.';
    entryStatus.className = 'alert alert-warning small mt-2 mb-0';
  } else if (atLimit) {
    entryStatus.textContent = 'Dosegnut je dnevni limit od 10 utakmica.';
    entryStatus.className = 'alert alert-info small mt-2 mb-0';
  } else {
    entryStatus.textContent = 'Utakmice možeš dodavati dok najkasnija još nije počela.';
    entryStatus.className = 'small mt-2 mb-0 text-secondary';
  }
  matchList.replaceChildren();
  if (matches.length === 0) {
    matchList.innerHTML = '<div class="empty-state">Nema dodanih utakmica za odabrani datum. Dodaj prvu utakmicu ispod.</div>';
    return;
  }

  matches.forEach(match => {
    const started = new Date(match.startsAt) <= new Date();
    const result = match.result;
    const card = document.createElement('article');
    card.className = 'admin-match';
    card.innerHTML = `
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          ${started
            ? `<div class="admin-team">${escapeHtml(match.homeTeam)} <span class="text-secondary">—</span> ${escapeHtml(match.awayTeam)}</div>
              <div class="admin-match-time">${new Intl.DateTimeFormat('hr-HR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(match.startsAt))}</div>`
            : `<div class="row g-2">
                <div class="col-12 col-md-4"><label class="form-label small fw-semibold" for="home-team-${match._id}">Domaća ekipa</label><input id="home-team-${match._id}" class="form-control form-control-sm" maxlength="80" value="${escapeHtml(match.homeTeam)}"></div>
                <div class="col-12 col-md-4"><label class="form-label small fw-semibold" for="away-team-${match._id}">Gostujuća ekipa</label><input id="away-team-${match._id}" class="form-control form-control-sm" maxlength="80" value="${escapeHtml(match.awayTeam)}"></div>
                <div class="col-12 col-md-4"><label class="form-label small fw-semibold" for="starts-at-${match._id}">Početak utakmice</label><input id="starts-at-${match._id}" class="form-control form-control-sm" type="datetime-local" value="${toLocalDateTimeInput(match.startsAt)}"></div>
                <div class="col-12 match-status-note">Utakmica je u ponudi. Stvarni rezultat možeš unijeti nakon početka.</div>
              </div>`
          }
        </div>
        <div class="match-actions align-items-center">
          ${started ? `
            <span class="result-label">Stvarni rezultat</span>
            <label class="visually-hidden" for="home-${match._id}">Stvarni rezultat domaćina</label>
            <input id="home-${match._id}" class="form-control result-input" type="number" min="0" max="99" step="1" value="${result ? result.home : ''}" placeholder="0">
            <span class="text-secondary">:</span>
            <label class="visually-hidden" for="away-${match._id}">Stvarni rezultat gosta</label>
            <input id="away-${match._id}" class="form-control result-input" type="number" min="0" max="99" step="1" value="${result ? result.away : ''}" placeholder="0">
            <button class="btn btn-sm btn-primary" data-action="result" data-id="${match._id}">${result ? 'Ažuriraj rezultat' : 'Spremi rezultat'}</button>
            ${result ? '<span class="badge text-bg-success">Spremljeno</span>' : '<span class="badge text-bg-light">Čeka unos rezultata</span>'}
            ${result ? `<button class="btn btn-sm btn-outline-danger" data-action="delete" data-played="true" data-id="${match._id}">Ukloni odigranu utakmicu</button>` : ''}
          ` : `<div class="match-actions"><span class="badge text-bg-info">U ponudi · čeka početak</span>
              <button class="btn btn-sm btn-primary" data-action="details" data-id="${match._id}">Spremi podatke</button>
              <button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${match._id}">Obriši</button></div>`}
        </div>
      </div>`;
    matchList.append(card);
  });
}

function renderLeaderboard(data) {
  document.querySelector('#participant-count').textContent = `${data.participantCount} sudionika`;
  document.querySelector('#results-status').textContent = data.matchCount === 0
    ? 'Za ovaj datum još nema utakmica.'
    : data.resultsComplete
      ? 'Svi stvarni rezultati su uneseni.'
      : 'Stvarne rezultate možeš unijeti nakon početka pojedine utakmice.';

  const perfectList = document.querySelector('#perfect-list');
  const missedList = document.querySelector('#missed-list');
  if (!data.resultsComplete) {
    perfectList.textContent = 'Prikazat će se nakon unosa svih rezultata.';
    missedList.textContent = 'Prikazat će se nakon unosa svih rezultata.';
  } else {
    perfectList.textContent = data.perfect.length
      ? data.perfect.map(user => user.email).join('\n')
      : 'Još nema sudionika koji su sve pogodili.';
    missedList.textContent = data.allMissed.length
      ? data.allMissed.map(user => user.email).join('\n')
      : 'Nema sudionika s nula pogođenih rezultata.';
  }

  winnerDrawStatus.className = 'winner-status mt-2';
  if (data.winner) {
    const drawnAt = data.winner.drawnAt
      ? new Intl.DateTimeFormat('hr-HR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(data.winner.drawnAt))
      : '';
    winnerDrawStatus.classList.add('is-winner');
    winnerDrawStatus.textContent = `Pobjednik: ${data.winner.email}${drawnAt ? ` · izvučen ${drawnAt}` : ''}`;
  } else {
    winnerDrawStatus.textContent = !data.resultsComplete
      ? 'Pobjednik će se odabrati automatski nakon unosa svih rezultata.'
      : data.perfect.length === 0
        ? 'Nema sudionika koji su sve pogodili.'
        : 'Automatsko izvlačenje pobjednika...';
  }

  const body = document.querySelector('#leaderboard-body');
  body.replaceChildren();
  if (data.leaderboard.length === 0) {
    body.innerHTML = '<tr><td colspan="4" class="text-secondary">Nema sudionika za ovaj datum.</td></tr>';
    return;
  }
  data.leaderboard.forEach((user, index) => {
    const row = document.createElement('tr');
    const scoreClass = user.correctCount === 0 && data.resultsComplete
      ? 'zero'
      : data.resultsComplete && user.correctCount === user.totalMatches ? 'complete' : '';
    const comparisonRows = user.comparisons.map(comparison => {
      const predictionHomeId = `prediction-home-${user.participantId}-${comparison.matchId}`;
      const predictionAwayId = `prediction-away-${user.participantId}-${comparison.matchId}`;
      const prediction = `${comparison.prediction.home} : ${comparison.prediction.away}`;
      const result = comparison.result ? `${comparison.result.home} : ${comparison.result.away}` : 'Čeka unos stvarnog rezultata';
      const status = comparison.correct === null
        ? '<span class="badge text-bg-light">Čeka unos rezultata</span>'
        : comparison.correct
          ? '<span class="badge text-bg-success">Pogođeno</span>'
          : '<span class="badge text-bg-danger">Nije pogođeno</span>';
      return `<div class="comparison-row">
        <span class="comparison-match">${escapeHtml(comparison.homeTeam)} — ${escapeHtml(comparison.awayTeam)}</span>
        <div class="prediction-editor">
          <label class="form-label mb-0" for="${predictionHomeId}">Prognoza</label>
          <input id="${predictionHomeId}" class="form-control prediction-input" type="number" min="0" max="99" step="1" value="${comparison.prediction.home}" aria-label="Prognozirani golovi domaćina">
          <span>:</span>
          <input id="${predictionAwayId}" class="form-control prediction-input" type="number" min="0" max="99" step="1" value="${comparison.prediction.away}" aria-label="Prognozirani golovi gosta">
          <button class="btn btn-sm btn-outline-primary" data-action="prediction" data-participant-id="${user.participantId}" data-match-id="${comparison.matchId}">Spremi</button>
          <button class="btn btn-sm btn-outline-danger" data-action="remove-prediction" data-participant-id="${user.participantId}" data-match-id="${comparison.matchId}">Ukloni</button>
        </div>
        <span>Stvarno <strong>${result}</strong></span>
        ${status}
      </div>`;
    }).join('');
    row.innerHTML = `
      <td class="fw-semibold">${index + 1}</td>
      <td>
        <details class="prediction-details" data-participant-id="${user.participantId}" ${expandedParticipants.has(user.participantId) ? 'open' : ''}>
          <summary>${escapeHtml(user.email)} <span class="details-hint">usporedi prognoze</span></summary>
          <div class="comparison-list">${comparisonRows}</div>
        </details>
      </td>
      <td><span class="score-badge ${scoreClass}">${user.correctCount} / ${user.totalMatches}</span></td>
      <td>${new Intl.DateTimeFormat('hr-HR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(user.submittedAt))}</td>`;
    body.append(row);
    const details = row.querySelector('details');
    details.addEventListener('toggle', () => {
      if (details.open) expandedParticipants.add(user.participantId);
      else expandedParticipants.delete(user.participantId);
    });
  });
}

function animateWinnerDraw(candidateEmails, winnerEmail) {
  if (candidateEmails.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    winnerDrawStatus.className = 'winner-status mt-2 is-winner';
    winnerDrawStatus.textContent = `Pobjednik: ${winnerEmail}`;
    return Promise.resolve();
  }

  winnerDrawStatus.className = 'winner-status mt-2 is-drawing';
  let index = 0;
  return new Promise(resolve => {
    const intervalId = window.setInterval(() => {
      winnerDrawStatus.textContent = candidateEmails[index % candidateEmails.length];
      index += 1;
    }, 90);
    window.setTimeout(() => {
      window.clearInterval(intervalId);
      winnerDrawStatus.className = 'winner-status mt-2 is-winner';
      winnerDrawStatus.textContent = `Pobjednik: ${winnerEmail}`;
      resolve();
    }, 1500);
  });
}

async function drawWinnerAutomatically(day, candidateEmails) {
  if (winnerDrawsInProgress.has(day)) return;
  winnerDrawsInProgress.add(day);
  try {
    const { winner } = await request('/api/admin/leaderboard/winner', {
      method: 'POST',
      body: JSON.stringify({ day })
    });
    if (matchDayInput.value !== day) return;
    await animateWinnerDraw(candidateEmails, winner.email);
    showMessage(`Pobjednik nagradne igre je ${winner.email}.`);
    await loadDashboard();
  } catch (error) {
    if (matchDayInput.value === day) {
      winnerDrawStatus.className = 'winner-status mt-2';
      winnerDrawStatus.textContent = 'Automatsko izvlačenje nije uspjelo.';
      showMessage(error.message, 'danger');
    }
  } finally {
    winnerDrawsInProgress.delete(day);
  }
}

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  const button = document.querySelector('#login-button');
  const error = document.querySelector('#login-error');
  error.textContent = '';
  button.disabled = true;
  try {
    await request('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({
        username: document.querySelector('#username').value,
        password: document.querySelector('#password').value
      })
    });
    showDashboard();
    await loadDashboard();
  } catch (exception) {
    error.textContent = exception.message;
  } finally {
    button.disabled = false;
  }
});

matchDayInput.value = localDay();
matchDayInput.addEventListener('change', () => loadDashboard().catch(error => showMessage(error.message, 'danger')));

window.setInterval(() => {
  if (dashboard.classList.contains('d-none')) return;
  const activeElement = document.activeElement;
  if (
    activeElement &&
    dashboard.contains(activeElement) &&
    ['INPUT', 'SELECT', 'TEXTAREA'].includes(activeElement.tagName)
  ) return;
  loadDashboard().catch(error => showMessage(error.message, 'danger'));
}, 30_000);

document.querySelector('#settings-form').addEventListener('submit', async event => {
  event.preventDefault();
  try {
    const predictionsCloseMinutes = Number(document.querySelector('#close-minutes').value);
    await request('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ predictionsCloseMinutes })
    });
    showMessage('Postavke su spremljene.');
    await loadDashboard();
  } catch (error) {
    showMessage(error.message, 'danger');
  }
});

document.querySelector('#leaderboard-body').addEventListener('click', async event => {
  const button = event.target.closest('button[data-action="prediction"], button[data-action="remove-prediction"]');
  if (!button) return;

  const { participantId, matchId } = button.dataset;
  if (button.dataset.action === 'remove-prediction') {
    if (!window.confirm('Ukloniti ovu prognozu korisnika? Poredak će se ponovno izračunati.')) return;
    button.disabled = true;
    try {
      const response = await request(`/api/admin/participants/${participantId}/predictions/${matchId}`, {
        method: 'DELETE'
      });
      expandedParticipants.delete(participantId);
      showMessage(response.message);
      await loadDashboard();
    } catch (error) {
      showMessage(error.message, 'danger');
    } finally {
      button.disabled = false;
    }
    return;
  }

  const homeInput = document.querySelector(`#prediction-home-${participantId}-${matchId}`);
  const awayInput = document.querySelector(`#prediction-away-${participantId}-${matchId}`);
  if (homeInput.value === '' || awayInput.value === '' || !homeInput.validity.valid || !awayInput.validity.valid) {
    showMessage('Prognoza mora biti cijeli broj od 0 do 99.', 'danger');
    return;
  }

  button.disabled = true;
  try {
    await request(`/api/admin/participants/${participantId}/predictions/${matchId}`, {
      method: 'PATCH',
      body: JSON.stringify({ home: Number(homeInput.value), away: Number(awayInput.value) })
    });
    showMessage('Prognoza je ažurirana, a poredak ponovno izračunat.');
    await loadDashboard();
  } catch (error) {
    showMessage(error.message, 'danger');
  } finally {
    button.disabled = false;
  }
});

matchForm.addEventListener('submit', async event => {
  event.preventDefault();
  const submitButton = matchForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  try {
    await request('/api/admin/matches', {
      method: 'POST',
      body: JSON.stringify({
        day: matchDayInput.value,
        homeTeam: document.querySelector('#home-team').value,
        awayTeam: document.querySelector('#away-team').value,
        startsAt: new Date(document.querySelector('#starts-at').value).toISOString()
      })
    });
    matchForm.reset();
    showMessage('Utakmica je dodana.');
    await loadDashboard();
  } catch (error) {
    showMessage(error.message, 'danger');
    if (error.status === 409) {
      try {
        await loadDashboard();
      } catch (refreshError) {
        showMessage(refreshError.message, 'danger');
      }
    }
  } finally {
    submitButton.disabled = false;
  }
});

matchList.addEventListener('click', async event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const id = button.dataset.id;
  button.disabled = true;
  try {
    if (button.dataset.action === 'result') {
      const homeValue = document.querySelector(`#home-${id}`).value;
      const awayValue = document.querySelector(`#away-${id}`).value;
      if (homeValue === '' || awayValue === '') throw new Error('Unesite rezultat za obje ekipe.');
      const home = Number(homeValue);
      const away = Number(awayValue);
      await request(`/api/admin/matches/${id}/result`, {
        method: 'PATCH',
        body: JSON.stringify({ home, away })
      });
      showMessage('Stvarni rezultat je spremljen.');
    } else if (button.dataset.action === 'details') {
      const startsAtValue = document.querySelector(`#starts-at-${id}`).value;
      if (!startsAtValue) throw new Error('Unesite vrijeme početka utakmice.');
      await request(`/api/admin/matches/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          homeTeam: document.querySelector(`#home-team-${id}`).value,
          awayTeam: document.querySelector(`#away-team-${id}`).value,
          startsAt: new Date(startsAtValue).toISOString()
        })
      });
      showMessage('Podaci utakmice su spremljeni.');
    } else if (button.dataset.action === 'delete') {
      const played = button.dataset.played === 'true';
      const confirmation = played
        ? 'Ukloniti odigranu utakmicu? Prognoze za nju bit će uklonjene iz prijava svih sudionika.'
        : 'Želite li obrisati ovu utakmicu?';
      if (!window.confirm(confirmation)) return;
      const response = await request(`/api/admin/matches/${id}`, { method: 'DELETE' });
      showMessage(response.message);
    }
    await loadDashboard();
  } catch (error) {
    showMessage(error.message, 'danger');
  } finally {
    button.disabled = false;
  }
});

logoutButton.addEventListener('click', async () => {
  try {
    await request('/api/admin/logout', { method: 'POST' });
    showLogin();
  } catch (error) {
    showMessage(error.message, 'danger');
  }
});

request('/api/admin/session')
  .then(session => {
    if (!session.authenticated) return;
    showDashboard();
    return loadDashboard();
  })
  .catch(error => {
    if (error.status !== 401) document.querySelector('#login-error').textContent = error.message;
  });
