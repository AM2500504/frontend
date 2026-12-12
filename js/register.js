// run when the sign up form is submitted
document.getElementById('signupForm').addEventListener('submit', async (e) => {
  // stop page reload
  e.preventDefault();

  const name = document.getElementById('signupName').value.trim();
  const email = document.getElementById('signupEmail').value.trim();
  const password = document.getElementById('signupPassword').value;
  const level = document.getElementById('signupLevel').value;
  const school = document.getElementById('signupSchool').value.trim();
  let valid = true;

  // name must be at least 2 characters
  if (name.length < 2) {
    document.getElementById('nameErr').innerText = 'Name too short';
    valid = false;
  } else document.getElementById('nameErr').innerText = '';

  // email must contain the at sign
  if (!email.includes('@')) {
    document.getElementById('emailErr').innerText = 'Please enter a valid email';
    valid = false;
  } else document.getElementById('emailErr').innerText = '';

  // password must match the backend rule
  if (!isStrongPassword(password)) {
    document.getElementById('passwordErr').innerText = 'Password is not strong enough';
    valid = false;
  } else document.getElementById('passwordErr').innerText = '';

  if (!valid) return;

  const signupBtn = document.getElementById('signupBtn');
  signupBtn.disabled = true;
  document.getElementById('signupErr').innerText = '';

  try {
    const res = await fetch(API_URL + '/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ name, email, password, level, school })
    });

    const data = await res.json();

    if (res.ok) {
      // the backend logs the new student in straight away
      localStorage.setItem('user', JSON.stringify(data.user));
      alert(data.message);
      window.location.href = 'dashboard.html';
    } else {
      document.getElementById('signupErr').innerText = data.message || 'Sign up failed';
    }
  } catch (error) {
    document.getElementById('signupErr').innerText = 'Cannot reach the server';
  }

  signupBtn.disabled = false;
});
