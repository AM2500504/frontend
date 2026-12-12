// run when the login form is submitted
document.getElementById('loginForm').addEventListener('submit', async (e) => {
  // stop page reload
  e.preventDefault();

  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  let valid = true;

  // email must contain the at sign
  if (!email.includes('@')) {
    document.getElementById('emailErr').innerText = 'Please enter a valid email';
    valid = false;
  } else document.getElementById('emailErr').innerText = '';

  // password must be at least 6 characters
  if (password.length < 6) {
    document.getElementById('passwordErr').innerText = 'Password must be at least 6 characters';
    valid = false;
  } else document.getElementById('passwordErr').innerText = '';

  if (!valid) return;

  // show the user that we are waiting
  const loginBtn = document.getElementById('loginBtn');
  loginBtn.disabled = true;
  loginBtn.innerText = 'Logging in...';
  document.getElementById('loginErr').innerText = '';

  try {
    const res = await fetch(API_URL + '/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (res.ok) {
      // remember the user for the other pages
      localStorage.setItem('user', JSON.stringify(data.user));

      // each role has its own home page
      window.location.href = getHomePage(data.user);
    } else {
      document.getElementById('loginErr').innerText = data.message || 'Login failed';
    }
  } catch (error) {
    document.getElementById('loginErr').innerText = 'Cannot reach the server';
  }

  loginBtn.disabled = false;
  loginBtn.innerText = 'Log In';
});
