const BINGO_COLUMNS = {
  B: [1, 15],
  I: [16, 30],
  N: [31, 45],
  G: [46, 60],
  O: [61, 75]
};

const state = {
  calledNumbers: JSON.parse(localStorage.getItem('calledNumbers') || '[]'),
  playerCard: JSON.parse(localStorage.getItem('playerCard') || 'null'),
  marked: JSON.parse(localStorage.getItem('markedNumbers') || '[]')
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function numberToLetter(number) {
  if (number <= 15) return 'B';
  if (number <= 30) return 'I';
  if (number <= 45) return 'N';
  if (number <= 60) return 'G';
  return 'O';
}

function formatCall(number) {
  return `${numberToLetter(number)}-${number}`;
}

function seededRandom(seed) {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return function next() {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function seedFromText(text) {
  const input = text || `${Date.now()}-${Math.random()}`;
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) - hash + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) + 1;
}

function shuffle(array, randomFn = Math.random) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(randomFn() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function range(start, end) {
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

function generateBingoCard(seedText = '') {
  const randomFn = seededRandom(seedFromText(seedText));
  const columns = Object.entries(BINGO_COLUMNS).map(([letter, [start, end]]) => {
    const numbers = shuffle(range(start, end), randomFn).slice(0, 5);
    return { letter, numbers };
  });

  const grid = [];
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      if (row === 2 && col === 2) {
        grid.push('FREE');
      } else {
        grid.push(columns[col].numbers[row]);
      }
    }
  }

  return {
    seed: seedText || `CARD-${Math.floor(Math.random() * 999999).toString().padStart(6, '0')}`,
    grid
  };
}

function saveHostState() {
  localStorage.setItem('calledNumbers', JSON.stringify(state.calledNumbers));
}

function savePlayerState() {
  localStorage.setItem('playerCard', JSON.stringify(state.playerCard));
  localStorage.setItem('markedNumbers', JSON.stringify(state.marked));
}

function buildHostBoard() {
  const board = $('#hostBoard');
  board.innerHTML = '';

  for (let number = 1; number <= 75; number += 1) {
    const cell = document.createElement('div');
    cell.className = 'board-cell';
    cell.textContent = formatCall(number);
    cell.dataset.number = number;
    if (state.calledNumbers.includes(number)) cell.classList.add('called');
    board.appendChild(cell);
  }
}

function renderHost() {
  const last = state.calledNumbers[state.calledNumbers.length - 1];
  $('#currentLetter').textContent = last ? numberToLetter(last) : 'B';
  $('#currentNumber').textContent = last || '--';
  $('#remainingBadge').textContent = `${75 - state.calledNumbers.length} left`;

  const history = $('#callHistory');
  history.innerHTML = '';
  if (!state.calledNumbers.length) {
    history.className = 'history-list empty-state';
    history.textContent = 'No numbers called yet.';
  } else {
    history.className = 'history-list';
    [...state.calledNumbers].reverse().slice(0, 30).forEach((number) => {
      const chip = document.createElement('span');
      chip.className = 'history-chip';
      chip.textContent = formatCall(number);
      history.appendChild(chip);
    });
  }

  buildHostBoard();
}

function callNextNumber() {
  const remaining = range(1, 75).filter((number) => !state.calledNumbers.includes(number));
  if (!remaining.length) {
    alert('All 75 numbers have already been called. Reset the game to start again.');
    return;
  }
  const next = remaining[Math.floor(Math.random() * remaining.length)];
  state.calledNumbers.push(next);
  saveHostState();
  renderHost();
}

function manualCall() {
  const value = Number($('#manualNumber').value);
  if (!Number.isInteger(value) || value < 1 || value > 75) {
    alert('Enter a number from 1 to 75.');
    return;
  }
  if (state.calledNumbers.includes(value)) {
    alert(`${formatCall(value)} was already called.`);
    return;
  }
  state.calledNumbers.push(value);
  $('#manualNumber').value = '';
  saveHostState();
  renderHost();
}

function resetGame() {
  const confirmed = confirm('Reset all called numbers for this game?');
  if (!confirmed) return;
  state.calledNumbers = [];
  saveHostState();
  renderHost();
}

function undoCall() {
  state.calledNumbers.pop();
  saveHostState();
  renderHost();
}

function renderBingoCard(container, card, options = {}) {
  const template = $('#bingoCardTemplate');
  const node = template.content.firstElementChild.cloneNode(true);
  const grid = node.querySelector('.bingo-grid');
  const markedSet = new Set(options.marked || []);
  const winningSet = new Set(options.winningIndexes || []);

  card.grid.forEach((value, index) => {
    if (value === 'FREE') {
      const free = document.createElement('div');
      free.className = 'free-space marked';
      free.textContent = 'FREE';
      if (winningSet.has(index)) free.classList.add('winning');
      grid.appendChild(free);
      return;
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = value;
    btn.dataset.number = value;
    btn.dataset.index = index;
    if (markedSet.has(value)) btn.classList.add('marked');
    if (winningSet.has(index)) btn.classList.add('winning');
    if (options.readOnly) btn.disabled = true;
    grid.appendChild(btn);
  });

  container.innerHTML = '';
  container.appendChild(node);
}

function winningLines(card, markedNumbers) {
  if (!card) return [];
  const marked = new Set(markedNumbers);
  const isMarked = (index) => card.grid[index] === 'FREE' || marked.has(card.grid[index]);
  const lines = [];

  for (let row = 0; row < 5; row += 1) {
    lines.push([0, 1, 2, 3, 4].map((col) => row * 5 + col));
  }
  for (let col = 0; col < 5; col += 1) {
    lines.push([0, 1, 2, 3, 4].map((row) => row * 5 + col));
  }
  lines.push([0, 6, 12, 18, 24]);
  lines.push([4, 8, 12, 16, 20]);

  const wins = lines.filter((line) => line.every(isMarked));
  const corners = [0, 4, 20, 24];
  if (corners.every(isMarked)) wins.push(corners);
  if (card.grid.every((_, index) => isMarked(index))) wins.push(range(0, 24));

  return wins;
}

function renderPlayerCard() {
  if (!state.playerCard) {
    state.playerCard = generateBingoCard();
    state.marked = [];
    savePlayerState();
  }

  $('#cardSeed').value = state.playerCard.seed;
  const wins = winningLines(state.playerCard, state.marked);
  const winningIndexes = [...new Set(wins.flat())];
  renderBingoCard($('#playerCard'), state.playerCard, {
    marked: state.marked,
    winningIndexes
  });

  const status = $('#bingoStatus');
  if (wins.length) {
    status.className = 'status-box win';
    status.textContent = wins.some((line) => line.length === 25)
      ? '🎉 Full Card Bingo! Ask the host to verify your card.'
      : '🎉 Bingo detected! Ask the host to verify your card.';
  } else {
    status.className = 'status-box';
    status.textContent = 'Click numbers on your card as they are called.';
  }
}

function generateNewPlayerCard() {
  const name = $('#playerName').value.trim();
  const seed = $('#cardSeed').value.trim() || `${name}-${Date.now()}`;
  state.playerCard = generateBingoCard(seed);
  state.marked = [];
  savePlayerState();
  renderPlayerCard();
}

function togglePlayerMark(event) {
  const button = event.target.closest('button[data-number]');
  if (!button) return;
  const number = Number(button.dataset.number);
  if (state.marked.includes(number)) {
    state.marked = state.marked.filter((item) => item !== number);
  } else {
    state.marked.push(number);
  }
  savePlayerState();
  renderPlayerCard();
}

function clearMarks() {
  state.marked = [];
  savePlayerState();
  renderPlayerCard();
}

function generatePrintCards() {
  const count = Math.max(1, Math.min(50, Number($('#printCount').value) || 50));
  $('#printCount').value = count;
  const title = $('#printTitle').value.trim() || 'Bingo Night';
  const printArea = $('#printArea');
  printArea.innerHTML = '';

  for (let i = 1; i <= count; i += 1) {
    const wrapper = document.createElement('div');
    wrapper.className = 'print-card-box';

    const titleRow = document.createElement('div');
    titleRow.className = 'print-card-title';
    titleRow.innerHTML = `<span>${title}</span><span>Card #${i}</span>`;

    const cardContainer = document.createElement('div');
    const card = generateBingoCard(`${title}-${i}`);
    renderBingoCard(cardContainer, card, { readOnly: true });

    wrapper.appendChild(titleRow);
    wrapper.appendChild(cardContainer.firstElementChild);
    printArea.appendChild(wrapper);
  }
}

function copyCalledNumbers() {
  const text = state.calledNumbers.map(formatCall).join(', ');
  navigator.clipboard?.writeText(text || 'No numbers called yet.');
  alert('Called numbers copied.');
}

function setupTabs() {
  $$('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      $$('.tab').forEach((item) => item.classList.remove('active'));
      $$('.panel').forEach((item) => item.classList.remove('active'));
      tab.classList.add('active');
      $(`#${tab.dataset.tab}`).classList.add('active');
    });
  });
}

function setupTheme() {
  const savedTheme = localStorage.getItem('theme') || 'light';
  if (savedTheme === 'dark') document.body.classList.add('dark');
  $('#themeToggle').textContent = document.body.classList.contains('dark') ? '☀️ Light' : '🌙 Dark';

  $('#themeToggle').addEventListener('click', () => {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    $('#themeToggle').textContent = isDark ? '☀️ Light' : '🌙 Dark';
  });
}

function init() {
  setupTabs();
  setupTheme();
  renderHost();
  renderPlayerCard();
  generatePrintCards();

  $('#callNextBtn').addEventListener('click', callNextNumber);
  $('#manualCallBtn').addEventListener('click', manualCall);
  $('#manualNumber').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') manualCall();
  });
  $('#resetGameBtn').addEventListener('click', resetGame);
  $('#undoCallBtn').addEventListener('click', undoCall);
  $('#copyCallsBtn').addEventListener('click', copyCalledNumbers);
  $('#newCardBtn').addEventListener('click', generateNewPlayerCard);
  $('#clearMarksBtn').addEventListener('click', clearMarks);
  $('#playerCard').addEventListener('click', togglePlayerMark);
  $('#generatePrintCardsBtn').addEventListener('click', generatePrintCards);
  $('#printBtn').addEventListener('click', () => window.print());
}

init();
