import React, { useEffect, useMemo, useState } from "react";
import styles from "./App.module.css";

const STORAGE_KEY = "daylight.tasks.v1";
const THEME_KEY = "daylight.theme.v1";
const MAX_TASK_LENGTH = 120;
const FILTERS = ["All", "Active", "Completed"];
const CATEGORIES = ["Personal", "Work", "Study", "Health"];
const PRIORITIES = ["Low", "Medium", "High"];

function readStoredTasks() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (task) =>
        task &&
        typeof task.id === "string" &&
        typeof task.title === "string" &&
        typeof task.completed === "boolean",
    ).map((task) => ({
      id: task.id,
      title: task.title.slice(0, MAX_TASK_LENGTH),
      completed: task.completed,
      dueDate: typeof task.dueDate === "string" ? task.dueDate : "",
      priority: PRIORITIES.includes(task.priority) ? task.priority : "Medium",
      category: CATEGORIES.includes(task.category) ? task.category : "Personal",
      createdAt: Number.isFinite(task.createdAt) ? task.createdAt : Date.now(),
    }));
  } catch {
    return [];
  }
}

function createId() {
  return globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function formatDueDate(dateString) {
  if (!dateString) return "";
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(date);
}

function isOverdue(task) {
  if (!task.dueDate || task.completed) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(`${task.dueDate}T00:00:00`) < today;
}

function getInitialTheme() {
  try {
    return window.localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function App() {
  const [tasks, setTasks] = useState(readStoredTasks);
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("created");
  const [theme, setTheme] = useState(getInitialTheme);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [category, setCategory] = useState("Personal");
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      setError("Your browser couldn't save changes. Check your storage settings.");
    }
  }, [tasks]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // The selected theme still works for this session when storage is unavailable.
    }
  }, [theme]);

  const counts = useMemo(() => ({
    all: tasks.length,
    active: tasks.filter((task) => !task.completed).length,
    completed: tasks.filter((task) => task.completed).length,
  }), [tasks]);

  const visibleTasks = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const filtered = tasks.filter((task) => {
      const matchesFilter =
        filter === "All" ||
        (filter === "Active" && !task.completed) ||
        (filter === "Completed" && task.completed);
      const matchesQuery =
        !normalizedQuery ||
        task.title.toLocaleLowerCase().includes(normalizedQuery) ||
        task.category.toLocaleLowerCase().includes(normalizedQuery);
      return matchesFilter && matchesQuery;
    });

    return filtered.sort((first, second) => {
      if (sortBy === "dueDate") {
        if (!first.dueDate && !second.dueDate) return second.createdAt - first.createdAt;
        if (!first.dueDate) return 1;
        if (!second.dueDate) return -1;
        return first.dueDate.localeCompare(second.dueDate);
      }
      if (sortBy === "priority") {
        return PRIORITIES.indexOf(second.priority) - PRIORITIES.indexOf(first.priority);
      }
      return second.createdAt - first.createdAt;
    });
  }, [tasks, filter, query, sortBy]);

  function addTask(event) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Write a task before adding it.");
      return;
    }
    if (trimmedTitle.length > MAX_TASK_LENGTH) {
      setError(`Keep task names under ${MAX_TASK_LENGTH} characters.`);
      return;
    }

    setTasks((current) => [{
      id: createId(),
      title: trimmedTitle,
      completed: false,
      dueDate,
      priority,
      category,
      createdAt: Date.now(),
    }, ...current]);
    setTitle("");
    setDueDate("");
    setPriority("Medium");
    setCategory("Personal");
    setError("");
  }

  function toggleTask(id) {
    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task,
      ),
    );
  }

  function deleteTask(id) {
    setTasks((current) => current.filter((task) => task.id !== id));
    if (editingId === id) setEditingId(null);
  }

  function beginEdit(task) {
    setEditingId(task.id);
    setEditTitle(task.title);
    setError("");
  }

  function saveEdit(id) {
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      setError("A task name can't be empty.");
      return;
    }
    if (trimmedTitle.length > MAX_TASK_LENGTH) {
      setError(`Keep task names under ${MAX_TASK_LENGTH} characters.`);
      return;
    }
    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, title: trimmedTitle } : task,
      ),
    );
    setEditingId(null);
    setError("");
  }

  function handleEditKeyDown(event, id) {
    if (event.key === "Enter") {
      event.preventDefault();
      saveEdit(id);
    } else if (event.key === "Escape") {
      setEditingId(null);
      setError("");
    }
  }

  return (
    <main className={styles.app}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <a className={styles.brand} href="#" aria-label="Daylight home">
            <span className={styles.brandMark} aria-hidden="true">d</span>
            <span>daylight</span>
          </a>
          <button
            className={styles.themeButton}
            type="button"
            onClick={() => setTheme((current) => current === "light" ? "dark" : "light")}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          >
            <span aria-hidden="true">{theme === "light" ? "☾" : "☀"}</span>
            <span className={styles.themeLabel}>{theme === "light" ? "Dark mode" : "Light mode"}</span>
          </button>
        </header>

        <section className={styles.intro}>
          <p className={styles.eyebrow}>YOUR PERSONAL WORKSPACE</p>
          <h1>A little more <span>done.</span></h1>
          <p className={styles.subtitle}>Make room for what matters today.</p>
        </section>

        <section className={styles.stats} aria-label="Task summary">
          <article className={`${styles.statCard} ${styles.statTotal}`}>
            <span className={styles.statIcon} aria-hidden="true">✳</span>
            <div><p>Total tasks</p><strong>{counts.all}</strong></div>
          </article>
          <article className={`${styles.statCard} ${styles.statActive}`}>
            <span className={styles.statIcon} aria-hidden="true">◷</span>
            <div><p>In progress</p><strong>{counts.active}</strong></div>
          </article>
          <article className={`${styles.statCard} ${styles.statCompleted}`}>
            <span className={styles.statIcon} aria-hidden="true">✓</span>
            <div><p>Completed</p><strong>{counts.completed}</strong></div>
          </article>
        </section>

        <section className={styles.addCard} aria-labelledby="add-heading">
          <div className={styles.sectionHeading}>
            <span className={styles.addPlus} aria-hidden="true">+</span>
            <div>
              <h2 id="add-heading">Add a task</h2>
              <p>One small step at a time.</p>
            </div>
          </div>
          <form onSubmit={addTask} className={styles.addForm}>
            <label className={styles.srOnly} htmlFor="new-task">Task name</label>
            <input
              id="new-task"
              className={styles.taskInput}
              type="text"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                if (error) setError("");
              }}
              maxLength={MAX_TASK_LENGTH}
              placeholder="What would you like to get done?"
              autoComplete="off"
            />
            <div className={styles.formOptions}>
              <label className={styles.selectWrap}>
                <span className={styles.srOnly}>Category</span>
                <select value={category} onChange={(event) => setCategory(event.target.value)}>
                  {CATEGORIES.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label className={styles.selectWrap}>
                <span className={styles.srOnly}>Priority</span>
                <select value={priority} onChange={(event) => setPriority(event.target.value)}>
                  {PRIORITIES.map((item) => <option key={item} value={item}>{item} priority</option>)}
                </select>
              </label>
              <label className={styles.dateWrap}>
                <span className={styles.srOnly}>Due date</span>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                  aria-label="Due date"
                />
              </label>
              <button className={styles.addButton} type="submit">Add task <span aria-hidden="true">↗</span></button>
            </div>
            {error && editingId === null && <p className={styles.error} role="alert">{error}</p>}
          </form>
        </section>

        <section className={styles.listSection} aria-labelledby="tasks-heading">
          <div className={styles.listTop}>
            <div>
              <h2 id="tasks-heading">Your tasks <span className={styles.taskCount}>{counts.all}</span></h2>
              <p className={styles.listHint}>A clear mind starts with a clear list.</p>
            </div>
            <label className={styles.sortWrap}>
              <span className={styles.srOnly}>Sort tasks</span>
              <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                <option value="created">Recently added</option>
                <option value="dueDate">Due date</option>
                <option value="priority">Priority</option>
              </select>
            </label>
          </div>

          <div className={styles.controls}>
            <div className={styles.filters} role="group" aria-label="Filter tasks">
              {FILTERS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`${styles.filterButton} ${filter === item ? styles.filterSelected : ""}`}
                  onClick={() => setFilter(item)}
                  aria-pressed={filter === item}
                >
                  {item}
                  <span>{item === "All" ? counts.all : item === "Active" ? counts.active : counts.completed}</span>
                </button>
              ))}
            </div>
            <label className={styles.searchWrap}>
              <span className={styles.searchIcon} aria-hidden="true">⌕</span>
              <span className={styles.srOnly}>Search tasks</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search tasks"
              />
            </label>
          </div>

          <div className={styles.taskList}>
            {visibleTasks.length > 0 ? visibleTasks.map((task) => {
              const overdue = isOverdue(task);
              const isEditing = editingId === task.id;
              return (
                <article className={`${styles.taskRow} ${task.completed ? styles.taskDone : ""}`} key={task.id}>
                  <button
                    className={`${styles.checkbox} ${task.completed ? styles.checked : ""}`}
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    aria-label={`${task.completed ? "Mark as active" : "Mark as complete"}: ${task.title}`}
                    aria-pressed={task.completed}
                  >
                    {task.completed && <span aria-hidden="true">✓</span>}
                  </button>
                  <div className={styles.taskContent}>
                    {isEditing ? (
                      <input
                        className={styles.editInput}
                        value={editTitle}
                        onChange={(event) => {
                          setEditTitle(event.target.value);
                          if (error) setError("");
                        }}
                        onKeyDown={(event) => handleEditKeyDown(event, task.id)}
                        maxLength={MAX_TASK_LENGTH}
                        aria-label="Edit task name"
                        autoFocus
                      />
                    ) : (
                      <p className={styles.taskTitle}>{task.title}</p>
                    )}
                    <div className={styles.taskMeta}>
                      <span className={`${styles.categoryTag} ${styles[`category${task.category}`]}`}>{task.category}</span>
                      <span className={`${styles.priorityTag} ${styles[`priority${task.priority}`]}`}>
                        <span aria-hidden="true">●</span> {task.priority}
                      </span>
                      {task.dueDate && (
                        <span className={`${styles.dueDate} ${overdue ? styles.overdue : ""}`}>
                          <span aria-hidden="true">◷</span> {overdue ? "Overdue · " : ""}{formatDueDate(task.dueDate)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className={styles.rowActions}>
                    {isEditing ? (
                      <>
                        <button type="button" className={styles.actionButton} onClick={() => saveEdit(task.id)}>Save</button>
                        <button type="button" className={styles.actionButton} onClick={() => { setEditingId(null); setError(""); }}>Cancel</button>
                      </>
                    ) : (
                      <>
                        <button type="button" className={styles.actionButton} onClick={() => beginEdit(task)} aria-label={`Edit ${task.title}`}>Edit</button>
                        <button type="button" className={`${styles.actionButton} ${styles.deleteButton}`} onClick={() => deleteTask(task.id)} aria-label={`Delete ${task.title}`}>Delete</button>
                      </>
                    )}
                  </div>
                </article>
              );
            }) : (
              <div className={styles.emptyState}>
                <span className={styles.emptyIcon} aria-hidden="true">{query ? "⌕" : filter === "Completed" ? "✳" : "☀"}</span>
                <h3>{query ? "No matching tasks" : filter === "Completed" ? "Nothing completed just yet" : filter === "Active" ? "You're all caught up" : "Your list is a blank canvas"}</h3>
                <p>{query ? "Try another search, or clear the search field." : filter === "Active" ? "Take a breather. You’ve earned it." : "Add a task above and make today yours."}</p>
              </div>
            )}
          </div>
          {error && editingId !== null && <p className={styles.error} role="alert">{error}</p>}
        </section>

        <footer className={styles.footer}>
          <span>Made for a more mindful day <span aria-hidden="true">✳</span></span>
          <span>Your tasks stay on this device</span>
        </footer>
      </div>
    </main>
  );
}

export default App;
