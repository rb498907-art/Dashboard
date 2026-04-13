"use strict";

const STORAGE_KEY = "student-dashboard-data";
const students = [];
let editingRoll = null;
const gradeRanges = [
  { label: "0-59", min: 0, max: 59 },
  { label: "60-69", min: 60, max: 69 },
  { label: "70-79", min: 70, max: 79 },
  { label: "80-89", min: 80, max: 89 },
  { label: "90-100", min: 90, max: 100 },
];

function loadStudents() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;

  try {
    const saved = JSON.parse(raw);
    if (Array.isArray(saved)) {
      saved.forEach(item => {
        if (item && typeof item.name === "string" && Number.isInteger(item.roll) && typeof item.grade === "number") {
          students.push({ name: item.name, roll: item.roll, grade: item.grade });
        }
      });
    }
  } catch (error) {
    console.warn("Failed to load stored students", error);
  }
}

function saveStudents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}

function addStudent() {
  const nameInput = document.getElementById("name");
  const rollInput = document.getElementById("roll");
  const gradeInput = document.getElementById("grade");

  const name = nameInput.value.trim();
  const roll = Number(rollInput.value);
  const grade = Number(gradeInput.value);

  if (!name) {
    setMessage("Enter a student name", "error");
    nameInput.focus();
    return;
  }

  if (!Number.isInteger(roll) || roll <= 0) {
    setMessage("Roll number must be a positive integer", "error");
    rollInput.focus();
    return;
  }

  const existingIndex = students.findIndex(student => student.roll === roll);

  if (editingRoll === null) {
    if (existingIndex !== -1) {
      setMessage("This roll number is already used", "error");
      rollInput.focus();
      return;
    }
  } else if (roll !== editingRoll && existingIndex !== -1) {
    setMessage("This roll number is already used", "error");
    rollInput.focus();
    return;
  }

  if (Number.isNaN(grade) || grade < 0 || grade > 100) {
    setMessage("Grade must be between 0 and 100", "error");
    gradeInput.focus();
    return;
  }

  if (editingRoll === null) {
    students.push({ name, roll, grade });
    setMessage(`${name} added`, "success");
  } else {
    const index = students.findIndex(student => student.roll === editingRoll);
    if (index !== -1) {
      students[index] = { name, roll, grade };
    } else {
      students.push({ name, roll, grade });
    }
    setMessage(`${name} updated`, "success");
    editingRoll = null;
  }

  saveStudents();
  resetForm();
  setFormMode();
  refreshDashboard();
}

function resetForm() {
  document.getElementById("name").value = "";
  document.getElementById("roll").value = "";
  document.getElementById("grade").value = "";
}

function setFormMode() {
  const addBtn = document.getElementById("addBtn");
  const cancelBtn = document.getElementById("cancelEditBtn");

  if (editingRoll === null) {
    addBtn.textContent = "Add Student";
    cancelBtn.classList.add("hidden");
  } else {
    addBtn.textContent = "Save changes";
    cancelBtn.classList.remove("hidden");
  }
}

function startEditingStudent(roll) {
  const student = students.find(item => item.roll === roll);
  if (!student) return;

  editingRoll = roll;
  document.getElementById("name").value = student.name;
  document.getElementById("roll").value = student.roll;
  document.getElementById("grade").value = student.grade;
  setMessage(`Editing ${student.name}. Update values and save.`, "status");
  setFormMode();
}

function cancelEdit() {
  editingRoll = null;
  resetForm();
  setMessage("Edit cancelled", "status");
  setFormMode();
}

function getStatusFilter() {
  return document.getElementById("statusFilter").value;
}

function removeStudent(index) {
  if (index < 0 || index >= students.length) return;
  const removed = students.splice(index, 1)[0];
  if (editingRoll === removed.roll) {
    editingRoll = null;
    setFormMode();
  }
  saveStudents();
  setMessage(`${removed.name} removed`, "success");
  refreshDashboard();
}

function clearAllStudents() {
  if (students.length === 0) {
    setMessage("No students to clear", "error");
    return;
  }

  students.length = 0;
  editingRoll = null;
  setFormMode();
  saveStudents();
  setMessage("All students cleared", "success");
  refreshDashboard();
}

function getFilterText() {
  return document.getElementById("search").value.trim().toLowerCase();
}

function getSortOrder() {
  return document.getElementById("sortBy").value;
}

function getVisibleStudents() {
  const filterText = getFilterText();
  const sortOrder = getSortOrder();
  const statusFilter = getStatusFilter();

  const visible = students.filter(student => {
    const matchesText = !filterText || student.name.toLowerCase().includes(filterText) || String(student.roll).includes(filterText);
    const matchesStatus = statusFilter === "all"
      || (statusFilter === "passing" && student.grade >= 60)
      || (statusFilter === "failing" && student.grade < 60);
    return matchesText && matchesStatus;
  });

  const [field, direction] = sortOrder.split("-");
  visible.sort((a, b) => {
    if (field === "name") {
      return direction === "asc"
        ? a.name.localeCompare(b.name)
        : b.name.localeCompare(a.name);
    }

    if (field === "grade") {
      return direction === "asc" ? a.grade - b.grade : b.grade - a.grade;
    }

    return direction === "asc" ? a.roll - b.roll : b.roll - a.roll;
  });

  return visible;
}

function displayStudents() {
  const list = document.getElementById("studentList");
  list.innerHTML = "";
  const visible = getVisibleStudents();

  if (visible.length === 0) {
    const item = document.createElement("li");
    item.textContent = students.length === 0 ? "No students yet" : "No matching students found";
    item.style.color = "#6b7280";
    list.appendChild(item);
    return;
  }

  visible.forEach(student => {
    const item = document.createElement("li");
    if (student.grade < 60) {
      item.classList.add("failing");
    }

    const details = document.createElement("span");
    details.textContent = `${student.name} (Roll: ${student.roll}, Grade: ${student.grade})`;

    const actions = document.createElement("span");
    actions.style.display = "inline-flex";
    actions.style.gap = "0.5rem";

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.className = "edit";
    editBtn.addEventListener("click", () => startEditingStudent(student.roll));

    const delBtn = document.createElement("button");
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => {
      const index = students.findIndex(record => record.roll === student.roll);
      removeStudent(index);
    });

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    item.appendChild(details);
    item.appendChild(actions);
    list.appendChild(item);
  });
}

function computeStats() {
  if (students.length === 0) {
    return { count: 0, avg: 0, min: 0, max: 0, median: 0, stdDev: 0, passCount: 0, failCount: 0, passRate: 0, topStudent: "No students yet." };
  }

  let total = 0;
  let minGrade = Infinity;
  let maxGrade = -Infinity;
  let passCount = 0;
  let topStudent = students[0];

  for (const student of students) {
    total += student.grade;
    minGrade = Math.min(minGrade, student.grade);
    maxGrade = Math.max(maxGrade, student.grade);
    if (student.grade >= 60) passCount++;
    if (student.grade > topStudent.grade) topStudent = student;
  }

  const grades = students.map(student => student.grade).sort((a, b) => a - b);
  const mid = Math.floor(grades.length / 2);
  const median = grades.length % 2 === 1 ? grades[mid] : Number(((grades[mid - 1] + grades[mid]) / 2).toFixed(2));
  const mean = total / students.length;
  const variance = students.reduce((sum, student) => sum + Math.pow(student.grade - mean, 2), 0) / students.length;
  const stdDev = Number(Math.sqrt(variance).toFixed(2));
  const failCount = students.length - passCount;

  return {
    count: students.length,
    avg: Number(mean.toFixed(2)),
    min: minGrade,
    max: maxGrade,
    median,
    stdDev,
    passCount,
    failCount,
    passRate: Number(((passCount / students.length) * 100).toFixed(0)),
    topStudent: `${topStudent.name} with ${topStudent.grade}`,
  };
}

function computeDistribution() {
  return gradeRanges.map(range => {
    const count = students.filter(student => student.grade >= range.min && student.grade <= range.max).length;
    return { ...range, count };
  });
}

function renderDistribution(distribution) {
  const container = document.getElementById("gradeDistribution");
  container.innerHTML = "";
  const maxCount = Math.max(...distribution.map(segment => segment.count), 1);

  for (const segment of distribution) {
    const bar = document.createElement("div");
    bar.className = "bar";

    const label = document.createElement("div");
    label.className = "bar-label";
    label.textContent = segment.label;

    const track = document.createElement("div");
    track.className = "bar-track";
    const fill = document.createElement("div");
    fill.className = "bar-fill";
    const width = Math.round((segment.count / maxCount) * 100);
    fill.style.width = `${width}%`;
    track.appendChild(fill);

    const count = document.createElement("div");
    count.className = "bar-count";
    count.textContent = segment.count;

    bar.appendChild(label);
    bar.appendChild(track);
    bar.appendChild(count);
    container.appendChild(bar);
  }
}

function refreshDashboard() {
  displayStudents();

  const stats = computeStats();
  document.getElementById("studentsCount").textContent = stats.count;
  document.getElementById("avgGrade").textContent = stats.avg;
  document.getElementById("passRate").textContent = `${stats.passRate}%`;
  document.getElementById("maxGrade").textContent = stats.max;
  document.getElementById("medianGrade").textContent = stats.median;
  document.getElementById("failCount").textContent = stats.failCount;
  document.getElementById("topStudent").textContent = stats.count === 0 ? "No students yet." : `Top student: ${stats.topStudent}`;
  document.getElementById("stats").textContent =
    `Students: ${stats.count} | Average: ${stats.avg} | Median: ${stats.median} | Std Dev: ${stats.stdDev} | Passing: ${stats.passCount}`;

  renderDistribution(computeDistribution());

  if (editingRoll === null) {
    const performance = stats.count === 0 ? "Add a student to see performance" : stats.avg >= 75 ? "Great performance" : stats.avg >= 50 ? "Needs improvement" : "At risk";
    setMessage(performance, stats.count === 0 ? "status" : stats.avg >= 50 ? "success" : "error");
  } else {
    setMessage(`Editing student with roll ${editingRoll}`, "status");
  }
}

function exportCsv() {
  const visible = getVisibleStudents();
  if (visible.length === 0) {
    setMessage("No students to export", "error");
    return;
  }

  const header = ["Name", "Roll", "Grade"];
  const rows = visible.map(student => [student.name, student.roll, student.grade].join(","));
  const csv = [header.join(","), ...rows].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "students.csv";
  link.click();
  URL.revokeObjectURL(url);

  setMessage("Exported students.csv", "success");
}

function setMessage(text, type = "status") {
  const msg = document.getElementById("message");
  msg.textContent = text;
  msg.className = `message ${type}`;
}

window.onload = function () {
  loadStudents();
  document.getElementById("addBtn").addEventListener("click", e => {
    e.preventDefault();
    addStudent();
  });

  document.getElementById("clearBtn").addEventListener("click", clearAllStudents);
  document.getElementById("cancelEditBtn").addEventListener("click", cancelEdit);
  document.getElementById("exportBtn").addEventListener("click", exportCsv);
  document.getElementById("search").addEventListener("input", refreshDashboard);
  document.getElementById("statusFilter").addEventListener("change", refreshDashboard);
  document.getElementById("sortBy").addEventListener("change", refreshDashboard);

  setFormMode();
  refreshDashboard();
};
