'use strict';

const ITEMS_KEY = 'p4_items';
const FILTER_KEY = 'p4_filter';
const DRAFT_KEY = 'p4_draft';

const STATUSES = ['todo', 'done'];
const FILTERS = ['all', 'todo', 'done'];
const EMPTY_TEXT = {
  all: 'Список пуст. Добавьте первую запись.',
  todo: 'Нет записей к прочтению.',
  done: 'Нет прочитанных записей.'
};

const form = document.getElementById('add-form');
const input = document.getElementById('title-input');
const errorEl = document.getElementById('error');
const warningEl = document.getElementById('warning');
const listEl = document.getElementById('list');
const emptyEl = document.getElementById('empty');
const filterButtons = document.querySelectorAll('.filter-btn');

let items = [];
let currentFilter = 'all';

function showWarning(text) {
  warningEl.textContent = text;
  warningEl.hidden = false;
}

function isValidItems(data) {
  if (!Array.isArray(data)) return false;
  const ids = new Set();
  for (const item of data) {
    if (typeof item !== 'object' || item === null) return false;
    if (typeof item.id !== 'string' || item.id === '' || ids.has(item.id)) return false;
    if (typeof item.title !== 'string' || item.title.trim() === '') return false;
    if (!STATUSES.includes(item.status)) return false;
    ids.add(item.id);
  }
  return true;
}

function loadItems() {
  let raw;
  try {
    raw = localStorage.getItem(ITEMS_KEY);
  } catch (e) {
    showWarning('Не удалось прочитать сохранённый список. Открыт пустой список.');
    return [];
  }
  if (raw === null) return [];

  try {
    const data = JSON.parse(raw);
    if (!isValidItems(data)) throw new Error('Некорректная структура');
    return data;
  } catch (e) {
    showWarning('Сохранённый список повреждён. Открыт пустой список.');
    return [];
  }
}

function loadFilter() {
  try {
    const value = localStorage.getItem(FILTER_KEY);
    return FILTERS.includes(value) ? value : 'all';
  } catch (e) {
    return 'all';
  }
}

function saveItems() {
  try {
    localStorage.setItem(ITEMS_KEY, JSON.stringify(items));
  } catch (e) {
    showWarning('Не удалось сохранить список. Изменения останутся только до закрытия страницы.');
  }
}

function saveFilter() {
  try {
    localStorage.setItem(FILTER_KEY, currentFilter);
  } catch (e) {
    showWarning('Не удалось сохранить выбранный фильтр. Работаем с данными в памяти.');
  }
}

function loadDraft() {
  try {
    return sessionStorage.getItem(DRAFT_KEY) || '';
  } catch (e) {
    return '';
  }
}

function saveDraft(text) {
  try {
    sessionStorage.setItem(DRAFT_KEY, text);
  } catch (e) {

  }
}

function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch (e) {

  }
}


function createId() {
  if (window.crypto && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function createItemElement(item) {
  const li = document.createElement('li');
  li.className = 'item' + (item.status === 'done' ? ' done' : '');
  li.dataset.id = item.id;

  const title = document.createElement('span');
  title.className = 'item-title';
  title.textContent = item.title;

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'toggle-btn';
  toggle.dataset.action = 'toggle';
  toggle.textContent = item.status === 'done' ? 'Вернуть в список' : 'Прочитано';

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'delete-btn';
  remove.dataset.action = 'delete';
  remove.textContent = 'Удалить';

  li.append(title, toggle, remove);
  return li;
}

function render() {
  filterButtons.forEach((btn) => {
    const active = btn.dataset.filter === currentFilter;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  const visible = items.filter((item) => currentFilter === 'all' || item.status === currentFilter);

  listEl.replaceChildren(...visible.map(createItemElement));

  emptyEl.hidden = visible.length > 0;
  emptyEl.textContent = visible.length > 0 ? '' : EMPTY_TEXT[currentFilter];
}


function addItem(rawTitle) {
  const title = rawTitle.trim();
  if (title === '') {
    errorEl.textContent = 'Введите название записи.';
    errorEl.hidden = false;
    return false;
  }
  errorEl.hidden = true;
  items.push({ id: createId(), title, status: 'todo' });
  saveItems();
  render();
  return true;
}

function toggleItem(id) {
  const item = items.find((entry) => entry.id === id);
  if (!item) return;
  item.status = item.status === 'done' ? 'todo' : 'done';
  saveItems();
  render();
}

function deleteItem(id) {
  items = items.filter((entry) => entry.id !== id);
  saveItems();
  render();
}


form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (addItem(input.value)) {
    input.value = '';
    clearDraft();
  }
});

input.addEventListener('input', () => {
  errorEl.hidden = true;
  saveDraft(input.value);
});

listEl.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const id = button.closest('.item').dataset.id;
  if (button.dataset.action === 'toggle') toggleItem(id);
  if (button.dataset.action === 'delete') deleteItem(id);
});

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter;
    saveFilter();
    render();
  });
});


items = loadItems();
currentFilter = loadFilter();
input.value = loadDraft();
render();
