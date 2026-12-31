// الكود ده مش محتاج تعديل في الشغل العادي. البيانات كلها في فولدر data
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const norm = s => String(s).toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ً-ْ]/g,'');
let shop, parts, guide, tree, model = '', sel = null, cart = [];
try { const c = JSON.parse(localStorage.getItem('kh-cart')); if (Array.isArray(c)) cart = c; } catch {}

const modelLabel = id => { const m = shop.models.find(m => m.id === id); return m ? `${m.name} ${m.years}` : ''; };
const fits = p => !model || !p.models.length || p.models.includes(model);
const has = key => cart.includes(key);
const price = () => 'السعر على الواتساب'; // صاحب الموقع مش بيعرض أسعار

function toggle(key) {
  cart = has(key) ? cart.filter(k => k !== key) : [...cart, key];
  try { localStorage.setItem('kh-cart', JSON.stringify(cart)); } catch {}
  render();
}
const addBtn = p => p.available
  ? `<button type="button" class="add ${has(p.code) ? 'in' : ''}" data-add="${esc(p.code)}">${has(p.code) ? 'في طلبك' : 'ضيف للطلب'}</button>`
  : `<button type="button" class="add" disabled>اتباعت</button>`;
const nameOf = key => { const p = parts.find(p => p.code === key); return p ? `${p.name} (${p.code})` : key; };

const speakBtn = t => window.speechSynthesis ? `<button type="button" class="say" data-say="${esc(t)}" aria-label="اسمع: ${esc(t)}">${icon('speak')}</button>` : '';
function speak(t) {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  u.lang = 'ar-EG'; u.rate = .9;
  speechSynthesis.speak(u);
}
const inSub = (p, d, s) => p.category === d && (!s || p.sub === s);
const photo = (d, s) => parts.find(p => p.available && inSub(p, d, s) && fits(p))?.image;
const face = (img, ic) => img ? `<img src="${esc(img)}" alt="" loading="lazy">` : icon(ic);

function renderDepts() {
  $('#depts').innerHTML = tree.map((d, i) => `<div class="tile" style="--i:${i}">
    <button type="button" data-dept="${i}"><span class="face">${face(photo(d.name), d.icon)}</span><span class="badge">${icon(d.icon)}</span><b>${esc(d.name)}</b></button>${speakBtn(d.name)}</div>`).join('');
}

// قايمة القسم: على الموبايل بتطلع من تحت، وعلى الكمبيوتر جنبها كل الأقسام
function openMenu(i) {
  const d = tree[i], m = $('#menu');
  m.innerHTML = `<div class="dhead"><h2>${esc(d.name)}</h2><button type="button" class="x" data-close>إغلاق</button></div>
    <div class="mega"><nav aria-label="كل الأقسام">${tree.map((x, k) => `<button type="button" data-dept="${k}" aria-current="${k === i}">${icon(x.icon)}<span>${esc(x.name)}</span></button>`).join('')}</nav>
    <div class="subs">${d.subs.map((s, k) => {
      const n = parts.filter(p => p.available && inSub(p, d.name, s.name) && fits(p)).length;
      return `<div class="tile" style="--i:${k}"><button type="button" data-sub="${i}.${k}"><span class="face">${face(photo(d.name, s.name), s.icon)}</span><b>${esc(s.name)}</b><small>${esc(s.also || '')}</small><em class="${n ? '' : 'none'}">${n ? `${n} بالصور` : 'اسأل عليها'}</em></button>${speakBtn(s.name)}</div>`;
    }).join('')}</div></div>`;
  if (!m.open) m.showModal();
  m.querySelector('[aria-current=true]').scrollIntoView({ inline: 'center', block: 'nearest' });
}

const current = () => sel && { d: tree[sel[0]], s: tree[sel[0]].subs[sel[1]] };

function render() {
  const words = norm($('#q').value).split(/\s+/).filter(Boolean);
  const c = words.length ? null : current(); // الكتابة في البحث بتدور في كل الأقسام
  const list = parts.filter(p => fits(p) && (!c || inSub(p, c.d.name, c.s.name)) &&
    words.every(w => norm(`${p.name} ${p.also} ${p.desc} ${p.category} ${p.sub} ${p.code}`).includes(w)));
  $('#shopTitle').textContent = c ? c.s.name : words.length ? 'نتيجة البحث' : 'المعروض دلوقتي';
  $('#clear').hidden = !c && !model;
  $('#grid').innerHTML = list.map((p, i) => `<article class="card" style="--i:${Math.min(i, 8)}">
    <button type="button" class="pic" data-open="${esc(p.code)}" aria-label="تفاصيل ${esc(p.name)}"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy"><span class="code">${esc(p.code)}</span></button>
    <div class="info"><div class="name"><h3>${esc(p.name)}</h3>${speakBtn(`${p.name}. ${p.desc}`)}</div><p>${p.models.length ? esc(p.models.map(modelLabel).join('، ')) : 'اتأكد من موديلك'}</p>${addBtn(p)}</div></article>`).join('');
  $('#empty').hidden = list.length > 0;
  const want = wanted();
  $('#askQ').hidden = !want;
  if (want) $('#askQ').textContent = has(want) ? `في طلبك: ${want}` : `اطلب ${want}`;

  document.querySelectorAll('[data-item]').forEach(b => { const on = has(b.dataset.item); b.classList.toggle('in', on); b.textContent = on ? 'في طلبك' : 'ضيف'; });
  document.querySelectorAll('#models button').forEach(b => b.setAttribute('aria-pressed', b.dataset.model === model));
  $('#waLink').hidden = true; // الرسالة القديمة مابقتش مطابقة للسلة
  $('#bar').hidden = !cart.length;
  $('#bar').textContent = `راجع طلبك وابعته (${cart.length})`;
  $('#lines').innerHTML = cart.map(k => `<li><span>${esc(nameOf(k))}</span><button type="button" data-add="${esc(k)}">شيل</button></li>`).join('') || '<li>مفيش قطع، هنسجل عربيتك بس.</li>';
  $('#send').textContent = cart.length ? 'ابعت الطلب على واتساب' : 'سجّل وابعت على واتساب';
}
const wanted = () => $('#q').value.trim() || (current() ? current().s.name : '');

function open(code) {
  const p = parts.find(p => p.code === code), d = $('#detail');
  d.innerHTML = `<div class="dhead"><h2>${esc(p.name)}</h2><button type="button" class="x" data-close>إغلاق</button></div>
    <div class="gallery">${[p.image, ...(p.photos || [])].map(s => `<img src="${esc(s)}" alt="${esc(p.name)}">`).join('')}</div>${p.photos?.length ? '<p>اسحب علشان تشوف باقي الصور.</p>' : ''}${speakBtn(`${p.name}. ${p.desc}`)}<p>${esc(p.desc)}</p><p>بيتقال عليها: ${esc(p.also)}</p>
    <p>كود القطعة: ${esc(p.code)}. ${esc(price(p))}</p>${addBtn(p)}`;
  d.showModal();
}

const goShop = () => $('#shop').scrollIntoView({ behavior: 'smooth' });

document.addEventListener('click', e => {
  if (e.target.tagName === 'DIALOG') return e.target.close(); // دوسة برّه القايمة بتقفلها
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.say) speak(b.dataset.say);
  else if (b.dataset.open) open(b.dataset.open);
  else if (b.dataset.add || b.dataset.item) {
    toggle(b.dataset.add || b.dataset.item);
    $('#bar').classList.remove('pop'); void $('#bar').offsetWidth; $('#bar').classList.add('pop');
    if (b.closest('#detail')) $('#detail').close();
  }
  else if ('dept' in b.dataset) openMenu(+b.dataset.dept);
  else if ('sub' in b.dataset) { sel = b.dataset.sub.split('.').map(Number); $('#q').value = ''; $('#menu').close(); render(); goShop(); }
  else if ('model' in b.dataset) { model = model === b.dataset.model ? '' : b.dataset.model; $('#fModel').value = model; renderDepts(); render(); }
  else if (b.id === 'clear') { sel = null; model = ''; $('#q').value = ''; renderDepts(); render(); }
  else if ('want' in b.dataset) { $('#wantMsg').hidden = $('#wantLink').hidden = true; if (model) $('#wModel').value = model; $('#req').showModal(); }
  else if ('close' in b.dataset) b.closest('dialog').close();
  else if (b.id === 'bar' || b.id === 'join') { render(); $('#cart').showModal(); }
  else if (b.id === 'askQ') { const v = wanted(); if (v && !has(v)) toggle(v); }
});

// الأرقام العربي تتحول إنجليزي، و +20 تتشال
const digits = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '').replace(/^(00)?20(?=1)/, '0');

$('#order').addEventListener('submit', e => {
  e.preventDefault();
  const phone = digits($('#fPhone').value), msgEl = $('#formMsg');
  msgEl.hidden = true;
  if (!/^01[0125]\d{8}$/.test(phone)) { msgEl.textContent = 'رقم الموبايل لازم يبقى 11 رقم ويبدأ بـ 01.'; msgEl.hidden = false; $('#fPhone').focus(); return; }
  const year = +digits($('#fYear').value), cab = $('input[name=cab]:checked')?.value || '';
  const row = { name: $('#fName').value.trim(), phone, governorate: $('#fGov').value.trim(), model: $('#fModel').value === 'unknown' ? '' : $('#fModel').value,
    year: year >= 1980 && year <= 2030 ? year : null, cab, items: cart.slice(0, 30).map(nameOf), consent: true };
  if (cart.length) {
    const { consent, ...order } = row;
    saveOrder({ ...order, kind: 'order' }).catch(() => {});
  }
  // بيانات المتابعة بنحفظها بس لو العميل وافق
  if ($('#fOk').checked && DB.url) fetch(`${DB.url}/rest/v1/customers`, { method: 'POST', keepalive: true,
    headers: { apikey: DB.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(row) }).catch(() => {});
  const msg = ['السلام عليكم يا حاج محمد،', cart.length ? 'عايز أسأل على:' : 'عايز أسجل عربيتي.', ...cart.map((k, i) => `${i + 1}. ${nameOf(k)}`),
    row.model && `الموديل: ${modelLabel(row.model)}`, cab && `الكابينة: ${cab === 'single' ? 'واحدة' : 'دوبل'}`,
    row.year && `سنة الصنع: ${row.year}`, `الاسم: ${row.name}`, `الرقم: ${phone}`, row.governorate && `المحافظة: ${row.governorate}`].filter(Boolean).join('\n');
  // window.open بيتمنع جوه متصفحات التطبيقات، فبنفتح في نفس الصفحة ونسيب لينك احتياطي
  const url = `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(msg)}`;
  $('#waLink').href = url;
  $('#waLink').hidden = false;
  location.href = url;
});

const saveOrder = row => fetch(`${DB.url}/rest/v1/orders`, { method: 'POST', keepalive: true,
  headers: { apikey: DB.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(row) })
  .then(r => { if (!r.ok) throw new Error(r.status); });

// بنصغر الصورة قبل الرفع (وده كمان بيشيل منها مكان التصوير)
async function shrink(file) {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, 1000 / Math.max(img.width, img.height));
  const c = Object.assign(document.createElement('canvas'), { width: img.width * k, height: img.height * k });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const make = type => new Promise(r => c.toBlob(r, type, .82));
  const webp = await make('image/webp');
  return webp.type === 'image/webp' ? webp : make('image/jpeg');
}

$('#wPhoto').addEventListener('change', e => {
  const f = e.target.files[0], p = $('#wPrev');
  p.hidden = !f;
  if (f) p.src = URL.createObjectURL(f);
});

$('#want').addEventListener('submit', async e => {
  e.preventDefault();
  const msgEl = $('#wantMsg'), btn = $('#wSend'), link = $('#wantLink');
  const say = t => { msgEl.textContent = t; msgEl.hidden = false; };
  const phone = digits($('#wPhone').value);
  if (!/^01[0125]\d{8}$/.test(phone)) { say('رقم الموبايل لازم يبقى 11 رقم ويبدأ بـ 01.'); $('#wPhone').focus(); return; }
  const year = +digits($('#wYear').value);
  const row = { kind: 'request', name: $('#wName').value.trim(), phone, governorate: $('#wGov').value.trim(),
    model: $('#wModel').value === 'unknown' ? '' : $('#wModel').value, year: year >= 1980 && year <= 2030 ? year : null,
    cab: $('input[name=wcab]:checked')?.value || '', note: $('#wNote').value.trim() };
  btn.disabled = true; link.hidden = true; say('بنرفع الصورة…');
  const wa = text => `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(text)}`;
  try {
    const blob = await shrink($('#wPhoto').files[0]);
    row.photo = `${crypto.randomUUID()}.${blob.type.split('/')[1]}`;
    const up = await fetch(`${DB.url}/storage/v1/object/requests/${row.photo}`, { method: 'POST', headers: { apikey: DB.key, 'Content-Type': blob.type }, body: blob });
    if (!up.ok) throw new Error(up.status);
    await saveOrder(row);
    e.target.reset(); $('#wPrev').hidden = true;
    say('طلبك وصلنا، وهنرد عليك على الواتساب.');
    link.href = wa(`السلام عليكم، بعت طلب قطعة بالصورة من الموقع.\nالاسم: ${row.name}\nالرقم: ${phone}`);
  } catch {
    say('الطلب ماوصلش. جرّب تاني، أو ابعت الصورة على الواتساب.');
    link.href = wa('السلام عليكم، عايز قطعة مش لاقيها على الموقع، وهبعت صورتها.');
  }
  link.hidden = false; btn.disabled = false;
});

// البحث بالصوت: بيظهر بس في المتصفحات اللي بتدعمه
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
const FILLER = ['عايز','عاوز','عايزه','محتاج','محتاجه','هات','دور','دورلي','على','علي','عن','لو','سمحت','يا','حاج','بتاع','بتاعت','عربيه','عربية'];
function voiceSearch() {
  if (!Speech) return;
  const mic = $('#mic'), msg = $('#micMsg');
  mic.innerHTML = icon('mic');
  const say = t => { msg.textContent = t; msg.hidden = !t; };
  let rec = null;
  mic.hidden = false;
  mic.addEventListener('click', () => {
    if (rec) { rec.stop(); return; }
    rec = new Speech();
    rec.lang = 'ar-EG';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = e => {
      const heard = e.results[0][0].transcript.replace(/[.،؟!]/g, ' ').trim();
      $('#q').value = heard.split(/\s+/).filter(w => !FILLER.includes(w)).join(' ');
      say(`سمعت: ${heard}`);
      sel = null; render(); goShop();
    };
    rec.onerror = e => say(e.error === 'not-allowed' ? 'اسمح للموقع يستخدم الميكروفون، وجرب تاني.' : 'ماسمعتش كويس. دوس وقول اسم القطعة تاني.');
    rec.onend = () => { rec = null; mic.classList.remove('on'); };
    say('');
    msg.textContent = 'سامعك… قول اسم القطعة'; msg.hidden = false;
    mic.classList.add('on');
    try { rec.start(); } catch { rec.onend(); say('البحث بالصوت مش شغال دلوقتي، اكتب اسم القطعة.'); }
  });
}

(async () => {
  try {
    const get = (u, o) => fetch(u, { cache: 'no-cache', ...o }).then(r => { if (!r.ok) throw 0; return r.json(); });
    const local = n => get(`data/${n}.json`);
    // القطع من قاعدة البيانات، ولو وقعت بنرجع للملف المحفوظ
    const live = DB.url ? get(`${DB.url}/rest/v1/parts?select=*&order=code`, { headers: { apikey: DB.key } }).catch(() => local('parts')) : local('parts');
    [shop, parts, guide, tree] = await Promise.all([local('shop'), live, local('index'), local('tree')]);
  } catch {
    $('#grid').innerHTML = `<p>المعروض مش بيحمّل دلوقتي. كلمنا على 01204493700.</p>`; return;
  }
  $('#models').innerHTML = shop.models.map(m => `<button type="button" data-model="${m.id}">${truck(m.id)}<b>${esc(m.name)}</b><small>${esc(m.years)}</small></button>`).join('');
  $('#fModel').innerHTML = '<option value="" disabled selected>اختار الموديل</option>' + shop.models.map(m => `<option value="${m.id}">${esc(m.name)} ${esc(m.years)}</option>`).join('') + '<option value="unknown">مش متأكد</option>';
  $('#wModel').innerHTML = $('#fModel').innerHTML;
  renderDepts();
  const tags = parts.filter(p => p.available).map(p => `<button type="button" class="tag" data-open="${esc(p.code)}"><img src="${esc(p.image)}" alt=""><span>${esc(p.name)}</span></button>`).join('');
  $('#track').innerHTML = tags + tags; // مرتين علشان الشريط يلف من غير قطع
  $('#guide').innerHTML = guide.map(g => `<details><summary>${esc(g.category)}</summary>${g.parts.map(p => `<div class="row"><div><b>${esc(p.name)}</b><p>${esc(p.also)}. ${esc(p.desc)}</p></div><button type="button" data-item="${esc(p.name)}">ضيف</button></div>`).join('')}</details>`).join('');
  $('#extra').textContent = [shop.address, shop.hours].filter(Boolean).join('، ');
  $('#q').addEventListener('input', render);
  voiceSearch();
  render();
})();
