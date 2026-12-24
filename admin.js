const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let token = sessionStorage.getItem('kh-admin'), parts = [], shop, current;
const say = t => { $('#msg').textContent = t; };
const show = id => ['login', 'panel', 'edit'].forEach(x => $('#' + x).hidden = x !== id);
function logout(t = '') { token = null; sessionStorage.removeItem('kh-admin'); show('login'); say(t); }

async function api(path, o = {}) {
  const r = await fetch(DB.url + path, { ...o, headers: { apikey: DB.key, ...(token && { Authorization: `Bearer ${token}` }), ...o.headers } });
  if (r.status === 401) { logout('الجلسة خلصت، ادخل تاني.'); throw new Error('الجلسة خلصت'); }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || r.status);
  return r.status === 204 ? null : r.json().catch(() => null);
}

function list() {
  const q = $('#find').value.trim();
  $('#list').innerHTML = parts.filter(p => `${p.name} ${p.also} ${p.code}`.includes(q)).map(p =>
    `<button type="button" class="item" data-code="${esc(p.code)}"><img src="${esc(p.image)}" alt=""><span>${esc(p.name)} (${esc(p.code)})<br>${p.price ? esc(p.price) + ' جنيه' : 'من غير سعر'}${p.available ? '' : '، اتباعت'}</span></button>`).join('');
}

async function load() {
  // اللي مش في جدول المديرين مايدخلش
  if (!(await api('/rest/v1/admins?select=user_id')).length) return logout('الحساب ده مش مدير.');
  shop = await (await fetch('data/shop.json', { cache: 'no-cache' })).json();
  parts = await api('/rest/v1/parts?select=*&order=code');
  show('panel'); list();
}

function edit(p) {
  current = p;
  const f = $('#edit'); f.reset();
  $('#title').textContent = p ? `${p.name} (${p.code})` : 'قطعة جديدة';
  f.category.innerHTML = shop.categories.map(c => `<option>${esc(c)}</option>`).join('');
  $('#models').querySelectorAll('label').forEach(l => l.remove());
  $('#models').insertAdjacentHTML('beforeend', shop.models.map(m => `<label><input type="checkbox" name="m" value="${m.id}"> ${esc(m.name)} ${esc(m.years)}</label>`).join(''));
  for (const k of ['name', 'also', 'category', 'desc', 'price']) if (p) f.elements[k].value = p[k] ?? '';
  f.elements.available.checked = p ? p.available : true;
  f.querySelectorAll('[name=m]').forEach(c => c.checked = !!p && p.models.includes(c.value));
  show('edit'); say(''); scrollTo(0, 0);
}

// بنصغر الصورة لـ 1000px قبل الرفع
async function upload(file, code) {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, 1000 / Math.max(img.width, img.height));
  const c = Object.assign(document.createElement('canvas'), { width: img.width * k, height: img.height * k });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/webp', .82));
  const type = blob.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
  const body = type === blob.type ? blob : await new Promise(r => c.toBlob(r, type, .82));
  const name = `${code}-${Date.now()}.${type.split('/')[1]}`;
  await api(`/storage/v1/object/parts/${name}`, { method: 'POST', headers: { 'Content-Type': type }, body });
  return `${DB.url}/storage/v1/object/public/parts/${name}`;
}

$('#login').addEventListener('submit', async e => {
  e.preventDefault(); say('لحظة…');
  try {
    const email = `${$('#user').value.trim().toLowerCase()}@elkholy.example`;
    const r = await fetch(`${DB.url}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: DB.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: $('#pass').value }) });
    if (!r.ok) return say('اسم المستخدم أو الباسورد غلط.');
    token = (await r.json()).access_token; sessionStorage.setItem('kh-admin', token);
    $('#pass').value = ''; say(''); await load();
  } catch { say('مفيش اتصال، جرّب تاني.'); }
});

$('#edit').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, btn = f.querySelector('.send'); btn.disabled = true; say('بيحفظ…');
  try {
    const code = current?.code ?? `KH-${Math.max(800, ...parts.map(p => +p.code.slice(3))) + 1}`;
    const file = f.elements.photo.files[0];
    if (!current && !file) { say('القطعة الجديدة لازم لها صورة.'); return; }
    const row = {
      code, name: f.elements.name.value.trim(), also: f.elements.also.value.trim(), category: f.elements.category.value,
      models: [...f.querySelectorAll('[name=m]:checked')].map(c => c.value), desc: f.elements.desc.value.trim(),
      price: f.elements.price.value ? Number(f.elements.price.value) : null, available: f.elements.available.checked,
      image: file ? await upload(file, code) : current.image,
    };
    const done = await api(current ? `/rest/v1/parts?code=eq.${code}` : '/rest/v1/parts',
      { method: current ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify(row) });
    if (!done?.length) throw new Error('ماتحفظش');
    await load(); say(`اتحفظ: ${row.name}`);
  } catch (err) { say(`ماتحفظش: ${err.message}`); }
  finally { btn.disabled = false; }
});

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.code) edit(parts.find(p => p.code === b.dataset.code));
  else if (b.id === 'add') edit(null);
  else if (b.id === 'back') { show('panel'); say(''); }
  else if (b.id === 'out') logout();
});
$('#find').addEventListener('input', list);

if (!DB.url) { show(); say('لسه قاعدة البيانات ماتوصلتش.'); }
else if (token) load().catch(() => logout());
