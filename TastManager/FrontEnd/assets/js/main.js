'use strict';

// Базовий шлях до API.
// У Docker фронтенд і бекенд за одним origin: nginx проксіює /api → backend:8000.
// Для локальної розробки без nginx можна поставити 'http://localhost:8000'.
const API_BASE = '/api';

const STATUS_LABELS = {
  todo: 'Треба зробити',
  in_progress: 'В процесі',
  done: 'Готово',
};
const PRIORITY_LABELS = {
  low: 'Низький',
  medium: 'Середній',
  high: 'Високий',
};

const $ = (sel) => document.querySelector(sel);

const authView = $('#auth-view');
const tasksView = $('#tasks-view');
const userInfo = $('#user-info');

let tasks = [];

/* ---------- HTTP-обгортка ---------- */
async function api(path, options = {}) {
  const opts = {
    credentials: 'include', // JWT живе в HttpOnly cookie — браузер надсилає її сам
    headers: { 'Content-Type': 'application/json' },
    ...options,
  };
  const res = await fetch(API_BASE + path, opts);
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = data && data.detail ? data.detail : 'Помилка запиту (' + res.status + ')';
    throw new Error(msg);
  }
  return data;
}

/* ---------- Перемикання виглядів ---------- */
function showAuth() {
  authView.classList.remove('hidden');
  tasksView.classList.add('hidden');
  userInfo.classList.add('hidden');
}

function showTasks(user) {
  authView.classList.add('hidden');
  tasksView.classList.remove('hidden');
  userInfo.classList.remove('hidden');
  $('#user-login').textContent = user.login;
  loadTasks();
}

/* ---------- Таби входу/реєстрації ---------- */
document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab));
    $('#login-form').classList.toggle('hidden', tab.dataset.tab !== 'login');
    $('#register-form').classList.toggle('hidden', tab.dataset.tab !== 'register');
    $('#login-error').textContent = '';
    $('#register-error').textContent = '';
  });
});

/* ---------- Вхід ---------- */
$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errorEl = $('#login-error');
  errorEl.textContent = '';
  const fd = new FormData(e.target);
  try {
    const data = await api('/users/login', {
      method: 'POST',
      body: JSON.stringify({ login: fd.get('login'), password: fd.get('password') }),
    });
    showTasks(data.user);
  } catch (err) {
    errorEl.textContent = err.message;
  }
});

/* ---------- Реєстрація (потім автоматичний вхід) ---------- */
$('#register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errorEl = $('#register-error');
  errorEl.textContent = '';
  const fd = new FormData(e.target);
  const body = { login: fd.get('login'), email: fd.get('email'), password: fd.get('password') };
  try {
    await api('/users/new', { method: 'POST', body: JSON.stringify(body) });
    const data = await api('/users/login', {
      method: 'POST',
      body: JSON.stringify({ login: body.login, password: body.password }),
    });
    showTasks(data.user);
  } catch (err) {
    errorEl.textContent = err.message;
  }
});

/* ---------- Вихід ---------- */
$('#logout-btn').addEventListener('click', async () => {
  try {
    await api('/users/logout', { method: 'POST' });
  } catch (err) {
    /* cookie прибереться й на клієнті — вигляд однаково перемикаємо */
  }
  showAuth();
});

/* ---------- Створення завдання ---------- */
$('#create-task-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const body = {
    title: fd.get('title'),
    description: fd.get('description') || null,
    priority: fd.get('priority'),
    due_date: fd.get('due_date') || null,
  };
  try {
    await api('/tasks', { method: 'POST', body: JSON.stringify(body) });
    e.target.reset();
    await loadTasks();
  } catch (err) {
    showTasksError(err.message);
  }
});

/* ---------- Фільтри ---------- */
$('#apply-filters').addEventListener('click', loadTasks);

/* ---------- Завдання: завантаження та рендер ---------- */
async function loadTasks() {
  const params = new URLSearchParams();
  const status = $('#filter-status').value;
  const priority = $('#filter-priority').value;
  if (status) params.set('status', status);
  if (priority) params.set('priority', priority);
  const qs = params.toString();
  try {
    tasks = await api('/tasks' + (qs ? '?' + qs : ''));
    renderTasks();
  } catch (err) {
    showTasksError(err.message);
  }
}

function renderTasks() {
  $('#tasks-error').textContent = '';
  const list = $('#tasks-list');
  list.innerHTML = '';
  $('#tasks-empty').classList.toggle('hidden', tasks.length > 0);
  tasks.forEach((task) => list.appendChild(taskElement(task)));
}

function taskElement(task) {
  const li = document.createElement('li');
  li.className = 'task-item';

  const title = document.createElement('h3');
  title.textContent = task.title;
  li.appendChild(title);

  if (task.description) {
    const desc = document.createElement('p');
    desc.className = 'task-desc';
    desc.textContent = task.description;
    li.appendChild(desc);
  }

  const meta = document.createElement('div');
  meta.className = 'task-meta';

  const statusSel = makeSelect(STATUS_LABELS, task.status, (v) => changeTask(task.id, { status: v }));
  const prioSel = makeSelect(PRIORITY_LABELS, task.priority, (v) => changeTask(task.id, { priority: v }));
  meta.appendChild(statusSel);
  meta.appendChild(prioSel);

  if (task.due_date) {
    const due = document.createElement('span');
    due.className = 'due';
    due.textContent = 'Дедлайн: ' + task.due_date;
    meta.appendChild(due);
  }

  const del = document.createElement('button');
  del.className = 'btn btn-danger';
  del.textContent = 'Видалити';
  del.addEventListener('click', async () => {
    try {
      await api('/tasks/' + task.id, { method: 'DELETE' });
      await loadTasks();
    } catch (err) {
      showTasksError(err.message);
    }
  });
  meta.appendChild(del);

  li.appendChild(meta);
  return li;
}

function makeSelect(labels, value, onChange) {
  const sel = document.createElement('select');
  Object.entries(labels).forEach(([v, label]) => {
    const opt = document.createElement('option');
    opt.value = v;
    opt.textContent = label;
    sel.appendChild(opt);
  });
  sel.value = value;
  sel.addEventListener('change', () => onChange(sel.value));
  return sel;
}

/* ---------- Оновлення завдання (PUT — повне) ---------- */
async function changeTask(id, patch) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  const body = {
    title: task.title,
    description: task.description,
    status: patch.status ?? task.status,
    priority: patch.priority ?? task.priority,
    due_date: task.due_date,
  };
  try {
    await api('/tasks/' + id, { method: 'PUT', body: JSON.stringify(body) });
    await loadTasks();
  } catch (err) {
    showTasksError(err.message);
  }
}

function showTasksError(msg) {
  $('#tasks-error').textContent = msg;
}

/* ---------- Ініціалізація: хто ми? ---------- */
(async () => {
  try {
    const user = await api('/users/me');
    showTasks(user);
  } catch (err) {
    showAuth();
  }
})();
