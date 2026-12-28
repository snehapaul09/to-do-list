
/* =====================================
   1. INITIAL STATE
===================================== */

const STORAGE_KEY = "doit_tasks";
const THEME_KEY = "doit_theme";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

let tasks = loadTasks();

let selectedPrio = "high";
let currentFilter = "all";
let searchQuery = "";
let toastTimer;


/* =====================================
   2. LOAD & SAVE TASKS
===================================== */

function loadTasks() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    if (!Array.isArray(saved)) return [];

    return saved
      .filter(task =>
        task &&
        typeof task.id === "string" &&
        typeof task.text === "string"
      )
      .map(task => ({
        ...task,
        priority: ["high", "medium", "low"].includes(task.priority)
          ? task.priority
          : "high",
        done: Boolean(task.done),
        ts: Number(task.ts) || Date.now()
      }));

  } catch (error) {
    console.error("Unable to load tasks:", error);
    return [];
  }
}


function saveTasks() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(tasks)
    );
    return true;

  } catch (error) {
    console.error("Unable to save tasks:", error);
    showToast("Could not save tasks");
    return false;
  }
}


/* =====================================
   3. HELPER FUNCTIONS
===================================== */

function generateId() {
  return (
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8)
  );
}


function escapeHTML(text) {
  return String(text).replace(/[&<>"']/g, char => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return entities[char];
  });
}


function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString(
    "en-IN",
    {
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    }
  );
}


/* =====================================
   4. TOAST NOTIFICATION
===================================== */

function showToast(message) {
  const toast = $("#toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2200);
}


/* =====================================
   5. DATE HEADER
===================================== */

function setDate() {
  const today = new Date();

  $("#today-date").textContent =
    today.toLocaleDateString("en-IN", {
      weekday: "long",
      month: "short",
      day: "numeric"
    });
}


/* =====================================
   6. PRIORITY SELECTION
===================================== */

$$(".prio-btn").forEach(button => {

  button.addEventListener("click", () => {

    $$(".prio-btn").forEach(btn => {
      btn.classList.remove("active");
      btn.setAttribute("aria-pressed", "false");
    });

    button.classList.add("active");
    button.setAttribute("aria-pressed", "true");

    selectedPrio = button.dataset.p;

  });

});


/* =====================================
   7. FILTER SELECTION
===================================== */

$$(".filter-btn").forEach(button => {

  button.addEventListener("click", () => {

    $$(".filter-btn").forEach(btn => {
      btn.classList.remove("active");
      btn.setAttribute("aria-pressed", "false");
    });

    button.classList.add("active");
    button.setAttribute("aria-pressed", "true");

    currentFilter = button.dataset.f;

    renderTasks();

  });

});


/* =====================================
   8. ADD TASK
===================================== */

function addTask() {

  const input = $("#task-input");

  const text = input.value.trim();

  if (!text) {
    input.focus();
    showToast("Please enter a task first");
    return;
  }

  const newTask = {
    id: generateId(),
    text: text,
    priority: selectedPrio,
    done: false,
    ts: Date.now()
  };

  tasks.unshift(newTask);

  saveTasks();

  input.value = "";
  input.style.height = "";

  renderTasks();

  input.focus();

  showToast("Task added successfully ✓");

}


$("#add-btn").addEventListener("click", addTask);


/* =====================================
   9. TEXTAREA AUTO RESIZE
===================================== */

$("#task-input").addEventListener("input", function() {

  this.style.height = "auto";

  this.style.height =
    Math.min(this.scrollHeight, 140) + "px";

});


/* ENTER TO ADD TASK
   SHIFT + ENTER = NEW LINE
*/

$("#task-input").addEventListener("keydown", event => {

  if (
    event.key === "Enter" &&
    !event.shiftKey &&
    !event.isComposing
  ) {
    event.preventDefault();
    addTask();
  }

});


/* =====================================
   10. TOGGLE TASK COMPLETION
===================================== */

function toggleTask(id) {

  const task = tasks.find(task => task.id === id);

  if (!task) return;

  task.done = !task.done;

  saveTasks();

  renderTasks();

  showToast(
    task.done
      ? "Task completed ✓"
      : "Task marked as active"
  );

}


/* =====================================
   11. DELETE TASK
===================================== */

function deleteTask(id) {

  const taskElement = Array.from(
    $("#task-list").querySelectorAll(".task-item")
  ).find(element => element.dataset.id === id);

  if (!taskElement) return;

  taskElement.classList.add("removing");

  taskElement.addEventListener("animationend", () => {

    tasks = tasks.filter(task => task.id !== id);

    saveTasks();

    renderTasks();

    showToast("Task deleted");

  }, { once: true });

}


/* =====================================
   12. EDIT TASK
===================================== */

function editTask(id) {

  const task = tasks.find(task => task.id === id);

  if (!task) return;

  const newText = prompt(
    "Edit your task:",
    task.text
  );

  if (newText === null) return;

  const updatedText = newText.trim();

  if (!updatedText) {
    showToast("Task cannot be empty");
    return;
  }

  if (updatedText.length > 500) {
    showToast("Maximum 500 characters allowed");
    return;
  }

  task.text = updatedText;

  saveTasks();

  renderTasks();

  showToast("Task updated ✓");

}


/* =====================================
   13. TASK HTML TEMPLATE
===================================== */

function createTaskHTML(task) {

  const priorityLabels = {
    high: "High",
    medium: "Medium",
    low: "Low"
  };

  const priorityClasses = {
    high: "tag-high",
    medium: "tag-medium",
    low: "tag-low"
  };

  return `

    <li class="task-item ${task.done ? "done" : ""}"
        data-id="${escapeHTML(task.id)}"
        data-p="${task.priority}">

      <!-- CHECKBOX -->

      <label class="cb-wrap">

        <input
          type="checkbox"
          class="task-checkbox"
          ${task.done ? "checked" : ""}
          aria-label="Mark ${escapeHTML(task.text)} as completed"
        >

        <span class="cb-box">

          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            aria-hidden="true">

            <path
              d="M2 6l3 3 5-5"
              stroke="white"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />

          </svg>

        </span>

      </label>


      <!-- TASK CONTENT -->

      <div class="task-body">

        <div class="task-text">
          ${escapeHTML(task.text)}
        </div>

        <div class="task-meta">

          <span class="task-time">
            ${formatTime(task.ts)}
          </span>

          <span class="prio-tag ${priorityClasses[task.priority]}">
            ${priorityLabels[task.priority]}
          </span>

        </div>

      </div>


      <!-- ACTION BUTTONS -->

      <div class="task-actions">

        <button
          class="act-btn edit"
          type="button"
          data-action="edit"
          aria-label="Edit task"
          title="Edit task">
          ✎
        </button>

        <button
          class="act-btn del"
          type="button"
          data-action="delete"
          aria-label="Delete task"
          title="Delete task">
          ✕
        </button>

      </div>

    </li>

  `;

}


/* =====================================
   14. TASK FILTERING & SEARCH
===================================== */

function getFilteredTasks() {

  return tasks.filter(task => {

    // SEARCH FILTER

    if (
      searchQuery &&
      !task.text.toLowerCase().includes(searchQuery)
    ) {
      return false;
    }


    // STATUS FILTER

    if (currentFilter === "active" && task.done) {
      return false;
    }

    if (currentFilter === "done" && !task.done) {
      return false;
    }


    // PRIORITY FILTER

    if (
      ["high", "medium", "low"].includes(currentFilter) &&
      task.priority !== currentFilter
    ) {
      return false;
    }

    return true;

  });

}


/* =====================================
   15. UPDATE PROGRESS
===================================== */

function updateProgress() {

  const total = tasks.length;

  const completed = tasks.filter(
    task => task.done
  ).length;

  const remaining = total - completed;

  const percentage = total
    ? Math.round((completed / total) * 100)
    : 0;


  // PROGRESS BAR

  $("#progress-fill").style.width =
    percentage + "%";

  $("#progress-bar").setAttribute(
    "aria-valuenow",
    percentage
  );


  // PROGRESS TEXT

  $("#progress-text").textContent =
    `${completed} / ${total} done`;


  // REMAINING TASKS

  $("#remaining-count").textContent =
    remaining === 1
      ? "1 left"
      : `${remaining} left`;


  // TOTAL TASK COUNT

  $("#task-count").textContent =
    `${total} ${total === 1 ? "task" : "tasks"}`;


  // CLEAR COMPLETED BUTTON

  $("#clear-done").disabled = completed === 0;

}


/* =====================================
   16. EMPTY STATE
===================================== */

function updateEmptyState(visibleTasks) {

  const empty = $("#empty-state");
  const emptyText = $("#empty-text");

  if (visibleTasks.length > 0) {
    empty.style.display = "none";
    return;
  }

  empty.style.display = "block";

  if (searchQuery) {

    emptyText.textContent =
      "No tasks match your search. Try another keyword.";

  } else if (currentFilter !== "all") {

    emptyText.textContent =
      "No tasks found in this category.";

  } else {

    emptyText.textContent =
      "Add your first task and make today count.";

  }

}


/* =====================================
   17. RENDER TASKS
===================================== */

function renderTasks() {

  const list = $("#task-list");

  const visibleTasks = getFilteredTasks();


  // UPDATE PROGRESS

  updateProgress();


  // EMPTY STATE

  updateEmptyState(visibleTasks);


  // CLEAR OLD CONTENT

  list.innerHTML = "";


  if (visibleTasks.length === 0) {
    return;
  }


  // SEPARATE PENDING AND COMPLETED TASKS

  const pendingTasks = visibleTasks.filter(
    task => !task.done
  );

  const completedTasks = visibleTasks.filter(
    task => task.done
  );


  // PENDING GROUP

  if (pendingTasks.length > 0) {

    if (completedTasks.length > 0) {

      list.insertAdjacentHTML(
        "beforeend",
        '<li class="group-label">Pending</li>'
      );

    }

    pendingTasks.forEach(task => {

      list.insertAdjacentHTML(
        "beforeend",
        createTaskHTML(task)
      );

    });

  }


  // COMPLETED GROUP

  if (completedTasks.length > 0) {

    list.insertAdjacentHTML(
      "beforeend",
      '<li class="group-label">Completed</li>'
    );

    completedTasks.forEach(task => {

      list.insertAdjacentHTML(
        "beforeend",
        createTaskHTML(task)
      );

    });

  }

}


/* =====================================
   18. TASK LIST EVENT DELEGATION
===================================== */

$("#task-list").addEventListener("change", event => {

  if (!event.target.matches(".task-checkbox")) {
    return;
  }

  const taskElement = event.target.closest(".task-item");

  if (!taskElement) return;

  toggleTask(taskElement.dataset.id);

});


$("#task-list").addEventListener("click", event => {

  const button = event.target.closest("[data-action]");

  if (!button) return;

  const taskElement = button.closest(".task-item");

  if (!taskElement) return;

  const id = taskElement.dataset.id;

  const action = button.dataset.action;


  if (action === "edit") {
    editTask(id);
  }

  if (action === "delete") {
    deleteTask(id);
  }

});


/* =====================================
   19. SEARCH TASKS
===================================== */

$("#search").addEventListener("input", event => {

  searchQuery = event.target.value
    .trim()
    .toLowerCase();

  renderTasks();

});


/* =====================================
   20. CLEAR COMPLETED TASKS
===================================== */

$("#clear-done").addEventListener("click", () => {

  const completedCount = tasks.filter(
    task => task.done
  ).length;

  if (completedCount === 0) return;

  const confirmed = confirm(
    `Delete all ${completedCount} completed tasks?`
  );

  if (!confirmed) return;

  tasks = tasks.filter(task => !task.done);

  saveTasks();

  renderTasks();

  showToast("Completed tasks cleared ✓");

});


/* =====================================
   21. DARK & LIGHT THEME
===================================== */

function setTheme(theme) {

  const isLight = theme === "light";

  document.body.classList.toggle("light", isLight);

  const toggle = $("#theme-toggle");

  toggle.textContent = isLight ? "☾" : "☀";

  toggle.setAttribute(
    "aria-label",
    isLight
      ? "Switch to dark theme"
      : "Switch to light theme"
  );

}


function loadTheme() {

  let savedTheme = "dark";

  try {
    savedTheme =
      localStorage.getItem(THEME_KEY) || "dark";
  } catch (error) {
    console.error("Unable to load theme:", error);
  }

  setTheme(
    savedTheme === "light" ? "light" : "dark"
  );

}


$("#theme-toggle").addEventListener("click", () => {

  const newTheme = document.body.classList.contains("light")
    ? "dark"
    : "light";

  setTheme(newTheme);

  try {
    localStorage.setItem(THEME_KEY, newTheme);
  } catch (error) {
    console.error("Unable to save theme:", error);
  }

});


/* =====================================
   22. INITIALIZE APPLICATION
===================================== */

function init() {

  setDate();

  loadTheme();

  renderTasks();

  console.log("Doit application initialized ✓");

}


// START APP

init();
