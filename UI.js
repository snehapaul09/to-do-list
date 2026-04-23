/* ── state ── */
  let tasks = JSON.parse(localStorage.getItem('doit_tasks') || '[]');
  let selectedPrio = 'high';
  let currentFilter = 'all';

  /* ── helpers ── */
  const save  = () => localStorage.setItem('doit_tasks', JSON.stringify(tasks));
  const $     = (s) => document.querySelector(s);
  const $$    = (s) => document.querySelectorAll(s);
  const genId = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);

  function formatTime(ts) {
    const d = new Date(ts);
    const h = d.getHours(), m = d.getMinutes();
    return `${h % 12 || 12}:${String(m).padStart(2,'0')} ${h < 12 ? 'am' : 'pm'}`;
  }

  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2200);
  }

  /* ── date header ── */
  (function setDate() {
    const d = new Date();
    const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    $('#today-date').textContent = `${days[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}`;
  })();

  /* ── priority selector ── */
  $$('.prio-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.prio-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedPrio = btn.dataset.p;
    });
  });

  /* ── filter ── */
  $$('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.f;
      render();
    });
  });

  /* ── add task ── */
  function addTask() {
    const input = $('#task-input');
    const text  = input.value.trim();
    if (!text) { input.focus(); return; }

    tasks.unshift({ id: genId(), text, priority: selectedPrio, done: false, ts: Date.now() });
    save();
    input.value = '';
    input.style.height = '';
    render();
    toast('Task added ✓');
  }

  $('#add-btn').addEventListener('click', addTask);

  $('#task-input').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addTask(); }
  });

  // auto-resize textarea
  $('#task-input').addEventListener('input', function() {
    this.style.height = '';
    this.style.height = this.scrollHeight + 'px';
  });

  /* ── toggle done ── */
  function toggleDone(id) {
    const t = tasks.find(x => x.id === id);
    if (t) { t.done = !t.done; save(); render(); }
  }

  /* ── delete ── */
  function deleteTask(id) {
    const el = document.querySelector(`[data-id="${id}"]`);
    if (el) {
      el.classList.add('removing');
      el.addEventListener('animationend', () => {
        tasks = tasks.filter(x => x.id !== id);
        save();
        render();
        toast('Task removed');
      }, { once: true });
    }
  }

  /* ── edit (inline) ── */
  function editTask(id) {
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    const newText = prompt('Edit task:', t.text);
    if (newText !== null && newText.trim()) {
      t.text = newText.trim();
      save();
      render();
    }
  }

  /* ── render ── */
  function render() {
    const list = $('#task-list');
    const empty = $('#empty-state');

    // filter
    let visible = tasks.filter(t => {
      if (currentFilter === 'active') return !t.done;
      if (currentFilter === 'done')   return  t.done;
      if (['high','medium','low'].includes(currentFilter)) return t.priority === currentFilter;
      return true;
    });

    // progress
    const total = tasks.length;
    const done  = tasks.filter(t => t.done).length;
    const pct   = total ? Math.round(done / total * 100) : 0;
    $('#progress-fill').style.width = pct + '%';
    $('#progress-text').textContent = `${done} / ${total} done`;

    // remaining count
    const rem = tasks.filter(t => !t.done).length;
    $('#remaining-count').textContent = rem === 1 ? '1 left' : `${rem} left`;

    if (!visible.length) {
      list.innerHTML = '';
      empty.style.display = 'block';
      return;
    }
    empty.style.display = 'none';

    // group: pending first, then done
    const pending = visible.filter(t => !t.done);
    const doneVis = visible.filter(t =>  t.done);

    let html = '';

    if (pending.length) {
      if (doneVis.length) html += `<li><div class="group-label">Pending</div></li>`;
      pending.forEach(t => { html += taskHTML(t); });
    }

    if (doneVis.length) {
      html += `<li><div class="group-label">Completed</div></li>`;
      doneVis.forEach(t => { html += taskHTML(t); });
    }

    list.innerHTML = html;

    // attach events
    list.querySelectorAll('.cb-box').forEach(box => {
      box.addEventListener('click', () => toggleDone(box.closest('.task-item').dataset.id));
    });
    list.querySelectorAll('.act-btn.del').forEach(btn => {
      btn.addEventListener('click', () => deleteTask(btn.closest('.task-item').dataset.id));
    });
    list.querySelectorAll('.act-btn.edit').forEach(btn => {
      btn.addEventListener('click', () => editTask(btn.closest('.task-item').dataset.id));
    });
  }

  const toggle = document.getElementById("theme-toggle");

toggle.addEventListener("click", () => {
  document.body.classList.toggle("light");
});

  function taskHTML(t) {
    const prioLabel = { high: 'High', medium: 'Medium', low: 'Low' }[t.priority];
    const prioClass = { high: 'tag-high', medium: 'tag-medium', low: 'tag-low' }[t.priority];
    return `
      <li class="task-item ${t.done ? 'done' : ''}" data-id="${t.id}" data-p="${t.priority}">
        <label class="cb-wrap">
          <input type="checkbox" ${t.done ? 'checked' : ''} />
          <div class="cb-box">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2 6l3 3 5-5" stroke="#f5f0e8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
        </label>
        <div class="task-body">
          <div class="task-text">${escHtml(t.text)}</div>
          <div class="task-meta">
            <span class="task-time">${formatTime(t.ts)}</span>
            <span class="prio-tag ${prioClass}">${prioLabel}</span>
          </div>
        </div>
        <div class="task-actions">
          <button class="act-btn edit" title="Edit">✎</button>
          <button class="act-btn del"  title="Delete">✕</button>
        </div>
      </li>`;
  }

  document.getElementById("clear-done").addEventListener("click", () => {
  tasks = tasks.filter(t => !t.done);
  save();
  render();
  toast("Completed tasks cleared");
});

let searchQuery = '';

document.getElementById("search").addEventListener("input", (e) => {
  searchQuery = e.target.value.toLowerCase();
  render();
});

let visible = tasks.filter(t => {
  if (searchQuery && !t.text.toLowerCase().includes(searchQuery)) return false;
  if (currentFilter === 'active') return !t.done;
  if (currentFilter === 'done') return t.done;
  if (['high','medium','low'].includes(currentFilter)) return t.priority === currentFilter;
  return true;
});

  function escHtml(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  /* ── init ── */
  render();