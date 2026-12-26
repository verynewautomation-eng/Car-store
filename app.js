// الكود ده مش محتاج تعديل في الشغل العادي. البيانات كلها في فولدر data
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const norm = s => String(s).toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ً-ْ]/g,'');
let shop, parts, guide, model = '', cat = '', cart = [];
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

function render() {
  const words = norm($('#q').value).split(/\s+/).filter(Boolean);
  const list = parts.filter(p => fits(p) && (!cat || p.category === cat) &&
    words.every(w => norm(`${p.name} ${p.also} ${p.desc} ${p.category} ${p.code}`).includes(w)));
  $('#grid').innerHTML = list.map(p => `<article class="card">
    <button type="button" class="pic" data-open="${esc(p.code)}" aria-label="تفاصيل ${esc(p.name)}"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy"><span class="code">${esc(p.code)}</span></button>
    <div class="info"><h3>${esc(p.name)}</h3><p>${p.models.length ? esc(p.models.map(modelLabel).join('، ')) : 'اتأكد من موديلك'}</p><p>${esc(price(p))}</p>${addBtn(p)}</div></article>`).join('');
  $('#empty').hidden = list.length > 0;
  $('#askQ').hidden = !$('#q').value.trim();

  document.querySelectorAll('[data-item]').forEach(b => { const on = has(b.dataset.item); b.classList.toggle('in', on); b.textContent = on ? 'في طلبك' : 'ضيف'; });
  document.querySelectorAll('#chips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === cat));
  document.querySelectorAll('#models button').forEach(b => b.setAttribute('aria-pressed', b.dataset.model === model));
  $('#waLink').hidden = true; // الرسالة القديمة مابقتش مطابقة للسلة
  $('#bar').hidden = !cart.length;
  $('#bar').textContent = `راجع طلبك وابعته (${cart.length})`;
  $('#lines').innerHTML = cart.map(k => `<li><span>${esc(nameOf(k))}</span><button type="button" data-add="${esc(k)}">شيل</button></li>`).join('') || '<li>طلبك فاضي.</li>';
}

function open(code) {
  const p = parts.find(p => p.code === code), d = $('#detail');
  d.innerHTML = `<div class="dhead"><h2>${esc(p.name)}</h2><button type="button" class="x" data-close>إغلاق</button></div>
    <img src="${esc(p.image)}" alt="${esc(p.name)}"><p>${esc(p.desc)}</p><p>بيتقال عليها: ${esc(p.also)}</p>
    <p>كود القطعة: ${esc(p.code)}. ${esc(price(p))}</p>${addBtn(p)}`;
  d.showModal();
}

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.open) open(b.dataset.open);
  else if (b.dataset.add || b.dataset.item) { toggle(b.dataset.add || b.dataset.item); if (b.closest('#detail')) $('#detail').close(); }
  else if ('model' in b.dataset) { model = model === b.dataset.model ? '' : b.dataset.model; $('#fModel').value = model; render(); }
  else if ('cat' in b.dataset) { cat = b.dataset.cat; render(); }
  else if ('close' in b.dataset) b.closest('dialog').close();
  else if (b.id === 'bar') $('#cart').showModal();
  else if (b.id === 'askQ') { const v = $('#q').value.trim(); if (v && !has(v)) toggle(v); }
});

$('#order').addEventListener('submit', e => {
  e.preventDefault();
  if (!cart.length) return;
  const msg = ['السلام عليكم يا حاج محمد، عايز أسأل على:', ...cart.map((k, i) => `${i + 1}. ${nameOf(k)}`),
    $('#fModel').value && `الموديل: ${modelLabel($('#fModel').value)}`,
    $('#fYear').value && `سنة الصنع: ${$('#fYear').value}`,
    $('#fName').value && `الاسم: ${$('#fName').value}`].filter(Boolean).join('\n');
  // window.open بيتمنع جوه متصفحات التطبيقات، فبنفتح في نفس الصفحة ونسيب لينك احتياطي
  const url = `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(msg)}`;
  $('#waLink').href = url;
  $('#waLink').hidden = false;
  location.href = url;
});

// البحث بالصوت: بيظهر بس في المتصفحات اللي بتدعمه
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
const FILLER = ['عايز','عاوز','عايزه','محتاج','محتاجه','هات','دور','دورلي','على','علي','عن','لو','سمحت','يا','حاج','بتاع','بتاعت','عربيه','عربية'];
function voiceSearch() {
  if (!Speech) return;
  const mic = $('#mic'), msg = $('#micMsg'), label = mic.querySelector('span');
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
      render();
      $('#grid').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
    rec.onerror = e => say(e.error === 'not-allowed' ? 'اسمح للموقع يستخدم الميكروفون، وجرب تاني.' : 'ماسمعتش كويس. دوس وقول اسم القطعة تاني.');
    rec.onend = () => { rec = null; label.textContent = 'دوّر بصوتك'; mic.classList.remove('on'); };
    say('');
    label.textContent = 'سامعك… قول اسم القطعة';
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
    [shop, parts, guide] = await Promise.all([local('shop'), live, local('index')]);
  } catch {
    $('#grid').innerHTML = `<p>المعروض مش بيحمّل دلوقتي. كلمنا على 01204493700.</p>`; return;
  }
  $('#models').innerHTML = shop.models.map(m => `<button type="button" data-model="${m.id}">${esc(m.name)}<small>${esc(m.years)}</small></button>`).join('');
  $('#fModel').innerHTML = '<option value="">مش متأكد</option>' + shop.models.map(m => `<option value="${m.id}">${esc(m.name)} ${esc(m.years)}</option>`).join('');
  $('#chips').innerHTML = ['', ...shop.categories].map(c => `<button type="button" data-cat="${esc(c)}">${esc(c || 'الكل')}</button>`).join('');
  const tags = parts.filter(p => p.available).map(p => `<button type="button" class="tag" data-open="${esc(p.code)}"><img src="${esc(p.image)}" alt=""><span>${esc(p.name)}</span></button>`).join('');
  $('#track').innerHTML = tags + tags; // مرتين علشان الشريط يلف من غير قطع
  $('#guide').innerHTML = guide.map(g => `<details><summary>${esc(g.category)}</summary>${g.parts.map(p => `<div class="row"><div><b>${esc(p.name)}</b><p>${esc(p.also)}. ${esc(p.desc)}</p></div><button type="button" data-item="${esc(p.name)}">ضيف</button></div>`).join('')}</details>`).join('');
  $('#extra').textContent = [shop.address, shop.hours].filter(Boolean).join('، ');
  $('#q').addEventListener('input', render);
  voiceSearch();
  render();
})();
