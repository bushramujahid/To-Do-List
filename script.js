const STORAGE_KEY = 'todo-list-project-items';

const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('task-input');
const taskList = document.getElementById('task-list');
const taskCount = document.getElementById('task-count');
const clearCompletedBtn = document.getElementById('clear-completed');
const filterButtons = document.querySelectorAll('.filter-btn');
const weekSelect = document.getElementById('week-select');

let tasks = loadTasks();
let currentFilter = 'all';
let currentView = 'home';

function getStartOfWeek(date = new Date()) {
  const result = new Date(date);
  const day = result.getDay();
  result.setDate(result.getDate() - day);
  result.setHours(0, 0, 0, 0);
  return result;
}

function getWeekDates() {
  const start = getStartOfWeek();
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

function isSameDay(dateValue, targetDate = new Date()) {
  const taskDate = new Date(dateValue);

  return (
    taskDate.getFullYear() === targetDate.getFullYear() &&
    taskDate.getMonth() === targetDate.getMonth() &&
    taskDate.getDate() === targetDate.getDate()
  );
}

function loadTasks() {
  const savedTasks = localStorage.getItem(STORAGE_KEY);

  if (!savedTasks) {
    return [];
  }

  try {
    const parsed = JSON.parse(savedTasks);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Could not parse saved tasks:', error);
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function updateTaskCount() {
  const visibleTasks = getVisibleTasks();
  const remainingTasks = visibleTasks.filter((task) => !task.completed).length;
  const label = remainingTasks === 1 ? 'task left' : 'tasks left';
  taskCount.textContent = `${remainingTasks} ${label}`;
}

function getVisibleTasks() {
  let filteredTasks = tasks.filter((task) => {
    if (currentView === 'today') {
      return isSameDay(task.createdAt || task.createdDate || Date.now());
    }

    if (currentView.startsWith('day-')) {
      const selectedDate = new Date(currentView.replace('day-', ''));
      return isSameDay(task.createdAt || task.createdDate || Date.now(), selectedDate);
    }

    if (currentView === 'completed') {
      return task.completed;
    }

    return true;
  });

  if (currentFilter === 'active') {
    filteredTasks = filteredTasks.filter((task) => !task.completed);
  }

  if (currentFilter === 'completed') {
    filteredTasks = filteredTasks.filter((task) => task.completed);
  }

  return filteredTasks;
}

function renderTasks() {
  const filteredTasks = getVisibleTasks();

  taskList.innerHTML = '';

  if (filteredTasks.length === 0) {
    const emptyState = document.createElement('li');
    emptyState.className = 'empty-state';

    if (currentView === 'today') {
      emptyState.textContent = 'No tasks for today yet. Add one to get started!';
    } else if (currentView === 'completed') {
      emptyState.textContent = 'No completed tasks yet.';
    } else {
      emptyState.textContent = 'No tasks here yet. Add one to get started!';
    }

    taskList.appendChild(emptyState);
    updateTaskCount();
    return;
  }

  filteredTasks.forEach((task) => {
    const listItem = document.createElement('li');
    listItem.className = `task-item ${task.completed ? 'completed' : ''}`;

    const main = document.createElement('div');
    main.className = 'task-main';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-check';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', `Mark task as ${task.completed ? 'incomplete' : 'complete'}`);

    const text = document.createElement('span');
    text.className = 'task-text';
    text.textContent = task.text;

    const dateBadge = document.createElement('span');
    dateBadge.className = 'task-date';
    dateBadge.textContent = new Date(task.createdAt || Date.now()).toLocaleDateString();

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = 'Delete';
    deleteBtn.setAttribute('aria-label', `Delete task: ${task.text}`);

    checkbox.addEventListener('change', () => {
      task.completed = checkbox.checked;
      saveTasks();
      renderTasks();
    });

    deleteBtn.addEventListener('click', () => {
      listItem.classList.add('removing');

      setTimeout(() => {
        tasks = tasks.filter((item) => item.id !== task.id);
        saveTasks();
        renderTasks();
      }, 180);
    });

    main.append(checkbox, text, dateBadge);
    listItem.append(main, deleteBtn);
    taskList.appendChild(listItem);
  });

  updateTaskCount();
}

function addTask(taskText) {
  const trimmedText = taskText.trim();

  if (!trimmedText) {
    return;
  }

  tasks.unshift({
    id: Date.now(),
    text: trimmedText,
    completed: false,
    createdAt: new Date().toISOString(),
  });

  saveTasks();
  renderTasks();
}

function buildWeekOptions() {
  const weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const weekDates = getWeekDates();

  weekSelect.innerHTML = '';

  const options = [
    { label: 'Home', value: 'home' },
    { label: 'Today', value: 'today' },
    ...weekDates.map((date) => ({
      label: `${weekdayNames[date.getDay()]}`,
      value: `day-${date.toISOString()}`
    })),
    { label: 'Completed', value: 'completed' }
  ];

  options.forEach((optionData) => {
    const option = document.createElement('option');
    option.value = optionData.value;
    option.textContent = optionData.label;
    weekSelect.appendChild(option);
  });

  weekSelect.value = currentView;
}

weekSelect.addEventListener('change', () => {
  currentView = weekSelect.value;
  currentFilter = 'all';

  if (currentView === 'completed') {
    currentFilter = 'completed';
  }

  filterButtons.forEach((button) => {
    button.classList.toggle('active', button.dataset.filter === currentFilter);
  });

  renderTasks();
});

taskForm.addEventListener('submit', (event) => {
  event.preventDefault();
  addTask(taskInput.value);
  taskInput.value = '';
  taskInput.focus();
});

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    currentFilter = button.dataset.filter;

    filterButtons.forEach((btn) => {
      btn.classList.toggle('active', btn === button);
    });

    renderTasks();
  });
});

clearCompletedBtn.addEventListener('click', () => {
  tasks = tasks.filter((task) => !task.completed);
  saveTasks();
  renderTasks();
});

buildWeekOptions();
renderTasks();
