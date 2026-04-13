'use strict';

// ─── State ────────────────────────────────────────────────────────────────────
const state = {
  bullets:      [],   // all bullets from API
  taxonomy:     {},   // tag taxonomy from API
  filters:      {     // active filter selections
    roles: new Set(), functions: new Set(), skills: new Set(),
    mindset: new Set(), aiLevel: new Set(), productType: new Set(),
    evidence: new Set(), context: new Set(),
    scopeMin: 0, scopeMax: 3,
  },
  filterLogic:  'AND',        // AND | OR between dimensions
  searchQuery:  '',
  selectedIds:  new Set(),    // bullet IDs added to preview
  editingId:    null,         // bullet being edited in modal
  deletingId:   null,
  suggestedFilters: [],       // from JD analysis
};

const SCOPE_ORDER = ['individual', 'team', 'org', 'company'];

// ─── DOM helpers ──────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);
function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
}
function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ─── PM Keyword Taxonomy (for JD analysis) ────────────────────────────────────
const PM_KEYWORD_MAP = [
  // ── Skills ──────────────────────────────────────────────────────────────────
  { terms: ['roadmap','roadmaps','roadmapping','product roadmap'],
    tag: { type:'skills', value:'roadmapping' } },
  { terms: ['sql','query','queries','data warehouse'],
    tag: { type:'skills', value:'sql' } },
  { terms: ['data-driven','data driven','analytics','metric','metrics','kpi','kpis','okr','okrs','looker','amplitude','mixpanel','tableau','pendo'],
    tag: { type:'skills', value:'data-analysis' } },
  { terms: ['a/b test','ab test','a/b testing','experimentation','experiment','statsig','launchdarkly','optimizely'],
    tag: { type:'skills', value:'a-b-testing' } },
  { terms: ['cross-functional','cross functional','cross-team','cross team'],
    tag: { type:'skills', value:'cross-functional' } },
  { terms: ['stakeholder','alignment','buy-in','executive','c-suite','c suite','leadership alignment','without authority'],
    tag: { type:'skills', value:'alignment' } },
  { terms: ['communication','communicate','presentation','storytelling','written communication'],
    tag: { type:'skills', value:'communication' } },
  { terms: ['gtm','go-to-market','go to market','product launch','market launch','launch strategy'],
    tag: { type:'skills', value:'go-to-market' } },
  { terms: ['user research','user interview','usability','ux research','discovery','customer research','customer interview','voice of customer'],
    tag: { type:'skills', value:'user-research' } },
  { terms: ['prioritization','prioritize','triage','backlog','tradeoff','trade-off'],
    tag: { type:'skills', value:'prioritization' } },

  // ── Functions ────────────────────────────────────────────────────────────────
  { terms: ['growth','retention','activation','acquisition','churn','monetization','revenue','conversion','mrr','arr','plg','product-led','funnel','onboarding'],
    tag: { type:'functions', value:'growth' } },
  { terms: ['strategy','strategic','vision','planning','long-term'],
    tag: { type:'functions', value:'strategy' } },
  { terms: ['execution','delivery','agile','scrum','sprint','milestone','shipping','launch','shipped'],
    tag: { type:'functions', value:'execution' } },
  { terms: ['stakeholder management','compliance','regulatory','regulation','audit','governance','alignment','buy-in'],
    tag: { type:'functions', value:'stakeholder' } },
  { terms: ['analytics','analysis','dashboard','reporting','insights','data science','cohort','funnel analysis'],
    tag: { type:'functions', value:'analytics' } },
  { terms: ['discovery','user research','customer insight','problem space','validation','prototype'],
    tag: { type:'functions', value:'discovery' } },

  // ── Roles ────────────────────────────────────────────────────────────────────
  { terms: ['program manager','program management'],
    tag: { type:'roles', value:'program-pm' } },
  { terms: ['project manager','project management','pmo'],
    tag: { type:'roles', value:'project-pm' } },
  { terms: ['growth product','growth pm','growth manager','growth product manager'],
    tag: { type:'roles', value:'growth-pm' } },

  // ── Mindset ──────────────────────────────────────────────────────────────────
  { terms: ['customer obsession','user empathy','customer-centric','user-centric','customer first','voice of customer','voc','customer feedback'],
    tag: { type:'mindset', value:'customer-obsession' } },
  { terms: ['end-to-end','end to end','full lifecycle','0 to 1','0-to-1','zero to one','from ideation','from concept'],
    tag: { type:'mindset', value:'end-to-end-ownership' } },
  { terms: ['without authority','influence','influencing','buy-in','alignment','consensus','drive alignment'],
    tag: { type:'mindset', value:'influencing-without-authority' } },
  { terms: ['ambiguity','fast-moving','fast moving','unstructured','uncertainty','adapt','pivot','flexible'],
    tag: { type:'mindset', value:'ambiguity-tolerance' } },
  { terms: ['data-driven','data driven','metrics-driven','evidence-based','quantitative','analytical'],
    tag: { type:'mindset', value:'data-driven' } },
  { terms: ['builder','build','hands-on','prototype','ship','shipped','vibe coding','side project','self-starter'],
    tag: { type:'mindset', value:'builder-mindset' } },

  // ── AI Fluency ───────────────────────────────────────────────────────────────
  { terms: ['llm','large language model','generative ai','genai','foundation model','fine-tuning','embeddings','rag','retrieval'],
    tag: { type:'aiLevel', value:'ai-aware' } },
  { terms: ['cursor','claude code','ai tools','ai-assisted','copilot','ai workflow','vibe coding'],
    tag: { type:'aiLevel', value:'ai-user' } },
  { terms: ['prompt design','prompt engineering','ai prototype','ai application','agentic','agent platform','built with ai'],
    tag: { type:'aiLevel', value:'ai-builder' } },
  { terms: ['agent','agentic','multi-agent','human-in-the-loop','hitl','mcp','model context protocol','a2a','escalation'],
    tag: { type:'aiLevel', value:'agentic-product' } },
  { terms: ['evaluation framework','eval','mmlu','llm-as-judge','hallucination','groundedness','model evaluation','benchmark'],
    tag: { type:'aiLevel', value:'llm-eval' } },

  // ── Product Type ─────────────────────────────────────────────────────────────
  { terms: ['ai product','ai-native','ai-powered','genai product','llm product','machine learning product'],
    tag: { type:'productType', value:'ai-native-product' } },
  { terms: ['b2b','saas','enterprise software','enterprise product','software as a service'],
    tag: { type:'productType', value:'b2b-saas' } },
  { terms: ['consumer','b2c','mobile app','consumer app','end user','direct to consumer'],
    tag: { type:'productType', value:'consumer-app' } },
  { terms: ['platform','infrastructure','api platform','sdk','developer platform','internal platform'],
    tag: { type:'productType', value:'platform-product' } },
  { terms: ['api','rest api','graphql','webhook','developer tool','developer experience','devex'],
    tag: { type:'productType', value:'api-product' } },
  { terms: ['data product','data platform','data pipeline','etl','data infrastructure'],
    tag: { type:'productType', value:'data-product' } },
  { terms: ['e-commerce','ecommerce','marketplace','storefront','checkout','payments','commerce'],
    tag: { type:'productType', value:'e-commerce' } },

  // ── Context ──────────────────────────────────────────────────────────────────
  { terms: ['enterprise','b2b','fintech','financial','regulated','banking','compliance','healthcare'],
    tag: { type:'context', value:'enterprise' } },
  { terms: ['startup','early stage','0 to 1','0-to-1','seed','series a','small team'],
    tag: { type:'context', value:'startup' } },
  { terms: ['consumer','b2c','marketplace'],
    tag: { type:'context', value:'b2c' } },
  { terms: ['growth stage','scale','scaling','series b','series c','hypergrowth'],
    tag: { type:'context', value:'growth-stage' } },
];

const STOP_WORDS = new Set([
  'a','an','the','and','or','but','in','on','at','to','for','of','with','by',
  'from','as','is','was','are','were','be','been','being','have','has','had',
  'do','does','did','will','would','shall','should','may','might','must','can',
  'could','not','no','nor','so','yet','both','either','neither','each','few',
  'more','most','other','some','such','than','too','very','just','into',
  'through','during','before','after','above','below','between','up','down',
  'out','off','over','under','again','further','then','once','here','there',
  'when','where','why','how','all','any','our','your','their','this','that',
  'these','those','we','they','you','it','he','she','who','which','what',
  'its','his','her','my','also','about','across','within','without',
  'including','while','work','team','new','strong','key','role','experience',
  'ability','using','ensure','drive','build','manage','lead','support','help',
  'make','create','develop','provide','use','get','set','take','give','look',
  'think','know','need','want','become','include','continue','high','own',
  'multiple','well','s','re','ve','ll','d','t','us','am','i','me',
]);

// ─── JD Keyword Extraction ────────────────────────────────────────────────────
function analyzeJD(text) {
  const lower = text.toLowerCase();

  // 1. Multi-word PM keyword matching first
  const pmMatches = new Map(); // value → { tag, count }
  for (const entry of PM_KEYWORD_MAP) {
    for (const term of entry.terms) {
      const regex = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`, 'g');
      const matches = lower.match(regex);
      if (matches) {
        const key = entry.tag.value;
        const existing = pmMatches.get(key);
        if (existing) existing.count += matches.length;
        else pmMatches.set(key, { tag: entry.tag, count: matches.length, term });
      }
    }
  }

  // 2. Word frequency (single tokens, stop-words removed)
  const tokens = lower
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2 && !STOP_WORDS.has(w));

  const freq = new Map();
  for (const t of tokens) {
    freq.set(t, (freq.get(t) || 0) + 1);
  }

  // Sort by frequency, take top 30
  const topWords = [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 30);

  // 3. Build suggested filters (deduplicated by type+value)
  const seen = new Set();
  const suggestions = [];
  for (const [, { tag, count }] of [...pmMatches.entries()].sort((a,b) => b[1].count - a[1].count)) {
    const key = `${tag.type}:${tag.value}`;
    if (!seen.has(key)) { seen.add(key); suggestions.push(tag); }
  }

  return { topWords, suggestions, pmMatches };
}

// ─── Render JD Results ────────────────────────────────────────────────────────
function renderJDResults(topWords, suggestions, pmMatches) {
  const results = $('jd-results');
  const chips   = $('keyword-chips');
  const sugTags = $('suggestion-tags');
  const meta    = $('jd-results-meta');

  chips.innerHTML = '';
  sugTags.innerHTML = '';

  const pmValues = new Set([...pmMatches.keys()]);

  meta.textContent = `${topWords.length} unique terms · ${pmMatches.size} PM keywords detected`;

  // Render chips: PM keywords first (highlighted), then others
  const pmWords = topWords.filter(([w]) => {
    for (const entry of PM_KEYWORD_MAP) {
      if (entry.terms.includes(w)) return true;
    }
    return false;
  });
  const otherWords = topWords.filter(([w]) => {
    for (const entry of PM_KEYWORD_MAP) {
      if (entry.terms.includes(w)) return false;
    }
    return true;
  });

  for (const [word, count] of [...pmWords, ...otherWords]) {
    const isPM = pmWords.some(([w]) => w === word);
    const chip = el('span', `keyword-chip ${isPM ? 'pm-keyword' : 'regular'}`);
    chip.textContent = word;
    const countEl = el('span', 'keyword-count', `×${count}`);
    chip.appendChild(countEl);
    chips.appendChild(chip);
  }

  // Render suggestions
  state.suggestedFilters = suggestions;
  for (const tag of suggestions) {
    const pill = el('span', 'suggestion-tag', esc(tag.value));
    sugTags.appendChild(pill);
  }

  results.classList.remove('hidden');
}

// ─── API helpers ──────────────────────────────────────────────────────────────
async function apiFetch(url, opts = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
  return json;
}

// ─── Boot ─────────────────────────────────────────────────────────────────────
async function init() {
  const [bullets, taxonomy] = await Promise.all([
    apiFetch('/api/bullets'),
    apiFetch('/api/taxonomy'),
  ]);
  state.bullets  = bullets;
  state.taxonomy = taxonomy;
  renderFilters();
  renderLibrary();
  renderPreview();
  updateBulletCount();
}

// ─── Filter Panel ─────────────────────────────────────────────────────────────
function renderFilters() {
  const body = $('filter-body');
  body.innerHTML = '';

  const dimensions = [
    { key: 'roles',       label: 'Role'          },
    { key: 'functions',   label: 'Function'      },
    { key: 'skills',      label: 'Skills'        },
    { key: 'mindset',     label: 'Mindset'       },
    { key: 'aiLevel',     label: 'AI Fluency'    },
    { key: 'productType', label: 'Product Type'  },
    { key: 'evidence',    label: 'Evidence'      },
    { key: 'context',     label: 'Context'       },
  ];

  for (const dim of dimensions) {
    const options = state.taxonomy[dim.key] || [];
    const group   = el('div', 'filter-group');

    // Count bullets per option
    const countMap = {};
    for (const opt of options) {
      countMap[opt.value] = state.bullets.filter(b => {
        const val = b.tags[dim.key];
        return Array.isArray(val) ? val.includes(opt.value) : val === opt.value;
      }).length;
    }

    const activeCount = state.filters[dim.key].size;
    const header = el('div', 'filter-group-header');
    header.innerHTML = `
      <span class="filter-group-label">${esc(dim.label)}</span>
      ${activeCount > 0 ? `<span class="filter-group-count">${activeCount}</span>` : ''}
      <span class="filter-group-toggle open">▼</span>`;
    header.addEventListener('click', () => {
      const optionsEl = group.querySelector('.filter-options');
      const tog = header.querySelector('.filter-group-toggle');
      const open = optionsEl.style.display !== 'none';
      optionsEl.style.display = open ? 'none' : '';
      tog.classList.toggle('open', !open);
    });
    group.appendChild(header);

    const optionsEl = el('div', 'filter-options');
    for (const opt of options) {
      const isChecked = state.filters[dim.key].has(opt.value);
      const label = el('label', 'filter-option');
      label.innerHTML = `
        <input type="checkbox" ${isChecked ? 'checked' : ''} />
        <span class="filter-checkbox">${isChecked ? '✓' : ''}</span>
        <span class="filter-option-label">${esc(opt.label)}</span>
        <span class="filter-option-bullet-count">${countMap[opt.value] || 0}</span>`;
      label.querySelector('input').addEventListener('change', e => {
        if (e.target.checked) state.filters[dim.key].add(opt.value);
        else state.filters[dim.key].delete(opt.value);
        renderFilters();
        renderLibrary();
      });
      optionsEl.appendChild(label);
    }
    group.appendChild(optionsEl);
    body.appendChild(group);
  }

  // Scope range
  const scopeGroup = el('div', 'filter-group');
  const scopeHeader = el('div', 'filter-group-header');
  scopeHeader.innerHTML = `<span class="filter-group-label">Scope</span><span class="filter-group-toggle open">▼</span>`;
  scopeHeader.addEventListener('click', () => {
    const body = scopeGroup.querySelector('.filter-options');
    const tog  = scopeHeader.querySelector('.filter-group-toggle');
    const open = body.style.display !== 'none';
    body.style.display = open ? 'none' : '';
    tog.classList.toggle('open', !open);
  });
  scopeGroup.appendChild(scopeHeader);

  const scopeOpts = el('div', 'filter-options');
  scopeOpts.innerHTML = `
    <div class="scope-labels">
      <span>Individual</span><span>Team</span><span>Org</span><span>Company</span>
    </div>
    <input type="range" class="scope-slider" id="scope-min" min="0" max="3" value="${state.filters.scopeMin}" />
    <input type="range" class="scope-slider" id="scope-max" min="0" max="3" value="${state.filters.scopeMax}" />`;
  scopeGroup.appendChild(scopeOpts);

  scopeOpts.querySelector('#scope-min').addEventListener('input', e => {
    state.filters.scopeMin = Math.min(+e.target.value, state.filters.scopeMax);
    renderLibrary();
  });
  scopeOpts.querySelector('#scope-max').addEventListener('input', e => {
    state.filters.scopeMax = Math.max(+e.target.value, state.filters.scopeMin);
    renderLibrary();
  });

  body.appendChild(scopeGroup);
}

function getActiveFilterCount() {
  return ['roles','functions','skills','evidence','context'].reduce(
    (acc, k) => acc + state.filters[k].size, 0
  );
}

// ─── Filtering Logic ──────────────────────────────────────────────────────────
function matchesDimension(bullet, dimKey) {
  const active = state.filters[dimKey];
  if (active.size === 0) return true;
  const val = bullet.tags[dimKey];
  const vals = Array.isArray(val) ? val : [val];
  return vals.some(v => active.has(v)); // within a dim: always OR
}

function matchesScope(bullet) {
  const idx = SCOPE_ORDER.indexOf(bullet.tags.scope);
  if (idx === -1) return true;
  return idx >= state.filters.scopeMin && idx <= state.filters.scopeMax;
}

function matchesSearch(bullet) {
  if (!state.searchQuery) return true;
  const q = state.searchQuery.toLowerCase();
  return (
    bullet.text.toLowerCase().includes(q) ||
    bullet.company.toLowerCase().includes(q) ||
    bullet.title?.toLowerCase().includes(q)
  );
}

function filterBullets() {
  const dims = ['roles','functions','skills','mindset','aiLevel','productType','evidence','context'];
  return state.bullets.filter(b => {
    if (!matchesSearch(b)) return false;
    if (!matchesScope(b))  return false;

    const dimResults = dims.map(d => matchesDimension(b, d));

    if (state.filterLogic === 'AND') {
      return dimResults.every(Boolean);
    } else {
      // OR: pass if all dims have no active filter, or at least one matches
      const anyActive = dims.some(d => state.filters[d].size > 0);
      return !anyActive || dimResults.some(Boolean);
    }
  });
}

// ─── Bullet Library ───────────────────────────────────────────────────────────
function renderLibrary() {
  const list   = $('bullet-list');
  const countEl = $('library-count');
  const filtered = filterBullets();

  countEl.textContent = `${filtered.length} / ${state.bullets.length}`;
  list.innerHTML = '';

  if (filtered.length === 0) {
    const empty = el('div', 'bullet-list-empty');
    empty.textContent = getActiveFilterCount() > 0 || state.searchQuery
      ? 'No bullets match the current filters.'
      : 'No bullets yet. Click "+ Add Bullet" to get started.';
    list.appendChild(empty);
    return;
  }

  for (const bullet of filtered) {
    list.appendChild(makeBulletCard(bullet));
  }
}

function makeBulletCard(bullet) {
  const isSelected = state.selectedIds.has(bullet.id);
  const card = el('div', `bullet-card${isSelected ? ' selected' : ''}`);
  card.dataset.id = bullet.id;

  // Tags to display (compact: roles + functions + 2 skills + evidence)
  const tagPills = [
    ...(bullet.tags.roles    || []).map(v => `<span class="tag-pill role">${esc(v.replace('-pm',''))}</span>`),
    ...(bullet.tags.functions|| []).map(v => `<span class="tag-pill function">${esc(v)}</span>`),
    ...(bullet.tags.skills   || []).slice(0,2).map(v => `<span class="tag-pill skill">${esc(v)}</span>`),
    bullet.tags.evidence ? `<span class="tag-pill evidence">${esc(bullet.tags.evidence)}</span>` : '',
  ].join('');

  card.innerHTML = `
    <div class="bullet-card-check"></div>
    <div class="bullet-card-body">
      <div class="bullet-card-meta">
        <span class="bullet-card-company">${esc(bullet.company)} · ${esc(bullet.dates || '')}</span>
      </div>
      <div class="bullet-card-text">${esc(bullet.text)}</div>
      <div class="bullet-card-tags">${tagPills}</div>
    </div>
    <div class="bullet-card-actions">
      <button class="card-action-btn edit-btn">Edit</button>
      <button class="card-action-btn delete delete-btn">Del</button>
    </div>`;

  card.addEventListener('click', e => {
    if (e.target.classList.contains('edit-btn'))   { openEditModal(bullet.id); return; }
    if (e.target.classList.contains('delete-btn')) { openDeleteModal(bullet.id); return; }
    toggleSelected(bullet.id);
  });

  return card;
}

function toggleSelected(id) {
  if (state.selectedIds.has(id)) state.selectedIds.delete(id);
  else state.selectedIds.add(id);

  // Update card appearance without full re-render
  const card = $('bullet-list').querySelector(`[data-id="${id}"]`);
  if (card) card.classList.toggle('selected', state.selectedIds.has(id));

  renderPreview();
}

// ─── Preview Panel ────────────────────────────────────────────────────────────
function renderPreview() {
  const empty    = $('preview-empty');
  const content  = $('preview-content');
  const footer   = $('preview-footer');
  const countEl  = $('selected-count');

  const selected = state.bullets.filter(b => state.selectedIds.has(b.id));

  if (selected.length === 0) {
    empty.classList.remove('hidden');
    content.classList.add('hidden');
    footer.style.display = 'none';
    countEl.textContent = '';
    return;
  }

  countEl.textContent = `${selected.length} selected`;
  empty.classList.add('hidden');
  content.classList.remove('hidden');
  footer.style.display = 'flex';

  // Group by company + title + dates
  const groups = new Map();
  for (const b of selected) {
    const key = `${b.company}|||${b.title}|||${b.dates || ''}`;
    if (!groups.has(key)) groups.set(key, { company: b.company, title: b.title, dates: b.dates, bullets: [] });
    groups.get(key).bullets.push(b);
  }

  content.innerHTML = '';
  for (const [, group] of groups) {
    const groupEl = el('div', 'preview-group');

    const headerEl = el('div', 'preview-company-header');
    headerEl.innerHTML = `
      <span>${esc(group.company)} — <em style="font-weight:400;font-style:normal;color:var(--text-secondary)">${esc(group.title || '')}</em></span>
      <span class="preview-company-dates">${esc(group.dates || '')}</span>`;
    groupEl.appendChild(headerEl);

    for (const b of group.bullets) {
      const row = el('div', 'preview-bullet-row');
      row.innerHTML = `
        <span style="color:var(--text-muted);flex-shrink:0;margin-top:1px">•</span>
        <span class="preview-bullet-text">${esc(b.text)}</span>
        <button class="preview-remove-btn" data-id="${esc(b.id)}" title="Remove">✕</button>`;
      row.querySelector('.preview-remove-btn').addEventListener('click', () => {
        toggleSelected(b.id);
      });
      groupEl.appendChild(row);
    }

    content.appendChild(groupEl);
  }
}

function buildMarkdown() {
  const selected = state.bullets.filter(b => state.selectedIds.has(b.id));
  const groups = new Map();
  for (const b of selected) {
    const key = `${b.company}|||${b.title}|||${b.dates || ''}`;
    if (!groups.has(key)) groups.set(key, { company: b.company, title: b.title, dates: b.dates, bullets: [] });
    groups.get(key).bullets.push(b);
  }
  return [...groups.values()].map(g =>
    `**${g.company}** — ${g.title} (${g.dates || ''})\n` +
    g.bullets.map(b => `• ${b.text}`).join('\n')
  ).join('\n\n');
}

// ─── JD Bar ───────────────────────────────────────────────────────────────────
$('jd-bar-toggle').addEventListener('click', () => {
  const body = $('jd-bar-body');
  const icon = $('jd-toggle-icon');
  const open = body.classList.toggle('open');
  icon.classList.toggle('open', open);
});

$('jd-analyze-btn').addEventListener('click', () => {
  const text = $('jd-textarea').value.trim();
  if (!text) return;
  const { topWords, suggestions, pmMatches } = analyzeJD(text);
  renderJDResults(topWords, suggestions, pmMatches);
  $('jd-bar-hint').textContent = `${pmMatches.size} PM keywords detected`;
});

$('jd-clear-btn').addEventListener('click', () => {
  $('jd-textarea').value = '';
  $('jd-results').classList.add('hidden');
  $('jd-bar-hint').textContent = 'Paste a JD to extract keywords and get filter suggestions';
  state.suggestedFilters = [];
});

$('apply-suggestions-btn').addEventListener('click', () => {
  for (const tag of state.suggestedFilters) {
    if (state.filters[tag.type]) {
      state.filters[tag.type].add(tag.value);
    }
  }
  renderFilters();
  renderLibrary();
});

// ─── Filter Logic Toggle ──────────────────────────────────────────────────────
$('logic-and').addEventListener('click', () => {
  state.filterLogic = 'AND';
  $('logic-and').classList.add('active');
  $('logic-or').classList.remove('active');
  renderLibrary();
});

$('logic-or').addEventListener('click', () => {
  state.filterLogic = 'OR';
  $('logic-or').classList.add('active');
  $('logic-and').classList.remove('active');
  renderLibrary();
});

$('reset-filters-btn').addEventListener('click', () => {
  for (const k of ['roles','functions','skills','mindset','aiLevel','productType','evidence','context']) {
    state.filters[k].clear();
  }
  state.filters.scopeMin = 0;
  state.filters.scopeMax = 3;
  state.searchQuery = '';
  $('search-input').value = '';
  renderFilters();
  renderLibrary();
});

// ─── Search ───────────────────────────────────────────────────────────────────
$('search-input').addEventListener('input', e => {
  state.searchQuery = e.target.value.trim();
  renderLibrary();
});

// ─── Clear Selection ──────────────────────────────────────────────────────────
$('clear-selection-btn').addEventListener('click', () => {
  state.selectedIds.clear();
  renderLibrary();
  renderPreview();
});

// ─── Copy to Clipboard ────────────────────────────────────────────────────────
$('copy-btn').addEventListener('click', async () => {
  const text = buildMarkdown();
  try {
    await navigator.clipboard.writeText(text);
    const confirm = $('copy-confirm');
    confirm.classList.remove('hidden');
    setTimeout(() => confirm.classList.add('hidden'), 2000);
  } catch {
    alert('Copy failed — please select the preview text manually.');
  }
});

// ─── Add Bullet ───────────────────────────────────────────────────────────────
$('add-bullet-btn').addEventListener('click', () => openEditModal(null));

function updateBulletCount() {
  $('bullet-count').textContent = `${state.bullets.length} bullets`;
}

// ─── Add / Edit Modal ─────────────────────────────────────────────────────────
function openEditModal(id) {
  state.editingId = id;
  $('modal-title').textContent = id ? 'Edit Bullet' : 'Add Bullet';
  $('modal-error').classList.add('hidden');

  const bullet = id ? state.bullets.find(b => b.id === id) : null;

  $('f-company').value = bullet?.company || '';
  $('f-title').value   = bullet?.title   || '';
  $('f-dates').value   = bullet?.dates   || '';
  $('f-text').value    = bullet?.text    || '';

  buildModalTagFields(bullet);
  $('bullet-modal').classList.remove('hidden');
  $('f-text').focus();
}

function buildModalTagFields(bullet) {
  const tx = state.taxonomy;
  const tags = bullet?.tags || {};

  function makeCheckboxes(containerId, options, selectedValues) {
    const sel = Array.isArray(selectedValues) ? selectedValues : [selectedValues].filter(Boolean);
    const container = $(containerId);
    container.innerHTML = '';
    for (const opt of options) {
      const label = document.createElement('label');
      const checked = sel.includes(opt.value);
      label.innerHTML = `<input type="checkbox" value="${esc(opt.value)}" ${checked ? 'checked' : ''}/><span>${esc(opt.label)}</span>`;
      container.appendChild(label);
    }
  }

  function makeRadios(containerId, options, selectedValue) {
    const container = $(containerId);
    container.innerHTML = '';
    for (const opt of options) {
      const label = document.createElement('label');
      const checked = selectedValue === opt.value;
      label.innerHTML = `<input type="radio" name="${containerId}" value="${esc(opt.value)}" ${checked ? 'checked' : ''}/><span>${esc(opt.label)}</span>`;
      container.appendChild(label);
    }
  }

  makeCheckboxes('f-roles',     tx.roles     || [], tags.roles     || []);
  makeCheckboxes('f-functions', tx.functions || [], tags.functions || []);
  makeCheckboxes('f-skills',    tx.skills    || [], tags.skills    || []);
  makeRadios(    'f-evidence',  tx.evidence  || [], tags.evidence  || 'qualitative');
  makeRadios(    'f-scope',     tx.scope     || [], tags.scope     || 'org');
  makeCheckboxes('f-context',   tx.context   || [], tags.context   || []);
}

function readModalForm() {
  const getChecked = id => [...$(id).querySelectorAll('input:checked')].map(i => i.value);
  const getRadio   = id => ($(id).querySelector('input:checked') || {}).value || '';

  return {
    company:  $('f-company').value.trim(),
    title:    $('f-title').value.trim(),
    dates:    $('f-dates').value.trim(),
    text:     $('f-text').value.trim(),
    tags: {
      roles:     getChecked('f-roles'),
      functions: getChecked('f-functions'),
      skills:    getChecked('f-skills'),
      evidence:  getRadio('f-evidence'),
      scope:     getRadio('f-scope'),
      context:   getChecked('f-context'),
    }
  };
}

$('modal-save').addEventListener('click', async () => {
  const data = readModalForm();
  if (!data.text) { showModalError('Bullet text is required.'); return; }
  if (!data.company) { showModalError('Company is required.'); return; }

  try {
    if (state.editingId) {
      const updated = await apiFetch(`/api/bullets/${state.editingId}`, {
        method: 'PUT', body: JSON.stringify(data),
      });
      const idx = state.bullets.findIndex(b => b.id === state.editingId);
      state.bullets[idx] = updated;
    } else {
      const created = await apiFetch('/api/bullets', {
        method: 'POST', body: JSON.stringify(data),
      });
      state.bullets.push(created);
    }
    closeModal();
    renderFilters();
    renderLibrary();
    renderPreview();
    updateBulletCount();
  } catch (err) {
    showModalError(err.message);
  }
});

function showModalError(msg) {
  const el = $('modal-error');
  el.textContent = msg;
  el.classList.remove('hidden');
}

function closeModal() {
  $('bullet-modal').classList.add('hidden');
  state.editingId = null;
}

$('modal-close').addEventListener('click',  closeModal);
$('modal-cancel').addEventListener('click', closeModal);
$('bullet-modal').addEventListener('click', e => {
  if (e.target === $('bullet-modal')) closeModal();
});

// ─── Delete Modal ─────────────────────────────────────────────────────────────
function openDeleteModal(id) {
  state.deletingId = id;
  const bullet = state.bullets.find(b => b.id === id);
  $('delete-preview').textContent = bullet?.text?.slice(0, 120) + (bullet?.text?.length > 120 ? '…' : '');
  $('delete-modal').classList.remove('hidden');
}

$('delete-cancel').addEventListener('click', () => {
  $('delete-modal').classList.add('hidden');
  state.deletingId = null;
});

$('delete-confirm').addEventListener('click', async () => {
  try {
    await apiFetch(`/api/bullets/${state.deletingId}`, { method: 'DELETE' });
    state.bullets = state.bullets.filter(b => b.id !== state.deletingId);
    state.selectedIds.delete(state.deletingId);
    $('delete-modal').classList.add('hidden');
    state.deletingId = null;
    renderFilters();
    renderLibrary();
    renderPreview();
    updateBulletCount();
  } catch (err) {
    alert('Delete failed: ' + err.message);
  }
});

$('delete-modal').addEventListener('click', e => {
  if (e.target === $('delete-modal')) {
    $('delete-modal').classList.add('hidden');
    state.deletingId = null;
  }
});

// ─── Keyboard shortcuts ───────────────────────────────────────────────────────
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!$('bullet-modal').classList.contains('hidden')) closeModal();
    if (!$('delete-modal').classList.contains('hidden')) {
      $('delete-modal').classList.add('hidden');
      state.deletingId = null;
    }
  }
});

// ─── Start ────────────────────────────────────────────────────────────────────
init().catch(err => {
  document.body.innerHTML = `<div style="padding:40px;color:#ef4444;font-family:monospace">
    Failed to load: ${err.message}<br><br>
    Make sure the server is running: <code>npm start</code>
  </div>`;
});
