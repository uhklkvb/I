async function postJSON(url, data){
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return res.json();
}

const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const msg = document.getElementById('msg');

if (loginForm) {
  loginForm.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const data = { username: e.target.username.value.trim(), password: e.target.password.value };
    const r = await postJSON('/api/login', data);
    if (r.ok) window.location = '/profile.html';
    else msg.textContent = r.message || 'خطأ';
  });
}

if (registerForm) {
  registerForm.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const data = { username: e.target.username.value.trim(), password: e.target.password.value };
    const r = await postJSON('/api/register', data);
    if (r.ok) window.location = '/profile.html';
    else msg.textContent = r.message || 'خطأ';
  });
}

if (document.location.pathname.endsWith('profile.html')){
  fetch('/api/me').then(r=>r.json()).then(data=>{
    if (!data.ok) window.location = '/index.html';
    else document.getElementById('userName').textContent = data.username;
  });
  document.getElementById('logoutBtn').addEventListener('click', ()=>{
    fetch('/api/logout').then(()=> window.location = '/index.html');
  });
}