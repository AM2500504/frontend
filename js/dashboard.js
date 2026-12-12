// courses this student requested or joined
let myCourses = [];

// build one card for my courses
function createCard(course) {
  const card = makeElement('div', 'card');

  // course code and status badge
  const top = makeElement('div', 'card-top');
  top.appendChild(makeElement('span', 'code', course.code + ' - Level ' + course.level));
  top.appendChild(makeElement('span', 'badge ' + course.status, course.status));

  // course progress bar
  const percent = getPercent(course.id);
  const progress = makeElement('div', 'progress');
  const fill = makeElement('div', 'progress-fill');
  progress.appendChild(fill);

  // open course button
  const button = makeElement('button', 'btn btn-full');

  if (course.status === 'pending') {
    button.textContent = 'Waiting for approval';
    button.disabled = true;
  } else if (course.status === 'rejected') {
    button.textContent = 'Request rejected';
    button.disabled = true;
  } else {
    button.textContent = 'Continue Learning';
    button.addEventListener('click', () => {
      window.location.href = 'course.html?id=' + course.id;
    });
  }

  card.appendChild(top);
  card.appendChild(makeElement('h2', '', course.title));
  card.appendChild(makeElement('p', 'description', course.description || 'No description yet'));
  card.appendChild(progress);
  card.appendChild(makeElement('p', 'muted small', percent + '% complete'));
  card.appendChild(button);

  // grow the bar after the card is on the page so the transition plays
  setTimeout(() => {
    fill.style.transform = 'scaleX(' + percent / 100 + ')';
  }, 100);

  return card;
}

// show my courses that match the search box
function renderMyCourses() {
  const search = document.getElementById('searchInput').value.toLowerCase();
  const grid = document.getElementById('courseGrid');
  grid.innerHTML = '';

  // filter courses by title or code
  const filteredCourses = myCourses.filter((course) =>
    course.title.toLowerCase().includes(search) ||
    course.code.toLowerCase().includes(search)
  );

  if (filteredCourses.length === 0) {
    const text = myCourses.length === 0
      ? 'You have no courses yet so open Browse Courses to request one'
      : 'No courses match your search';
    grid.appendChild(makeElement('p', 'muted', text));
    return;
  }

  filteredCourses.forEach((course) => {
    grid.appendChild(createCard(course));
  });
}

// fetch my courses from the backend
async function loadMyCourses() {
  const spinner = document.getElementById('spinner');
  spinner.classList.add('show');

  try {
    const data = await apiRequest('/me/courses');
    myCourses = data.data;
    renderMyCourses();
  } catch (error) {
    document.getElementById('dashboardErr').innerText = error.message;
  }

  spinner.classList.remove('show');
}

// fetch every active course to browse
async function loadBrowse() {
  const spinner = document.getElementById('browseSpinner');
  const grid = document.getElementById('browseGrid');
  const level = document.getElementById('levelFilter').value;
  spinner.classList.add('show');

  try {
    const data = await apiRequest('/courses' + (level ? '?level=' + level : ''));
    grid.innerHTML = '';

    if (data.data.length === 0) {
      grid.appendChild(makeElement('p', 'muted', 'No courses found'));
    }

    data.data.forEach((course) => {
      const card = makeElement('div', 'card');
      card.appendChild(makeElement('span', 'code', course.code + ' - Level ' + course.level));
      card.appendChild(makeElement('h2', '', course.title));
      card.appendChild(makeElement('p', 'description', course.description || 'No description yet'));

      // check if the student already asked for this course
      const mine = myCourses.find((c) => c.id === course.id);
      const button = makeElement('button', 'btn btn-full');

      if (mine) {
        button.textContent = mine.status === 'approved' ? 'Already enrolled' : 'Request ' + mine.status;
        button.disabled = true;
      } else {
        button.textContent = 'Request Enrolment';
        button.addEventListener('click', () => requestEnrolment(course, button));
      }

      card.appendChild(button);
      grid.appendChild(card);
    });
  } catch (error) {
    document.getElementById('dashboardErr').innerText = error.message;
  }

  spinner.classList.remove('show');
}

// ask to join a course
async function requestEnrolment(course, button) {
  button.disabled = true;

  try {
    const data = await apiRequest('/enrollments', 'POST', { course_id: course.id });
    alert(data.message + ' for ' + course.code);
    await loadMyCourses();
    loadBrowse();
  } catch (error) {
    alert(error.message);
    button.disabled = false;
  }
}

// filter again every time the user types
document.getElementById('searchInput').addEventListener('input', renderMyCourses);

// reload browse when the level changes
document.getElementById('levelFilter').addEventListener('change', loadBrowse);

// load my courses first so browse knows what is already requested
async function start() {
  await loadMyCourses();
  loadBrowse();
}

if (setupNavbar(['student'])) {
  setupTabs();
  start();
}
