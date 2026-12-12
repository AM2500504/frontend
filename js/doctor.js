// fetch the courses this doctor teaches
async function loadCourses() {
  const spinner = document.getElementById('courseSpinner');
  const grid = document.getElementById('courseGrid');
  spinner.classList.add('show');

  try {
    const data = await apiRequest('/me/courses');
    grid.innerHTML = '';

    if (data.data.length === 0) {
      grid.appendChild(makeElement('p', 'muted', 'You are not assigned to any course yet'));
    }

    data.data.forEach((course) => {
      const card = makeElement('div', 'card');
      card.appendChild(makeElement('span', 'code', course.code + ' - Level ' + course.level));
      card.appendChild(makeElement('h2', '', course.title));
      card.appendChild(makeElement('p', 'description', course.description || 'No description yet'));

      // open course button
      const button = makeElement('button', 'btn btn-full', 'Manage Course');
      button.addEventListener('click', () => {
        window.location.href = 'course.html?id=' + course.id;
      });
      card.appendChild(button);

      grid.appendChild(card);
    });
  } catch (error) {
    grid.appendChild(makeElement('p', 'error', error.message));
  }

  spinner.classList.remove('show');
}

// fetch enrolment requests with the picked status
async function loadRequests() {
  const spinner = document.getElementById('requestSpinner');
  const table = document.getElementById('requestTable');
  const status = document.getElementById('statusFilter').value;
  spinner.classList.add('show');

  try {
    const data = await apiRequest('/enrollments' + (status ? '?status=' + status : ''));
    table.innerHTML = '';

    if (data.data.length === 0) {
      const row = document.createElement('tr');
      const cell = makeElement('td', 'muted', 'No requests here');
      cell.colSpan = 6;
      row.appendChild(cell);
      table.appendChild(row);
    }

    data.data.forEach((request) => {
      const row = document.createElement('tr');

      // student name with email under it
      const studentCell = document.createElement('td');
      studentCell.appendChild(makeElement('div', '', request.student_name));
      studentCell.appendChild(makeElement('div', 'muted small', request.student_email));
      row.appendChild(studentCell);

      row.appendChild(makeElement('td', '', request.level || '-'));
      row.appendChild(makeElement('td', '', request.code + ' - ' + request.title));
      row.appendChild(makeElement('td', '', formatDate(request.requested_at)));

      const statusCell = document.createElement('td');
      statusCell.appendChild(makeElement('span', 'badge ' + request.status, request.status));
      row.appendChild(statusCell);

      // approve and reject only for pending requests
      const actions = makeElement('td', 'actions-cell');
      if (request.status === 'pending') {
        const approveBtn = makeElement('button', 'btn btn-small btn-success', 'Approve');
        approveBtn.addEventListener('click', () => decide(request, 'approved'));

        const rejectBtn = makeElement('button', 'btn btn-small btn-danger', 'Reject');
        rejectBtn.addEventListener('click', () => decide(request, 'rejected'));

        actions.appendChild(approveBtn);
        actions.appendChild(rejectBtn);
      } else {
        actions.appendChild(makeElement('span', 'muted small', 'Decided ' + formatDate(request.decided_at)));
      }
      row.appendChild(actions);

      table.appendChild(row);
    });
  } catch (error) {
    table.innerHTML = '';
    alert(error.message);
  }

  spinner.classList.remove('show');
}

// show how many requests are waiting on the tab
async function loadPendingCount() {
  try {
    const data = await apiRequest('/enrollments?status=pending');
    document.getElementById('pendingCount').textContent = data.results > 0 ? data.results : '';
  } catch (error) {
    // the count is only extra so ignore errors
  }
}

// approve or reject one request
async function decide(request, status) {
  try {
    const data = await apiRequest('/enrollments/' + request.id, 'PATCH', { status });
    alert(data.message || 'Request ' + status);
    loadRequests();
    loadPendingCount();
  } catch (error) {
    alert(error.message);
  }
}

// reload the table when the filter changes
document.getElementById('statusFilter').addEventListener('change', loadRequests);

if (setupNavbar(['doctor'])) {
  setupTabs();
  loadCourses();
  loadRequests();
  loadPendingCount();
}
