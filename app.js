const STORAGE_KEY = 'todolist_data';

// ---- 状态 ----
let currentDate = getToday();

// ---- 工具函数 ----
function getToday() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function formatDate(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const day = d.getDate();
    const w = weekdays[d.getDay()];
    return `${y}年${m}月${day}日 ${w}`;
}

function addDays(dateStr, n) {
    const d = new Date(dateStr + 'T00:00:00');
    d.setDate(d.getDate() + n);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function getDueStatus(dueDate) {
    if (!dueDate) return null;
    const today = getToday();
    if (dueDate < today) return 'overdue';
    if (dueDate === today) return 'due-today';
    return null;
}

function daysUntil(dueDate) {
    if (!dueDate) return null;
    const today = getToday();
    if (dueDate <= today) return null;
    const diff = Math.round((new Date(dueDate + 'T00:00:00') - new Date(today + 'T00:00:00')) / 86400000);
    return diff;
}

// ---- 数据操作 ----
function loadTodos() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

function saveTodos(todos) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function getDateTodos(date) {
    return loadTodos().filter(t => t.date === date);
}

// ---- DOM 引用 ----
const todoList = document.getElementById('todoList');
const todoInput = document.getElementById('todoInput');
const addBtn = document.getElementById('addBtn');
const emptyState = document.getElementById('emptyState');
const emptyText = document.getElementById('emptyText');
const todoCount = document.getElementById('todoCount');
const dateText = document.getElementById('dateText');
const datePicker = document.getElementById('datePicker');
const prevDayBtn = document.getElementById('prevDayBtn');
const nextDayBtn = document.getElementById('nextDayBtn');
const todayBtn = document.getElementById('todayBtn');
const dueDateInput = document.getElementById('dueDateInput');

// ---- 渲染 ----
function render() {
    const todos = getDateTodos(currentDate);
    todoList.innerHTML = '';
    const incompleted = todos.filter(t => !t.completed).length;

    todos.forEach(todo => {
        const li = document.createElement('li');
        li.className = 'todo-item' + (todo.completed ? ' completed' : '');
        li.dataset.id = todo.id;

        // checkbox
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.className = 'todo-checkbox';
        cb.checked = todo.completed;
        cb.addEventListener('change', () => toggleTodo(todo.id));

        // content wrapper (title + due date)
        const content = document.createElement('div');
        content.className = 'todo-content';

        const span = document.createElement('span');
        span.className = 'todo-title';
        span.textContent = todo.title;
        span.addEventListener('dblclick', () => startEdit(li, content, span, todo));

        content.appendChild(span);

        // due date display
        if (todo.dueDate) {
            const due = document.createElement('div');
            due.className = 'todo-due';
            const status = getDueStatus(todo.dueDate);
            if (status) due.classList.add(status);

            const d = new Date(todo.dueDate + 'T00:00:00');
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            let text = `📅 截止: ${mm}-${dd}`;

            if (status === 'overdue') {
                const days = Math.round((new Date(getToday() + 'T00:00:00') - new Date(todo.dueDate + 'T00:00:00')) / 86400000);
                text += ` · 已过期 ${days} 天`;
            } else if (status === 'due-today') {
                text += ` · 今天到期`;
            }

            due.textContent = text;
            content.appendChild(due);
        }

        // delete button
        const delBtn = document.createElement('button');
        delBtn.className = 'todo-delete-btn';
        delBtn.textContent = '✕';
        delBtn.addEventListener('click', () => deleteTodo(todo.id));

        li.appendChild(cb);
        li.appendChild(content);
        li.appendChild(delBtn);
        todoList.appendChild(li);
    });

    // 空状态
    const isToday = currentDate === getToday();
    if (todos.length === 0) {
        emptyText.innerHTML = isToday
            ? '还没有待办事项<br>在上面输入并添加吧'
            : `${formatDate(currentDate)}<br>没有待办事项`;
    }
    emptyState.style.display = todos.length === 0 ? 'block' : 'none';

    // 统计
    todoCount.textContent = `共 ${todos.length} 项，${incompleted} 项未完成`;

    // 日期标题
    dateText.textContent = formatDate(currentDate);
    datePicker.value = currentDate;

    // 「今日」按钮高亮
    todayBtn.style.opacity = currentDate === getToday() ? '0.6' : '1';
}

// ---- CRUD ----
function addTodo() {
    const title = todoInput.value.trim();
    if (!title) return;

    const todos = loadTodos();
    todos.unshift({
        id: Date.now(),
        title,
        completed: false,
        date: currentDate,
        createdAt: new Date().toISOString(),
        dueDate: dueDateInput.value || null,
    });
    saveTodos(todos);
    todoInput.value = '';
    dueDateInput.value = '';
    todoInput.focus();
    render();
}

function toggleTodo(id) {
    const todos = loadTodos();
    const todo = todos.find(t => t.id === id);
    if (todo) {
        todo.completed = !todo.completed;
        saveTodos(todos);
        render();
    }
}

function deleteTodo(id) {
    const todos = loadTodos().filter(t => t.id !== id);
    saveTodos(todos);
    render();
}

function startEdit(li, content, span, todo) {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'todo-edit-input';
    input.value = todo.title;

    const save = () => {
        const val = input.value.trim();
        if (val && val !== todo.title) {
            const todos = loadTodos();
            const target = todos.find(t => t.id === todo.id);
            if (target) {
                target.title = val;
                saveTodos(todos);
                render();
            }
        } else {
            render();
        }
    };

    input.addEventListener('blur', save);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') input.blur();
        else if (e.key === 'Escape') render();
    });

    content.replaceChild(input, span);
    input.focus();
    input.select();
}

// ---- 日期导航 ----
function changeDate(delta) {
    currentDate = addDays(currentDate, delta);
    render();
}

function jumpToToday() {
    currentDate = getToday();
    render();
}

function openDatePicker() {
    datePicker.showPicker();
}

// ---- 事件绑定 ----
addBtn.addEventListener('click', addTodo);
todoInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addTodo();
});

prevDayBtn.addEventListener('click', () => changeDate(-1));
nextDayBtn.addEventListener('click', () => changeDate(1));

dateText.addEventListener('click', openDatePicker);

datePicker.addEventListener('change', () => {
    if (datePicker.value) {
        currentDate = datePicker.value;
        render();
    }
});

todayBtn.addEventListener('click', jumpToToday);

// 键盘左右快捷键
document.addEventListener('keydown', (e) => {
    if (e.target === todoInput || e.target.type === 'text') return;
    if (e.key === 'ArrowLeft') changeDate(-1);
    else if (e.key === 'ArrowRight') changeDate(1);
});

// ---- 启动 ----
render();
