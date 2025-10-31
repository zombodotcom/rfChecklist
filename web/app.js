const q = (s, el=document) => el.querySelector(s);
const qa = (s, el=document) => Array.from(el.querySelectorAll(s));

const STORAGE_KEY = 'pohx-rf-checklist-v1';

function loadProgress(){
  try{ return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }catch{ return {}; }
}
function saveProgress(state){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

function renderActs(data){
  const container = q('#checklist');
  container.innerHTML = '';

  // Populate act filter
  const actFilter = q('#actFilter');
  const acts = data.map(a => a.act);
  actFilter.innerHTML = '<option value="">All Acts</option>' + acts.map(a=>`<option value="${a}">Act ${a}</option>`).join('');

  for(const section of data){
    const details = document.createElement('details');
    details.className = 'section';
    details.open = Number(section.act) <= 2; // open early acts by default
    const pendingCount = section.items.filter(t => !progress[t.id]).length;
    details.innerHTML = `
      <summary>
        <div>
          <h3>Act ${section.act}: ${section.title}<span class="badge">${section.items.length - pendingCount}/${section.items.length}</span></h3>
          <div class="meta">${section.meta || ''}</div>
        </div>
      </summary>
      <div class="tasklist"></div>
    `;
    const tasklist = q('.tasklist', details);

    let currentGroup = '';
    for(const t of section.items){
      if(t.group && t.group !== currentGroup){
        currentGroup = t.group;
        const g = document.createElement('div');
        g.className = 'group';
        g.textContent = currentGroup;
        tasklist.appendChild(g);
      }
      const row = document.createElement('label');
      row.className = 'task';
      row.dataset.id = t.id;
      row.dataset.act = section.act;
      row.dataset.text = `${t.title} ${t.note || ''} ${(t.tags||[]).join(' ')}`.toLowerCase();
      row.innerHTML = `
        <input type="checkbox" ${progress[t.id] ? 'checked' : ''}>
        <div>
          <div class="title">${t.title}</div>
          ${t.note ? `<div class="note">${t.note}</div>` : ''}
          ${t.tags?.length ? `<div class="chips">${t.tags.map(tag=>`<span class="chip">${tag}</span>`).join('')}</div>` : ''}
        </div>
      `;
      tasklist.appendChild(row);
    }
    container.appendChild(details);
  }
}

function bindInteractions(){
  q('#checklist').addEventListener('change',(e)=>{
    if(e.target.matches('input[type="checkbox"]')){
      const id = e.target.closest('.task').dataset.id;
      progress[id] = e.target.checked;
      saveProgress(progress);
      // update counters
      qa('.section').forEach(sec=>{
        const items = qa('.task', sec);
        const total = items.length;
        const done = items.filter(x=>q('input',x).checked).length;
        q('h3', sec).querySelector('.badge').textContent = `${done}/${total}`;
      });
      applyFilters();
    }
  });

  q('#search').addEventListener('input', applyFilters);
  q('#actFilter').addEventListener('change', applyFilters);
  q('#viewFilter').addEventListener('change', applyFilters);

  q('#expandAll').addEventListener('click', ()=>{
    const anyClosed = qa('.section').some(d=>!d.open);
    qa('.section').forEach(d=>d.open = anyClosed);
  });

  // Export progress
  q('#exportProgress').addEventListener('click', ()=>{
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'rf-checklist-progress.json';
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  });

  // Import progress
  q('#importProgress').addEventListener('click', ()=> q('#importFile').click());
  q('#importFile').addEventListener('change', async (e)=>{
    const file = e.target.files?.[0];
    if(!file) return;
    try{
      const text = await file.text();
      const json = JSON.parse(text);
      if(typeof json !== 'object' || Array.isArray(json)) throw new Error('Invalid progress file');
      progress = {};
      for(const [k,v] of Object.entries(json)){
        if(typeof v === 'boolean') progress[k] = v;
      }
      saveProgress(progress);
      // re-render checkboxes and counters
      qa('.task').forEach(task=>{
        const id = task.dataset.id;
        q('input', task).checked = !!progress[id];
      });
      qa('.section').forEach(sec=>{
        const items = qa('.task', sec);
        const total = items.length;
        const done = items.filter(x=>q('input',x).checked).length;
        q('h3', sec).querySelector('.badge').textContent = `${done}/${total}`;
      });
      applyFilters();
      alert('Progress imported.');
    }catch(err){
      alert('Failed to import: ' + (err?.message || 'Unknown error'));
    }finally{
      e.target.value = '';
    }
  });

  // Click a tag chip to filter
  q('#checklist').addEventListener('click',(e)=>{
    const chip = e.target.closest('.chip');
    if(chip){
      q('#search').value = chip.textContent.trim().toLowerCase();
      applyFilters();
    }
  });

  q('#reset').addEventListener('click', ()=>{
    if(!confirm('Reset all progress?')) return;
    progress = {};
    saveProgress(progress);
    qa('.task input').forEach(cb=>cb.checked=false);
    qa('.section').forEach(sec=>{
      const items = qa('.task', sec);
      q('h3', sec).querySelector('.badge').textContent = `0/${items.length}`;
    });
    applyFilters();
  });
}

function applyFilters(){
  const term = q('#search').value.trim().toLowerCase();
  const act = q('#actFilter').value;
  const view = q('#viewFilter').value; // '', 'pending', 'done'

  qa('.section').forEach(sec=>{
    const actVal = q('h3', sec).textContent.match(/Act\s(\d+)/)?.[1] || '';
    // hide whole act if actFilter set and not matching
    sec.style.display = (!act || act === actVal) ? '' : 'none';

    // per-task filtering
    qa('.task', sec).forEach(task=>{
      const text = task.dataset.text;
      const checked = q('input', task).checked;
      let ok = true;
      if(term && !text.includes(term)) ok = false;
      if(view === 'pending' && checked) ok = false;
      if(view === 'done' && !checked) ok = false;
      task.style.display = ok ? '' : 'none';
    });
  });
}

async function loadData(){
  // Prefer embedded JSON (works on file://). If absent, try manifest, then fallback to single file.
  const el = q('#checklist-data');
  if(el && el.textContent.trim().length){
    try{ return JSON.parse(el.textContent); }catch{/* fallthrough */}
  }
  // Try modular data via manifest
  try{
    const m = await fetch('./web/data/manifest.json');
    if(m.ok){
      const { files } = await m.json();
      const parts = await Promise.all(files.map(async f=>{
        const r = await fetch(`./web/data/${f}`);
        if(!r.ok) throw new Error(`Failed to load ${f}`);
        return r.json();
      }));
      // flatten arrays of sections
      return parts.flat();
    }
  }catch{/* ignore and fallback */}
  // Fallback to legacy combined file
  const res = await fetch('./web/checklist.json');
  if(!res.ok) throw new Error('Failed to load checklist.json');
  return res.json();
}

let progress = loadProgress();

(async function init(){
  const data = await loadData();
  renderActs(data);
  bindInteractions();
  applyFilters();
  // Ensure print view shows everything expanded
  const expandForPrint = ()=>{ qa('.section').forEach(d=> d.open = true); };
  if('onbeforeprint' in window){
    window.addEventListener('beforeprint', expandForPrint);
  }
})();


