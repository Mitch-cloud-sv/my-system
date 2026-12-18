/* =========================================
   LOGIN
========================================= */

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", function(e) {

        e.preventDefault();

        const username =
            document.getElementById("username").value.trim();

        const password =
            document.getElementById("password").value.trim();

        if (username === "admin" && password === "admin123") {
            localStorage.setItem("loggedIn", "true");
            localStorage.setItem("currentUser", JSON.stringify({
                role: "admin", name: "Administrator"
            }));
            window.location.href = "dashboard.html";
            return;
        }

        // Teacher accounts are created by the administrator.
        const teacherAccounts = JSON.parse(localStorage.getItem("teachers") || "[]");
        const matchedTeacher = teacherAccounts.find(t =>
            (t.username || "").trim().toLowerCase() === username.toLowerCase() &&
            (t.password || "") === password
        );

        if (matchedTeacher) {
            localStorage.setItem("loggedIn", "true");
            localStorage.setItem("currentUser", JSON.stringify({
                role: "teacher",
                name: matchedTeacher.name,
                teacherId: matchedTeacher.teacherId,
                username: matchedTeacher.username
            }));
            window.location.href = "dashboard.html";
        } else {
            alert("Incorrect username or password. Please check your login details.");
        }

    });

}


/* =========================================
   DASHBOARD SECURITY
========================================= */

if (
    window.location.pathname.toLowerCase().includes("dashboard.html")
) {

    if (localStorage.getItem("loggedIn") !== "true") {
        window.location.href = "index.html";
    } else {
        applyAccountPermissions();
    }

}


/* =========================================
   LOGOUT
========================================= */

function logout() {

    localStorage.removeItem("loggedIn");
    localStorage.removeItem("currentUser");
    window.location.href = "index.html";

}


/* =========================================
   ACCOUNT PERMISSIONS
========================================= */
function getCurrentUser() {
    try { return JSON.parse(localStorage.getItem("currentUser") || '{"role":"admin","name":"Administrator"}'); }
    catch (e) { return { role: "admin", name: "Administrator" }; }
}

function applyAccountPermissions() {
    const user = getCurrentUser();
    const label = document.getElementById("accountLabel");
    if (label) label.textContent = (user.role === "teacher" ? "👨‍🏫 " : "👤 ") + user.name;

    if (user.role !== "teacher") return;

    // Teachers only see their own portal and assigned class schedules.
    document.querySelectorAll(".menu-item").forEach(item => item.hidden = true);
    const portalMenu = document.getElementById("teacherPortalMenu");
    if (portalMenu) portalMenu.hidden = false;

    ["home", "teacher", "schedule", "students", "rooms", "reports"].forEach(id => {
        const page = document.getElementById(id);
        if (page) page.hidden = true;
    });

    const portal = document.getElementById("teacherPortal");
    if (portal) {
        portal.hidden = false;
        portal.classList.add("active-page");
    }
    const title = document.getElementById("pageTitle");
    if (title) title.textContent = "My Teaching Schedule";
}
/* =========================================
   SIDEBAR
========================================= */

function toggleSidebar() {

    const sidebar =
        document.getElementById("sidebar");

    sidebar.classList.toggle("open");

}


/* =========================================
   PAGE NAVIGATION
========================================= */

function showPage(pageId) {

    const pages =
        document.querySelectorAll(".page");

    pages.forEach(page => {

        page.classList.remove("active-page");

    });


    const selected =
        document.getElementById(pageId);

    if (selected) {

        selected.classList.add("active-page");

    }


    const menuItems =
        document.querySelectorAll(".menu-item");

    menuItems.forEach(item => {

        item.classList.remove("active");

    });


    menuItems.forEach(item => {

        const text =
            item.innerText.toLowerCase();

        if (
            (pageId === "home" && text.includes("dashboard")) ||
            (pageId === "teacher" && text.includes("teacher")) ||
            (pageId === "schedule" && text.includes("schedule")) ||
            (pageId === "students" && text.includes("students")) ||
            (pageId === "rooms" && text.includes("rooms")) ||
            (pageId === "reports" && text.includes("reports"))
        ) {

            item.classList.add("active");

        }

    });


    const titles = {

        home: "Dashboard",

        teacher: "Teacher Management",

        schedule: "Class Schedule",

        students: "Student Management",

        rooms: "Room Management",

        reports: "Reports",
        teacherPortal: "My Teaching Schedule"

    };


    document.getElementById("pageTitle").textContent =
        titles[pageId];


    const sidebar =
        document.getElementById("sidebar");

    if (sidebar) {

        sidebar.classList.remove("open");

    }

}


/* =========================================
   TEACHER DATA
========================================= */

let teachers =
    JSON.parse(
        localStorage.getItem("teachers")
    ) || [];


/* =========================================
   ADD / EDIT TEACHER
========================================= */

const teacherForm =
    document.getElementById("teacherForm");

if (teacherForm) {

    teacherForm.addEventListener("submit", async function(e) {

        e.preventDefault();


        const editId =
            document.getElementById("teacherEditId").value;


        const teacher = {

            id: editId
                ? Number(editId)
                : Date.now(),

            name:
                document.getElementById("teacherName").value.trim(),

            teacherId:
                document.getElementById("teacherId").value.trim(),

            department:
                document.getElementById("teacherDepartment").value.trim(),

            subject:
                document.getElementById("teacherSubject").value.trim(),

            username: document.getElementById("teacherUsername").value.trim(),
            password: document.getElementById("teacherPassword").value,
            photo: ""
        };

        const existingTeacher = editId
            ? teachers.find(t => t.id === Number(editId))
            : null;
        teacher.photo = existingTeacher?.photo || "";
        if (editId) {
            teacher.username = teacher.username || existingTeacher?.username || "";
            teacher.password = teacher.password || existingTeacher?.password || "";
        }
        if (!teacher.username || !teacher.password) {
            if (!editId) { alert("Please create a username and password for this teacher account."); return; }
            teacher.username = existingTeacher?.username || "";
            teacher.password = existingTeacher?.password || "";
        }
        const duplicate = teachers.some(t => t.username === teacher.username && t.id !== teacher.id);
        if (duplicate) { alert("This username is already used. Please choose another one."); return; }

        const photoInput = document.getElementById("teacherPhoto");
        if (photoInput?.files?.[0]) {
            try {
                teacher.photo = await compressTeacherPhoto(photoInput.files[0]);
            } catch (error) {
                alert("Unable to load this picture. Please choose another image.");
                return;
            }
        }


        if (editId) {

            const index =
                teachers.findIndex(
                    t => t.id === Number(editId)
                );

            if (index !== -1) {

                teachers[index] = teacher;

                alert("Teacher updated successfully.");

            }

        } else {

            teachers.push(teacher);

            alert("Teacher added successfully.");

        }


        saveTeachers();

        clearTeacherForm();

        displayTeachers();

        updateStatistics();

    });

}


function saveTeachers() {

    localStorage.setItem(
        "teachers",
        JSON.stringify(teachers)
    );

}




/* Compress uploaded teacher photos for mobile storage */
function compressTeacherPhoto(file) {
    return new Promise((resolve, reject) => {
        if (!file.type.startsWith("image/")) {
            reject(new Error("Not an image"));
            return;
        }
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = () => {
            const image = new Image();
            image.onerror = reject;
            image.onload = () => {
                const maxSize = 420;
                const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
                const canvas = document.createElement("canvas");
                canvas.width = Math.round(image.width * scale);
                canvas.height = Math.round(image.height * scale);
                canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL("image/jpeg", 0.72));
            };
            image.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

function previewTeacherPhoto(input) {
    const preview = document.getElementById("teacherPhotoPreview");
    if (!preview || !input.files?.[0]) return;
    const reader = new FileReader();
    reader.onload = () => {
        preview.src = reader.result;
        preview.hidden = false;
    };
    reader.readAsDataURL(input.files[0]);
}

/* =========================================
   DISPLAY TEACHERS
========================================= */

function displayTeachers() {

    const table =
        document.getElementById("teacherTable");

    if (!table) return;


    const search =
        document.getElementById("teacherSearch")
        ?.value
        .toLowerCase() || "";


    table.innerHTML = "";


    const filtered =
        teachers.filter(t =>

            (t.name || "").toLowerCase().includes(search) ||

            (t.teacherId || "").toLowerCase().includes(search) ||

            (t.department || "").toLowerCase().includes(search) ||

            (t.subject || "").toLowerCase().includes(search)

        );


    filtered.forEach(t => {

        const row =
            document.createElement("tr");


        row.innerHTML = `

            <td class="teacher-photo-cell">${
                t.photo
                    ? `<img class="teacher-photo" src="${t.photo}" alt="Teacher photo">`
                    : `<span class="teacher-photo-placeholder">👤</span>`
            }</td>

            <td><strong>${safe(t.name)}</strong></td>

            <td>${safe(t.teacherId)}</td>

            <td>${safe(t.department)}</td>

            <td>${safe(t.subject)}</td>
            <td>${safe(t.username || "Not created")}</td>

            <td>

                <div class="action-buttons">

                    <button
                        class="edit-btn"
                        onclick="editTeacher(${t.id})"
                    >
                        Edit
                    </button>

                    <button
                        class="delete-btn"
                        onclick="deleteTeacher(${t.id})"
                    >
                        Delete
                    </button>

                </div>

            </td>
        `;


        table.appendChild(row);

    });

}


function editTeacher(id) {

    const teacher =
        teachers.find(t => t.id === id);

    if (!teacher) return;


    document.getElementById("teacherEditId").value =
        teacher.id;

    document.getElementById("teacherName").value =
        teacher.name;

    const photoPreview = document.getElementById("teacherPhotoPreview");
    if (photoPreview) {
        photoPreview.src = teacher.photo || "";
        photoPreview.hidden = !teacher.photo;
    }

    document.getElementById("teacherId").value =
        teacher.teacherId;

    document.getElementById("teacherDepartment").value =
        teacher.department;

    document.getElementById("teacherSubject").value =
        teacher.subject;
    document.getElementById("teacherUsername").value = teacher.username || "";
    document.getElementById("teacherPassword").value = "";

    showPage("teacher");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


function deleteTeacher(id) {

    if (!confirm("Delete this teacher?")) return;


    teachers =
        teachers.filter(
            t => t.id !== id
        );


    saveTeachers();

    displayTeachers();

    updateStatistics();

}


function clearTeacherForm() {

    if (!teacherForm) return;

    teacherForm.reset();

    document.getElementById("teacherEditId").value = "";
    const photoPreview = document.getElementById("teacherPhotoPreview");
    if (photoPreview) { photoPreview.src = ""; photoPreview.hidden = true; }

}


/* =========================================
   STUDENT DATA
========================================= */

let students =
    JSON.parse(
        localStorage.getItem("students")
    ) || [];


const studentForm =
    document.getElementById("studentForm");


if (studentForm) {

    studentForm.addEventListener("submit", function(e) {

        e.preventDefault();


        const editId =
            document.getElementById("studentEditId").value;


        const student = {

            id: editId
                ? Number(editId)
                : Date.now(),

            name:
                document.getElementById("studentName").value.trim(),

            studentId:
                document.getElementById("studentId").value.trim(),

            course:
                document.getElementById("studentCourse").value.trim(),

            year:
                document.getElementById("studentYear").value

        };


        if (editId) {

            const index =
                students.findIndex(
                    s => s.id === Number(editId)
                );

            if (index !== -1) {

                students[index] = student;

                alert("Student updated successfully.");

            }

        } else {

            students.push(student);

            alert("Student added successfully.");

        }


        localStorage.setItem(
            "students",
            JSON.stringify(students)
        );


        clearStudentForm();

        displayStudents();

        updateStatistics();

    });

}


function displayStudents() {

    const table =
        document.getElementById("studentTable");

    if (!table) return;


    const search =
        document.getElementById("studentSearch")
        ?.value
        .toLowerCase() || "";


    table.innerHTML = "";


    students
        .filter(s =>

            s.name.toLowerCase().includes(search) ||

            s.studentId.toLowerCase().includes(search) ||

            s.course.toLowerCase().includes(search)

        )
        .forEach(s => {

            const row =
                document.createElement("tr");


            row.innerHTML = `

                <td><strong>${safe(s.name)}</strong></td>

                <td>${safe(s.studentId)}</td>

                <td>${safe(s.course)}</td>

                <td>${safe(s.year)}</td>

                <td>

                    <div class="action-buttons">

                        <button
                            class="edit-btn"
                            onclick="editStudent(${s.id})"
                        >
                            Edit
                        </button>

                        <button
                            class="delete-btn"
                            onclick="deleteStudent(${s.id})"
                        >
                            Delete
                        </button>

                    </div>

                </td>

            `;


            table.appendChild(row);

        });

}


function editStudent(id) {

    const student =
        students.find(s => s.id === id);

    if (!student) return;


    document.getElementById("studentEditId").value =
        student.id;

    document.getElementById("studentName").value =
        student.name;

    document.getElementById("studentId").value =
        student.studentId;

    document.getElementById("studentCourse").value =
        student.course;

    document.getElementById("studentYear").value =
        student.year;


    showPage("students");

}


function deleteStudent(id) {

    if (!confirm("Delete this student?")) return;


    students =
        students.filter(
            s => s.id !== id
        );


    localStorage.setItem(
        "students",
        JSON.stringify(students)
    );


    displayStudents();

    updateStatistics();

}


function clearStudentForm() {

    if (!studentForm) return;

    studentForm.reset();

    document.getElementById("studentEditId").value = "";

}


/* =========================================
   ROOM DATA
========================================= */

let rooms =
    JSON.parse(
        localStorage.getItem("rooms")
    ) || [];


const roomForm =
    document.getElementById("roomForm");


if (roomForm) {

    roomForm.addEventListener("submit", function(e) {

        e.preventDefault();


        const editId =
            document.getElementById("roomEditId").value;


        const room = {

            id: editId
                ? Number(editId)
                : Date.now(),

            name:
                document.getElementById("roomName").value.trim(),

            building:
                document.getElementById("building").value.trim(),

            capacity:
                document.getElementById("capacity").value

        };


        if (editId) {

            const index =
                rooms.findIndex(
                    r => r.id === Number(editId)
                );

            if (index !== -1) {

                rooms[index] = room;

                alert("Room updated successfully.");

            }

        } else {

            rooms.push(room);

            alert("Room added successfully.");

        }


        localStorage.setItem(
            "rooms",
            JSON.stringify(rooms)
        );


        clearRoomForm();

        displayRooms();

        updateStatistics();

    });

}


function displayRooms() {

    const table =
        document.getElementById("roomTable");

    if (!table) return;


    table.innerHTML = "";


    rooms.forEach(room => {

        const row =
            document.createElement("tr");


        row.innerHTML = `

            <td><strong>${safe(room.name)}</strong></td>

            <td>${safe(room.building)}</td>

            <td>${safe(room.capacity)}</td>

            <td>

                <div class="action-buttons">

                    <button
                        class="edit-btn"
                        onclick="editRoom(${room.id})"
                    >
                        Edit
                    </button>

                    <button
                        class="delete-btn"
                        onclick="deleteRoom(${room.id})"
                    >
                        Delete
                    </button>

                </div>

            </td>

        `;


        table.appendChild(row);

    });

}


function editRoom(id) {

    const room =
        rooms.find(r => r.id === id);

    if (!room) return;


    document.getElementById("roomEditId").value =
        room.id;

    document.getElementById("roomName").value =
        room.name;

    document.getElementById("building").value =
        room.building;

    document.getElementById("capacity").value =
        room.capacity;


    showPage("rooms");

}


function deleteRoom(id) {

    if (!confirm("Delete this room?")) return;


    rooms =
        rooms.filter(
            r => r.id !== id
        );


    localStorage.setItem(
        "rooms",
        JSON.stringify(rooms)
    );


    displayRooms();

    updateStatistics();

}


function clearRoomForm() {

    if (!roomForm) return;

    roomForm.reset();

    document.getElementById("roomEditId").value = "";

}


/* =========================================
   SCHEDULE DATA
========================================= */

let schedules =
    JSON.parse(localStorage.getItem("schedules")) || [];

schedules = schedules.map(s => ({
    ...s,
    day: ({
        Monday: "MWF", Wednesday: "MWF", Friday: "MWF",
        Tuesday: "TTH", Thursday: "TTH"
    })[s.day] || s.day
}));
localStorage.setItem("schedules", JSON.stringify(schedules));


const scheduleForm =
    document.getElementById("scheduleForm");


// Use explicit 12-hour selectors so AM and PM are always available on mobile.
function initializeTimeSelectors(prefix) {
    const hourSelect = document.getElementById(prefix + "Hour");
    const minuteSelect = document.getElementById(prefix + "Minute");
    if (!hourSelect || !minuteSelect || hourSelect.dataset.ready === "true") return;

    for (let hour = 1; hour <= 12; hour++) {
        const option = document.createElement("option");
        option.value = String(hour);
        option.textContent = String(hour);
        hourSelect.appendChild(option);
    }
    for (let minute = 0; minute < 60; minute++) {
        const option = document.createElement("option");
        option.value = String(minute).padStart(2, "0");
        option.textContent = String(minute).padStart(2, "0");
        minuteSelect.appendChild(option);
    }
    hourSelect.dataset.ready = "true";
}

function getSelectedTime(prefix) {
    const hour = document.getElementById(prefix + "Hour").value;
    const minute = document.getElementById(prefix + "Minute").value;
    const period = document.getElementById(prefix + "Period").value;
    if (!hour || !minute || !period) return "";

    let hour24 = Number(hour) % 12;
    if (period === "PM") hour24 += 12;
    return String(hour24).padStart(2, "0") + ":" + minute;
}

function setSelectedTime(prefix, time) {
    initializeTimeSelectors(prefix);
    if (!time) return;
    const parts = time.split(":");
    const hour24 = Number(parts[0]);
    const hour12 = hour24 % 12 || 12;
    document.getElementById(prefix + "Hour").value = String(hour12);
    document.getElementById(prefix + "Minute").value = String(parts[1] || "00").padStart(2, "0");
    document.getElementById(prefix + "Period").value = hour24 >= 12 ? "PM" : "AM";
}

initializeTimeSelectors("start");
initializeTimeSelectors("end");

if (scheduleForm) {

    scheduleForm.addEventListener("submit", function(e) {

        e.preventDefault();


        const editId =
            document.getElementById("scheduleEditId").value;


        const schedule = {

            id: editId
                ? Number(editId)
                : Date.now(),

            subject:
                document.getElementById("subject").value.trim(),

            course:
                document.getElementById("course").value.trim(),

            teacher:
                document.getElementById("scheduleTeacher").value.trim(),

            day:
                document.getElementById("day").value,

            start:
                getSelectedTime("start"),

            end:
                getSelectedTime("end"),

            room:
                document.getElementById("scheduleRoom").value.trim()

        };


        if (editId) {

            const index =
                schedules.findIndex(
                    s => s.id === Number(editId)
                );

            if (index !== -1) {

                schedules[index] = schedule;

                alert("Schedule updated successfully.");

            }

        } else {

            schedules.push(schedule);

            alert("Schedule added successfully.");

        }


        localStorage.setItem(
            "schedules",
            JSON.stringify(schedules)
        );


        clearScheduleForm();

        displaySchedules();

        updateStatistics();

        displayTodayClasses();

    });

}


function displaySchedules() {

    const table =
        document.getElementById("scheduleTable");

    if (!table) return;


    const search =
        document.getElementById("scheduleSearch")
        ?.value
        .toLowerCase() || "";


    const dayFilter =
        document.getElementById("dayFilter")
        ?.value || "";


    table.innerHTML = "";


    const currentUser = getCurrentUser();
    schedules
        .filter(s => {
            if (currentUser.role === "teacher" && (s.teacher || "").toLowerCase() !== (currentUser.name || "").toLowerCase()) return false;

            const matchesSearch =

                s.subject.toLowerCase().includes(search) ||

                s.course.toLowerCase().includes(search) ||

                s.teacher.toLowerCase().includes(search) ||

                s.room.toLowerCase().includes(search);


            const matchesDay =
                !dayFilter ||
                s.day === dayFilter;


            return matchesSearch && matchesDay;

        })
        .forEach(s => {

            const row =
                document.createElement("tr");


            row.innerHTML = `

                <td>
                    <strong>${safe(s.subject)}</strong>
                </td>

                <td>${safe(s.course)}</td>

                <td>${safe(s.teacher)}</td>

                <td>${safe(s.day)}</td>

                <td>
                    ${formatTime(s.start)}
                    -
                    ${formatTime(s.end)}
                </td>

                <td>${safe(s.room)}</td>

                ${currentUser.role === "teacher" ? "" : `<td><div class="action-buttons"><button class="edit-btn" onclick="editSchedule(${s.id})">Edit</button><button class="delete-btn" onclick="deleteSchedule(${s.id})">Delete</button></div></td>`}

            `;


            table.appendChild(row);

        });

}


function editSchedule(id) {

    const schedule =
        schedules.find(s => s.id === id);

    if (!schedule) return;


    document.getElementById("scheduleEditId").value =
        schedule.id;

    document.getElementById("subject").value =
        schedule.subject;

    document.getElementById("course").value =
        schedule.course;

    document.getElementById("scheduleTeacher").value =
        schedule.teacher;

    document.getElementById("day").value =
        schedule.day;

    setSelectedTime("start", schedule.start);

    setSelectedTime("end", schedule.end);

    document.getElementById("scheduleRoom").value =
        schedule.room;


    showPage("schedule");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


function deleteSchedule(id) {

    if (!confirm("Delete this schedule?")) return;


    schedules =
        schedules.filter(
            s => s.id !== id
        );


    localStorage.setItem(
        "schedules",
        JSON.stringify(schedules)
    );


    displaySchedules();

    updateStatistics();

    displayTodayClasses();

}


function clearScheduleForm() {

    if (!scheduleForm) return;

    scheduleForm.reset();

    document.getElementById("scheduleEditId").value = "";

}


/* =========================================
   TODAY'S CLASSES
========================================= */

function displayTodayClasses() {

    const container =
        document.getElementById("todayClasses");

    if (!container) return;


    const days = [
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday"
    ];


    const today =
        days[new Date().getDay()];


    const todayGroup = ["Monday", "Wednesday", "Friday"].includes(today)
        ? "MWF"
        : ["Tuesday", "Thursday"].includes(today)
            ? "TTH"
            : today;

    const todaySchedules =
        schedules.filter(s => s.day === todayGroup || s.day === today);


    if (todaySchedules.length === 0) {

        container.innerHTML =
            `No classes scheduled for ${today}.`;

        return;

    }


    container.innerHTML = "";


    todaySchedules.forEach(s => {

        const div =
            document.createElement("div");

        div.className = "today-item";

        div.innerHTML = `

            <strong>${safe(s.subject)}</strong><br>

            <small>
                ${safe(s.course)}
                •
                ${safe(s.teacher)}
                •
                ${formatTime(s.start)}
                -
                ${formatTime(s.end)}
                •
                ${safe(s.room)}
            </small>

        `;

        container.appendChild(div);

    });

}


/* =========================================
   STATISTICS
========================================= */
function updateStatistics() {

    const teacherCount =
        document.getElementById("teacherCount");

    if (!teacherCount) return;


    teacherCount.textContent =
        teachers.length;

    document.getElementById("studentCount").textContent =
        students.length;

    document.getElementById("scheduleCount").textContent =
        schedules.length;

    document.getElementById("roomCount").textContent =
        rooms.length;

}


/* =========================================
   TIME FORMAT
========================================= */

function formatTime(time) {

    if (!time) return "";

    const parts =
        time.split(":");

    let hour =
        parseInt(parts[0]);

    const minute =
        parts[1];

    const ampm =
        hour >= 12
            ? "PM"
            : "AM";

    hour =
        hour % 12 || 12;

    return `${hour}:${minute} ${ampm}`;

}


/* =========================================
   PRINT
========================================= */

function printPage(pageId) {
    showPage(pageId);
    document.body.classList.add("printing");
    window.setTimeout(() => {
        window.print();
    }, 150);
}

function printSchedule() { printPage("schedule"); }
function printTeachers() { printPage("teacher"); }
function printStudents() { printPage("students"); }
function printRooms() { printPage("rooms"); }

window.addEventListener("afterprint", () => {
    document.body.classList.remove("printing");
});

/* =========================================
   SAFE TEXT
========================================= */
function safe(value) {

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}


/* =========================================
   INITIAL LOAD
========================================= */

if (
    window.location.pathname.toLowerCase().includes("dashboard.html")
) {

    displayTeachers();

    displayStudents();

    displayRooms();

    displaySchedules();

    updateStatistics();

    displayTodayClasses();

    if (getCurrentUser().role === "teacher") {
        displayTeacherPortal();
    }

}
