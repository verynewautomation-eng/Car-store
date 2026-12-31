const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let token = sessionStorage.getItem('kh-admin'), parts = [], shop, current, tree, people = [], orders = [];
const say = t => { $('#msg').textContent = t; };
const show = id => ['login', 'panel', 'edit', 'people', 'orderView'].forEach(x => $('#' + x).hidden = x !== id);
function logout(t = '') { token = null; sessionStorage.removeItem('kh-admin'); show('login'); say(t); }

async function api(path, o = {}) {
  const r = await fetch(DB.url + path, { ...o, headers: { apikey: DB.key, ...(token && { Authorization: `Bearer ${token}` }), ...o.headers } });
  if (r.status === 401) { logout('الجلسة خلصت، ادخل تاني.'); throw new Error('الجلسة خلصت'); }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || r.status);
  return r.status === 204 ? null : r.json().catch(() => null);
}

function list() {
  const q = $('#find').value.trim(), d = $('#fDept').value, s = $('#fSub').value, gone = $('#trash').checked;
  const found = parts.filter(p => p.deleted === gone && (!d || p.category === d) && (!s || p.sub === s) && `${p.name} ${p.also} ${p.code}`.includes(q));
  $('#list').innerHTML = found.map(p => `<div class="row2"><button type="button" class="item" data-code="${esc(p.code)}"><img src="${esc(p.image)}" alt=""><span>${esc(p.name)} (${esc(p.code)})<br>${p.available ? 'موجودة' : 'اتباعت'}</span></button>${gone
    ? `<button type="button" data-back="${esc(p.code)}">رجّع</button>` : `<button type="button" data-hide="${esc(p.code)}">امسح</button>`}</div>`).join('') || '<p>مفيش منتجات هنا.</p>';
}

function filterSubs() {
  const d = tree.find(d => d.name === $('#fDept').value);
  $('#fSub').innerHTML = '<option value="">كل الفرعي</option>' + (d?.subs || []).map(s => `<option>${esc(s.name)}</option>`).join('');
}

// المسح بيخفي المنتج من الموقع، ويفضل ممكن ترجّعه، وكوده مايتعادش
async function setDeleted(code, deleted) {
  const p = parts.find(p => p.code === code);
  if (deleted && !confirm(`تمسح «${p.name}» من الموقع؟`)) return;
  const done = await api(`/rest/v1/parts?code=eq.${code}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ deleted }) });
  if (!done?.length) throw new Error('ماتنفذش');
  p.deleted = deleted; list(); say(`${deleted ? 'اتمسح' : 'رجع'}: ${p.name}`);
}

const STATUS = { new: 'جديد', contacted: 'كلمناه', done: 'خلص', cancelled: 'اتلغى' };
const carOf = c => [shop.models.find(x => x.id === c.model)?.years || 'موديل مش محدد', c.year, c.cab === 'double' ? 'دوبل' : c.cab === 'single' ? 'فرداني' : ''].filter(Boolean).join('، ');

function showOrders() {
  const f = $('#oStatus').value;
  $('#olist').innerHTML = orders.filter(o => !f || o.status === f).map(o => `<article class="order">
    <b>${o.kind === 'request' ? 'قطعة مش موجودة' : 'طلب'} #${o.id}</b> ${esc(new Date(o.created_at).toLocaleString('ar-EG'))}<br>
    ${esc(o.name)} ${esc(o.governorate)}<br>${esc(carOf(o))}<br>${esc(o.items.join('، '))}${o.note ? `<br>${esc(o.note)}` : ''}
    ${o.url ? `<a href="${esc(o.url)}" target="_blank" rel="noopener"><img src="${esc(o.url)}" alt="صورة القطعة المطلوبة"></a>` : ''}
    <br><a href="https://wa.me/2${esc(o.phone)}" target="_blank" rel="noopener">واتساب ${esc(o.phone)}</a>
    <label>الحالة<select data-order="${o.id}">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <button type="button" data-odel="${o.id}">امسح الطلب</button></article>`).join('') || '<p>مفيش طلبات.</p>';
}

async function loadOrders() {
  orders = await api('/rest/v1/orders?select=*&order=created_at.desc&limit=200');
  // صور الطلبات خاصة، بنعمل لينك مؤقت للمدير بس
  await Promise.all(orders.filter(o => o.photo).map(async o => {
    const s = await api(`/storage/v1/object/sign/requests/${o.photo}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresIn: 3600 }) }).catch(() => null);
    if (s?.signedURL) o.url = `${DB.url}/storage/v1${s.signedURL}`;
  }));
  show('orderView'); showOrders(); say(`${orders.filter(o => o.status === 'new').length} طلب جديد`);
}

async function setStatus(id, status) {
  const done = await api(`/rest/v1/orders?id=eq.${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ status }) });
  if (!done?.length) throw new Error('ماتحفظش');
  orders.find(o => o.id === id).status = status; showOrders(); say(`طلب #${id}: ${STATUS[status]}`);
}

async function removeOrder(id) {
  const o = orders.find(o => o.id === id);
  if (!confirm(`تمسح الطلب #${id} نهائي؟`)) return;
  if (o.photo) await api(`/storage/v1/object/requests/${o.photo}`, { method: 'DELETE' });
  await api(`/rest/v1/orders?id=eq.${id}`, { method: 'DELETE' });
  await loadOrders();
}

async function load() {
  // اللي مش في جدول المديرين مايدخلش
  if (!(await api('/rest/v1/admins?select=user_id')).length) return logout('الحساب ده مش مدير.');
  shop = await (await fetch('data/shop.json', { cache: 'no-cache' })).json();
  tree = await (await fetch('data/tree.json', { cache: 'no-cache' })).json();
  parts = await api('/rest/v1/parts?select=*&order=code');
  $('#fDept').innerHTML = '<option value="">كل الأقسام</option>' + tree.map(d => `<option>${esc(d.name)}</option>`).join('');
  $('#oStatus').innerHTML = '<option value="">كل الحالات</option>' + Object.entries(STATUS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  filterSubs(); show('panel'); list();
}

function edit(p) {
  current = p;
  const f = $('#edit'); f.reset();
  $('#title').textContent = p ? `${p.name} (${p.code})` : 'قطعة جديدة';
  f.elements.category.innerHTML = tree.map(d => `<option>${esc(d.name)}</option>`).join('');
  if (p) f.elements.category.value = p.category;
  subs(p?.sub);
  $('#models').querySelectorAll('label').forEach(l => l.remove());
  $('#models').insertAdjacentHTML('beforeend', shop.models.map(m => `<label><input type="checkbox" name="m" value="${m.id}"> ${esc(m.name)} ${esc(m.years)}</label>`).join(''));
  for (const k of ['name', 'also', 'desc']) if (p) f.elements[k].value = p[k] ?? '';
  f.elements.available.checked = p ? p.available : true;
  extra = [...(p?.photos || [])]; thumbs();
  f.querySelectorAll('[name=m]').forEach(c => c.checked = !!p && p.models.includes(c.value));
  show('edit'); say(''); scrollTo(0, 0);
}

function subs(value) {
  const f = $('#edit').elements, d = tree.find(d => d.name === f.category.value);
  f.sub.innerHTML = d.subs.map(s => `<option>${esc(s.name)}</option>`).join('');
  if (value) f.sub.value = value;
}

let extra = [];
function thumbs() {
  $('#thumbs').innerHTML = [current?.image, ...extra].filter(Boolean).map((src, i) => `<figure style="display:inline-block;margin:4px;text-align:center"><img src="${esc(src)}" alt="" style="width:80px;height:80px;object-fit:cover;display:block">${i || !current?.image ? `<button type="button" data-drop="${esc(src)}">شيل</button>` : 'الأساسية'}</figure>`).join('');
}

function showPeople() {
  const m = $('#pModel').value;
  $('#plist').innerHTML = people.filter(c => !m || c.model === m).map(c => `<article style="border-bottom:1px solid #ccc;padding:10px 0">
    <b>${esc(c.name)}</b> ${esc(c.governorate)}<br>${esc(shop.models.find(x => x.id === c.model)?.years || 'موديل مش محدد')} ${esc(c.year || '')} ${c.cab === 'double' ? 'دوبل' : c.cab === 'single' ? 'فرداني' : ''}<br>
    ${esc(c.items.join('، '))}<br><a href="https://wa.me/2${esc(c.phone)}" target="_blank" rel="noopener">واتساب ${esc(c.phone)}</a>
    <button type="button" data-del="${c.id}">امسح</button></article>`).join('') || '<p>مفيش عملاء مسجلين.</p>';
}

async function leads() {
  people = await api('/rest/v1/customers?select=*&order=created_at.desc');
  $('#pModel').innerHTML = '<option value="">كل الموديلات</option>' + shop.models.map(m => `<option value="${m.id}">${esc(m.name)} ${esc(m.years)}</option>`).join('');
  show('people'); showPeople(); say(`${people.length} تسجيل`);
}

async function remove(id) {
  if (!confirm('تمسح بيانات العميل ده نهائي؟')) return;
  await api(`/rest/v1/customers?id=eq.${id}`, { method: 'DELETE' });
  await leads();
}

$('#edit').elements.category.addEventListener('change', () => subs());
$('#pModel').addEventListener('change', showPeople);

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
    const typed = $('#user').value.trim().toLowerCase();
    const email = typed.includes('@') ? typed : `${typed}@elkholy.example`;
    const r = await fetch(`${DB.url}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: DB.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: $('#pass').value }) });
    if (!r.ok) return say('الإيميل أو الباسورد غلط.');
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
    const more = [...f.elements.more.files];
    if (extra.length + more.length > 8) { say('أقصى عدد للصور الزيادة 8.'); return; }
    const added = [];
    for (const [i, x] of more.entries()) added.push(await upload(x, `${code}-${i}`));
    const row = {
      photos: [...extra, ...added],
      code, name: f.elements.name.value.trim(), also: f.elements.also.value.trim(), category: f.elements.category.value, sub: f.elements.sub.value,
      models: [...f.querySelectorAll('[name=m]:checked')].map(c => c.value), desc: f.elements.desc.value.trim(),
      available: f.elements.available.checked,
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
  else if (b.id === 'leads') leads().catch(e => say(e.message));
  else if (b.dataset.drop) { extra = extra.filter(x => x !== b.dataset.drop); thumbs(); }
  else if (b.dataset.del) remove(+b.dataset.del).catch(e => say(e.message));
  else if (b.dataset.hide) setDeleted(b.dataset.hide, true).catch(e => say(e.message));
  else if (b.dataset.back) setDeleted(b.dataset.back, false).catch(e => say(e.message));
  else if (b.id === 'orders' || b.id === 'refresh') loadOrders().catch(e => say(e.message));
  else if (b.dataset.odel) removeOrder(+b.dataset.odel).catch(e => say(e.message));
  else if (b.id === 'back3') { show('panel'); say(''); }
  else if (b.id === 'back2') { show('panel'); say(''); }
  else if (b.id === 'back') { show('panel'); say(''); }
  else if (b.id === 'out') logout();
});
$('#find').addEventListener('input', list);
$('#trash').addEventListener('change', list);
$('#fDept').addEventListener('change', () => { filterSubs(); list(); });
$('#fSub').addEventListener('change', list);
$('#oStatus').addEventListener('change', showOrders);
$('#olist').addEventListener('change', e => { if (e.target.dataset.order) setStatus(+e.target.dataset.order, e.target.value).catch(e => say(e.message)); });

if (!DB.url) { show(); say('لسه قاعدة البيانات ماتوصلتش.'); }
else if (token) load().catch(() => logout());
