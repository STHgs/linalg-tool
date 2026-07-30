
// ═══════════════════════════════════════════════════════════
//  Greek letter map
// ═══════════════════════════════════════════════════════════
const GREEK = {
  alpha:'\\alpha', beta:'\\beta', gamma:'\\gamma', delta:'\\delta',
  epsilon:'\\epsilon', varepsilon:'\\varepsilon', zeta:'\\zeta',
  eta:'\\eta', theta:'\\theta', vartheta:'\\vartheta',
  iota:'\\iota', kappa:'\\kappa', lambda:'\\lambda',
  mu:'\\mu', nu:'\\nu', xi:'\\xi', omicron:'\\omicron',
  pi:'\\pi', varpi:'\\varpi', rho:'\\rho', varrho:'\\varrho',
  sigma:'\\sigma', varsigma:'\\varsigma', tau:'\\tau',
  upsilon:'\\upsilon', phi:'\\phi', varphi:'\\varphi',
  chi:'\\chi', psi:'\\psi', omega:'\\omega',
  Gamma:'\\Gamma', Delta:'\\Delta', Theta:'\\Theta',
  Lambda:'\\Lambda', Xi:'\\Xi', Pi:'\\Pi',
  Sigma:'\\Sigma', Phi:'\\Phi', Psi:'\\Psi', Omega:'\\Omega'
};

// Derived command lists shared with the reference sheet (single source of truth)
const GREEK_CMDS = Object.values(GREEK);
const GREEK_LOWER_CMDS = GREEK_CMDS.filter(c => c[1] === c[1].toLowerCase());
const GREEK_UPPER_CMDS = GREEK_CMDS.filter(c => c[1] !== c[1].toLowerCase());

// ═══════════════════════════════════════════════════════════
//  Symbols for the palette
// ═══════════════════════════════════════════════════════════
const SYMBOLS = [
  {html:'&alpha;', latex:'\\alpha'}, {html:'&beta;', latex:'\\beta'},
  {html:'&gamma;', latex:'\\gamma'}, {html:'&delta;', latex:'\\delta'},
  {html:'&epsilon;', latex:'\\epsilon'}, {html:'&lambda;', latex:'\\lambda'},
  {html:'&mu;', latex:'\\mu'}, {html:'&pi;', latex:'\\pi'},
  {html:'&sigma;', latex:'\\sigma'}, {html:'&tau;', latex:'\\tau'},
  {html:'&phi;', latex:'\\phi'}, {html:'&theta;', latex:'\\theta'},
  {html:'&omega;', latex:'\\omega'},
  {html:'&Delta;', latex:'\\Delta'}, {html:'&Lambda;', latex:'\\Lambda'},
  {html:'&Sigma;', latex:'\\Sigma'}, {html:'&Omega;', latex:'\\Omega'},
  {html:'&otimes;', latex:'\\otimes'}, {html:'&oplus;', latex:'\\oplus'},
  {html:'&times;', latex:'\\times'}, {html:'&middot;', latex:'\\cdot'},
  {html:'&cdots;', latex:'\\cdots'}, {html:'&vdots;', latex:'\\vdots'},
  {html:'&ddots;', latex:'\\ddots'},
  {html:'&#x211D;', latex:'\\mathbb{R}'}, {html:'&#x2102;', latex:'\\mathbb{C}'},
  {html:'&#x2115;', latex:'\\mathbb{N}'}, {html:'&#x211A;', latex:'\\mathbb{Q}'},
  {html:'&#x2124;', latex:'\\mathbb{Z}'},
  {html:'<b>x</b>&#x1D40;', latex:'\\mathbf{x}'},
  {html:'<b>A</b>&#x1D40;', latex:'\\mathbf{A}'},
  {html:'A<sup>T</sup>', latex:'A^{\\mathsf{T}}'},
  {html:'A<sup>-1</sup>', latex:'A^{-1}'},
  {html:'&infin;', latex:'\\infty'}, {html:'&part;', latex:'\\partial'},
  {html:'&nabla;', latex:'\\nabla'},
  {html:'&isin;', latex:'\\in'}, {html:'&sub;', latex:'\\subset'},
  {html:'&cup;', latex:'\\cup'}, {html:'&cap;', latex:'\\cap'},
];

// ═══════════════════════════════════════════════════════════
//  State
// ═══════════════════════════════════════════════════════════
let currentTab = 'matrix';
// Per-tab output cache. Keeps manual edits / inserted symbols when
// switching tabs; a tab marked stale regenerates on next visit.
const tabCache = { matrix: null, vector: null, det: null, eqsys: null };
const tabStale = { matrix: true, vector: true, det: true, eqsys: true };

function clampDim(v) {
  const n = Math.round(+v);
  if (!Number.isFinite(n)) return 1;
  return Math.min(10, Math.max(1, n));
}

// ═══════════════════════════════════════════════════════════
//  Init
// ═══════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  buildSymbolBar();
  buildMatrixGrid('m-grid', 3, 3);
  buildMatrixGrid('d-grid', 3, 3);
  setupEventListeners();
  restoreState();
  updateOutput();
});

// ═══════════════════════════════════════════════════════════
//  Symbol bar
// ═══════════════════════════════════════════════════════════
function buildSymbolBar() {
  const bar = document.getElementById('symbol-bar');
  SYMBOLS.forEach(s => {
    const btn = document.createElement('button');
    btn.className = 'symbol-btn';
    btn.innerHTML = s.html;
    btn.title = s.latex;
    btn.dataset.latex = s.latex;
    btn.addEventListener('click', () => insertSymbol(s.latex));
    bar.appendChild(btn);
  });
}

// ═══════════════════════════════════════════════════════════
//  Grid builder
// ═══════════════════════════════════════════════════════════
function buildMatrixGrid(containerId, rows, cols, values) {
  const container = document.getElementById(containerId);
  container.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
  container.innerHTML = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'matrix-cell';
      inp.dataset.row = r;
      inp.dataset.col = c;
      inp.dataset.grid = containerId;
      inp.setAttribute('aria-label', `第 ${r + 1} 行第 ${c + 1} 列`);
      if (values && values[r] && values[r][c] !== undefined) {
        inp.value = values[r][c];
      }
      inp.placeholder = `${String.fromCharCode(97 + r)}${c + 1}`;
      inp.addEventListener('input', updateOutput);
      inp.addEventListener('keydown', e => gridCellNav(e, container, r, c, rows, cols));
      container.appendChild(inp);
    }
  }
}

// Spreadsheet-style keyboard navigation inside a matrix grid.
// Left/Right only jump cells when the caret is at the text edge.
function gridCellNav(e, container, r, c, rows, cols) {
  const inp = e.target;
  let target = null;
  if (e.key === 'ArrowUp') target = [r - 1, c];
  else if (e.key === 'ArrowDown' || e.key === 'Enter') target = [r + 1, c];
  else if (e.key === 'ArrowLeft' && inp.selectionStart === 0) target = [r, c - 1];
  else if (e.key === 'ArrowRight' && inp.selectionStart === inp.value.length) target = [r, c + 1];
  if (!target) return;
  const [tr, tc] = target;
  if (tr < 0 || tr >= rows || tc < 0 || tc >= cols) return;
  e.preventDefault();
  const cells = container.querySelectorAll('.matrix-cell');
  cells[tr * cols + tc]?.focus();
}

function readGrid(containerId) {
  const container = document.getElementById(containerId);
  const inputs = container.querySelectorAll('.matrix-cell');
  const cols = parseInt(container.style.gridTemplateColumns.match(/(\d+)/)?.[1] || 1);
  const rows = Math.floor(inputs.length / cols);
  const data = [];
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    data[r] = [];
    for (let c = 0; c < cols; c++) {
      data[r][c] = inputs[idx]?.value || '';
      idx++;
    }
  }
  return data;
}

// ═══════════════════════════════════════════════════════════
//  Cell conversion
// ═══════════════════════════════════════════════════════════
function convertCell(val) {
  val = val.trim();
  if (!val) return '';
  // Fraction "num/den": supports negatives, decimals, single tokens (a/b, x_i/y),
  // and parenthesized groups like (a+b)/(c-d)
  const frac = val.match(/^(-?[\d.]+|-?[A-Za-z][\w{}]*|\([^()]+\))\/(-?[\d.]+|-?[A-Za-z][\w{}]*|\([^()]+\))$/);
  if (frac) return `\\frac{${frac[1]}}{${frac[2]}}`;
  // Greek letter (exact match)
  if (GREEK[val]) return GREEK[val];
  return val;
}

// ═══════════════════════════════════════════════════════════
//  Generators
// ═══════════════════════════════════════════════════════════
function generateMatrix() {
  const env = document.getElementById('m-env').value;
  const rows = +document.getElementById('m-rows').value;
  const cols = +document.getElementById('m-cols').value;
  const data = readGrid('m-grid');
  const lines = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      row.push(convertCell(data[r]?.[c] || ''));
    }
    lines.push(row.join(' & '));
  }
  const content = lines.join(' \\\\\n');
  return `\\begin{${env}}\n${content}\n\\end{${env}}`;
}

function generateVector() {
  const isCol = document.querySelector('[name="vec-type"]:checked').value === 'col';
  const raw = document.getElementById('vec-input').value;
  const items = raw.split(/[,;\s\n]+/).map(s => s.trim()).filter(Boolean);
  const conv = items.map(convertCell);
  if (conv.length === 0) return '';
  if (isCol) {
    const body = conv.map(v => v).join(' \\\\\n');
    return `\\begin{pmatrix}\n${body}\n\\end{pmatrix}`;
  } else {
    const body = conv.join(' & ');
    return `\\begin{pmatrix} ${body} \\end{pmatrix}`;
  }
}

function generateDet() {
  const style = document.getElementById('d-style').value;
  const n = +document.getElementById('d-n').value;
  const data = readGrid('d-grid');
  const lines = [];
  for (let r = 0; r < n; r++) {
    const row = [];
    for (let c = 0; c < n; c++) {
      row.push(convertCell(data[r]?.[c] || ''));
    }
    lines.push(row.join(' & '));
  }
  const content = lines.join(' \\\\\n');
  const vmatrix = `\\begin{vmatrix}\n${content}\n\\end{vmatrix}`;
  if (style === 'det') {
    return `\\det${vmatrix}`;
  }
  return vmatrix;
}

function generateEqsys() {
  const env = document.querySelector('[name="eq-env"]:checked').value;
  const raw = document.getElementById('eq-input').value;
  const lines = raw.split('\n').map(s => s.trim()).filter(Boolean);
  if (lines.length === 0) return '';
  if (env === 'cases') {
    const body = lines.map(eq => eq).join(' \\\\\n');
    return `\\begin{cases}\n${body}\n\\end{cases}`;
  } else {
    const body = lines.map(eq => {
      // Insert & before the first relation symbol for alignment
      return eq.replace(/(=|\\le(?:q)?|\\ge(?:q)?|\\neq|\\approx|\\equiv)/, '&$1');
    }).join(' \\\\\n');
    return `\\begin{aligned}\n${body}\n\\end{aligned}`;
  }
}

// ═══════════════════════════════════════════════════════════
//  Tab-specific generators
// ═══════════════════════════════════════════════════════════
function generateCurrent() {
  switch (currentTab) {
    case 'matrix': return generateMatrix();
    case 'vector': return generateVector();
    case 'det':    return generateDet();
    case 'eqsys':  return generateEqsys();
    default:       return '';
  }
}

// ═══════════════════════════════════════════════════════════
//  Presets
// ═══════════════════════════════════════════════════════════
function fillPreset(gridId, type, rows, cols) {
  const container = document.getElementById(gridId);
  const inputs = container.querySelectorAll('.matrix-cell');
  if (!inputs.length) return;
  const c = parseInt(container.style.gridTemplateColumns.match(/(\d+)/)?.[1]) || cols;
  const r = Math.floor(inputs.length / c);
  inputs.forEach((inp, idx) => {
    const row = Math.floor(idx / c);
    const col = idx % c;
    switch (type) {
      case 'zeros':
        inp.value = '0';
        break;
      case 'identity':
        inp.value = row === col ? '1' : '0';
        break;
      case 'symbols':
        inp.value = `a_{${row+1}${col+1}}`;
        break;
      case 'clear':
        inp.value = '';
        break;
    }
  });
  updateOutput();
}

// ═══════════════════════════════════════════════════════════
//  Insert symbol into output
// ═══════════════════════════════════════════════════════════
function insertSymbol(latex) {
  const ta = document.getElementById('output');
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const val = ta.value;
  ta.value = val.slice(0, start) + latex + val.slice(end);
  ta.selectionStart = ta.selectionEnd = start + latex.length;
  ta.focus();
  tabCache[currentTab] = ta.value;
  renderPreview(ta.value);
  saveState();
}

// ═══════════════════════════════════════════════════════════
//  Output & Preview
// ═══════════════════════════════════════════════════════════
function updateOutput() {
  let latex = generateCurrent();
  const wrap = document.getElementById('wrap-eqn').checked;
  if (wrap && latex) {
    latex = `\\begin{equation}\n${latex}\n\\end{equation}`;
  }
  document.getElementById('output').value = latex;
  tabCache[currentTab] = latex;
  tabStale[currentTab] = false;
  renderPreview(latex);
  saveState();
}

// Show the cached output for the current tab (preserves manual edits),
// or regenerate it if its inputs changed since the last visit.
function showCurrentTab() {
  const ta = document.getElementById('output');
  if (tabStale[currentTab] || tabCache[currentTab] === null) {
    updateOutput();
  } else {
    ta.value = tabCache[currentTab];
    renderPreview(ta.value);
  }
}

function renderPreview(latex) {
  const el = document.getElementById('preview');
  if (!latex.trim()) {
    el.innerHTML = '<span class="preview-placeholder">输入内容后将在此渲染</span>';
    el.classList.remove('has-content');
    return;
  }
  el.classList.add('has-content');
  if (typeof katex !== 'undefined') {
    try {
      katex.render(latex, el, { displayMode: true, throwOnError: false });
    } catch (e) {
      el.textContent = '';
      const span = document.createElement('span');
      span.className = 'preview-error';
      span.textContent = `渲染错误: ${e.message}`;
      el.appendChild(span);
    }
  } else {
    el.innerHTML = '<span class="preview-placeholder">KaTeX 未加载，请检查网络</span>';
  }
}

// ═══════════════════════════════════════════════════════════
//  Persistence (localStorage; silently skipped when unavailable)
// ═══════════════════════════════════════════════════════════
const STORAGE_KEY = 'linalg-tool-state';

function saveState() {
  try {
    const state = {
      currentTab,
      mRows: document.getElementById('m-rows').value,
      mCols: document.getElementById('m-cols').value,
      mEnv: document.getElementById('m-env').value,
      mGrid: readGrid('m-grid'),
      dN: document.getElementById('d-n').value,
      dStyle: document.getElementById('d-style').value,
      dGrid: readGrid('d-grid'),
      vecType: document.querySelector('[name="vec-type"]:checked')?.value,
      vecInput: document.getElementById('vec-input').value,
      eqEnv: document.querySelector('[name="eq-env"]:checked')?.value,
      eqInput: document.getElementById('eq-input').value,
      wrap: document.getElementById('wrap-eqn').checked,
      tabCache,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) { /* storage unavailable — tool still works without it */ }
}

function restoreState() {
  let state = null;
  try { state = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch (e) { return; }
  if (!state || typeof state !== 'object') return;
  const setVal = (id, v) => { if (v !== undefined && v !== null) document.getElementById(id).value = v; };
  const mRows = clampDim(state.mRows || 3);
  const mCols = clampDim(state.mCols || 3);
  const dN = clampDim(state.dN || 3);
  setVal('m-rows', mRows); setVal('m-cols', mCols);
  setVal('m-env', state.mEnv);
  buildMatrixGrid('m-grid', mRows, mCols, state.mGrid);
  setVal('d-n', dN); setVal('d-style', state.dStyle);
  buildMatrixGrid('d-grid', dN, dN, state.dGrid);
  setVal('vec-input', state.vecInput);
  setVal('eq-input', state.eqInput);
  if (state.vecType) {
    const r = document.querySelector(`[name="vec-type"][value="${state.vecType}"]`);
    if (r) r.checked = true;
  }
  if (state.eqEnv) {
    const r = document.querySelector(`[name="eq-env"][value="${state.eqEnv}"]`);
    if (r) r.checked = true;
  }
  if (state.wrap !== undefined) document.getElementById('wrap-eqn').checked = !!state.wrap;
  if (state.tabCache && typeof state.tabCache === 'object') {
    Object.keys(tabCache).forEach(t => {
      if (typeof state.tabCache[t] === 'string') {
        tabCache[t] = state.tabCache[t];
        tabStale[t] = false;
      }
    });
  }
  if (state.currentTab && state.currentTab !== 'matrix' && tabCache[state.currentTab] !== undefined) {
    document.querySelector(`.tab-btn[data-tab="${state.currentTab}"]`)?.click();
  }
}

// ═══════════════════════════════════════════════════════════
//  Clipboard
// ═══════════════════════════════════════════════════════════
function copyToClipboard(id) {
  const ta = document.getElementById(id);
  if (!ta.value.trim()) return;
  navigator.clipboard.writeText(ta.value).then(() => {
    const btn = id === 'output' ? document.getElementById('copy-btn') : document.getElementById('copy-preview-btn');
    const orig = btn.textContent;
    btn.textContent = '✓ 已复制';
    setTimeout(() => btn.textContent = orig, 1200);
  }).catch(() => {
    ta.select();
    document.execCommand('copy');
  });
}

// Copy as a Feishu Docs formula block: $$<latex>$$ (no spaces around the
// delimiters). Feishu renders these with KaTeX, the same engine used here.
// The \begin{equation} wrapper is stripped because $$ is already a display
// math delimiter -- double wrapping breaks Feishu's parser.
function copyFeishuFormula() {
  const wrapped = document.getElementById('wrap-eqn').checked;
  let latex = wrapped ? generateCurrent() : document.getElementById('output').value;
  latex = latex.replace(/^\s*\\begin\{equation\}\s*/, '').replace(/\s*\\end\{equation\}\s*$/, '').trim();
  if (!latex) return;
  const text = `$$${latex}$$`;
  const btn = document.getElementById('copy-feishu-btn');
  const done = () => {
    const orig = btn.textContent;
    btn.textContent = '✓ 已复制';
    setTimeout(() => btn.textContent = orig, 1200);
  };
  navigator.clipboard.writeText(text).then(done).catch(() => {
    const tmp = document.createElement('textarea');
    tmp.value = text;
    document.body.appendChild(tmp);
    tmp.select();
    document.execCommand('copy');
    document.body.removeChild(tmp);
    done();
  });
}

// ═══════════════════════════════════════════════════════════
//  Event listeners
// ═══════════════════════════════════════════════════════════
function setupEventListeners() {
  // Tab switching
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      currentTab = btn.dataset.tab;
      document.getElementById('tab-' + currentTab).classList.add('active');
      showCurrentTab();
      saveState();
    });
  });

  // Matrix dims & env. Resizing preserves values already entered and clamps to 1..10.
  const resizeMatrixGrid = () => {
    const rowsEl = document.getElementById('m-rows');
    const colsEl = document.getElementById('m-cols');
    const rows = clampDim(rowsEl.value);
    const cols = clampDim(colsEl.value);
    rowsEl.value = rows;
    colsEl.value = cols;
    const old = readGrid('m-grid');
    buildMatrixGrid('m-grid', rows, cols, old);
    updateOutput();
  };
  document.getElementById('m-rows').addEventListener('change', resizeMatrixGrid);
  document.getElementById('m-cols').addEventListener('change', resizeMatrixGrid);
  document.getElementById('m-env').addEventListener('change', updateOutput);

  // Det dims & style
  document.getElementById('d-n').addEventListener('change', () => {
    const nEl = document.getElementById('d-n');
    const n = clampDim(nEl.value);
    nEl.value = n;
    const old = readGrid('d-grid');
    buildMatrixGrid('d-grid', n, n, old);
    updateOutput();
  });
  document.getElementById('d-style').addEventListener('change', updateOutput);

  // Vector & Eqsys input
  document.getElementById('vec-input').addEventListener('input', updateOutput);
  document.getElementById('eq-input').addEventListener('input', updateOutput);
  document.querySelectorAll('[name="vec-type"]').forEach(el => el.addEventListener('change', updateOutput));
  document.querySelectorAll('[name="eq-env"]').forEach(el => el.addEventListener('change', updateOutput));

  // Wrap checkbox — affects every tab's cached output
  document.getElementById('wrap-eqn').addEventListener('change', () => {
    Object.keys(tabStale).forEach(t => { tabStale[t] = true; });
    updateOutput();
  });

  // Copy buttons
  document.getElementById('copy-btn').addEventListener('click', () => copyToClipboard('output'));
  document.getElementById('copy-feishu-btn').addEventListener('click', copyFeishuFormula);
  document.getElementById('copy-preview-btn').addEventListener('click', () => {
    const preview = document.getElementById('preview');
    if (!preview.querySelector('.katex')) return;
    navigator.clipboard.writeText(preview.innerHTML).then(() => {
      const btn = document.getElementById('copy-preview-btn');
      const orig = btn.textContent;
      btn.textContent = '✓ 已复制';
      setTimeout(() => btn.textContent = orig, 1200);
    });
  });

  // Preset buttons
  document.querySelectorAll('[data-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.dataset.preset;
      const target = btn.dataset.target || 'matrix';
      let gridId, rows, cols;
      if (target === 'matrix') {
        gridId = 'm-grid';
        rows = +document.getElementById('m-rows').value;
        cols = +document.getElementById('m-cols').value;
      } else {
        gridId = 'd-grid';
        rows = +document.getElementById('d-n').value;
        cols = rows;
      }
      fillPreset(gridId, type, rows, cols);
    });
  });

  // Prevent non-numeric chars in number inputs
  document.querySelectorAll('input[type=number]').forEach(inp => {
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') inp.dispatchEvent(new Event('change'));
    });
  });
}

// ═══════════════════════════════════════════════════════════
//  Output live-edit: render preview on manual typing
// ═══════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('output').addEventListener('input', function() {
    tabCache[currentTab] = this.value;
    renderPreview(this.value);
    saveState();
  });
});

// ═══════════════════════════════════════════════════════════
//  LaTeX symbol reference data
// ═══════════════════════════════════════════════════════════
const REF_SYMBOLS = [
  {
    name: '希腊字母小写',
    items: GREEK_LOWER_CMDS
  },
  {
    name: '希腊字母大写',
    items: GREEK_UPPER_CMDS
  },
  {
    name: '数集符号',
    items: ['\\mathbb{R}','\\mathbb{C}','\\mathbb{N}','\\mathbb{Q}','\\mathbb{Z}']
  },
  {
    name: '二元运算符',
    items: ['\\times','\\cdot','\\div','\\pm','\\mp','\\otimes','\\oplus','\\ominus','\\odot','\\circ','\\bullet','\\star','\\ast','\\wedge','\\vee']
  },
  {
    name: '关系符',
    items: ['=','\\neq','\\approx','\\equiv','\\sim','\\propto','\\cong','\\simeq','<','>','\\le','\\ge','\\ll','\\gg','\\subset','\\supset','\\subseteq','\\supseteq','\\in','\\notin','\\ni']
  },
  {
    name: '箭头',
    items: ['\\to','\\rightarrow','\\leftarrow','\\Rightarrow','\\Leftarrow','\\Leftrightarrow','\\mapsto','\\longmapsto','\\nearrow','\\searrow','\\nwarrow','\\swarrow','\\uparrow','\\downarrow','\\updownarrow']
  },
  {
    name: '微积分',
    items: ['\\infty','\\partial','\\nabla','\\int','\\iint','\\iiint','\\oint','\\sum','\\prod','\\coprod','\\lim','\\log','\\ln','\\sin','\\cos','\\tan','\\cot','\\sec','\\csc','\\prime','\\deg']
  },
  {
    name: '集合论',
    items: ['\\cup','\\cap','\\setminus','\\emptyset','\\varnothing','\\forall','\\exists','\\nexists','\\complement']
  },
  {
    name: '省略号/点阵',
    items: ['\\cdots','\\vdots','\\ddots','\\ldots']
  },
  {
    name: '矩阵/向量修饰',
    items: ['A^{\\mathsf{T}}','A^{-1}','\\mathbf{x}','\\mathbf{A}','A^\\dagger','A^*','\\hat{x}','\\tilde{x}','\\bar{x}','\\dot{x}','A^{\\top}']
  },
  {
    name: '分数/根号/二项式',
    items: ['\\frac{a}{b}','\\sqrt{x}','\\sqrt[3]{x}','\\binom{n}{k}']
  },
  {
    name: '定界符',
    items: ['\\left( x \\right)','\\left[ x \\right]','\\left\\{ x \\right\\}','\\langle x \\rangle','\\lvert x \\rvert','\\lVert x \\rVert']
  },
  {
    name: '数学函数',
    items: ['\\det','\\dim','\\ker','\\hom','\\tr','\\operatorname{rank}','\\arg','\\gcd','\\deg']
  },
  {
    name: '间距',
    items: ['\\quad','\\qquad','\\;','\\:','\\,','\\!']
  },
  {
    name: '其他常用',
    items: ['\\dagger','\\ddagger','\\top','\\bot','\\ell','\\hbar','\\imath','\\jmath','\\Re','\\Im','\\aleph','\\triangle','\\angle','\\measuredangle','\\perp','\\parallel','\\%','\\#','\\&','\\_','\\{','\\}']
  }
];

// ═══════════════════════════════════════════════════════════
//  Modal functions
// ═══════════════════════════════════════════════════════════
let refBuilt = false;
function openRefModal() {
  // Build the reference sheet lazily on first open (~200 KaTeX renders)
  if (!refBuilt) {
    buildRefModal();
    refBuilt = true;
  }
  document.getElementById('ref-modal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeRefModal() {
  document.getElementById('ref-modal').classList.remove('open');
  document.body.style.overflow = '';
}

function copyText(text, btn) {
  navigator.clipboard.writeText(text).then(() => {
    btn.textContent = '✓';
    btn.classList.add('copied');
    setTimeout(() => {
      btn.textContent = '复制';
      btn.classList.remove('copied');
    }, 1200);
  });
}

function buildRefModal() {
  const container = document.getElementById('ref-content');
  for (const cat of REF_SYMBOLS) {
    const section = document.createElement('div');
    section.className = 'ref-category';
    const title = document.createElement('div');
    title.className = 'ref-category-title';
    title.textContent = cat.name;
    section.appendChild(title);
    const grid = document.createElement('div');
    grid.className = 'ref-grid';
    for (const latex of cat.items) {
      const el = document.createElement('div');
      el.className = 'ref-item';
      const prev = document.createElement('span');
      prev.className = 'ref-preview';
      try {
        prev.innerHTML = katex.renderToString(latex, { displayMode: false, throwOnError: false });
      } catch(e) {
        prev.textContent = latex;
      }
      el.appendChild(prev);
      const code = document.createElement('code');
      code.className = 'ref-code';
      code.textContent = latex;
      el.appendChild(code);
      const btn = document.createElement('button');
      btn.className = 'ref-copy';
      btn.textContent = '复制';
      btn.addEventListener('click', () => copyText(latex, btn));
      el.appendChild(btn);
      grid.appendChild(el);
    }
    section.appendChild(grid);
    container.appendChild(section);
  }
}

// Also close modal on overlay click
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('ref-modal').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeRefModal();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeRefModal();
  });
});
