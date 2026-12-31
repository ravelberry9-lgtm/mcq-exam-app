// Unit 3 opens over the current page so the lesson and its audio stay mounted.
(() => {
  'use strict';
  const root = '/static/books/g1-unit3/';
  const volumes = {
    book: ['G1P_Unit3_Main_Final_1.pdf', 196, 'Textbook'],
    paper: ['practice/U3_1025_Questions.pdf', 148, 'Questions'],
    key: ['practice/U3_1025_Answers_and_Explanations.pdf', 64, 'Answer key']
  };
  let volume, pdf, pageCount;
  const pages = [];
  const reader = document.createElement('dialog');
  reader.id = 'unit3Reader';
  reader.lang = 'en';
  reader.setAttribute('aria-label', 'Unit 3 PDF reader');
  reader.innerHTML = `
    <style>
      html.unit3Open,html.unit3Open body{overflow:hidden}
      #unit3Reader{margin:0;padding:0;inset:0;width:100%;height:100%;height:100dvh;max-width:none;max-height:none;box-sizing:border-box;border:0;border-radius:0;background:#e2e9e9;color:#112e40;font:15px/1.4 system-ui,sans-serif;overflow:hidden}
      #unit3Reader[open]{display:flex;flex-direction:column}
      #unit3Reader *{box-sizing:border-box}
      #unit3Reader .bookBar{display:flex;align-items:center;justify-content:space-between;gap:6px;flex:none;background:#0c283d;color:white;padding:calc(6px + env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) 6px max(8px,env(safe-area-inset-left))}
      #unit3Reader .bookBar strong{font-size:14px;text-align:center}
      #unit3Reader button,#unit3Reader a{font:600 14px system-ui,sans-serif;min-height:42px;min-width:40px;background:none;color:inherit;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0 8px;border:0;border-radius:9px;white-space:nowrap;text-decoration:none}
      #unit3Reader button:hover,#unit3Reader a:hover{background:#0f766e25}
      #unit3Reader [data-back]{background:#b8f2e4;color:#0c3541;padding:0 14px;font-size:16px;gap:7px}
      #unit3Reader [data-back]:hover{background:#e6fff9}
      #unit3Reader a{color:#b8f2e4;text-decoration:underline;text-underline-offset:3px}
      #unit3Reader button:disabled{opacity:.38;cursor:default}
      #unit3Reader :focus-visible{outline:3px solid #f29937;outline-offset:-2px}
      #unit3Reader .pageBar{background:#fff;display:flex;align-items:center;justify-content:center;gap:6px;flex:none;padding:2px;box-shadow:0 1px 0 #15354826;z-index:1}
      #unit3Reader .pageBar button{font-size:21px;color:#006c68}
      #unit3Reader .pageBar label{display:inline-flex;align-items:center;gap:6px;font:500 14px system-ui,sans-serif;white-space:nowrap}
      #unit3Reader input{margin:0;padding:3px;width:52px;height:34px;font:600 16px system-ui,sans-serif;text-align:center;border:1px solid #9cb5b7;border-radius:6px;color:#0c3541;background:white}
      #unit3Reader [data-status]{padding:10px;text-align:center;color:#23485b}
      #unit3Reader [data-status]:empty{display:none}
      #unit3Reader .paperScroll{overflow:auto;overscroll-behavior:contain;flex:1;min-height:0;overflow-anchor:none;scroll-behavior:auto;touch-action:pan-x pan-y pinch-zoom}
      #unit3Reader .sheets{margin:0 auto;padding-bottom:env(safe-area-inset-bottom)}
      #unit3Reader .sheet{width:100%;aspect-ratio:595/842;background:white;position:relative;margin-bottom:8px;box-shadow:0 1px 4px #1232}
      #unit3Reader .sheet:empty:before{content:attr(aria-label);position:absolute;left:50%;top:45%;transform:translateX(-50%);color:#526875}
      #unit3Reader canvas{display:block;width:100%;height:100%;max-width:none}
      @media(max-width:420px){#unit3Reader .bookBar strong{font-size:12px}#unit3Reader .pageBar{gap:2px}#unit3Reader a{font-size:13px}}
    </style>
    <div class="bookBar">
      <button type="button" data-back autofocus><span aria-hidden="true">←</span> Back</button>
      <strong>Unit 3 · Textbook</strong>
      <a data-save download>Save PDF</a>
    </div>
    <div class="pageBar">
      <button type="button" data-prev aria-label="Previous page">‹</button>
      <label><input type="text" aria-label="Page number" inputmode="numeric" maxlength="3" enterkeyhint="go" value="1"> / <span data-count></span></label>
      <button type="button" data-next aria-label="Next page">›</button>
      <button type="button" data-out aria-label="Zoom out">−</button>
      <button type="button" data-in aria-label="Zoom in">+</button>
    </div>
    <div data-status role="status"></div>
    <div class="paperScroll" tabindex="0" aria-label="Textbook pages"><div class="sheets"></div></div>`;
  document.body.appendChild(reader);
  const get = s => reader.querySelector(s);
  const viewport = get('.paperScroll'), sheets = get('.sheets'), field = get('input');
  const status = get('[data-status]');
  function choose(name) {
    volume = name;
    const [file, count, title] = volumes[name];
    pdf = root + file;
    pageCount = count;
    get('[data-save]').href = pdf;
    get('[data-save]').download = file.split('/').pop();
    get('[data-count]').textContent = count;
    get('.bookBar strong').textContent = 'Unit 3 · ' + title;
    reader.setAttribute('aria-label', 'Unit 3 ' + title);
    sheets.replaceChildren();
    pages.length = 0;
    for (let i=0;i<count;i++) {
    const el = document.createElement('div');
    el.className = 'sheet';
    el.setAttribute('role','img');
    el.setAttribute('aria-label','Page '+(i+1));
    sheets.appendChild(el);
    pages.push(el);
    }
  }
  let task, book, session = 0, zoom = 1, current = 1, origin, width, frame;
  const work = new Map();
  function free(i) {
    const render = work.get(i);
    if (!render) return;
    work.delete(i);
    render.job?.cancel();
    const canvas = pages[i].firstChild;
    if (canvas) { canvas.remove(); canvas.width = canvas.height = 0; }
  }
  function clearPages() {
    for (const i of work.keys()) free(i);
  }
  async function paint(i) {
    if (work.has(i)) return;
    const token = {};
    work.set(i, token);
    try {
      const page = await book.getPage(i+1);
      if (work.get(i)!==token) return;
      const scale = Math.min(1900, Math.ceil(width * Math.min(3, devicePixelRatio || 1))) / page.getViewport({scale:1}).width;
      const view = page.getViewport({scale});
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(view.width);
      canvas.height = Math.ceil(view.height);
      token.job = page.render({canvasContext:canvas.getContext('2d'),viewport:view});
      await token.job.promise;
      if (work.get(i)===token) {
        pages[i].appendChild(canvas);
        token.job = null;
        page.cleanup();
      }
    } catch (error) {
      if (work.get(i)===token && error.name!=='RenderingCancelledException')
        status.textContent='Page '+(i+1)+' could not load. Use Save PDF to read the original.';
    }
  }
  function refresh() {
    if (!reader.open) return;
    const step = pages[0].getBoundingClientRect().height + 8;
    const top = viewport.scrollTop;
    const first = Math.max(0, Math.floor(top / step));
    const last = Math.min(pageCount-1, Math.floor((top+viewport.clientHeight)/step));
    current = Math.min(pageCount, 1+Math.floor((top+Math.min(step*.48,viewport.clientHeight*.45))/step));
    if (document.activeElement!==field) field.value = current;
    get('[data-prev]').disabled = current<=1;
    get('[data-next]').disabled = current>=pageCount;
    get('[data-out]').disabled = zoom<=1;
    get('[data-in]').disabled = zoom>=3;
    if (!book) return;
    for (const i of work.keys()) if (i<first-1 || i>last+1) free(i);
    for (let i=first;i<=last;i++) paint(i);
    if (last<pageCount-1) paint(last+1);
    if (first>0) paint(first-1);
  }
  function go(n) {
    const page = Math.max(1,Math.min(pageCount,Number(n)||current));
    viewport.scrollTop = pages[page-1].offsetTop-pages[0].offsetTop;
    viewport.scrollLeft = 0;
    refresh();
    field.value = current;
  }
  function layout(n) {
    width = Math.floor(Math.min(viewport.clientWidth,900)*zoom);
    sheets.style.width = width+'px';
    clearPages();
    go(n);
  }
  async function show(name,n) {
    if (name!==volume) {hide(); choose(name);}
    if (reader.open) { go(n); return; }
    const id = ++session;
    document.documentElement.classList.add('unit3Open');
    reader.showModal();
    status.textContent='Opening PDF…';
    zoom=1;
    layout(n);
    try {
      const lib = await import('/static/vendor/pdfjs-6.5.438/pdf.min.mjs');
      if (id!==session) return;
      lib.GlobalWorkerOptions.workerSrc='/static/vendor/pdfjs-6.5.438/pdf.worker.min.mjs';
      task = lib.getDocument({url:pdf,isEvalSupported:false,useWasm:false});
      const loaded = await task.promise;
      if (id!==session) return;
      book=loaded;
      status.textContent='';
      refresh();
    } catch {
      if (id===session) status.textContent='The viewer could not load. Use Save PDF or go back and reopen the book.';
    }
  }
  function hide() {
    if (!reader.open) return;
    ++session;
    clearPages();
    task?.destroy().catch(()=>{});
    task=book=null;
    reader.close();
    document.documentElement.classList.remove('unit3Open');
    origin?.focus({preventScroll:true});
  }
  const matchPage = hash => /^#unit3-(book|paper|key)-(\d{1,3})$/.exec(hash);
  function route() {
    const m = matchPage(location.hash);
    if (m) show(m[1],+m[2]); else hide();
  }
  function back() {
    if (history.state?.unit3Reader) history.back();
    else {
      history.replaceState(history.state,'',location.pathname+location.search);
      hide();
    }
  }
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#unit3-"]');
    if (!link || !matchPage(link.hash)) return;
    event.preventDefault();
    origin=link;
    history.pushState({unit3Reader:true},'',link.hash);
    route();
  });
  get('[data-back]').onclick=back;
  reader.oncancel=e=>{ e.preventDefault(); back(); };
  get('[data-next]').onclick=()=>go(current+1);
  get('[data-prev]').onclick=()=>go(current-1);
  get('[data-in]').onclick=()=>{ zoom=Math.min(3,zoom+.5);layout(current); };
  get('[data-out]').onclick=()=>{ zoom=Math.max(1,zoom-.5);layout(current); };
  field.onfocus=()=>field.select();
  field.onchange=()=>go(/^\d+$/.test(field.value)?Number(field.value):current);
  field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();field.blur();}};
  viewport.onscroll=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(refresh);};
  window.addEventListener('resize',()=>{
    if(reader.open && width!==Math.floor(Math.min(viewport.clientWidth,900)*zoom)) layout(current);
  });
  window.addEventListener('popstate',route);
  window.addEventListener('hashchange',route);
  route();
})();
