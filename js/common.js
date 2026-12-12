// address of the backend api
const API_URL = 'http://127.0.0.1:3000';

// home page and navbar name for each role
const ROLE_PAGES = {
  admin: { page: 'admin.html', name: 'Admin Panel' },
  doctor: { page: 'doctor.html', name: 'Teaching' },
  student: { page: 'dashboard.html', name: 'My Learning' }
};

// get the logged in user saved at login
function getUser() {
  return JSON.parse(localStorage.getItem('user'));
}

// check if the logged in user has a role
function hasRole(role) {
  const user = getUser();
  return user !== null && user.roles.includes(role);
}

// pick the home page using the strongest role first
function getHomePage(user) {
  if (user.roles.includes('admin')) return 'admin.html';
  if (user.roles.includes('doctor')) return 'doctor.html';
  return 'dashboard.html';
}

// send a request to the api and return the json data
async function apiRequest(path, method, body) {
  const options = {
    method: method || 'GET',
    credentials: 'include'
  };

  // only send a json body when there is one
  if (body) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }

  const res = await fetch(API_URL + path, options);

  // token missing or expired so go back to login
  if (res.status === 401) {
    localStorage.removeItem('user');
    window.location.href = 'index.html';
    throw new Error('Please log in again');
  }

  // delete requests send back no data
  if (res.status === 204) {
    return {};
  }

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong');
  }

  return data;
}

// check the login and the role then build the navbar
function setupNavbar(allowedRoles) {
  const user = getUser();

  // nobody logged in so go to login
  if (!user) {
    window.location.href = 'index.html';
    return false;
  }

  // wrong role so go to this user home page
  if (!allowedRoles.some((role) => user.roles.includes(role))) {
    window.location.href = getHomePage(user);
    return false;
  }

  document.getElementById('brandLink').href = getHomePage(user);
  document.getElementById('userName').textContent = user.name;

  // add one link for each role the user has
  const navLinks = document.getElementById('navLinks');
  const currentPage = window.location.pathname.split('/').pop();

  ['admin', 'doctor', 'student'].forEach((role) => {
    if (!user.roles.includes(role)) return;

    const link = document.createElement('a');
    link.href = ROLE_PAGES[role].page;
    link.textContent = ROLE_PAGES[role].name;
    if (currentPage === ROLE_PAGES[role].page) link.className = 'active';
    navLinks.insertBefore(link, navLinks.firstChild);
  });

  // open and close the menu on small screens
  document.getElementById('navToggle').addEventListener('click', () => {
    document.getElementById('navbar').classList.toggle('open');
  });

  // log out on the backend then go to login
  document.getElementById('logoutBtn').addEventListener('click', async () => {
    try {
      await fetch(API_URL + '/auth/logout', {
        method: 'POST',
        credentials: 'include'
      });
    } catch (error) {
      // still log out locally if the server is down
    }

    localStorage.removeItem('user');
    window.location.href = 'index.html';
  });

  return true;
}

// switch between tabs on pages that have them
function setupTabs() {
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));

      tab.classList.add('active');
      document.getElementById(tab.dataset.panel).classList.add('active');
    });
  });
}

// read saved progress for the current user
function getProgress() {
  const user = getUser();
  return JSON.parse(localStorage.getItem('progress_' + user.id)) || {};
}

// save progress for the current user
function saveProgress(progress) {
  const user = getUser();
  localStorage.setItem('progress_' + user.id, JSON.stringify(progress));
}

// work out the percent done for one course
function getPercent(courseId) {
  const saved = getProgress()[courseId];

  if (!saved || saved.total === 0) {
    return 0;
  }

  return Math.round((saved.done.length / saved.total) * 100);
}

// turn a date from the api into a short readable date
function formatDate(value) {
  return new Date(value).toLocaleDateString();
}

// make an element with a class and some text
function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

// password rule used by the backend
function isStrongPassword(password) {
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/.test(password);
}
