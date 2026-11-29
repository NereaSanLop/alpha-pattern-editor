const get = (id) => document.getElementById(id);
const grid = get('grid');
const color = get('color');
const hex = get('color-hex');
const tools = get('paint-tools');
const result = get('result');
const background = '#ffffff';
const history = [];
let columns = 16;
let rows = 12;
let stitches = Array(columns * rows).fill(background);
let focused = 0;
let drag = null;
let hovered = null;
let previewCells = [];
let lastPaintTool = tools.querySelector('input:checked');

function showStitch(button, index, value) {
  button.style.backgroundColor = value;
  button.setAttribute('aria-label', `Fila ${Math.floor(index / columns) + 1}, columna ${index % columns + 1}, color ${value}`);
}

function renderGrid() {
  updatePreview(null);
  grid.style.setProperty('--columns', columns);
  const fragment = document.createDocumentFragment();
  stitches.forEach((value, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'stitch';
    button.dataset.index = index;
    button.tabIndex = index === focused ? 0 : -1;
    showStitch(button, index, value);
    fragment.append(button);
  });
  grid.replaceChildren(fragment);
  get('width').value = columns;
  get('height').value = rows;
  get('size').textContent = `${columns} × ${rows}`;
  get('undo').disabled = history.length === 0;
}

function paint(index, stroke) {
  if (stitches[index] === stroke.color) return;
  if (!stroke.changed) {
    remember();
    stroke.changed = true;
  }
  stitches[index] = stroke.color;
  showStitch(grid.children[index], index, stroke.color);
}

function forEachAffectedStitch(index, stroke, visit) {
  if (stroke.size === 'pick') {
    visit(index);
    return;
  }
  if (stroke.size === 0) {
    const original = stitches[index];
    if (original === stroke.color) return;
    const region = [index];
    const visited = new Set(region);
    function addNeighbor(position) {
      if (stitches[position] !== original || visited.has(position)) return;
      visited.add(position);
      region.push(position);
    }
    for (let next = 0; next < region.length; next++) {
      const position = region[next];
      const column = position % columns;
      if (column > 0) addNeighbor(position - 1);
      if (column < columns - 1) addNeighbor(position + 1);
      if (position >= columns) addNeighbor(position - columns);
      if (position < stitches.length - columns) addNeighbor(position + columns);
    }
    region.forEach(visit);
    return;
  }
  const offset = Math.floor((stroke.size - 1) / 2);
  const top = Math.floor(index / columns) - offset;
  const left = index % columns - offset;
  for (let row = Math.max(0, top); row < Math.min(rows, top + stroke.size); row++) {
    for (let column = Math.max(0, left); column < Math.min(columns, left + stroke.size); column++) {
      visit(row * columns + column);
    }
  }
}

function paintArea(index, stroke) {
  forEachAffectedStitch(index, stroke, (position) => paint(position, stroke));
}

function createStroke() {
  const { value } = tools.querySelector('input:checked');
  return { color: color.value, size: value === 'pick' ? value : Number(value), changed: false };
}

function useTool(index, stroke) {
  if (stroke.size === 'pick') {
    lastPaintTool.checked = true;
    setColor(stitches[index]);
    return;
  }
  paintArea(index, stroke);
}

function updatePreview(index, force = false) {
  if (index === hovered && !force) return;
  previewCells.forEach((button) => button.classList.remove('paint-preview'));
  previewCells = [];
  hovered = index;
  if (index === null) return;
  const stroke = drag ?? createStroke();
  grid.style.setProperty('--preview-color', stroke.size === 'pick' ? stitches[index] : stroke.color);
  forEachAffectedStitch(index, stroke, (position) => {
    const button = grid.children[position];
    button.classList.add('paint-preview');
    previewCells.push(button);
  });
}

function focusStitch(index) {
  grid.children[focused].tabIndex = -1;
  focused = index;
  grid.children[index].tabIndex = 0;
  grid.children[index].focus({ preventScroll: true });
}

function remember() {
  history.push({ columns, rows, stitches: stitches.slice() });
  if (history.length > 30) history.shift();
  get('undo').disabled = false;
  result.hidden = true;
}

get('dimensions').addEventListener('submit', (event) => {
  event.preventDefault();
  const width = get('width').valueAsNumber;
  const height = get('height').valueAsNumber;
  if (width === columns && height === rows) return;
  remember();
  stitches = Array.from({ length: width * height }, (_, index) => {
    const row = Math.floor(index / width);
    const column = index % width;
    return row < rows && column < columns ? stitches[row * columns + column] : background;
  });
  columns = width;
  rows = height;
  focused = 0;
  drag = null;
  renderGrid();
});

grid.addEventListener('pointerdown', (event) => {
  const index = Number(event.target.dataset.index);
  if (!Number.isInteger(index) || event.button !== 0 || drag) return;
  event.preventDefault();
  focusStitch(index);
  const stroke = createStroke();
  useTool(index, stroke);
  if (event.pointerType === 'mouse') updatePreview(index, true);
  if (stroke.size === 0 || stroke.size === 'pick') return;
  drag = { ...stroke, pointer: event.pointerId, last: index };
  grid.setPointerCapture(event.pointerId);
});

grid.addEventListener('pointermove', (event) => {
  const painting = drag !== null && drag.pointer === event.pointerId;
  const mouse = event.pointerType === 'mouse';
  if (!painting && !mouse) return;
  const target = document.elementFromPoint(event.clientX, event.clientY);
  const index = target?.parentElement === grid ? Number(target.dataset.index) : null;
  if (mouse) updatePreview(index);
  if (!painting) return;
  if (index === null) {
    drag.last = null;
    return;
  }
  const start = drag.last ?? index;
  const x = start % columns;
  const y = Math.floor(start / columns);
  const dx = index % columns - x;
  const dy = Math.floor(index / columns) - y;
  const steps = Math.max(1, Math.abs(dx), Math.abs(dy));
  for (let step = 0; step <= steps; step++) {
    const column = Math.round(x + dx * step / steps);
    const row = Math.round(y + dy * step / steps);
    paintArea(row * columns + column, drag);
  }
  drag.last = index;
});

grid.addEventListener('pointerleave', () => updatePreview(null));
grid.addEventListener('lostpointercapture', (event) => {
  if (!drag || drag.pointer !== event.pointerId) return;
  drag = null;
  updatePreview(hovered, true);
});
grid.addEventListener('click', (event) => {
  const index = Number(event.target.dataset.index);
  if (event.detail !== 0 || !Number.isInteger(index)) return;
  useTool(index, createStroke());
  updatePreview(hovered, true);
});

grid.addEventListener('keydown', (event) => {
  const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns };
  if (!Object.hasOwn(offsets, event.key)) return;
  event.preventDefault();
  const next = focused + offsets[event.key];
  if (next < 0 || next >= stitches.length) return;
  if (event.key === 'ArrowLeft' && focused % columns === 0) return;
  if (event.key === 'ArrowRight' && focused % columns === columns - 1) return;
  focusStitch(next);
  grid.children[next].scrollIntoView({ block: 'nearest', inline: 'nearest' });
});

const presets = ['#ffffff', '#21173b', '#6550c7', '#cf4381', '#f08058', '#f2ce65', '#279888', '#4986c5'];
const swatches = presets.map((preset) => {
  const button = document.createElement('button');
  button.className = 'swatch';
  button.style.backgroundColor = preset;
  button.title = preset;
  button.setAttribute('aria-label', `Color ${preset}`);
  button.addEventListener('click', () => setColor(preset));
  get('palette').append(button);
  return button;
});

function updatePalette() {
  swatches.forEach((button, index) => button.setAttribute('aria-pressed', presets[index] === color.value));
  updatePreview(hovered, true);
}

function setColor(value) {
  color.value = value;
  hex.value = color.value;
  get('color-status').textContent = '';
  hex.removeAttribute('aria-invalid');
  updatePalette();
}

function parseHex(value) {
  const digits = value.trim().replace(/^#/, '');
  if (!/^[0-9a-f]{6}$/i.test(digits)) return null;
  return `#${digits.toLowerCase()}`;
}

color.addEventListener('input', () => setColor(color.value));
hex.addEventListener('input', () => {
  const value = parseHex(hex.value);
  if (value) {
    color.value = value;
    updatePalette();
  }
  hex.removeAttribute('aria-invalid');
  get('color-status').textContent = '';
});
hex.addEventListener('change', () => {
  const value = parseHex(hex.value);
  if (value) {
    setColor(value);
  } else {
    hex.setAttribute('aria-invalid', 'true');
    get('color-status').textContent = `Escribe seis dígitos HEX. Sigue activo ${color.value}.`;
  }
});
tools.addEventListener('change', () => {
  const tool = tools.querySelector('input:checked');
  if (tool.value !== 'pick') lastPaintTool = tool;
  updatePreview(hovered, true);
});

function parsePattern(text) {
  const [drawing, ...legendBlocks] = text.trim().split(/\r?\n[ \t]*\r?\n/);
  const lines = drawing.split(/\r?\n/);
  const token = /\[[1-9]\d*\]|[A-Za-z-]/g;
  const maxWidth = Number(get('width').max);
  const maxHeight = Number(get('height').max);
  if (lines.length > maxHeight) throw new Error(`El patrón admite hasta ${maxHeight} filas.`);
  const pattern = lines.map((line, index) => {
    const cleaned = line.trim().replace(/^\\|\\$/g, '');
    const cells = cleaned.match(token) ?? [];
    if (cells.length === 0 || cells.join('') !== cleaned) {
      throw new Error(`La fila ${index + 1} contiene símbolos no válidos.`);
    }
    if (cells.length > maxWidth) throw new Error(`El patrón admite hasta ${maxWidth} columnas.`);
    return cells;
  });
  const width = pattern[0].length;
  if (pattern.some((row) => row.length !== width)) {
    throw new Error('Todas las filas deben tener el mismo número de puntadas.');
  }

  const palette = new Map();
  const reserved = new Set();
  for (const line of legendBlocks.join('\n').split(/\r?\n/)) {
    if (!line.trim()) continue;
    const entry = line.trim().match(/^(\[[1-9]\d*\]|[A-Za-z-])\s+(#?[0-9a-fA-F]{6})$/);
    if (!entry || palette.has(entry[1])) {
      throw new Error('Usa una entrada HEX por símbolo en la leyenda, por ejemplo b #cf4381.');
    }
    const value = parseHex(entry[2]);
    palette.set(entry[1], value);
    reserved.add(value);
  }

  let nextColor = 0;
  const cells = pattern.flat().map((symbol) => {
    if (!palette.has(symbol)) {
      let value;
      do {
        value = presets[nextColor] ?? `#${((nextColor * 0x9e3779) & 0xffffff).toString(16).padStart(6, '0')}`;
        nextColor++;
      } while (reserved.has(value));
      palette.set(symbol, value);
      reserved.add(value);
    }
    return palette.get(symbol);
  });
  return { width, height: pattern.length, cells };
}

get('import-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const status = get('import-status');
  let imported;
  try {
    imported = parsePattern(get('import-text').value);
  } catch (error) {
    status.textContent = error.message;
    return;
  }
  remember();
  ({ width: columns, height: rows, cells: stitches } = imported);
  drag = null;
  focused = 0;
  renderGrid();
  status.textContent = `Patrón importado · ${columns} × ${rows}`;
});

get('undo').addEventListener('click', () => {
  ({ columns, rows, stitches } = history.pop());
  drag = null;
  focused = 0;
  result.hidden = true;
  renderGrid();
});

function drawPattern(colors) {
  const canvas = get('pattern');
  const step = 24;
  const sidePadding = 42;
  const top = 57;
  const showLegend = colors.size <= 32;
  const legendColumns = Math.min(colors.size, 4);
  const legendRows = showLegend ? Math.ceil(colors.size / legendColumns) : 1;
  canvas.width = Math.max(sidePadding * 2 + columns * step, 32 + legendColumns * 92, 270);
  canvas.height = top + rows * step + 25 + legendRows * 22;
  const left = (canvas.width - columns * step) / 2;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textBaseline = 'middle';
  const label = (value, x, y, font = '12px system-ui') => {
    ctx.fillStyle = '#25203b';
    ctx.font = font;
    ctx.fillText(value, x, y);
  };
  label(`Patrón alpha · ${columns} × ${rows}`, 16, 19, 'bold 16px system-ui');
  label(`${columns} hilos base · ${colors.size} colores`, 16, 39);
  for (let row = 0; row < rows; row++) {
    const forward = row % 2 === 0;
    const y = top + row * step + step / 2;
    label(row + 1, forward ? left - 35 : left + columns * step + 8, y);
    for (let column = 0; column < columns; column++) {
      const x = left + column * step + step / 2;
      const value = stitches[row * columns + column];
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fillStyle = value;
      ctx.fill();
      ctx.strokeStyle = '#272036';
      ctx.stroke();
      const red = parseInt(value.slice(1, 3), 16);
      const green = parseInt(value.slice(3, 5), 16);
      const blue = parseInt(value.slice(5, 7), 16);
      ctx.fillStyle = (red * 299 + green * 587 + blue * 114) / 1000 > 140 ? '#1a1428' : '#ffffff';
      ctx.font = 'bold 15px system-ui';
      ctx.fillText(forward ? '→' : '←', x - 7.5, y);
    }
  }
  if (!showLegend) {
    label('Consulta la leyenda completa en el editor.', 16, top + rows * step + 18);
    return;
  }
  [...colors.keys()].forEach((value, index) => {
    const x = 16 + (index % legendColumns) * 92;
    const y = top + rows * step + 18 + Math.floor(index / legendColumns) * 22;
    ctx.fillStyle = value;
    ctx.fillRect(x, y - 6, 13, 13);
    ctx.strokeRect(x, y - 6, 13, 13);
    label(value, x + 19, y);
  });
}

get('generate').addEventListener('click', () => {
  const colors = new Map();
  stitches.forEach((value) => colors.set(value, (colors.get(value) ?? 0) + 1));
  get('details').textContent = `${columns} hilos base · ${rows} filas · ${stitches.length} puntadas`;
  const legend = get('legend');
  const symbols = new Map();
  const legendLines = [];
  const letters = '-bcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  legend.replaceChildren();
  colors.forEach((count, value) => {
    const index = symbols.size;
    const symbol = letters[index] ?? `[${index + 1}]`;
    symbols.set(value, symbol);
    legendLines.push(`${symbol} ${value}`);
    const item = document.createElement('li');
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.style.backgroundColor = value;
    const code = document.createElement('code');
    code.textContent = symbol;
    item.append(chip, code, `${value} · ${count}`);
    legend.append(item);
  });
  const drawing = Array.from({ length: rows }, (_, row) => {
    const start = row * columns;
    return stitches.slice(start, start + columns).map((value) => symbols.get(value)).join('');
  }).join('\n');
  get('pattern-text').value = `${drawing}\n\n${legendLines.join('\n')}`;
  const plain = get('plain-pattern-text');
  plain.value = drawing;
  plain.hidden = true;
  get('copy-status').textContent = '';
  drawPattern(colors);
  result.hidden = false;
  get('result-title').focus();
});

async function copyPattern(withColors) {
  const field = get(withColors ? 'pattern-text' : 'plain-pattern-text');
  const status = get('copy-status');
  try {
    await navigator.clipboard.writeText(field.value);
    status.textContent = 'Patrón copiado.';
  } catch {
    field.hidden = false;
    field.focus();
    field.select();
    status.textContent = 'Texto seleccionado. Usa el comando de copiar de tu dispositivo.';
  }
}

get('copy-pattern').addEventListener('click', () => copyPattern(false));
get('copy-with-colors').addEventListener('click', () => copyPattern(true));

function downloadFile(blob, filename) {
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadName(extension) {
  const title = get('pattern-name').value.trim()
    .replace(/\.(png|txt)$/i, '')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '-')
    .replace(/^[.\s]+|[.\s]+$/g, '');
  const reserved = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;
  const base = title && reserved.test(title) ? `patron-${title}` : title || 'patron-alpha';
  return `${base}.${extension}`;
}

get('download').addEventListener('click', () => {
  const filename = downloadName('png');
  get('pattern').toBlob((blob) => downloadFile(blob, filename));
});

get('download-text').addEventListener('click', () => {
  const blob = new Blob([get('pattern-text').value], { type: 'text/plain;charset=utf-8' });
  downloadFile(blob, downloadName('txt'));
});

renderGrid();
updatePalette();
