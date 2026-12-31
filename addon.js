(() => {
  'use strict';
  const KEY = 'vetCases.v1';
  const FIELDS = ['sp','w','bcs','c','st','ph','pr','neu','fk','fm','fp','fph','fc'];
  const el = id => document.getElementById(id);
  const make = (tag, props = {}, ...kids) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...kids);
    return node;
  };

  // تشديد الحد الأعلى لفوسفور قطط الكلى (جم/1000 kcal)
  // المرجع: FelineVMA - مراحل 1-2 حتى 1.5، ومرحلة 3-4 حتى 1.2
  [1.5, 1.5, 1.2, 1.2].forEach((max, i) => { CKD.cat[i + 1][3] = max; });

  const read = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; }
    catch (e) { return []; }
  };
  const write = list => {
    try { localStorage.setItem(KEY, JSON.stringify(list)); return true; }
    catch (e) { return false; }
  };

  document.head.append(make('style', { textContent: `
    main{padding-top:64px}
    #menuBtn{position:fixed;top:calc(10px + env(safe-area-inset-top,0px));right:12px;width:46px;height:46px;margin:0;font-size:1.5rem;line-height:1;padding:0;z-index:800}
    #drawer{position:fixed;top:0;bottom:0;right:0;width:min(330px,88vw);background:var(--card);padding:16px;overflow-y:auto;z-index:1000;transform:translateX(100%);visibility:hidden;transition:.25s;box-shadow:-4px 0 16px #0004}
    #drawer.open{transform:none;visibility:visible}
    #shade{position:fixed;inset:0;background:#0007;z-index:900}
    .case{border:1px solid var(--line);border-radius:8px;padding:8px;margin-bottom:8px}
    .case small{display:block;color:var(--mute);margin-bottom:6px}
    .case .g button{margin:0}
    #review textarea{width:100%;font:inherit}
    #drawer textarea{width:100%;height:80px;margin-bottom:8px;direction:ltr}
    #printHead{display:none}
    @media print{
      :root,:root:not([data-theme=light]){--bg:#fff;--card:#fff;--ink:#000;--mute:#333;--line:#999;--pri:#000;--bad:#900}
      #menuBtn,#drawer,#shade,#tools,#ex,main>.g,main>h2,main>h2+p,main>p{display:none!important}
      main{padding:0;max-width:none}
      #printHead{display:block}
      .row,table,li{break-inside:avoid}
    }
  ` }));

  const main = document.querySelector('main');

  // لكل 100 جم مطبوخ: [kcal, بروتين جم, كربوهيدرات جم, فوسفور mg]. قيم تقريبية (USDA)
  const THIGH = [195, 25, 0, 149], WHITE = [52, 10.9, 0.7, 15];
  const RICE = [130, 2.7, 28, 43], VEG = [15, 1.1, 2.7, 37], OIL = [884, 0, 0, 0];
  const LABELS = ['بروتين %', 'نشويات %', 'خضار %', 'دهون %'];
  const inputs = LABELS.map((t, i) => make('input', { id: 'h' + i, type: 'number', min: 0, max: 100 }));
  const result = make('div');
  const vet = make('input', { id: 'vet' });
  const vetNote = make('textarea', { id: 'vetNote', rows: 4 });
  const vetOk = make('input', { id: 'vetOk', type: 'checkbox' });
  const panel = make('div', { className: 'tag', id: 'review' },
    make('h3', { textContent: 'مراجعة الطبيب للأكل البيتي' }),
    make('div', { className: 'g' }, ...inputs.map((x, i) => make('label', {}, LABELS[i], x))),
    result,
    make('label', {}, 'اسم الطبيب', vet),
    make('label', {}, 'ملاحظات الطبيب', vetNote),
    make('label', {}, vetOk, ' راجعت واعتمدت هذه الخطة'));
  FIELDS.push('h0', 'h1', 'h2', 'h3', 'vet', 'vetNote', 'vetOk');
  let lastKey = '';

  function review(p) {
    panel.hidden = !p || p.c === 'healthy';
    if (panel.hidden) { lastKey = ''; return; }
    const key = (p.cat && p.c === 'ckd_diabetes' && (p.st >= 3 || p.pr)) ? 'ckd' : p.c;
    if (p.sp + key !== lastKey) {
      lastKey = p.sp + key;
      HOME[p.sp][key].forEach((v, i) => { inputs[i].value = v; });
    }
    const ratio = inputs.map(x => Number(x.value) || 0);
    const total = ratio.reduce((a, b) => a + b, 0);
    const protein = p.ckd ? THIGH.map((v, i) => (v + WHITE[i]) / 2) : THIGH;
    const mix = [0, 1, 2, 3].map(i =>
      [protein, RICE, VEG, OIL].reduce((sum, food, j) => sum + food[i] * ratio[j] / 100, 0));
    result.replaceChildren();
    if (total !== 100 || !mix[0]) {
      result.append(make('div', { className: 'warn-box', textContent: `مجموع النسب ${total}% ولازم يكون 100%.` }));
      return;
    }
    const per = v => v * 1000 / mix[0];
    const line = (name, value, range_) => {
      const [lo, hi] = range_;
      const state = lo != null && value < lo ? '⚠️ أقل' : hi != null && value > hi ? '⚠️ أعلى' : lo == null && hi == null ? '' : '✔';
      const target = lo == null && hi == null ? '' : ` (الهدف ${range(range_)})`;
      const node = make('div', { className: 'row' },
        make('span', { textContent: name + target }),
        make('b', { textContent: `${f(value)} ${state}` }));
      if (state.startsWith('⚠')) node.classList.add('urgent');
      return node;
    };
    result.append(
      line('بروتين جم/1000 kcal', per(mix[1]), p.protein),
      line('فوسفور جم/1000 kcal', per(mix[3] / 1000), p.phos),
      line('كربوهيدرات % طاقة', per(mix[2]) * 0.35, p.carb),
      make('div', { className: 'row' }, make('span', { textContent: 'وزن الأكل المطبوخ يومياً (جم)' }),
        make('b', { textContent: Math.round(p.kcal * 100 / mix[0]) })),
      make('div', { className: 'note-box', textContent: `الافتراض: البروتين ${p.ckd ? 'نصف ورك فراخ ونصف بياض بيض' : 'ورك فراخ'}، رز أبيض، كوسة، زيت. بدون مكملات، فالفوسفور والكالسيوم لازم يظبطهم الطبيب. القيم تقريبية.` }));
    const cells = el('guide').querySelectorAll('table')[0]?.querySelectorAll('td');
    cells?.forEach((td, i) => { td.textContent = ratio[i] + '%'; });
  }

  const printHead = make('div', { id: 'printHead' });
  const nameInput = make('input', { id: 'caseName', placeholder: 'مثلاً: مشمش - كلى' });
  const msg = make('p', { id: 'msg' });
  const saveBtn = make('button', { textContent: 'حفظ الحالة' });
  const printBtn = make('button', { textContent: 'طباعة / حفظ PDF' });
  const extra = make('div', { className: 'note-box' });
  const tools = make('div', { id: 'tools' },
    make('label', {}, 'اسم الحالة', nameInput), saveBtn, printBtn, msg);
  el('out').before(printHead);
  el('guide').after(panel, extra);
  main.append(tools);

  const menuBtn = make('button', { id: 'menuBtn', textContent: '☰', ariaLabel: 'الحالات المحفوظة' });
  const shade = make('div', { id: 'shade', hidden: true });
  const listBox = make('div');
  const backup = make('textarea', { placeholder: 'النسخة الاحتياطية' });
  const exportBtn = make('button', { textContent: 'اعمل نسخة احتياطية' });
  const importBtn = make('button', { textContent: 'استرجع من النسخة' });
  const newBtn = make('button', { textContent: 'حالة جديدة' });
  const closeBtn = make('button', { textContent: 'إغلاق' });
  const drawer = make('aside', { id: 'drawer' },
    closeBtn, newBtn, make('h2', { textContent: 'الحالات المحفوظة' }), listBox,
    make('h2', { textContent: 'نسخة احتياطية' }),
    make('p', { textContent: 'انسخ النص واحفظه بره التطبيق. لو مسحت التطبيق، الحالات بتتمسح.' }),
    exportBtn, backup, importBtn);
  document.body.append(menuBtn, shade, drawer);

  const toggle = open => {
    drawer.classList.toggle('open', open);
    shade.hidden = !open;
    if (open) renderList();
  };
  menuBtn.onclick = () => toggle(true);
  closeBtn.onclick = shade.onclick = () => toggle(false);

  const values = () => Object.fromEntries(FIELDS.map(id =>
    [id, el(id).type === 'checkbox' ? el(id).checked : el(id).value]));

  const fill = data => {
    FIELDS.forEach(id => {
      const field = el(id);
      if (field.type === 'checkbox') field.checked = !!data[id];
      else field.value = data[id] ?? '';
    });
    lastKey = '';
    update();
    refresh();
    ['h0', 'h1', 'h2', 'h3'].forEach(id => { if (data[id]) el(id).value = data[id]; });
    vet.value = data.vet ?? '';
    vetNote.value = data.vetNote ?? '';
    vetOk.checked = !!data.vetOk;
    update();
    refresh();
  };

  newBtn.onclick = () => {
    fill({ sp: 'cat', bcs: '5', c: 'healthy', st: '1', neu: true });
    nameInput.value = '';
    msg.textContent = '';
    toggle(false);
  };

  saveBtn.onclick = () => {
    const name = nameInput.value.trim();
    if (!name) { msg.textContent = 'اكتب اسم الحالة الأول.'; return; }
    if (!plan()) { msg.textContent = 'اكتب وزن صحيح الأول.'; return; }
    const list = read();
    list.unshift({ id: Date.now(), name, date: new Date().toISOString(), data: values() });
    msg.textContent = write(list) ? 'اتحفظت ✔' : 'الحفظ فشل.';
    refresh();
  };

  function renderList() {
    const list = read();
    listBox.replaceChildren();
    if (!list.length) listBox.append(make('p', { textContent: 'لسه مفيش حالات.' }));
    list.forEach(item => {
      const open = make('button', { textContent: 'فتح' });
      const del = make('button', { textContent: 'حذف' });
      open.onclick = () => { nameInput.value = item.name; fill(item.data); toggle(false); };
      // ضغطتين للحذف، لأن confirm() مش بتشتغل في WebView ده
      del.onclick = () => {
        if (del.dataset.sure) { write(read().filter(x => x.id !== item.id)); renderList(); }
        else { del.dataset.sure = '1'; del.textContent = 'اضغط تاني للتأكيد'; }
      };
      listBox.append(make('div', { className: 'case' },
        make('b', { textContent: item.name }),
        make('small', { textContent: new Date(item.date).toLocaleString('ar-EG') }),
        make('div', { className: 'g' }, open, del)));
    });
  }

  exportBtn.onclick = () => {
    backup.value = JSON.stringify(read());
    backup.select();
    document.execCommand('copy');
  };

  importBtn.onclick = () => {
    try {
      const incoming = JSON.parse(backup.value).filter(x => x && x.id && x.name && x.date && x.data);
      const list = read();
      const ids = new Set(list.map(x => x.id));
      list.push(...incoming.filter(x => !ids.has(x.id)));
      list.sort((a, b) => b.id - a.id);
      write(list);
      renderList();
    } catch (e) {
      backup.value = 'النص ده مش نسخة احتياطية سليمة';
    }
  };

  function refresh() {
    const p = plan();

    // تصحيحات على دليل الأكل
    const guide = el('guide');
    guide.querySelectorAll('li').forEach(li => {
      li.innerHTML = li.innerHTML.replace('القحن', 'القمح');
      if (p && p.dm && p.ckd) li.innerHTML = li.innerHTML.replace(' رز أبيض،', '');
    });

    // حكم واحد بس: لو السعرات معروفة نعتمد حساب كل 1000 kcal، والمادة الجافة للعرض فقط
    if (Number(el('fk').value) > 0) {
      el('food').querySelectorAll('.row').forEach(r => {
        if (r.firstElementChild.textContent.includes('مادة جافة')) {
          r.lastElementChild.textContent = r.lastElementChild.textContent.split(':')[0];
        }
      });
    }

    const notes = ['الحسابات للحيوان البالغ فقط. لا تُستخدم للجراء والقطط الصغيرة أو الحامل والمرضعة.'];
    if (p) {
      const water = Math.round((p.cat ? 80 : 132) * Number(el('w').value) ** 0.75);
      notes.push(`احتياج السوائل التقريبي: ${water} مل يومياً، من الشرب والأكل معاً (AAHA 2024). مع الجفاف أو مرض القلب أو الكلى، الطبيب يحدد الكمية.`);
      if (p.str && !p.cat) notes.push('ستروفايت الكلاب غالباً سببه عدوى بولية: اطلب مزرعة بول وعلاج العدوى.');
      if (p.ckd) notes.push('مع بيلة بروتينية: UPC أعلى من 0.4 للقطط أو 0.5 للكلاب (IRIS).');
    }
    review(p);
    extra.replaceChildren(...notes.map(t => make('div', { textContent: t })));
  }

  window.printPlan = () => {
    const show = (id, label) => {
      const field = el(id);
      if (field.closest('[hidden]') || field.value === '') return null;
      const value = field.tagName === 'SELECT' ? field.selectedOptions[0].text : field.value;
      return `${label}: ${value}`;
    };
    if (!plan()) { msg.textContent = 'اكتب وزن صحيح الأول.'; return; }
    printHead.replaceChildren(
      make('h2', { textContent: nameInput.value.trim() || 'خطة تغذية علاجية' }),
      make('p', { textContent: [
        `التاريخ: ${new Date().toLocaleDateString('ar-EG')}`,
        show('sp', 'النوع'), show('w', 'الوزن (كجم)'), show('bcs', 'BCS'), show('c', 'الحالة'),
        show('st', 'مرحلة IRIS'), show('ph', 'فوسفور الدم'),
        el('neu').checked ? 'معقّم' : 'غير معقّم',
        el('c').value.includes('ckd') && el('pr').checked ? 'بيلة بروتينية' : null
      ].filter(Boolean).join(' | ') }));
    if (window.AndroidPrint) window.AndroidPrint.print();
    else window.print();
  };
  printBtn.onclick = window.printPlan;

  document.addEventListener('input', e => {
    // أي تعديل في البيانات يلغي الاعتماد السابق
    if (!['vetOk', 'vet', 'vetNote', 'caseName'].includes(e.target.id)) vetOk.checked = false;
    refresh();
  });
  el('ex').addEventListener('click', refresh);
  update();
  refresh();
})();
