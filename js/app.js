// Toàn bộ phần điều khiển của trang. Dữ liệu nằm trong dict.js, vocab.js, grammar.js, skills.js, exams.js.
'use strict';
/* ---------- Tiện ích ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const main = $('main');
const deaccent = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const norm = s => String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[-–—]/g, ' ').replace(/[^a-z0-9°%' ]+/g, ' ').replace(/\s+/g, ' ').trim();
const num = n => String(Math.round(n * 100) / 100).replace('.', ',');
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
function shuffle(a, seed) { // cùng seed cho cùng thứ tự, để tải lại trang không đổi vị trí đáp án
  a = [...a]; let h = seed >>> 0 || 1;
  for (let i = a.length - 1; i > 0; i--) { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; h >>>= 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const rnd = () => Math.floor(Math.random() * 4e9) + 1;

/* ---------- Lưu tiến độ trên trình duyệt ---------- */
const S = { known: {}, wrong: {}, done: {}, scores: {}, run: null };
try { Object.assign(S, JSON.parse(localStorage.getItem('avcn') || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem('avcn', JSON.stringify(S)); } catch (e) {} };
const BANKMAP = new Map(BANK.map(q => [q[0] + '|' + q[2][0], q]));
const qkey = q => q[0] + '|' + q[2][0];
function mark(q, ok) { const k = qkey(q); if (!BANKMAP.has(k)) return; if (ok) delete S.wrong[k]; else S.wrong[k] = 1; save(); }

/* ---------- Phiên âm và tra từ ---------- */
const DMAP = new Map(DICT.map(d => [d[0].toLowerCase(), d]));
const TMAP = new Map(TOPICS.flatMap(t => t.words.map(w => [w[0].toLowerCase(), w])));
const ipa = w => { const k = w.toLowerCase(); return (DMAP.get(k) || [])[1] || IPA[k] || ''; };
const ipaTag = w => ipa(w) ? `<span class="ipa">/${esc(ipa(w))}/</span>` : '';
// từ thông dụng có nghĩa khác với mục từ chuyên ngành
const COMMON = { can: 'có thể (động từ khuyết thiếu); cũng có nghĩa là lon, đóng hộp', the: 'mạo từ xác định', a: 'một', an: 'một', is: 'là, thì, được', are: 'là, thì, được', of: 'của', and: 'và', or: 'hoặc', to: 'để, đến', in: 'trong', on: 'trên', by: 'bởi, bằng cách', for: 'cho, trong khoảng', with: 'với', from: 'từ', it: 'nó', which: 'cái mà', that: 'rằng, cái mà', this: 'này', these: 'những cái này', be: 'là, được', not: 'không', as: 'như, khi, vì', at: 'ở, tại', its: 'của nó', was: 'đã là, đã được', were: 'đã là, đã được', has: 'có, đã', have: 'có, đã' };
function lookup(w) {
  w = w.toLowerCase().replace(/’/g, "'");
  if (Object.hasOwn(COMMON, w)) return { base: w, vi: COMMON[w] };
  const c = [w, w.replace(/'s$/, ''), w.replace(/ies$/, 'y'), w.replace(/ied$/, 'y'), w.replace(/es$/, ''), w.replace(/s$/, ''), w.replace(/ed$/, ''), w.replace(/d$/, ''), w.replace(/ing$/, ''), w.replace(/ing$/, 'e'), w.replace(/(.)\1(ed|ing)$/, '$1'), w.replace(/ly$/, '')];
  for (const k of c) { if (TMAP.has(k)) return { base: k, vi: TMAP.get(k)[2] }; if (DMAP.has(k) && DMAP.get(k)[2]) return { base: k, vi: DMAP.get(k)[2] }; }
  return null;
}

/* ---------- Đọc thành tiếng (giọng có sẵn trong trình duyệt) ---------- */
const synth = window.speechSynthesis; let voices = [], rate = 0.85, accent = 'en-GB', speaking = 0;
const loadV = () => { voices = synth ? synth.getVoices().filter(v => /^en/i.test(v.lang)) : []; $$('.novoice').forEach(n => n.hidden = !!voices.length); };
if (synth) { loadV(); synth.addEventListener?.('voiceschanged', loadV); }
const sentences = t => t.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)?.map(s => s.trim()).filter(Boolean) || [t];
function say(text, r = rate, onEnd) {
  if (!synth) return; const id = ++speaking; synth.cancel();
  const list = sentences(text);
  (function next(i) {
    if (id !== speaking) return; if (i >= list.length) return onEnd && onEnd();
    const u = new SpeechSynthesisUtterance(list[i]); u.lang = accent; u.rate = r;
    const v = voices.find(v => v.lang.replace('_', '-') === accent) || voices[0]; if (v) u.voice = v;
    u.onend = () => next(i + 1); synth.speak(u);
  })(0);
}
const stop = () => { speaking++; synth && synth.cancel(); };
const SPK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>';
const sayBtn = w => `<button class="say" data-say="${esc(w)}" aria-label="Nghe ${esc(w)}">${SPK}</button>`;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-say]'); if (b) say(b.dataset.say);
  const w = e.target.closest('.w'); if (w) popup(w.textContent); else if (!e.target.closest('#pop')) $('#pop').hidden = true;
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#pop').hidden = true; });
function popup(w) {
  const r = lookup(w), p = $('#pop'), i = ipa(w) || (r && ipa(r.base));
  p.innerHTML = `<div class="row" style="margin:0">${sayBtn(w)}<b>${esc(w)}</b> ${i ? `<span class="ipa">/${esc(i)}/</span>` : ''}<button data-x style="margin-left:auto">Đóng</button></div>
  <p>${r ? (r.base !== w.toLowerCase() ? `Từ gốc <b>${esc(r.base)}</b>: ` : '') + esc(r.vi) : 'Từ này không có trong từ điển của giáo trình. Hãy xem bản dịch của đoạn.'}</p>`;
  p.hidden = false; $('[data-x]', p).onclick = () => p.hidden = true;
}
function voiceBar() {
  const b = el(`<div><div class="row"><label>Giọng <select class="acc"><option value="en-GB">Anh</option><option value="en-US">Mỹ</option></select></label>
  <label>Tốc độ <select class="rt"><option value="0.6">Rất chậm</option><option value="0.75">Chậm</option><option value="0.85">Vừa</option><option value="1">Bình thường</option></select></label></div>
  <p class="novoice why" ${voices.length ? 'hidden' : ''}>Trình duyệt này chưa có giọng đọc tiếng Anh. Hãy mở bằng Chrome hoặc Edge trên máy tính, hoặc cài thêm giọng tiếng Anh trong cài đặt điện thoại.</p></div>`);
  $('.acc', b).value = accent; $('.rt', b).value = rate; $('.acc', b).onchange = e => accent = e.target.value; $('.rt', b).onchange = e => rate = +e.target.value; return b;
}

/* ---------- Câu trắc nghiệm ---------- */
// opt: n (số thứ tự), seed, exam (không báo đúng sai ngay), val (đáp án đã chọn), review (đã nộp), on(giá trị, đúng/sai)
function mcq(q, opt = {}) {
  const order = shuffle(q[2], hash(q[0] + q[2][0]) ^ (opt.seed || 7)), box = el(`<div class="q"><p>${opt.n ? `Câu ${opt.n}. ` : ''}${esc(q[0])}</p>${q[1] ? `<p class="mute small hint">${esc(q[1])}</p>` : ''}<div class="opts" role="group"></div></div>`);
  if (opt.exam && q[1] && !/^[a-zA-Z ,]+$/.test(q[1])) $('.hint', box)?.remove(); // khi thi thử thì giấu bản dịch câu hỏi
  const reveal = v => {
    $$('.opts button', box).forEach(b => { const t = b.dataset.v; b.disabled = true; b.removeAttribute('aria-pressed');
      if (t === q[2][0]) { b.className = 'ok'; b.append(el(`<em>${v === t ? 'Bạn chọn đúng' : 'Đáp án đúng'}</em>`)); } else if (t === v) { b.className = 'no'; b.append(el('<em>Bạn chọn sai</em>')); } });
    if (opt.exam && q[1] && !$('.hint', box)) $('p', box).after(el(`<p class="mute small">${esc(q[1])}</p>`));
    box.append(el(`<div class="why"><p><b>${v == null ? 'Bạn chưa trả lời. ' : ''}Vì sao chọn “${esc(q[2][0])}”?</b></p><p>${esc(q[3])}</p></div>`));
  };
  order.forEach(o => { const b = el(`<button data-v="${esc(o)}">${esc(o)}</button>`); if (opt.exam) b.setAttribute('aria-pressed', opt.val === o);
    b.onclick = () => { if (opt.exam) { $$('.opts button', box).forEach(x => x.setAttribute('aria-pressed', x === b)); opt.on && opt.on(o); } else { reveal(o); const ok = o === q[2][0]; mark(q, ok); opt.on && opt.on(o, ok); } };
    $('.opts', box).append(b); });
  if (opt.review) reveal(opt.val ?? null);
  return box;
}
// Danh sách câu trắc nghiệm luyện tập, có đếm điểm
function quiz(list, title, onDone) {
  let n = 0, ok = 0; const seed = rnd(), box = el(`<section><h2>${esc(title)}</h2><p class="mute res" aria-live="polite">Chọn đáp án để xem giải thích ngay.</p></section>`);
  list.forEach((q, i) => box.append(mcq(q, { n: i + 1, seed, on: (_, r) => { n++; ok += r; $('.res', box).textContent = `Đã làm ${n}/${list.length} câu, đúng ${ok}.`; if (n === list.length) { box.append(el(`<p class="field">Bạn đúng ${ok}/${list.length} câu.</p>`)); onDone && onDone(ok); } } })));
  return box;
}

/* ---------- Điền từ ---------- */
const parts = t => t.split(/\{([^}]+)\}/); // chỉ số lẻ là đáp án
const okGap = (v, a) => a.split('|').some(x => norm(x) === norm(v)) && norm(v) !== '';
function gaps(texts, exs, opt = {}) {
  let k = 0; const ans = [], box = el('<div></div>');
  texts.forEach((t, ti) => { const p = parts(t); let h = texts.length > 1 ? `<b>${ti + 1}.</b> ` : '';
    p.forEach((s, i) => { if (i % 2) { h += `<span style="white-space:nowrap">${texts.length > 1 ? '' : `<span class="gn">(${(opt.from || 1) + k})</span>`}<input class="gap" data-k="${k}" aria-label="Chỗ trống ${(opt.from || 1) + k}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(opt.vals?.[k] || '')}"></span>`; ans.push(s); k++; } else h += esc(s); });
    box.append(el(`<p class="cloze">${h}</p>`)); });
  const ins = $$('.gap', box);
  box.check = () => { let ok = 0; const ol = el(`<ol class="exs" start="${opt.from || 1}"></ol>`);
    ins.forEach((x, i) => { const g = okGap(x.value, ans[i]); ok += g; x.classList.add(g ? 'ok' : 'no'); x.readOnly = true;
      const [a, ...alt] = ans[i].split('|');
      ol.append(el(`<li><b>${esc(a)}</b> ${a.includes(' ') ? '' : ipaTag(a)} <span class="${g ? 'tok' : 'tno'}">${g ? 'Đúng' : x.value.trim() ? 'Sai, bạn viết “' + esc(x.value) + '”' : 'Bỏ trống'}</span><br>${esc(exs[i])}${alt.length ? ` <span class="mute">Cũng chấp nhận: ${esc(alt.join(', '))}.</span>` : ''}</li>`)); });
    box.append(el('<h3>Vì sao điền các từ này</h3>'), ol); return ok; };
  box.reset = () => { ins.forEach(x => { x.value = ''; x.readOnly = false; x.classList.remove('ok', 'no'); }); $$('h3,ol', box).forEach(n => n.remove()); };
  ins.forEach((x, i) => x.addEventListener('input', () => opt.on && opt.on(i, x.value)));
  box.total = ans.length; return box;
}

/* ---------- Chấm gợi ý bài dịch, bài viết: đếm cụm từ khóa có trong bài ---------- */
const hasKey = (t, k) => k.split('|').some(a => (' ' + norm(t)).includes(' ' + norm(a))); // so khớp từ đầu từ, nên "ferment" nhận cả "fermentation"
function gradeText(t, keys) { const hit = keys.map(k => hasKey(t, k)); return { hit, r: keys.length ? hit.filter(Boolean).length / keys.length : 0 }; }
const keyList = (keys, hit) => `<ul class="keys">${keys.map((k, i) => `<li class="${hit[i] ? 'y' : 'n'}">${esc(k.split('|')[0])}: ${hit[i] ? 'có' : 'thiếu'}</li>`).join('')}</ul>`;
const notes = n => [].concat(n || []).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('');
function sentFeedback(s, t) { const g = gradeText(t, s.k); return `<div class="why">${t.trim() ? keyList(s.k, g.hit) : ''}<p><b>Bản dịch mẫu:</b> ${esc(s.en)}</p>${notes(s.n)}</div>`; }
function sentBox(s, i, opt = {}) {
  const b = el(`<div class="q"><p>${i ? `Câu ${i}. ` : ''}${esc(s.vi)}</p><textarea aria-label="Bản dịch tiếng Anh" lang="en" spellcheck="false" placeholder="Viết câu tiếng Anh"></textarea><div class="row"><button class="pri ck">Kiểm tra</button>${sayBtn(s.en)}<span class="mute small">Nghe câu mẫu</span></div><div class="fb" aria-live="polite"></div></div>`);
  $('.ck', b).onclick = () => { $('.fb', b).innerHTML = sentFeedback(s, $('textarea', b).value); opt.on && opt.on(); };
  return b;
}
const procFeedback = (p, t) => { const g = gradeText(t, p.k); return `<div class="why">${t.trim() ? keyList(p.k, g.hit) : ''}<p><b>Bài mẫu:</b> ${esc(p.en)}</p>${notes(p.n)}</div>`; };
const steps = p => `<div class="scroll"><table class="stack"><tbody>${p.steps.map((s, i) => { const [e, v] = s.split('|'); return `<tr><td>Bước ${i + 1}</td><td lang="en"><b>${esc(e)}</b></td><td>${esc(v)}</td></tr>`; }).join('')}</tbody></table></div>`;

// Chia danh sách thành phần theo giáo trình và phần theo bài báo
const two = (list, cls, card) => [['Theo giáo trình và đề mẫu', list.filter(x => !x.paper)], ['Theo 11 bài báo', list.filter(x => x.paper)]].map(([h, L]) => `<h2>${h}</h2><ul class="pick ${cls}">${L.map(card).join('')}</ul>`).join('');

/* ---------- Tổng quan ---------- */
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const doneOf = ids => ids.filter(i => S.done[i]).length;
function progress() {
  const T = [...TMAP.keys()];
  return [['tu-vung', 'Từ vựng', T.filter(w => S.known[w]).length, T.length], ['ngu-phap', 'Ngữ pháp', doneOf(GRAMMAR.map(g => g.id)), GRAMMAR.length], ['doc', 'Đọc', doneOf(READING.map(g => g.id)), READING.length], ['nghe', 'Nghe', doneOf(LISTENING.map(g => g.id)), LISTENING.length], ['dich', 'Dịch', doneOf([...PARAS, ...PROCESS].map(g => g.id)), PARAS.length + PROCESS.length], ['de-thi', 'Đề thi', EXAMS.filter(e => S.scores[e.id]?.length).length, EXAMS.length]];
}
function home() {
  const P = progress(), tube = ([h, n, a, b], i) => { const f = pct(a, b), y = 150 - 14 - (f ? 14 + f * .98 : 14);
    return `<a class="tube" href="#${h}" aria-label="${n}: xong ${a} trên ${b}"><span>${n}</span><small>${a}/${b}</small><svg viewBox="0 0 60 156" aria-hidden="true"><defs><clipPath id="k${i}"><path d="M14 8v118a16 16 0 0 0 32 0V8z"/></clipPath></defs><rect class="liq" clip-path="url(#k${i})" x="10" y="${y}" width="40" height="160" style="fill:var(--c${i + 1})"/><path class="glass" d="M9 8h42M14 8v118a16 16 0 0 0 32 0V8"/></svg></a>`; };
  main.innerHTML = `<div class="hero"><div><h1>Ôn thi tiếng Anh chuyên ngành hóa học và thực phẩm</h1>
  <p>Học từng phần theo giáo trình và 11 bài báo, rồi làm đề theo đúng cấu trúc đề mẫu. Câu nào cũng có giải thích vì sao đáp án đúng.</p>
  <div class="row"><a class="btn pri" href="#de-thi-${S.run && !S.run.done ? 'dang-lam' : 'de1'}">${S.run && !S.run.done ? 'Làm tiếp bài đang dở' : 'Làm đề mẫu'}</a><a class="btn" href="#tu-vung">Học từ vựng</a></div></div>
  <div class="rack">${P.map(tube).join('')}</div></div>
  <div id="q1"></div>
  <h2>Đề thi gồm những gì</h2>
  <p>File đề mẫu có hai dạng. Thang điểm lấy từ file, trừ phần câu 1–20 của mẫu B không có trong file nên trang này suy ra 4 điểm cho đủ 10.</p>
  <div class="scroll"><table class="stack"><thead><tr><th>Phần</th><th>Điểm</th><th>Cách ôn</th></tr></thead><tbody>
  <tr><td><b>Mẫu A: nghe điền từ</b></td><td>1,5 điểm</td><td><a href="#nghe">Phần Nghe</a>, chú ý an toàn thực phẩm và công nghệ</td></tr>
  <tr><td><b>Mẫu A: 15 câu trắc nghiệm</b></td><td>1,5 điểm</td><td>Unit 1, 3, 40, 45 trong giáo trình, xem <a href="#doc">phần Đọc</a></td></tr>
  <tr><td><b>Mẫu A: điền 10 chỗ trống</b></td><td>3 điểm</td><td>Unit 45 về vệ sinh thực phẩm và HACCP, gần như nguyên văn</td></tr>
  <tr><td><b>Mẫu A: dịch đoạn văn</b></td><td>4 điểm</td><td><a href="#dich">Phần Dịch</a>, đây là phần nhiều điểm nhất</td></tr>
  <tr><td><b>Mẫu B: câu 1–20 trắc nghiệm</b></td><td>4 điểm (suy ra)</td><td>Từ khác nhóm, nghĩa của từ, định nghĩa</td></tr>
  <tr><td><b>Mẫu B: câu 21–30 điền từ</b></td><td>2 điểm</td><td>Unit 39 về bia, Unit 44 về bảo quản rau</td></tr>
  <tr><td><b>Mẫu B: câu 31–34 dịch câu</b></td><td>2 điểm</td><td>Mỗi câu 0,5 điểm</td></tr>
  <tr><td><b>Mẫu B: câu 35 tả quy trình</b></td><td>2 điểm</td><td>Kimchi, dưa chuột muối: học thứ tự bước và câu bị động</td></tr></tbody></table></div>
  <h2>Thứ tự ôn nên theo</h2>
  <ol class="exs"><li>Học các chủ đề từ vựng về an toàn thực phẩm, phụ gia, bia và rau muối.</li><li>Ôn bị động, rút gọn mệnh đề và từ loại, vì phần điền từ hỏi nhiều nhất ở đây.</li><li>Đọc các bài Unit 1, 3, 39, 40, 44, 45, rồi đến <a href="#bai-bao">11 bài báo</a>.</li><li>Dịch từng câu của đoạn phụ gia, rồi viết lại cả đoạn mà không nhìn mẫu.</li><li>Làm đề ở chế độ luyện tập, sau đó làm lại ở chế độ thi thử có tính giờ.</li></ol>
  <p class="mute small">Tiến độ được lưu trên trình duyệt này.</p>`;
  const q = BANK[Math.floor(Date.now() / 864e5) % BANK.length]; $('#q1').append(el('<h2>Câu hỏi hôm nay</h2>'), mcq(q));
}

/* ---------- Từ vựng ---------- */
const tabs = (list, cur) => `<div class="row">${list.map(([h, n]) => `<a class="btn${h === cur ? ' pri' : ''}" ${h === cur ? 'aria-current="page"' : ''} href="#${h}">${n}</a>`).join('')}</div>`;
const VT = [['tu-vung', 'Theo chủ đề'], ['tu-vung-tra-cuu', 'Tra cả từ điển'], ['tu-vung-nhom', 'Nhóm từ']];
function vocab(sub) {
  if (sub === 'tra-cuu') return dict(); if (sub === 'nhom') return groups();
  const t = TOPICS.find(t => t.id === sub); if (t) return topic(t);
  main.innerHTML = `<h1>Từ vựng</h1>${tabs(VT, 'tu-vung')}<p>${TMAP.size} từ trọng tâm có câu ví dụ, chia theo chủ đề thi. Phiên âm theo giọng Anh.</p>${two(TOPICS, 's1', t => { const k = t.words.filter(w => S.known[w[0].toLowerCase()]).length; return `<li><a href="#tu-vung-${t.id}"><b>${esc(t.name)}</b><span>${t.words.length} từ, đã nhớ ${k}</span></a></li>`; })}
  <details><summary>Cách đọc ký hiệu phiên âm</summary><div class="scroll"><table><tbody>${[['iː', 'i dài', 'yeast'], ['ɪ', 'i ngắn', 'mix'], ['e', 'e', 'vessel'], ['æ', 'giữa a và e, miệng mở rộng', 'malt mash', 'mash'], ['ɑː', 'a dài', 'barley'], ['ɒ', 'o ngắn', 'bottle'], ['ɔː', 'o dài', 'salt'], ['ʊ', 'u ngắn', 'good'], ['uː', 'u dài', 'food'], ['ʌ', 'giống ă', 'butter'], ['ɜː', 'ơ dài', 'wort'], ['ə', 'ơ nhẹ, không nhấn', 'water'], ['θ', 'đặt lưỡi giữa răng, thổi hơi', 'method'], ['ð', 'như trên nhưng rung', 'with'], ['ʃ', 's nặng, chu môi', 'mash'], ['ʒ', 'như trên nhưng rung', 'extrusion'], ['tʃ', 'ch bật hơi', 'cheese'], ['dʒ', 'gi, bật mạnh', 'ginger'], ['ŋ', 'ng', 'drying'], ['j', 'như d miền Nam, i lướt', 'yeast']].map(r => { const w = r[3] || r[2]; return `<tr><td class="ipa">/${r[0]}/</td><td>${r[1]}</td><td>${w} ${ipaTag(w)}</td><td>${sayBtn(w)}</td></tr>`; }).join('')}</tbody></table></div><p>Dấu ˈ đứng trước âm tiết nhấn chính, dấu ˌ đứng trước âm tiết nhấn phụ.</p></details>`;
}
const POS = { n: 'danh từ', v: 'động từ', adj: 'tính từ', adv: 'trạng từ', phr: 'cụm từ', np: 'cụm danh từ' }, pos = p => p.split(/([a-z]+)/i).map(x => POS[x] || x).join('');
function topic(t) {
  main.innerHTML = `<p style="margin-top:1.5rem"><a href="#tu-vung">Tất cả chủ đề</a></p><h1>${esc(t.name)}</h1><p>${esc(t.note)}</p><div class="row"><button class="ls" aria-pressed="true">Danh sách</button><button class="fl">Thẻ ghi nhớ</button><button class="qz">Kiểm tra 10 từ</button></div><div id="vb"></div>`;
  const vb = $('#vb'), on = b => { $$('.ls,.fl,.qz').forEach(x => x.setAttribute('aria-pressed', x === b)); vb.innerHTML = ''; };
  const list = () => { on($('.ls')); const ul = el('<ul class="words"></ul>');
    t.words.forEach(w => { const k = w[0].toLowerCase(), li = el(`<li>${sayBtn(w[0])}<div><b>${esc(w[0])}</b><br>${ipaTag(w[0])}<br><span class="mute small">${esc(pos(w[1]))}</span></div><div class="m"><p><b>${esc(w[2])}</b></p><p class="ex" lang="en">${esc(w[3])}</p><p class="ex mute">${esc(w[4])}</p></div><button class="kn"></button></li>`), b = $('.kn', li);
      const d = () => { b.textContent = S.known[k] ? 'Đã nhớ' : 'Chưa nhớ'; b.setAttribute('aria-pressed', !!S.known[k]); }; b.onclick = () => { S.known[k] ? delete S.known[k] : S.known[k] = 1; save(); d(); }; d(); ul.append(li); }); vb.append(ul); };
  const flash = () => { on($('.fl')); let L = shuffle(t.words, rnd()).sort((a, b) => !!S.known[a[0].toLowerCase()] - !!S.known[b[0].toLowerCase()]), i = 0, back = false;
    const draw = () => { if (i >= L.length) { vb.innerHTML = `<p class="field">Hết thẻ. Bạn đã nhớ ${L.filter(w => S.known[w[0].toLowerCase()]).length}/${L.length} từ.</p><button class="pri">Ôn lại từ đầu</button>`; $('button', vb).onclick = flash; return; }
      const w = L[i], k = w[0].toLowerCase(); vb.innerHTML = `<p class="mute">Thẻ ${i + 1}/${L.length}. Bấm vào thẻ để lật.</p><button class="flash s1">${back ? `<strong>${esc(w[2])}</strong><span lang="en">${esc(w[3])}</span><span>${esc(w[4])}</span>` : `<strong lang="en">${esc(w[0])}</strong>${ipaTag(w[0])}<span>${esc(pos(w[1]))}</span>`}</button><div class="row">${sayBtn(w[0])}<button class="n">Chưa nhớ</button><button class="y pri">Đã nhớ</button></div>`;
      $('.flash', vb).onclick = () => { back = !back; draw(); $('.flash', vb).focus(); }; const go = y => { y ? S.known[k] = 1 : delete S.known[k]; save(); i++; back = false; draw(); }; $('.n', vb).onclick = () => go(0); $('.y', vb).onclick = () => go(1); }; draw(); };
  const test = () => { on($('.qz')); const seed = rnd(), pick = shuffle(t.words, seed).slice(0, 10);
    vb.append(quiz(pick.map((w, i) => { const o = [...new Map(shuffle(t.words.filter(x => x[2] !== w[2] && x[0] !== w[0]), seed + i * 97).map(x => [x[2], x])).values()].slice(0, 3), alt = o.map(x => `${x[0]} = ${x[2]}`).join('; ');
      return i % 2 ? [`Từ nào có nghĩa “${w[2]}”?`, '', [w[0], ...o.map(x => x[0])], `${w[0]} /${ipa(w[0])}/ (${pos(w[1])}): ${w[2]}. Ví dụ: ${w[3]} (${w[4]}) Các từ còn lại: ${alt}.`] : [`“${w[0]}” /${ipa(w[0])}/ nghĩa là gì?`, '', [w[2], ...o.map(x => x[2])], `Ví dụ: ${w[3]} (${w[4]}) Các nghĩa còn lại thuộc từ khác: ${alt}.`]; }), 'Kiểm tra từ vựng')); };
  $('.ls').onclick = list; $('.fl').onclick = flash; $('.qz').onclick = test; list();
}
const ALLW = [...DICT, ...TOPICS.flatMap(t => t.words.filter(w => !DMAP.has(w[0].toLowerCase())).map(w => [w[0], ipa(w[0]), w[2]]))].sort((a, b) => a[0].toLowerCase() < b[0].toLowerCase() ? -1 : 1).map(d => ({ d, s: deaccent(d[0]), v: deaccent(d[2] + ' ' + (d[3] || []).map(x => x.join(' ')).join(' ')) }));
function dict() {
  let q = '', L = '', pg = 0; const N = 40;
  main.innerHTML = `<h1>Từ điển của giáo trình</h1>${tabs(VT, 'tu-vung-tra-cuu')}<p>${ALLW.length.toLocaleString('vi')} mục từ có phiên âm. Gõ tiếng Anh, hoặc tiếng Việt có hay không dấu đều được.</p><div class="row"><label for="tim">Tìm từ</label><input id="tim" type="search" style="flex:1;max-width:24rem"><label>Chữ cái <select id="chu"><option value="">Tất cả</option>${[...'abcdefghijklmnopqrstuvwxyz'].map(c => `<option value="${c}">${c.toUpperCase()}</option>`).join('')}</select></label></div><p class="mute" id="dem" aria-live="polite"></p><ul class="words plain"></ul><div class="row"><button id="pv">Trang trước</button><button id="nx">Trang sau</button></div>`;
  const draw = () => { const k = deaccent(q.trim()); let r = ALLW.filter(x => (!L || x.s[0] === L) && (!k || x.s.includes(k) || x.v.includes(k)));
    if (k) { const rank = x => x.s === k || x.v === k || x.v.startsWith(k + ',') || x.v.startsWith(k + ' ') ? 0 : x.s.startsWith(k) ? 1 : x.s.includes(k) ? 2 : 3; r = r.sort((a, b) => rank(a) - rank(b)); }
    const P = Math.max(1, Math.ceil(r.length / N)); $('#dem').textContent = r.length ? `${r.length} từ, trang ${pg + 1}/${P}` : 'Không tìm thấy từ nào. Thử gõ ngắn hơn hoặc bỏ chữ cái đang lọc.';
    $('.words').innerHTML = r.slice(pg * N, pg * N + N).map(({ d }) => `<li>${sayBtn(d[0])}<div><b>${esc(d[0])}</b><br>${d[1] ? `<span class="ipa">/${esc(d[1])}/</span>` : ''}</div><div class="m">${esc(d[2])}${(d[3] || []).map(x => `<p class="ex"><span lang="en">${esc(x[0])}</span>: <span class="mute">${esc(x[1])}</span></p>`).join('')}</div></li>`).join('');
    $('#pv').disabled = pg === 0; $('#nx').disabled = pg + 1 >= P; };
  $('#tim').oninput = e => { q = e.target.value; pg = 0; draw(); }; $('#chu').onchange = e => { L = e.target.value; pg = 0; draw(); };
  $('#pv').onclick = () => { pg--; draw(); scrollTo(0, 0); }; $('#nx').onclick = () => { pg++; draw(); scrollTo(0, 0); }; draw();
}
function groups() {
  main.innerHTML = `<h1>Nhóm từ</h1>${tabs(VT, 'tu-vung-nhom')}<p>Dạng “từ nào khác 3 từ còn lại” hỏi các nhóm này. Nhớ từ thuộc nhóm nào là làm được.</p><button class="pri" id="gq">Luyện 10 câu tìm từ khác nhóm</button><div id="gb"></div>` + GROUPS.map(g => `<h2>${esc(g[0])}</h2><ul class="words plain">${g[1].split('|').map(x => { const i = x.indexOf(':'), w = x.slice(0, i); return `<li>${sayBtn(w)}<div><b>${esc(w)}</b> ${ipaTag(w)}</div><div class="m">${esc(x.slice(i + 1).trim())}</div></li>`; }).join('')}</ul>`).join('');
  $('#gq').onclick = () => { const G = GROUPS.map(g => [g[0], g[1].split('|').map(x => { const i = x.indexOf(':'); return [x.slice(0, i), x.slice(i + 1).trim()]; })]), out = [];
    while (out.length < 10) { const s = rnd(), [a, b] = shuffle(G, s); const odd = shuffle(b[1], s + 1)[0]; if (a[1].some(x => x[0] === odd[0])) continue; const three = shuffle(a[1], s + 2).slice(0, 3); if (three.length < 3) continue;
      out.push(['Từ nào khác nhóm với 3 từ còn lại?', shuffle([odd, ...three], s + 3).map(x => x[0]).join(', '), [odd[0], ...three.map(x => x[0])], `${three.map(x => `${x[0]} (${x[1]})`).join(', ')} cùng nhóm “${a[0]}”. ${odd[0]} (${odd[1]}) thuộc nhóm “${b[0]}”.`]); }
    $('#gb').replaceChildren(quiz(out, 'Tìm từ khác nhóm')); };
}

/* ---------- Ngữ pháp ---------- */
function grammar(sub) {
  const g = GRAMMAR.find(g => g.id === sub);
  if (!g) { main.innerHTML = `<h1>Ngữ pháp</h1><p>${GRAMMAR.length} chủ điểm có trong giáo trình và đề mẫu. Mỗi chủ điểm có công thức, ví dụ, lỗi hay gặp và bài tập.</p><ul class="pick s2">${GRAMMAR.map(g => `<li><a href="#ngu-phap-${g.id}"><b>${esc(g.t)}</b><span>${g.ex.length} ví dụ, ${g.q.length} câu luyện${S.done[g.id] ? ', đã làm' : ''}</span></a></li>`).join('')}</ul>`; return; }
  main.innerHTML = `<p style="margin-top:1.5rem"><a href="#ngu-phap">Tất cả chủ điểm</a></p><h1>${esc(g.t)}</h1><h2>Khi nào dùng</h2><p>${esc(g.use)}</p><h2>Công thức</h2><div class="field">${g.form.map(f => `<p><b>${esc(f)}</b></p>`).join('')}</div>${/^\s*</.test(g.body || '') ? g.body : `<p>${esc(g.body)}</p>`}
  <h2>Ví dụ</h2>${g.ex.map(e => `<div class="q"><div class="row" style="margin:0;flex-wrap:nowrap;align-items:flex-start">${sayBtn(e[0])}<div><b lang="en">${esc(e[0])}</b><br>${esc(e[1])}${e[2] ? `<br><span class="mute small">${esc(e[2])}</span>` : ''}</div></div></div>`).join('')}
  <h2>Lỗi hay gặp</h2>${g.err.map(e => `<div class="q"><span class="tno">Sai:</span> <s lang="en">${esc(e[0])}</s><br><span class="tok">Đúng:</span> <span lang="en">${esc(e[1])}</span><p class="mute">${esc(e[2])}</p></div>`).join('')}`;
  main.append(quiz(g.q, 'Bài tập', () => { S.done[g.id] = 1; save(); }));
  const n = GRAMMAR[GRAMMAR.indexOf(g) + 1]; if (n) main.append(el(`<p><a class="btn" href="#ngu-phap-${n.id}">Bài tiếp: ${esc(n.t)}</a></p>`));
}

/* ---------- Đọc ---------- */
const wrapW = s => s.split(/([A-Za-z][A-Za-z'’]*)/).map((x, i) => i % 2 ? `<span class="w">${esc(x)}</span>` : esc(x)).join('');
function passage(t, ev) { const i = ev ? t.indexOf(ev) : -1; return i < 0 ? wrapW(t) : wrapW(t.slice(0, i)) + '<mark>' + wrapW(ev) + '</mark>' + wrapW(t.slice(i + ev.length)); }
function reading(sub) {
  const r = READING.find(r => r.id === sub);
  if (!r) { main.innerHTML = `<h1>Đọc hiểu</h1><p>Các bài đọc bám theo những unit có trong đề mẫu. Bấm vào một từ để xem phiên âm và nghĩa.</p>${two(READING, 's3', r => `<li><a href="#doc-${r.id}"><b>${esc(r.t)}</b><span>${esc(r.src)}, ${r.q.length} câu hỏi${S.done[r.id] ? ', đã làm' : ''}</span></a></li>`)}`; return; }
  main.innerHTML = `<p style="margin-top:1.5rem"><a href="#doc">Tất cả bài đọc</a></p><h1>${esc(r.t)}</h1><p class="mute">${esc(r.src)}. Bấm vào từ để tra nghĩa.</p><div class="read"><div><div class="row"><button id="tv" aria-pressed="false">Hiện bản dịch</button><button id="rd">Nghe cả bài</button><button id="st">Dừng</button></div><div class="pass"></div></div><div id="rq"></div></div>`;
  const draw = ev => { $('.pass').innerHTML = r.p.map(p => `<p lang="en">${passage(p[0], ev)}</p><p class="tr mute small" ${$('#tv').getAttribute('aria-pressed') === 'true' ? '' : 'hidden'}>${esc(p[1])}</p>`).join(''); }; draw();
  $('#tv').onclick = e => { const v = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', v); $$('.tr').forEach(x => x.hidden = !v); };
  $('#rd').onclick = () => say(r.p.map(p => p[0]).join(' ')); $('#st').onclick = stop;
  let n = 0; const seed = rnd(); $('#rq').append(el('<h2 style="margin-top:.8rem">Câu hỏi</h2>'));
  r.q.forEach((q, i) => { const b = mcq([q[0], q[1], q[2], q[3]], { n: i + 1, seed, on: () => { draw(q[4]); b.append(el(`<div class="why"><p><b>Câu chứa đáp án</b> (được tô trong bài)</p><p lang="en">${esc(q[4])}</p></div>`)); if (++n === r.q.length) { S.done[r.id] = 1; save(); } } }); $('#rq').append(b); });
}

/* ---------- Nghe ---------- */
const plain = t => t.replace(/\{([^}|]+)[^}]*\}/g, '$1');
function player(text, bySent) {
  const b = el(`<div><div class="row"><button class="pri pl">Nghe cả bài</button><button class="sp">Dừng</button></div></div>`); b.append(voiceBar());
  $('.pl', b).onclick = () => say(text); $('.sp', b).onclick = stop;
  if (bySent) { const L = sentences(text), r = el('<div class="row"><span>Nghe từng câu</span></div>'); L.forEach((s, i) => { const x = el(`<button aria-label="Nghe câu ${i + 1}">${i + 1}</button>`); x.onclick = () => say(s); r.append(x); }); b.append(r); }
  return b;
}
function listening(sub) {
  const l = LISTENING.find(l => l.id === sub);
  if (!l) { main.innerHTML = `<h1>Nghe điền từ</h1><p>Giống Part 1 của đề mẫu. Bài do giọng đọc của trình duyệt đọc nên bạn chỉnh được tốc độ và nghe lại từng câu.</p>${two(LISTENING, 's4', (l, i) => `<li><a href="#nghe-${l.id}"><b>${esc(l.t)}</b><span>${l.ex.length} chỗ trống${l.id === 'l1' ? ', bài trong đề mẫu' : ''}${S.done[l.id] ? ', đã làm' : ''}</span></a></li>`)}`; return; }
  main.innerHTML = `<p style="margin-top:1.5rem"><a href="#nghe">Tất cả bài nghe</a></p><h1>${esc(l.t)}</h1><p>Đọc lướt chỗ trống để đoán từ loại, nghe lần một để hiểu ý, lần hai để điền.</p>`;
  const g = gaps([l.text], l.ex), a = el('<div><div class="row"><button class="pri">Kiểm tra</button><button class="ag" hidden>Làm lại</button></div><div aria-live="polite" class="rs"></div></div>');
  main.append(player(plain(l.text), true), g, a);
  $('.pri', a).onclick = e => { const k = g.check(); e.target.hidden = true; $('.ag', a).hidden = false; $('.rs', a).innerHTML = `<p class="field">Đúng ${k}/${g.total} từ.</p><h3>Lời bài nghe</h3><p lang="en">${esc(plain(l.text))}</p><h3>Bản dịch</h3><p>${esc(l.vi)}</p>`; S.done[l.id] = 1; save(); };
  $('.ag', a).onclick = e => { g.reset(); e.target.hidden = true; $('.pri', a).hidden = false; $('.rs', a).innerHTML = ''; };
}

/* ---------- Dịch ---------- */
const HINT = 'Trang chỉ kiểm tra bài có đủ cụm từ quan trọng hay không, không chấm được ngữ pháp cả câu. Hãy tự so với bản mẫu.';
function translate(sub) {
  const p = PARAS.find(p => p.id === sub), q = PROCESS.find(p => p.id === sub), fin = id => () => { S.done[id] = 1; save(); };
  if (p) { main.innerHTML = `<p style="margin-top:1.5rem"><a href="#dich">Tất cả bài dịch</a></p><h1>${esc(p.t)}</h1><div class="field">${p.s.map(s => esc(s.vi)).join(' ')}</div><p>${HINT}</p>`;
    p.s.forEach((s, i) => main.append(sentBox(s, i + 1, { on: fin(p.id) })));
    main.append(el(`<details><summary>Xem cả đoạn mẫu</summary><p lang="en">${esc(p.s.map(s => s.en).join(' '))}</p></details>`)); return; }
  if (q) { main.innerHTML = `<p style="margin-top:1.5rem"><a href="#dich">Tất cả bài dịch</a></p><h1>${esc(q.t)}</h1><p>${esc(q.vi)}</p><h2>Các bước</h2>${steps(q)}<h2>Viết thành đoạn văn</h2><p>Dùng First, Then, Next, After that, Finally để nối bước, và câu bị động vì không cần nói ai làm. ${HINT}</p>`;
    const b = el(`<div><textarea style="min-height:12rem" lang="en" spellcheck="false" aria-label="Đoạn văn tiếng Anh"></textarea><div class="row"><button class="pri">Kiểm tra</button></div><div aria-live="polite"></div></div>`); $('button', b).onclick = () => { b.lastElementChild.innerHTML = procFeedback(q, $('textarea', b).value); fin(q.id)(); }; main.append(b); return; }
  if (sub === 'cau') { main.innerHTML = `<p style="margin-top:1.5rem"><a href="#dich">Tất cả bài dịch</a></p><h1>Dịch câu lẻ</h1><p>Giống câu 31–34 của đề mẫu. ${HINT}</p>`; SENTS.forEach((s, i) => main.append(sentBox(s, i + 1))); return; }
  main.innerHTML = `<h1>Dịch Việt sang Anh</h1><h2>Đoạn văn</h2><p>Part 4 của mẫu A, 4 điểm. Dịch từng câu, rồi ghép lại.</p><ul class="pick s5">${PARAS.map((p, i) => `<li><a href="#dich-${p.id}"><b>${esc(p.t)}</b><span>${p.s.length} câu${i ? p.paper ? ', theo bài báo' : '' : ', bài trong đề mẫu'}${S.done[p.id] ? ', đã làm' : ''}</span></a></li>`).join('')}</ul>
  <h2>Câu lẻ</h2><ul class="pick s5"><li><a href="#dich-cau"><b>${SENTS.length} câu dịch</b><span>8 câu đầu lấy từ đề mẫu</span></a></li></ul>
  <h2>Tả quy trình</h2><ul class="pick s5">${PROCESS.map((p, i) => `<li><a href="#dich-${p.id}"><b>${esc(p.t)}</b><span>${p.steps.length} bước${i < 2 ? ', có trong đề mẫu' : p.paper ? ', theo bài báo' : ''}${S.done[p.id] ? ', đã làm' : ''}</span></a></li>`).join('')}</ul>`;
}

/* ---------- Đề thi ---------- */
let tick = null;
const getExam = r => r.id === 'ngau-nhien' ? { id: r.id, name: 'Đề trắc nghiệm ngẫu nhiên', min: r.idx.length, parts: [{ t: `${r.idx.length} câu trắc nghiệm`, pts: 10, type: 'mcq', d: r.idx.map(i => BANK[i]) }] } : EXAMS.find(e => e.id === r.id);
function exams(sub) {
  if (sub === 'dang-lam' && S.run) return run();
  if (sub === 'cau-sai') return wrongs();
  const e = EXAMS.find(e => e.id === sub);
  if (e) { const h = S.scores[e.id] || [];
    main.innerHTML = `<p style="margin-top:1.5rem"><a href="#de-thi">Tất cả đề</a></p><h1>${esc(e.name)}</h1><p>${esc(e.desc)}</p><div class="scroll"><table><tbody>${e.parts.map(p => `<tr><td>${esc(p.t)}</td><td>${num(p.pts)} điểm</td></tr>`).join('')}</tbody></table></div>
    <div class="field"><p><b>Luyện tập:</b> không giới hạn giờ, trả lời xong thấy giải thích ngay.</p><p><b>Thi thử:</b> ${e.min} phút, chỉ xem đáp án sau khi nộp. Thời gian này do trang đặt vì file mẫu không ghi.</p></div>
    ${S.run && !S.run.done ? '<p>Bạn đang có một bài thi thử dở. Bắt đầu bài mới sẽ thay bài đó. <a href="#de-thi-dang-lam">Làm tiếp bài dở</a></p>' : ''}
    <div class="row"><button class="pri" id="thi">Bắt đầu thi thử</button><button id="lt">Luyện tập</button></div>${h.length ? `<h2>Các lần đã làm</h2><ul>${h.slice(-8).reverse().map(x => `<li>${new Date(x.d).toLocaleDateString('vi-VN')}: ${num(x.p)}/10</li>`).join('')}</ul>` : ''}`;
    $('#thi').onclick = () => start({ id: e.id }); $('#lt').onclick = () => practice(e); return; }
  const card = e => `<li><a href="#de-thi-${e.id}"><b>${esc(e.name)}</b><span>${e.kind}, ${e.min} phút${S.scores[e.id]?.length ? `, cao nhất ${num(Math.max(...S.scores[e.id].map(x => x.p)))}` : ''}</span></a></li>`, w = Object.keys(S.wrong).length;
  main.innerHTML = `<h1>Đề thi</h1>${S.run && !S.run.done ? '<p class="field">Bạn có bài thi thử chưa nộp. <a href="#de-thi-dang-lam">Làm tiếp</a></p>' : ''}<h2>Theo file đề mẫu</h2><ul class="pick s6">${EXAMS.filter(e => e.real).map(card).join('')}</ul><h2>Đề soạn thêm cùng cấu trúc</h2><ul class="pick s6">${EXAMS.filter(e => !e.real && !e.paper).map(card).join('')}</ul><h2>Đề từ 11 bài báo</h2><ul class="pick s6">${EXAMS.filter(e => e.paper).map(card).join('')}</ul>
  <h2>Đề ngẫu nhiên</h2><p>Rút câu từ ngân hàng ${BANK.length} câu trắc nghiệm, mỗi câu 1 phút.</p><div class="row"><label>Số câu <select id="sc"><option>10</option><option selected>20</option><option>40</option></select></label><button id="rn">Tạo đề</button></div>
  <h2>Câu đã làm sai</h2><p>${w ? `Có ${w} câu cần ôn lại. Làm đúng thì câu tự rời danh sách.` : 'Chưa có câu sai nào. Câu trắc nghiệm bạn làm sai sẽ được gom về đây.'}</p>${w ? '<a class="btn" href="#de-thi-cau-sai">Ôn câu sai</a>' : ''}`;
  $('#rn').onclick = () => start({ id: 'ngau-nhien', idx: shuffle(BANK.map((_, i) => i), rnd()).slice(0, +$('#sc').value) });
}
function wrongs() { const L = Object.keys(S.wrong).map(k => BANKMAP.get(k)).filter(Boolean); main.innerHTML = '<p style="margin-top:1.5rem"><a href="#de-thi">Tất cả đề</a></p><h1>Ôn câu đã sai</h1>'; main.append(L.length ? quiz(L.slice(0, 30), `${Math.min(30, L.length)} câu cần ôn`) : el('<p>Không còn câu sai nào.</p>')); }
function start(r) { const e = getExam(r); S.run = { ...r, seed: rnd(), end: Date.now() + e.min * 60000, ans: {}, self: {} }; save(); if (location.hash === '#de-thi-dang-lam') route(); else location.hash = '#de-thi-dang-lam'; }
const fillOf = p => p.type === 'fill' ? [p.d.items.map(i => i[0]), p.d.items.map(i => i[1])] : [[p.d.text], p.d.ex];
const from = p => +(p.t.match(/^Câu (\d+)/) || [])[1] || 1;
const NOTE = { listen: 'Nghe và điền từ còn thiếu.', fill: 'Điền từ hoặc cụm từ thích hợp vào chỗ trống.', cloze: 'Điền dạng đúng của từ vào chỗ trống.', para: 'Dịch cả đoạn sang tiếng Anh.', sents: 'Dịch từng câu sang tiếng Anh.', proc: 'Viết đoạn văn tiếng Anh tả quy trình theo các bước.' };

function practice(e) {
  stop(); main.innerHTML = `<p style="margin-top:1.5rem"><a href="#de-thi" id="bk">Tất cả đề</a></p><h1>${esc(e.name)}</h1><p>Chế độ luyện tập: trả lời xong từng câu là thấy giải thích.</p>`;
  e.parts.forEach(p => { if (p.type === 'mcq') return main.append(quiz(p.d, `${p.t} (${num(p.pts)} điểm)`));
    const s = el(`<section><h2>${esc(p.t)} (${num(p.pts)} điểm)</h2><p>${NOTE[p.type]}</p></section>`); main.append(s);
    if (['listen', 'fill', 'cloze'].includes(p.type)) { if (p.type === 'listen') s.append(player(plain(p.d.text), true)); const [t, x] = fillOf(p), g = gaps(t, x, { from: from(p) }), b = el('<button class="pri">Kiểm tra phần này</button>'), r = el('<p aria-live="polite"></p>'); b.onclick = () => { const k = g.check(); b.remove(); r.className = 'field'; r.textContent = `Đúng ${k}/${g.total}, được ${num(p.pts * k / g.total)} điểm.`; }; s.append(g, b, r); }
    else if (p.type === 'proc') { s.append(el(`<div>${steps(p.d)}</div>`)); const b = el('<div><textarea style="min-height:12rem" lang="en" spellcheck="false" aria-label="Đoạn văn tiếng Anh"></textarea><div class="row"><button class="pri">Kiểm tra</button></div><div></div></div>'); $('button', b).onclick = () => b.lastElementChild.innerHTML = procFeedback(p.d, $('textarea', b).value); s.append(b); }
    else (p.type === 'para' ? p.d.s : p.d).forEach((x, i) => s.append(sentBox(x, from(p) + i))); });
  main.append(el(`<div class="row"><button class="pri" onclick="location.hash='#de-thi'">Về danh sách đề</button></div>`)); scrollTo(0, 0);
}
function run() {
  const R = S.run, e = getExam(R), done = R.done; clearInterval(tick);
  const A = (k, v) => { if (v === undefined) return R.ans[k]; R.ans[k] = v; save(); };
  main.innerHTML = `<h1>${esc(e.name)}</h1><div id="kq"></div>`; const body = el('<div></div>'), ta = (k, l, h) => { const t = el(`<textarea style="min-height:${h}rem" lang="en" spellcheck="false" aria-label="${l}"></textarea>`); t.value = A(k) || ''; t.readOnly = !!done; t.oninput = () => A(k, t.value); return t; };
  const pts = [], items = []; // items: hàm trả về true nếu câu đã được trả lời
  e.parts.forEach((p, pi) => { const s = el(`<section><h2>${esc(p.t)} (${num(p.pts)} điểm)</h2>${NOTE[p.type] ? `<p>${NOTE[p.type]}</p>` : ''}</section>`); body.append(s); let got = 0, auto = true;
    if (p.type === 'mcq') p.d.forEach((q, i) => { const k = pi + '-' + i; items.push(() => A(k) != null); s.append(mcq(q, { n: i + 1, seed: R.seed, exam: true, val: A(k), review: done, on: v => A(k, v) })); if (A(k) === q[2][0]) got += p.pts / p.d.length; });
    else if (['listen', 'fill', 'cloze'].includes(p.type)) { if (p.type === 'listen') s.append(player(plain(p.d.text), !!done)); const [t, x] = fillOf(p), n = x.length, g = gaps(t, x, { from: from(p), vals: x.map((_, i) => A(pi + '-' + i)), on: (i, v) => A(pi + '-' + i, v) }); x.forEach((_, i) => items.push(() => !!A(pi + '-' + i)?.trim())); s.append(g); if (done) { got = p.pts * g.check() / n; if (p.type === 'listen') s.append(el(`<details><summary>Bản dịch bài nghe</summary><p>${esc(p.d.vi)}</p></details>`)); } }
    else { auto = false; const one = (k, keys, w) => { items.push(() => !!A(k)?.trim()); if (done) got += w * gradeText(A(k), keys).r; };
      if (p.type === 'para') { s.append(el(`<div class="field">${p.d.s.map(x => esc(x.vi)).join(' ')}</div>`), ta(pi + '-0', 'Bản dịch', 14)); one(pi + '-0', p.d.s.flatMap(x => x.k), p.pts); if (done) p.d.s.forEach((x, i) => s.append(el(`<div class="q"><p>${i + 1}. ${esc(x.vi)}</p>${sentFeedback(x, A(pi + '-0') || '')}</div>`))); }
      if (p.type === 'sents') p.d.forEach((x, i) => { const k = pi + '-' + i, q = el(`<div class="q"><p>Câu ${from(p) + i}. ${esc(x.vi)}</p></div>`); q.append(ta(k, 'Bản dịch câu ' + (from(p) + i), 5)); one(k, x.k, p.pts / p.d.length); if (done) q.append(el(sentFeedback(x, A(k) || ''))); s.append(q); });
      if (p.type === 'proc') { s.append(el(`<div>${done ? steps(p.d) : `<p class="field">${esc(p.d.vi)}</p>`}</div>`), ta(pi + '-0', 'Đoạn văn', 14)); one(pi + '-0', p.d.k, p.pts); if (done) s.append(el(procFeedback(p.d, A(pi + '-0') || ''))); }
      if (done) { got = Math.round(got * 4) / 4; const v = R.self[pi] ?? got, f = el(`<div class="field"><label>Điểm phần này <input type="number" min="0" max="${p.pts}" step="0.25" value="${v}" style="width:6rem"></label> / ${num(p.pts)}<p class="small">Điểm gợi ý ${num(got)} tính theo số cụm từ quan trọng có trong bài. Trang không chấm được ngữ pháp, nên hãy so với bản mẫu rồi sửa lại điểm cho đúng.</p></div>`); $('input', f).onchange = x => { const n = Math.min(p.pts, Math.max(0, +x.target.value || 0)); x.target.value = n; R.self[pi] = n; pts[pi].got = n; total(); }; s.append(f); got = v; } }
    pts.push({ p, got, auto }); });
  const total = () => { const sum = Math.round(pts.reduce((a, x) => a + x.got, 0) * 100) / 100; const h = S.scores[R.id] ||= []; const o = h.find(x => x.d === done); if (o) o.p = sum; else h.push({ d: done, p: sum }); save();
    $('#kq').innerHTML = `<p class="score">${num(sum)}<span class="mute" style="font-size:.4em">/10</span></p><div class="scroll"><table><tbody>${pts.map(x => `<tr><td>${esc(x.p.t)}</td><td>${num(x.got)}/${num(x.p.pts)}${x.auto ? '' : ' (gợi ý, sửa được bên dưới)'}</td></tr>`).join('')}</tbody></table></div><p>Kéo xuống để xem giải thích từng câu.</p><div class="row"><button class="pri" id="ag">Làm lại đề này</button><a class="btn" href="#de-thi">Chọn đề khác</a></div>`; $('#ag').onclick = () => start(R.idx ? { id: R.id, idx: R.idx } : { id: R.id }); };
  if (done) { main.append(body); total(); return; }
  const submit = () => { clearInterval(tick); stop(); R.done = Date.now(); e.parts.forEach((p, pi) => p.type === 'mcq' && p.d.forEach((q, i) => A(pi + '-' + i) != null && mark(q, A(pi + '-' + i) === q[2][0]))); save(); route(); };
  const bar = el('<div class="exbar"><time></time><span class="mute cnt"></span><button class="pri" style="margin-left:auto">Nộp bài</button></div>'), ask = el('<div class="field" hidden><p></p><div class="row"><button class="pri">Nộp luôn</button><button class="bk">Làm tiếp</button></div></div>');
  main.append(bar, ask, body); const cnt = () => items.filter(f => f()).length, upd = () => $('.cnt', bar).textContent = `Đã làm ${cnt()}/${items.length}`;
  body.addEventListener('click', upd); body.addEventListener('input', upd); upd(); const again = el('<div class="row"><button class="pri">Nộp bài</button></div>'); main.append(again);
  const want = () => { const m = items.length - cnt(); if (!m) return submit(); $('p', ask).textContent = `Còn ${m} câu chưa làm. Bạn vẫn muốn nộp?`; ask.hidden = false; ask.scrollIntoView({ block: 'center' }); $('.pri', ask).focus({ preventScroll: true }); };
  $('.pri', bar).onclick = want; $('.pri', again).onclick = want; $('.pri', ask).onclick = submit; $('.bk', ask).onclick = () => ask.hidden = true;
  const t = () => { const s = Math.max(0, Math.round((R.end - Date.now()) / 1000)); $('time', bar).textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (!s) submit(); }; tick = setInterval(t, 1000); t();
}

/* ---------- Bài báo ---------- */
function papers() {
  main.innerHTML = `<h1>11 bài báo khoa học</h1><p>Mỗi bài có ý chính, từ khóa có phiên âm, bài đọc rút gọn kèm câu hỏi và đoạn dịch. Bài đọc được viết lại cho dễ học, hãy mở file gốc khi cần số liệu đầy đủ.</p>
  <p><a href="#ngu-phap-bai-bao">Mẫu câu trong bài báo khoa học</a> nên xem trước. Khi thuộc bài, làm <a href="#de-thi-de8">đề 8</a>, <a href="#de-thi-de9">đề 9</a> và <a href="#de-thi-de10">đề 10</a>.</p>` + PAPERS.map((p, i) => `<section class="q"><h2 style="margin-top:.6rem">${i + 1}. ${esc(p.name)}</h2><p class="mute small">${esc(p.src)}</p><p>${esc(p.sum)}</p><div class="row"><a class="btn" href="#tu-vung-${p.id}">Từ vựng</a><a class="btn" href="#doc-${p.id}">Bài đọc</a><a class="btn" href="#dich-d${p.id}">Đoạn dịch</a>${p.proc ? `<a class="btn" href="#dich-qt${p.id}">Quy trình</a>` : ''}</div></section>`).join('');
}

/* ---------- Điều hướng ---------- */
const R = { 'tu-vung': vocab, 'ngu-phap': grammar, 'bai-bao': papers, 'doc': reading, 'nghe': listening, 'dich': translate, 'de-thi': exams };
function route() {
  const h = decodeURIComponent(location.hash.slice(1)); if (h === 'noi-dung') return main.focus();
  clearInterval(tick); stop(); $('#pop').hidden = true;
  const k = Object.keys(R).find(k => h === k || h.startsWith(k + '-')); $$('#nav a').forEach(a => a.getAttribute('href') === '#' + k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  k ? R[k](h.slice(k.length + 1)) : home(); scrollTo(0, 0);
}
addEventListener('hashchange', route); route();
