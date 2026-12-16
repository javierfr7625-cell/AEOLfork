// Convierte las preguntas de la web (public/data y public/images) al formato de la app.
// Uso: npm run datos -- "ruta a la carpeta del proyecto web AEOLfork"
//
// - Cada pregunta se guarda una sola vez, aunque salga en varias categorías.
// - El HTML se convierte ya en texto con formato, para que el móvil no tenga que analizarlo.
// - Las explicaciones van en archivos aparte que se cargan solo cuando hacen falta.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFragment } from 'parse5';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const web = path.resolve(process.argv[2] ?? path.join(root, '..', 'AEOLfork'));
const dataDir = path.join(web, 'public', 'data');
const imagesDir = path.join(web, 'public', 'images');
if (!fs.existsSync(path.join(dataDir, 'families.json'))) {
  console.error(`No encuentro ${dataDir}. Indica la carpeta del proyecto web:\n  npm run datos -- "C:\\ruta\\AEOLfork"`);
  process.exit(1);
}

const EXPLANATION_FILES = 12;
const BOLD = 1;
const ITALIC = 2;
const BLOCK_TAGS = new Set(['p', 'div', 'ul', 'ol', 'li', 'table']);

/** Un trozo de texto es "texto", [estilo, "texto"] o [estilo, "texto", "definición"]. */
function makeRun(style, text, title) {
  if (title) return [style, text, title];
  return style ? [style, text] : text;
}
const runText = (run) => (typeof run === 'string' ? run : run[1]);
const withText = (run, text) => (typeof run === 'string' ? text : [run[0], text, ...run.slice(2)]);
const sameFormat = (a, b) =>
  typeof a === 'string' || typeof b === 'string'
    ? typeof a === typeof b
    : a[0] === b[0] && a[2] === undefined && b[2] === undefined;

function collectInline(nodes, style = 0, title = '', out = []) {
  for (const node of nodes) {
    if (node.nodeName === '#text') {
      const text = node.value.replace(/[\s\u00a0]+/g, ' ');
      if (text) out.push(makeRun(style, text, title));
    } else if (node.tagName === 'br') {
      out.push('\n');
    } else if (node.childNodes) {
      let next = style;
      if (node.tagName === 'b' || node.tagName === 'strong') next |= BOLD;
      if (node.tagName === 'i' || node.tagName === 'em') next |= ITALIC;
      const ownTitle = node.attrs?.find((a) => a.name === 'title')?.value.trim();
      collectInline(node.childNodes, next, ownTitle || title, out);
    }
  }
  return out;
}

/** Quita espacios repetidos entre trozos y junta los que tienen el mismo formato. */
function tidy(runs) {
  const out = [];
  let before = '\n';
  for (const run of runs) {
    let text = runText(run);
    if (/\s$/.test(before)) text = text.replace(/^ +/, '');
    if (!text) continue;
    const last = out[out.length - 1];
    if (text.startsWith('\n') && last !== undefined) {
      out[out.length - 1] = withText(last, runText(last).replace(/ +$/, ''));
    }
    before = text;
    if (last !== undefined && sameFormat(last, run)) {
      out[out.length - 1] = withText(last, runText(out[out.length - 1]) + text);
    } else {
      out.push(withText(run, text));
    }
  }
  while (out.length) {
    const trimmed = runText(out[out.length - 1]).trimEnd();
    if (trimmed) {
      out[out.length - 1] = withText(out[out.length - 1], trimmed);
      break;
    }
    out.pop();
  }
  return out.filter((run) => runText(run) !== '');
}

const inline = (html) => tidy(collectInline(parseFragment(html).childNodes));

function findAll(node, tags, out = []) {
  for (const child of node.childNodes ?? []) {
    if (tags.includes(child.tagName)) out.push(child);
    else findAll(child, tags, out);
  }
  return out;
}

/** Bloques: {p: trozos}, {li: trozos, n: nivel, m: marca} o {tabla: filas de celdas}. */
function collectBlocks(nodes, level = 0, out = []) {
  let pending = [];
  const flush = () => {
    const runs = tidy(collectInline(pending));
    if (runs.length) out.push({ p: runs });
    pending = [];
  };
  for (const node of nodes) {
    if (!BLOCK_TAGS.has(node.tagName)) {
      // Un bloque metido dentro de <strong> o <span> se trata como bloque suelto
      if (node.childNodes && findAll(node, [...BLOCK_TAGS]).length) {
        flush();
        collectBlocks(node.childNodes, level, out);
      } else {
        pending.push(node);
      }
      continue;
    }
    flush();
    if (node.tagName === 'ul' || node.tagName === 'ol') {
      let number = 0;
      for (const child of node.childNodes) {
        if (child.tagName !== 'li') {
          collectBlocks([child], level + 1, out);
          continue;
        }
        number++;
        const start = out.length;
        collectBlocks(child.childNodes, level + 1, out);
        const first = out[start];
        if (first?.p) {
          out[start] = { li: first.p, n: level, m: node.tagName === 'ol' ? `${number}.` : '•' };
        }
      }
    } else if (node.tagName === 'table') {
      const rows = findAll(node, ['tr'])
        .map((tr) => findAll(tr, ['td', 'th']).map((cell) => tidy(collectInline(cell.childNodes))))
        .filter((row) => row.some((cell) => cell.length));
      if (rows.length) out.push({ tabla: rows });
    } else {
      collectBlocks(node.childNodes, level, out);
    }
  }
  flush();
  return out;
}

const blocks = (html) => collectBlocks(parseFragment(html ?? '').childNodes);

// --- Comprobación: el texto convertido tiene que ser el mismo que el del original ---
const squash = (text) => text.replace(/[\s\u00a0]+/g, '');
const htmlText = (node) =>
  node.nodeName === '#text' ? node.value : (node.childNodes ?? []).map(htmlText).join('');
const runsText = (runs) => runs.map(runText).join('');
const blocksText = (list) =>
  list.map((b) => (b.tabla ? b.tabla.flat().map(runsText).join('') : runsText(b.p ?? b.li))).join('');
function check(id, html, text) {
  if (squash(htmlText(parseFragment(html ?? ''))) !== squash(text)) {
    throw new Error(`La pregunta ${id} pierde texto al convertirla`);
  }
}

/** Id de la imagen, o null si no hay. En la web, 0.jpg es un archivo vacío: equivale a no tener. */
function imageId(url) {
  if (!url) return null;
  const file = path.join(imagesDir, path.basename(url));
  if (!fs.existsSync(file)) throw new Error(`Falta la imagen ${file}`);
  return fs.statSync(file).size > 0 ? path.basename(url, '.jpg') : null;
}

const families = JSON.parse(fs.readFileSync(path.join(dataDir, 'families.json'), 'utf8'));
const questions = {};
const explanations = Array.from({ length: EXPLANATION_FILES }, () => ({}));
const images = new Set();
const tests = {};
const originals = new Map();

for (const family of families) {
  const data = JSON.parse(fs.readFileSync(path.join(dataDir, `family_${family.id}.json`), 'utf8'));
  tests[family.id] = data.tests.map((test) => ({
    id: test.id,
    ...(test.tema ? { tema: test.tema } : {}),
    ...(test.subtema ? { subtema: test.subtema } : {}),
    preguntas: test.questions.map((q) => q.id),
  }));
  for (const q of data.tests.flatMap((t) => t.questions)) {
    const { index, ...rest } = q;
    const raw = JSON.stringify(rest);
    if (originals.has(q.id)) {
      if (originals.get(q.id) !== raw) throw new Error(`La pregunta ${q.id} tiene dos versiones distintas`);
      continue;
    }
    originals.set(q.id, raw);
    const image = imageId(q.image);
    if (image) images.add(image);

    const text = inline(q.questionHtml);
    check(q.id, q.questionHtml, runsText(text));
    const explanation = blocks(q.explanationHtml);
    check(q.id, q.explanationHtml, blocksText(explanation));
    if (explanation.length) explanations[q.id % EXPLANATION_FILES][q.id] = explanation;
    if (q.options.filter((o) => o.isCorrect).length !== 1) {
      throw new Error(`La pregunta ${q.id} no tiene exactamente una respuesta correcta`);
    }

    questions[q.id] = {
      texto: text,
      opciones: q.options.map((o) => {
        const option = inline(o.textHtml);
        check(q.id, o.textHtml, runsText(option));
        return option;
      }),
      correcta: q.options.findIndex((o) => o.isCorrect),
      ...(image ? { imagen: image } : {}),
      ...(q.refLibro ? { ref: q.refLibro } : {}),
      ...(q.tema != null ? { tema: q.tema } : {}),
      ...(explanation.length ? { manual: 1 } : {}),
    };
  }
}

const outDir = path.join(root, 'src', 'datos');
const outImages = path.join(root, 'assets', 'preguntas');
for (const dir of [outDir, outImages]) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}
const write = (name, value) => fs.writeFileSync(path.join(outDir, name), JSON.stringify(value));
write(
  'categorias.json',
  families.map(({ id, name, description, isThematic }) => ({ id, name, description, isThematic }))
);
write('tests.json', tests);
write('preguntas.json', questions);
explanations.forEach((value, i) => write(`manual_${i}.json`, value));

const sorted = [...images].sort((a, b) => Number(a) - Number(b));
for (const image of sorted) {
  fs.copyFileSync(path.join(imagesDir, `${image}.jpg`), path.join(outImages, `i${image}.jpg`));
}
fs.writeFileSync(
  path.join(outDir, 'imagenes.ts'),
  `// Archivo generado por scripts/importar-datos.mjs. No lo edites a mano.
export const IMAGENES: Record<string, () => number> = {
${sorted.map((i) => `  '${i}': () => require('../../assets/preguntas/i${i}.jpg'),`).join('\n')}
};
`
);
fs.writeFileSync(
  path.join(outDir, 'manual.ts'),
  `// Archivo generado por scripts/importar-datos.mjs. No lo edites a mano.
export const MANUAL: (() => unknown)[] = [
${explanations.map((_, i) => `  () => require('./manual_${i}.json'),`).join('\n')}
];
`
);
console.log(
  `${Object.keys(questions).length} preguntas, ${Object.values(tests).flat().length} tests y ${sorted.length} imágenes listas.`
);
