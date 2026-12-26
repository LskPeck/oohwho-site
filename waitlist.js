/* Joins the waitlist without leaving the page. If scripts are off, the form still sends itself and comes back here. */
const form = document.querySelector('#join'), said = document.querySelector('#said'), button = form.querySelector('button');
const done = () => { document.documentElement.classList.add('in'); const j = document.querySelector('#joined'); j.classList.add('on'); scrollTo(0, 0); j.focus({ preventScroll: true }); };
const SAY = { email: 'That email address does not look right. Please check it.', busy: 'Too many tries at once. Please wait a minute and try again.', other: 'That did not go through. Please try again, or write to info@oohwho.com.' };
document.querySelector('#source').value = new URLSearchParams(location.search).get('src') || '';
if (/android/i.test(navigator.userAgent)) form.phone.value = 'android';
if (location.hash === '#joined') done();
if (location.hash === '#again') said.textContent = SAY.other;
form.addEventListener('submit', async (e) => {
  e.preventDefault(); button.disabled = true; said.textContent = '';
  try {
    const r = await fetch(form.action, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    if (r.ok) done(); else said.textContent = SAY[(await r.json()).error] || SAY.other;
  } catch { said.textContent = SAY.other; }
  button.disabled = false;
});
