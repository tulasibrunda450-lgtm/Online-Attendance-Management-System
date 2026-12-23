
let students = JSON.parse(
    localStorage.getItem("students") || "[]"
);

let attendance = JSON.parse(
    localStorage.getItem("attendance") || "{}"
);

const today = new Date().toLocaleDateString("en-CA");

document.getElementById("attendanceDate").value = today;

function saveData() {
    localStorage.setItem(
        "students", JSON.stringify(students)
    );

    localStorage.setItem(
        "attendance", JSON.stringify(attendance)
    );
}

function showSection(sectionId) {
    document.querySelectorAll(".section").forEach(section => {
        section.classList.add("hidden");
    });

    document.getElementById(sectionId).classList.remove("hidden");

    if(sectionId === "dashboard") updateDashboard();
    if(sectionId === "students") displayStudents();
    if(sectionId === "attendance") loadAttendance();
    if(sectionId === "reports") displayReports();
}

function addStudent() {
    const roll = document.getElementById("roll").value.trim();
    const name = document.getElementById("name").value.trim();
    const course = document.getElementById("course").value.trim();

    if(!roll || !name || !course) {
        alert("Please fill all fields");
        return;
    }

    if(students.some(s => s.roll === roll)) {
        alert("Roll number already exists");
        return;
    }

    students.push({roll, name, course});

    saveData();

    document.getElementById("roll").value = "";
    document.getElementById("name").value = "";
    document.getElementById("course").value = "";

    displayStudents();
    updateDashboard();

    alert("Student added successfully!");
}

function displayStudents() {
    const search = document.getElementById("search")
        .value.toLowerCase();

    const table = document.getElementById("studentTable");

    table.innerHTML = "";

    students.filter(s =>
        s.roll.toLowerCase().includes(search) ||
        s.name.toLowerCase().includes(search)
    ).forEach(s => {
        table.innerHTML += `
        <tr>
            <td>${escapeHTML(s.roll)}</td>
            <td>${escapeHTML(s.name)}</td>
            <td>${escapeHTML(s.course)}</td>
            <td>
                <button onclick="deleteStudent('${encodeURIComponent(s.roll)}')">
                    Delete
                </button>
            </td>
        </tr>`;
    });
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&":"&amp;",
        "<":"&lt;",
        ">":"&gt;",
        '"':"&quot;",
        "'":"&#39;"
    })[char]);
}

function deleteStudent(encodedRoll) {
    const roll = decodeURIComponent(encodedRoll);

    if(!confirm("Delete this student?")) return;

    students = students.filter(s => s.roll !== roll);

    saveData();
    displayStudents();
    updateDashboard();
}

function loadAttendance() {
    const date = document.getElementById("attendanceDate").value;

    if(!date) return alert("Select a date");

    const table = document.getElementById("attendanceTable");
    table.innerHTML = "";

    students.forEach(s => {
        const status = attendance[date]?.[s.roll] || "Present";

        table.innerHTML += `
        <tr>
            <td>${escapeHTML(s.roll)}</td>
            <td>${escapeHTML(s.name)}</td>
            <td>
                <select id="status-${encodeURIComponent(s.roll)}">
                    <option value="Present" ${status === "Present" ? "selected" : ""}>Present</option>
                    <option value="Absent" ${status === "Absent" ? "selected" : ""}>Absent</option>
                </select>
            </td>
        </tr>`;
    });
}

function saveAttendance() {
    const date = document.getElementById("attendanceDate").value;

    if(!date) return alert("Select a date");

    if(students.length === 0) {
        return alert("Add students first");
    }

    const day = {};

    students.forEach(s => {
        const element = document.getElementById(
            "status-" + encodeURIComponent(s.roll)
        );

        if(element) day[s.roll] = element.value;
    });

    if(Object.keys(day).length !== students.length) {
        return alert("Load the student list first");
    }

    attendance[date] = day;

    saveData();
    updateDashboard();
    alert("Attendance saved successfully!");
}

function updateDashboard() {
    const date = document.getElementById("attendanceDate").value || today;
    const day = attendance[date] || {};

    const values = Object.values(day);

    const present = values.filter(v => v === "Present").length;
    const absent = values.filter(v => v === "Absent").length;

    document.getElementById("totalStudents").textContent =
        students.length;

    document.getElementById("presentCount").textContent = present;

    document.getElementById("absentCount").textContent = absent;

    const rate = students.length
        ? Math.round(present / students.length * 100)
        : 0;

    document.getElementById("attendanceRate").textContent =
        rate + "%";
}

function displayReports() {
    const table = document.getElementById("reportTable");
    table.innerHTML = "";

    students.forEach(s => {
        let total = 0;
        let present = 0;

        Object.values(attendance).forEach(day => {
            if(day[s.roll]) {
                total++;

                if(day[s.roll] === "Present") {
                    present++;
                }
            }
        });

        const percentage = total
            ? Math.round(present / total * 100)
            : 0;

        table.innerHTML += `
        <tr>
            <td>${escapeHTML(s.roll)}</td>
            <td>${escapeHTML(s.name)}</td>
            <td>${total}</td>
            <td>${present}</td>
            <td style="color:${percentage < 75 ? 'red' : 'green'}">
                ${percentage}%
            </td>
        </tr>`;
    });
}

function exportCSV() {
    const rows = [
        ["Roll No", "Name", "Total Classes", "Present", "Percentage"]
    ];

    students.forEach(s => {
        let total = 0, present = 0;

        Object.values(attendance).forEach(day => {
            if(day[s.roll]) {
                total++;
                if(day[s.roll] === "Present") present++;
            }
        });

        const percentage = total
            ? Math.round(present / total * 100)
            : 0;

        rows.push([
            s.roll, s.name, total, present, percentage + "%"
        ]);
    });

    const csv = rows.map(row =>
        row.map(value =>
            '"' + String(value).replace(/"/g, '""') + '"'
        ).join(",")
    ).join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "attendance-report.csv";
    link.click();

    URL.revokeObjectURL(url);
}

document.getElementById("attendanceDate")
    .addEventListener("change", () => {
        loadAttendance();
        updateDashboard();
    });

updateDashboard();
