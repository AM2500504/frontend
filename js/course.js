// course id from the page address
const courseId = new URLSearchParams(window.location.search).get('id');

let materials = [];
let announcements = [];

// true when the logged in doctor teaches this course
let isCourseDoctor = false;

// only students track progress
const isStudent = hasRole('student');

// open and close each accordion section
document.querySelectorAll('.accordion-header').forEach((header) => {
  header.addEventListener('click', () => {
    header.parentElement.classList.toggle('open');
  });
});

// get the list of finished material ids for this course
function getDone() {
  const saved = getProgress()[courseId];
  return saved ? saved.done : [];
}

// save the finished ids and the total for this course
function saveDone(done) {
  const progress = getProgress();
  progress[courseId] = { done: done, total: materials.length };
  saveProgress(progress);
}

// update the progress bar at the top of the sidebar
function updateProgressBar() {
  const done = getDone();
  const percent = getPercent(courseId);

  document.getElementById('progressFill').style.transform = 'scaleX(' + percent / 100 + ')';
  document.getElementById('progressText').textContent =
    done.length + ' of ' + materials.length + ' materials complete - ' + percent + '%';
}

// highlight the clicked item in the sidebar
function setActive(item) {
  document.querySelectorAll('.list li').forEach((li) => li.classList.remove('active'));
  if (item) item.classList.add('active');
}

// clear the content area and replay the fade in animation
function clearContent() {
  const content = document.getElementById('content');
  content.innerHTML = '';
  content.classList.remove('fade-in');
  void content.offsetWidth;
  content.classList.add('fade-in');
  return content;
}

// delete a material or an announcement then reload the lists
async function deleteItem(path, name) {
  if (!confirm('Delete ' + name + '?')) return;

  try {
    await apiRequest(path, 'DELETE');
    alert(name + ' deleted');
    loadItems();
  } catch (error) {
    alert(error.message);
  }
}

// show one material in the main area
function showMaterial(material, item) {
  setActive(item);
  const content = clearContent();

  content.appendChild(makeElement('h2', '', material.title));
  content.appendChild(makeElement('p', '', 'File: ' + material.original_name));
  content.appendChild(makeElement('p', 'muted',
    'Uploaded by ' + (material.uploaded_by_name || 'unknown') + ' on ' + formatDate(material.uploaded_at)));

  const actions = makeElement('div', 'actions');

  // download link sends the login cookie with it
  const download = makeElement('a', 'btn', 'Download');
  download.href = API_URL + '/materials/' + material.id + '/download';
  actions.appendChild(download);

  // students can mark the material as complete
  if (isStudent) {
    const completeBtn = makeElement('button');
    completeBtn.type = 'button';

    // set the button text and colour from the saved progress
    function updateCompleteBtn() {
      if (getDone().includes(material.id)) {
        completeBtn.className = 'btn btn-success';
        completeBtn.textContent = 'Completed ✓';
      } else {
        completeBtn.className = 'btn';
        completeBtn.textContent = 'Mark as Complete';
      }
    }

    // toggle this material as done or not done
    completeBtn.addEventListener('click', () => {
      let done = getDone();

      if (done.includes(material.id)) {
        done = done.filter((id) => id !== material.id);
      } else {
        done.push(material.id);
      }

      saveDone(done);
      item.classList.toggle('done');
      updateCompleteBtn();
      updateProgressBar();
    });

    updateCompleteBtn();
    actions.appendChild(completeBtn);
  }

  // doctors of the course can delete it
  if (isCourseDoctor) {
    const deleteBtn = makeElement('button', 'btn btn-danger', 'Delete');
    deleteBtn.addEventListener('click', () => deleteItem('/materials/' + material.id, material.title));
    actions.appendChild(deleteBtn);
  }

  content.appendChild(actions);
}

// show one announcement in the main area
function showAnnouncement(announcement, item) {
  setActive(item);
  const content = clearContent();

  content.appendChild(makeElement('h2', '', announcement.title));
  content.appendChild(makeElement('p', 'muted',
    'Posted by ' + (announcement.author_name || 'unknown') + ' on ' + formatDate(announcement.created_at)));
  content.appendChild(makeElement('p', 'body', announcement.body || ''));

  // doctors of the course can delete it
  if (isCourseDoctor) {
    const actions = makeElement('div', 'actions');
    const deleteBtn = makeElement('button', 'btn btn-danger', 'Delete');
    deleteBtn.addEventListener('click', () => deleteItem('/announcements/' + announcement.id, announcement.title));
    actions.appendChild(deleteBtn);
    content.appendChild(actions);
  }
}

// show the upload form in the main area
function showUploadForm() {
  setActive(null);
  const content = clearContent();

  content.appendChild(makeElement('h2', '', 'Upload Material'));
  content.innerHTML += `
    <form id="uploadForm" novalidate>
      <div class="input-group">
        <label for="materialTitle">Title</label>
        <input type="text" id="materialTitle" required>
      </div>
      <div class="input-group">
        <label for="materialFile">File</label>
        <input type="file" id="materialFile" accept=".pdf,.docx,.pptx,.xlsx,.zip,.png,.jpg,.jpeg,.txt" required>
        <span class="muted small">pdf docx pptx xlsx zip png jpg or txt up to 10 MB</span>
      </div>
      <button type="submit" class="btn" id="uploadBtn">Upload</button>
      <span class="error" id="uploadErr"></span>
    </form>`;

  document.getElementById('uploadForm').addEventListener('submit', uploadMaterial);
}

// send the picked file as the request body
async function uploadMaterial(e) {
  e.preventDefault();

  const title = document.getElementById('materialTitle').value.trim();
  const file = document.getElementById('materialFile').files[0];
  const uploadErr = document.getElementById('uploadErr');

  if (title === '' || !file) {
    uploadErr.innerText = 'Title and file are required';
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    uploadErr.innerText = 'File must be 10 MB or less';
    return;
  }

  const uploadBtn = document.getElementById('uploadBtn');
  uploadBtn.disabled = true;
  uploadBtn.innerText = 'Uploading...';
  uploadErr.innerText = '';

  try {
    const url = API_URL + '/courses/' + courseId + '/materials?title=' +
      encodeURIComponent(title) + '&filename=' + encodeURIComponent(file.name);

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      credentials: 'include',
      body: file
    });

    const data = await res.json();

    if (res.ok) {
      alert(data.message);
      loadItems();
      return;
    }

    uploadErr.innerText = data.message || 'Upload failed';
  } catch (error) {
    uploadErr.innerText = 'Cannot reach the server';
  }

  uploadBtn.disabled = false;
  uploadBtn.innerText = 'Upload';
}

// show the announcement form in the main area
function showPostForm() {
  setActive(null);
  const content = clearContent();

  content.appendChild(makeElement('h2', '', 'Post Announcement'));
  content.innerHTML += `
    <form id="postForm" novalidate>
      <div class="input-group">
        <label for="announcementTitle">Title</label>
        <input type="text" id="announcementTitle" required>
      </div>
      <div class="input-group">
        <label for="announcementBody">Message</label>
        <textarea id="announcementBody" rows="5"></textarea>
      </div>
      <button type="submit" class="btn">Post</button>
      <span class="error" id="postErr"></span>
    </form>`;

  document.getElementById('postForm').addEventListener('submit', postAnnouncement);
}

// send a new announcement
async function postAnnouncement(e) {
  e.preventDefault();

  const title = document.getElementById('announcementTitle').value.trim();
  const body = document.getElementById('announcementBody').value.trim();

  if (title === '') {
    document.getElementById('postErr').innerText = 'Title is required';
    return;
  }

  try {
    const data = await apiRequest('/courses/' + courseId + '/announcements', 'POST', { title, body });
    alert(data.message);
    loadItems();
  } catch (error) {
    document.getElementById('postErr').innerText = error.message;
  }
}

// fill the sidebar lists
function renderSidebar() {
  const materialList = document.getElementById('materialList');
  const announcementList = document.getElementById('announcementList');
  const done = getDone();

  materialList.innerHTML = '';
  announcementList.innerHTML = '';

  if (materials.length === 0) materialList.appendChild(makeElement('li', 'empty', 'No materials yet'));
  if (announcements.length === 0) announcementList.appendChild(makeElement('li', 'empty', 'No announcements yet'));

  materials.forEach((material) => {
    const li = makeElement('li', '', material.title);
    if (isStudent && done.includes(material.id)) li.classList.add('done');
    li.addEventListener('click', () => showMaterial(material, li));
    materialList.appendChild(li);
  });

  announcements.forEach((announcement) => {
    const li = makeElement('li', '', announcement.title);
    li.addEventListener('click', () => showAnnouncement(announcement, li));
    announcementList.appendChild(li);
  });

  // open the first item or tell the user there is nothing
  if (materials.length > 0) {
    showMaterial(materials[0], materialList.firstChild);
  } else if (announcements.length > 0) {
    showAnnouncement(announcements[0], announcementList.firstChild);
  } else {
    const content = clearContent();
    content.appendChild(makeElement('p', 'muted', 'Nothing has been posted in this course yet'));
  }
}

// fetch the materials and announcements
async function loadItems() {
  try {
    const materialData = await apiRequest('/courses/' + courseId + '/materials');
    const announcementData = await apiRequest('/courses/' + courseId + '/announcements');

    materials = materialData.data;
    announcements = announcementData.data;

    // drop finished ids for deleted materials and save the new total
    if (isStudent) {
      const ids = materials.map((material) => material.id);
      saveDone(getDone().filter((id) => ids.includes(id)));
      updateProgressBar();
    }

    renderSidebar();
  } catch (error) {
    document.getElementById('courseErr').innerText = error.message;
  }
}

// fetch the course details then its items
async function loadCourse() {
  const spinner = document.getElementById('spinner');
  spinner.classList.add('show');

  try {
    const data = await apiRequest('/courses/' + courseId);
    const course = data.data;
    const user = getUser();

    document.getElementById('courseTitle').textContent = course.title;
    document.title = 'Noodle LMS - ' + course.title;

    const doctorNames = course.doctors.map((doctor) => doctor.name).join(', ');
    let info = course.code + ' - Level ' + course.level;
    if (doctorNames) info += ' - Taught by ' + doctorNames;
    if (!course.is_active) info += ' - Inactive';
    document.getElementById('courseInfo').textContent = info;

    // show the tools that fit this user
    isCourseDoctor = course.doctors.some((doctor) => doctor.id === user.id);
    document.getElementById('doctorTools').classList.toggle('hidden', !isCourseDoctor);
    document.getElementById('studentProgress').classList.toggle('hidden', !isStudent);

    await loadItems();
    document.getElementById('player').classList.add('show');
  } catch (error) {
    document.getElementById('courseTitle').textContent = 'Course';
    document.getElementById('courseErr').innerText = error.message;
  }

  spinner.classList.remove('show');
}

document.getElementById('uploadToolBtn').addEventListener('click', showUploadForm);
document.getElementById('postToolBtn').addEventListener('click', showPostForm);

if (setupNavbar(['admin', 'doctor', 'student'])) {
  document.getElementById('backLink').href = getHomePage(getUser());

  // no course picked so go back
  if (!courseId) {
    window.location.href = getHomePage(getUser());
  } else {
    loadCourse();
  }
}
