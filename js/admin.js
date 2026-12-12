// all courses and all doctors from the backend
let courses = [];
let doctors = [];

// course that is open in the doctors popup
let selectedCourse = null;

// fetch every course including inactive ones
async function loadCourses() {
  const spinner = document.getElementById('courseSpinner');
  spinner.classList.add('show');

  try {
    const data = await apiRequest('/courses?include_inactive=true');
    courses = data.data;
    renderCourses();
  } catch (error) {
    alert(error.message);
  }

  spinner.classList.remove('show');
}

// fill the courses table
function renderCourses() {
  const table = document.getElementById('courseTable');
  table.innerHTML = '';

  if (courses.length === 0) {
    const row = document.createElement('tr');
    const cell = makeElement('td', 'muted', 'No courses yet');
    cell.colSpan = 5;
    row.appendChild(cell);
    table.appendChild(row);
    return;
  }

  courses.forEach((course) => {
    const row = document.createElement('tr');

    row.appendChild(makeElement('td', 'code', course.code));
    row.appendChild(makeElement('td', '', course.title));
    row.appendChild(makeElement('td', '', course.level));

    // active or inactive badge
    const statusCell = document.createElement('td');
    statusCell.appendChild(makeElement('span', course.is_active ? 'badge approved' : 'badge rejected',
      course.is_active ? 'Active' : 'Inactive'));
    row.appendChild(statusCell);

    // action buttons
    const actions = makeElement('td', 'actions-cell');

    const viewBtn = makeElement('button', 'btn btn-small', 'View');
    viewBtn.addEventListener('click', () => {
      window.location.href = 'course.html?id=' + course.id;
    });

    const doctorsBtn = makeElement('button', 'btn btn-small', 'Doctors');
    doctorsBtn.addEventListener('click', () => openDoctorModal(course));

    const toggleBtn = makeElement('button', course.is_active ? 'btn btn-small btn-danger' : 'btn btn-small btn-success',
      course.is_active ? 'Deactivate' : 'Activate');
    toggleBtn.addEventListener('click', () => toggleCourse(course));

    actions.appendChild(viewBtn);
    actions.appendChild(doctorsBtn);
    actions.appendChild(toggleBtn);
    row.appendChild(actions);

    table.appendChild(row);
  });
}

// deactivate or activate a course
async function toggleCourse(course) {
  const action = course.is_active ? 'deactivate' : 'activate';
  if (!confirm('Are you sure you want to ' + action + ' ' + course.code + '?')) return;

  try {
    const data = await apiRequest('/courses/' + course.id, 'PATCH', { is_active: !course.is_active });
    alert(data.message);
    loadCourses();
  } catch (error) {
    alert(error.message);
  }
}

// create a new course
document.getElementById('courseForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const code = document.getElementById('courseCode').value.trim();
  const title = document.getElementById('courseTitle').value.trim();
  const level = document.getElementById('courseLevel').value;
  const description = document.getElementById('courseDescription').value.trim();
  const courseErr = document.getElementById('courseErr');

  // code and title are required
  if (code.length < 2 || title === '') {
    courseErr.innerText = 'Code and title are required';
    return;
  }
  courseErr.innerText = '';

  try {
    const data = await apiRequest('/courses', 'POST', { code, title, level, description });
    alert(data.message);
    document.getElementById('courseForm').reset();
    loadCourses();
  } catch (error) {
    courseErr.innerText = error.message;
  }
});

// fetch every doctor for the assign list
async function loadDoctors() {
  try {
    const data = await apiRequest('/users?role=doctor');
    doctors = data.data;
  } catch (error) {
    alert(error.message);
  }
}

// open the popup and show the doctors of a course
async function openDoctorModal(course) {
  selectedCourse = course;
  document.getElementById('modalTitle').textContent = course.code + ' - ' + course.title;
  document.getElementById('modalErr').innerText = '';
  document.getElementById('doctorModal').classList.add('show');
  await renderAssigned();
}

// show assigned doctors and fill the select with the others
async function renderAssigned() {
  const list = document.getElementById('assignedList');
  const select = document.getElementById('doctorSelect');
  list.innerHTML = '';
  select.innerHTML = '';

  try {
    const data = await apiRequest('/courses/' + selectedCourse.id);
    const assigned = data.data.doctors;

    if (assigned.length === 0) {
      list.appendChild(makeElement('li', 'empty', 'No doctors assigned yet'));
    }

    assigned.forEach((doctor) => {
      const li = makeElement('li', 'row-item');
      li.appendChild(makeElement('span', '', doctor.name));

      const removeBtn = makeElement('button', 'btn btn-small btn-danger', 'Remove');
      removeBtn.addEventListener('click', () => removeDoctor(doctor));
      li.appendChild(removeBtn);

      list.appendChild(li);
    });

    // only show doctors that are not assigned yet
    const assignedIds = assigned.map((doctor) => doctor.id);
    const available = doctors.filter((doctor) => !assignedIds.includes(doctor.id));

    if (available.length === 0) {
      const option = makeElement('option', '', 'No more doctors to assign');
      option.value = '';
      select.appendChild(option);
    }

    available.forEach((doctor) => {
      const option = makeElement('option', '', doctor.name + ' - ' + doctor.email);
      option.value = doctor.id;
      select.appendChild(option);
    });
  } catch (error) {
    document.getElementById('modalErr').innerText = error.message;
  }
}

// assign the picked doctor to the course
document.getElementById('assignBtn').addEventListener('click', async () => {
  const userId = document.getElementById('doctorSelect').value;
  if (!userId) return;

  try {
    await apiRequest('/courses/' + selectedCourse.id + '/doctors', 'POST', { user_id: Number(userId) });
    renderAssigned();
  } catch (error) {
    document.getElementById('modalErr').innerText = error.message;
  }
});

// remove a doctor from the course
async function removeDoctor(doctor) {
  if (!confirm('Remove ' + doctor.name + ' from this course?')) return;

  try {
    await apiRequest('/courses/' + selectedCourse.id + '/doctors/' + doctor.id, 'DELETE');
    renderAssigned();
  } catch (error) {
    document.getElementById('modalErr').innerText = error.message;
  }
}

// close the popup
document.getElementById('closeModalBtn').addEventListener('click', () => {
  document.getElementById('doctorModal').classList.remove('show');
});

// fetch users with the picked role
async function loadUsers() {
  const spinner = document.getElementById('userSpinner');
  const role = document.getElementById('roleFilter').value;
  spinner.classList.add('show');

  try {
    const data = await apiRequest('/users' + (role ? '?role=' + role : ''));
    renderUsers(data.data);
  } catch (error) {
    alert(error.message);
  }

  spinner.classList.remove('show');
}

// fill the users table
function renderUsers(users) {
  const table = document.getElementById('userTable');
  table.innerHTML = '';

  users.forEach((user) => {
    const row = document.createElement('tr');
    row.appendChild(makeElement('td', '', user.id));
    row.appendChild(makeElement('td', '', user.name));
    row.appendChild(makeElement('td', '', user.email));

    // one badge for each role
    const rolesCell = document.createElement('td');
    user.roles.forEach((role) => {
      rolesCell.appendChild(makeElement('span', 'badge role ' + role, role));
    });
    row.appendChild(rolesCell);

    row.appendChild(makeElement('td', '', formatDate(user.created_at)));
    table.appendChild(row);
  });
}

// show level and school only for students
document.getElementById('userRole').addEventListener('change', () => {
  const isStudent = document.getElementById('userRole').value === 'student';
  document.getElementById('levelGroup').classList.toggle('hidden', !isStudent);
  document.getElementById('schoolGroup').classList.toggle('hidden', !isStudent);
});

// create a new user
document.getElementById('userForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const name = document.getElementById('userNameInput').value.trim();
  const email = document.getElementById('userEmail').value.trim();
  const password = document.getElementById('userPassword').value;
  const role = document.getElementById('userRole').value;
  const userErr = document.getElementById('userErr');

  // check the fields before sending
  if (name.length < 2) {
    userErr.innerText = 'Name too short';
    return;
  }
  if (!email.includes('@')) {
    userErr.innerText = 'Please enter a valid email';
    return;
  }
  if (!isStrongPassword(password)) {
    userErr.innerText = 'Password is not strong enough';
    return;
  }
  userErr.innerText = '';

  const body = { name, email, password, role };

  // students also need a level and a school
  if (role === 'student') {
    body.level = document.getElementById('userLevel').value;
    body.school = document.getElementById('userSchool').value.trim();
  }

  try {
    const data = await apiRequest('/users', 'POST', body);
    alert(data.message);
    document.getElementById('userForm').reset();
    document.getElementById('levelGroup').classList.remove('hidden');
    document.getElementById('schoolGroup').classList.remove('hidden');
    loadUsers();

    // a new doctor can be assigned straight away
    if (role === 'doctor') loadDoctors();
  } catch (error) {
    userErr.innerText = error.message;
  }
});

// reload the users when the filter changes
document.getElementById('roleFilter').addEventListener('change', loadUsers);

if (setupNavbar(['admin'])) {
  setupTabs();
  loadCourses();
  loadDoctors();
  loadUsers();
}
