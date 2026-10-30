'use strict';
const params = new URLSearchParams(window.location.hash.slice(1));
const token = params.get('token') || new URLSearchParams(window.location.search).get('token');
window.history.replaceState(null, '', window.location.pathname);
const form = document.getElementById('reset-form');
const button = document.getElementById('submit');
const message = document.getElementById('message');
if (!token || !/^[a-f0-9]{64}$/.test(token)) {
  form.hidden = true;
  message.textContent = 'This reset link is invalid. Request a new link using Forgot Password in the app.';
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  const password = document.getElementById('password').value;
  const confirm = document.getElementById('confirm').value;
  if (password !== confirm) {
    message.textContent = 'Passwords do not match.';
    return;
  }
  if (password.length < 8 || password.length > 128 || !/[a-zA-Z]/.test(password) || !/\d/.test(password) || !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    message.textContent = 'Use 8–128 characters including a letter, a number and a special character listed above.';
    return;
  }
  button.disabled = true;
  button.textContent = 'Changing password…';
  message.textContent = '';
  try {
    const response = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, password }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Unable to reset password. Please try again.');
    form.reset();
    form.hidden = true;
    message.textContent = 'Password changed successfully. Return to the app and log in with your new password.';
  } catch (error) {
    message.textContent = error instanceof TypeError ? 'Cannot reach the server. Check your connection and try again.' : error.message;
  } finally {
    button.disabled = false;
    button.textContent = 'Change password';
  }
});
