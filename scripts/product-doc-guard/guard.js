#!/usr/bin/env node
/**
 * Product Doc Guard — hook de projeto do Claude Code.
 *
 * Mantém docs/product/* consistente com mudanças de produto.
 *
 *   PostToolUse (Edit|Write|MultiEdit)
 *     classifica o arquivo editado → grava impacto/doc no estado da sessão
 *     → se impacto de produto: injeta additionalContext dizendo qual doc revisar
 *
 *   Stop
 *     impactos da sessão (estado ∪ git status) × docs tocados
 *     + decisions.md: docs citados em linhas novas precisam ter mudado
 *     + PD-NNN citado pelo assistente mas ausente em decisions.md
 *     → bloqueia o encerramento (máx. N vezes por sessão) com motivo acionável
 *
 *   Manual:  node guard.js status | ack "<motivo>" | selftest
 *
 * Zero dependências. Nunca lança: erro interno → exit 0 em silêncio
 * (um guard quebrado não pode travar o trabalho).
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.resolve(process.env.CLAUDE_PROJECT_DIR || process.cwd());
const GUARD_DIR = path.join(ROOT, 'scripts', 'product-doc-guard');
const CONFIG_PATH = path.join(GUARD_DIR, 'guard.config.json');
const STATE_DIR = process.env.PRODUCT_DOC_GUARD_STATE_DIR || path.join(ROOT, '.claude', 'product-doc-guard');
const ACK_PATH = path.join(STATE_DIR, 'ack.json');
const NO_GIT = process.env.PRODUCT_DOC_GUARD_NO_GIT === '1';
const DOC_NAMES = ['README', 'product-thesis', 'v1-scope', 'information-architecture', 'journeys', 'screen-contracts', 'decisions', 'open-questions', 'detection-rules'];

// ---------------------------------------------------------------- helpers
const readStdin = () => { try { return fs.readFileSync(0, 'utf8'); } catch { return ''; } };
const safeRead = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return ''; } };
const parseJSON = (s, fb) => { try { return JSON.parse(s); } catch { return fb; } };
const toPosix = (p) => p.split(path.sep).join('/');
const nowISO = () => new Date().toISOString();

function loadConfig() {
  const cfg = parseJSON(safeRead(CONFIG_PATH), null);
  if (!cfg || !cfg.docsRoot || !cfg.areas) return null;
  cfg.maxBlocksPerSession = Number.isFinite(cfg.maxBlocksPerSession) ? cfg.maxBlocksPerSession : 2;
  cfg.noChangeMarkers = cfg.noChangeMarkers || ['(no change)'];
  return cfg;
}

function relPath(file) {
  if (!file) return null;
  const abs = path.isAbsolute(file) ? file : path.join(ROOT, file);
  const r = toPosix(path.relative(ROOT, abs));
  return !r || r.startsWith('..') ? null : r;
}

// Glob → RegExp. Suporta **, * e ?. Casa o caminho relativo inteiro.
function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') {
        if (glob[i + 2] === '/') { re += '(?:.*/)?'; i += 2; } else { re += '.*'; i += 1; }
      } else re += '[^/]*';
    } else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp('^' + re + '$');
}
const matchAny = (r, globs) => (globs || []).some((g) => globToRegExp(g).test(r));

function git(args) {
  if (NO_GIT) return '';
  try { return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; }
}

// ---------------------------------------------------------------- estado
function statePath(sid) { return path.join(STATE_DIR, String(sid || 'default').replace(/[^a-zA-Z0-9_-]/g, '_') + '.json'); }
function loadState(sid) {
  return parseJSON(safeRead(statePath(sid)), null) || { sessionId: sid || 'default', createdAt: nowISO(), impacts: [], docs: [], blocks: 0 };
}
function saveState(st) {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  if (st.impacts.length > 500) st.impacts = st.impacts.slice(-500);
  fs.writeFileSync(statePath(st.sessionId), JSON.stringify(st, null, 2));
}
function cleanupOldState(days = 3) {
  try {
    const cutoff = Date.now() - days * 86400000;
    for (const f of fs.readdirSync(STATE_DIR)) {
      const p = path.join(STATE_DIR, f);
      if (f !== 'ack.json' && fs.statSync(p).mtimeMs < cutoff) fs.unlinkSync(p);
    }
  } catch { /* ignore */ }
}

// ---------------------------------------------------------------- classificação
const isDoc = (cfg, r) => r.startsWith(cfg.docsRoot + '/') && r.endsWith('.md');
const docName = (cfg, r) => r.slice(cfg.docsRoot.length + 1);

function keywordHit(cfg, text) {
  if (!text) return null;
  for (const k of cfg.structuralKeywords || []) {
    let re; try { re = new RegExp(k, 'm'); } catch { continue; }
    const m = re.exec(text); if (m) return m[0];
  }
  return null;
}

function changedText(toolName, input) {
  if (toolName === 'Write') return input.content || '';
  if (toolName === 'Edit') return [input.old_string, input.new_string].filter(Boolean).join('\n');
  if (toolName === 'MultiEdit') return (input.edits || []).flatMap((e) => [e.old_string, e.new_string]).filter(Boolean).join('\n');
  return '';
}
function newText(toolName, input) {
  if (toolName === 'Write') return input.content || '';
  if (toolName === 'Edit') return input.new_string || '';
  if (toolName === 'MultiEdit') return (input.edits || []).map((e) => e.new_string || '').join('\n');
  return '';
}

// kind: 'write' (criado/reescrito) | 'edit' | 'delete' | 'rename'
function classify(cfg, r, kind, text) {
  if (isDoc(cfg, r)) return { type: 'docs', doc: docName(cfg, r) };
  if (matchAny(r, cfg.ignore)) return { type: 'ignore' };
  const hits = [];
  for (const [area, a] of Object.entries(cfg.areas)) {
    if (!matchAny(r, a.patterns)) continue;
    let reason = null;
    if (kind === 'delete') reason = 'arquivo removido';
    else if (kind === 'rename') reason = 'arquivo renomeado/movido';
    else if (kind === 'write') reason = 'arquivo criado/reescrito';
    else if (a.editTrigger === 'any') reason = 'arquivo alterado';
    else { const k = keywordHit(cfg, text); if (k) reason = `sinal estrutural "${k}"`; }
    if (reason) hits.push({ area, label: a.label || area, docs: a.docs || [], reason });
  }
  return hits.length ? { type: 'impact', hits } : { type: 'ignore' };
}

// Referências a docs/product/*.md em texto (ex.: linhas novas de decisions.md).
function docRefsInText(cfg, text) {
  const refs = new Set();
  const re = new RegExp('\\b(' + DOC_NAMES.join('|') + ')\\.md\\b', 'g');
  for (const line of String(text).split('\n')) {
    if (cfg.noChangeMarkers.some((m) => line.includes(m))) continue;
    let m; while ((m = re.exec(line))) refs.add(m[1] + '.md');
  }
  return refs;
}

// ---------------------------------------------------------------- git (Stop)
function gitStatusEntries() {
  const out = git(['status', '--porcelain', '-uall']);
  const entries = [];
  for (const line of out.split('\n')) {
    if (line.length < 4) continue;
    const status = line.slice(0, 2).trim();
    let p = line.slice(3);
    let from = null;
    if (p.includes(' -> ')) { [from, p] = p.split(' -> '); }
    const unq = (s) => (s.startsWith('"') && s.endsWith('"') ? parseJSON(s, s) : s);
    entries.push({ status, path: toPosix(unq(p)), from: from ? toPosix(unq(from)) : null });
  }
  return entries;
}
function hasHead() { return !!git(['rev-parse', '--verify', 'HEAD']).trim(); }
function gitChangedLines(r, onlyAdded) {
  if (!hasHead()) return safeRead(path.join(ROOT, r));
  const st = git(['status', '--porcelain', '--', r]).trim();
  if (st.startsWith('??') || st.startsWith('A')) return safeRead(path.join(ROOT, r));
  const diff = git(['diff', 'HEAD', '-U0', '--', r]);
  return diff.split('\n')
    .filter((l) => (l.startsWith('+') && !l.startsWith('+++')) || (!onlyAdded && l.startsWith('-') && !l.startsWith('---')))
    .map((l) => l.slice(1)).join('\n');
}

// ---------------------------------------------------------------- transcript
function pdRefsInTranscript(transcriptPath) {
  const refs = new Set();
  try {
    const p = transcriptPath.replace(/^~(?=$|\/)/, os.homedir());
    if (fs.statSync(p).size > 40 * 1024 * 1024) return refs; // grande demais: pular
    for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
      if (!line.includes('"assistant"') || !line.includes('PD-')) continue;
      const j = parseJSON(line, null);
      if (!j || j.type !== 'assistant') continue;
      const content = j.message && j.message.content;
      const texts = typeof content === 'string' ? [content]
        : Array.isArray(content) ? content.filter((b) => b && b.type === 'text').map((b) => b.text || '') : [];
      for (const t of texts) { let m; const re = /\bPD-(\d{3})\b/g; while ((m = re.exec(t))) refs.add('PD-' + m[1]); }
    }
  } catch { /* ignore */ }
  return refs;
}
function recordedPDs(cfg) {
  const txt = safeRead(path.join(ROOT, cfg.docsRoot, 'decisions.md'));
  return new Set((txt.match(/^##\s+(PD-\d{3})\b/gm) || []).map((s) => s.replace(/^##\s+/, '')));
}

// ---------------------------------------------------------------- comandos
function emit(obj) { process.stdout.write(JSON.stringify(obj)); }
const docPath = (cfg, d) => `${cfg.docsRoot}/${d}`;

function cmdPostTool(cfg, input) {
  const toolName = input.tool_name || '';
  const ti = input.tool_input || {};
  const r = relPath(ti.file_path || ti.notebook_path);
  if (!r) return;
  cleanupOldState();
  const kind = toolName === 'Write' ? 'write' : 'edit';
  const res = classify(cfg, r, kind, changedText(toolName, ti));
  const st = loadState(input.session_id);

  if (res.type === 'docs') {
    if (!st.docs.includes(res.doc)) st.docs.push(res.doc);
    st.lastDocAt = nowISO();
    saveState(st);
    if (res.doc === 'decisions.md' && /^##\s+PD-\d{3}\b/m.test(newText(toolName, ti))) {
      emit({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext:
        'PRODUCT DOC GUARD — nova PD em decisions.md. Atualize NA MESMA TAREFA os docs listados em "Impacts" (ou marque "(no change)" ao lado do arquivo).' } });
    }
    return;
  }
  if (res.type !== 'impact') return;

  const at = nowISO();
  for (const h of res.hits) st.impacts.push({ file: r, area: h.area, reason: h.reason, docs: h.docs, tool: toolName, at });
  st.lastImpactAt = at;
  saveState(st);

  const lines = res.hits.map((h) => `• ${h.label} — ${h.reason} → revisar: ${h.docs.map((d) => docPath(cfg, d)).join(', ')}`);
  emit({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: [
    `PRODUCT DOC GUARD — possível impacto de produto em ${r}`,
    ...lines,
    'Mudou navegação, jornada, tela, responsabilidade, escopo ou comportamento → atualize o doc NA MESMA TAREFA.',
    'Decisão local de tela → Decision log no contrato (screen-contracts.md). decisions.md (PD) só para decisão ESTRUTURAL de produto.',
    `Mudança apenas cosmética/técnica → node scripts/product-doc-guard/guard.js ack "<motivo curto>" e cite o ack no FEITO.`,
  ].join('\n') } });
}

function collectViolations(cfg, input, st) {
  const docsTouched = new Set(st.docs);
  const impacts = [...st.impacts];

  // União com git: cobre edições via Bash, remoções e renomeações (invisíveis ao PostToolUse).
  for (const e of gitStatusEntries()) {
    if (isDoc(cfg, e.path)) { docsTouched.add(docName(cfg, e.path)); continue; }
    const kind = e.status.startsWith('D') ? 'delete' : e.status.startsWith('R') ? 'rename'
      : (e.status === '??' || e.status.startsWith('A')) ? 'write' : 'edit';
    const text = kind === 'edit' ? gitChangedLines(e.path, false) : '';
    const res = classify(cfg, e.path, kind, text);
    if (res.type !== 'impact') continue;
    for (const h of res.hits) {
      if (!impacts.some((i) => i.file === e.path && i.area === h.area)) impacts.push({ file: e.path, area: h.area, reason: h.reason + ' (git)', docs: h.docs });
    }
  }

  // ack: válido se posterior ao último impacto e à última edição de doc registrados.
  const ack = parseJSON(safeRead(ACK_PATH), null);
  const ackAt = ack && ack.at ? Date.parse(ack.at) : 0;
  const acked = ackAt > 0
    && ackAt >= (st.lastImpactAt ? Date.parse(st.lastImpactAt) : 0)
    && ackAt >= (st.lastDocAt ? Date.parse(st.lastDocAt) : 0);
  if (acked) return { violations: [], acked: true, ack };

  const violations = [];

  // 1) Impacto por área × docs tocados
  const byArea = new Map();
  for (const i of impacts) {
    if (!byArea.has(i.area)) byArea.set(i.area, { docs: i.docs, files: new Set(), reasons: new Set() });
    const g = byArea.get(i.area); g.files.add(i.file); g.reasons.add(i.reason);
  }
  for (const [area, g] of byArea) {
    if (g.docs.some((d) => docsTouched.has(d))) continue;
    const label = (cfg.areas[area] && cfg.areas[area].label) || area;
    violations.push(`[${label}] ${[...g.files].slice(0, 5).join(', ')} mudou (${[...g.reasons].slice(0, 3).join('; ')}) e nenhum destes docs foi atualizado: ${g.docs.map((d) => docPath(cfg, d)).join(' | ')}`);
  }

  // 2) decisions.md: docs citados em linhas novas devem ter mudado nesta sessão
  if (docsTouched.has('decisions.md')) {
    const added = NO_GIT ? '' : gitChangedLines(docPath(cfg, 'decisions.md'), true);
    for (const d of docRefsInText(cfg, added)) {
      if (d !== 'decisions.md' && !docsTouched.has(d)) {
        violations.push(`decisions.md cita ${d} em linhas novas, mas ${docPath(cfg, d)} não mudou nesta sessão. Atualize-o ou escreva "(no change)" na mesma linha da citação.`);
      }
    }
  }

  // 3) PD-NNN citada pelo assistente sem entrada em decisions.md
  if (cfg.checkTranscriptDecisionRefs && input.transcript_path && !NO_GIT) {
    const recorded = recordedPDs(cfg);
    const missing = [...pdRefsInTranscript(input.transcript_path)].filter((p) => !recorded.has(p)).sort();
    if (missing.length) violations.push(`Você citou ${missing.join(', ')} nesta sessão, mas decisions.md não tem essa(s) entrada(s). Registre no formato padrão ou corrija a referência.`);
  }

  return { violations, acked: false, ack };
}

function cmdStop(cfg, input) {
  const st = loadState(input.session_id);
  const { violations } = collectViolations(cfg, input, st);
  if (!violations.length) return;
  if (st.blocks >= cfg.maxBlocksPerSession) {
    process.stderr.write(`product-doc-guard: ${violations.length} pendência(s) seguem abertas após ${st.blocks} bloqueio(s); liberando o encerramento.\n`);
    return;
  }
  st.blocks += 1;
  saveState(st);
  emit({ decision: 'block', reason: [
    `PRODUCT DOC GUARD — documentação de produto inconsistente (${st.blocks}/${cfg.maxBlocksPerSession})`,
    '',
    ...violations.map((v) => '• ' + v),
    '',
    `Antes de encerrar: atualize o(s) doc(s) em ${cfg.docsRoot} NA MESMA TAREFA.`,
    'Decisão local de UI/UX → Decision log no contrato da tela (screen-contracts.md basta). PD em decisions.md só para decisão estrutural de produto.',
    'Se NÃO houve impacto de produto (mudança cosmética/técnica): node scripts/product-doc-guard/guard.js ack "<motivo curto>" e cite o ack no FEITO.',
    'Depois encerre normalmente com FEITO / DECISÃO / ABERTO.',
  ].join('\n') });
}

function cmdAck(reason) {
  if (!reason) { console.error('uso: guard.js ack "<motivo curto>"'); process.exit(1); }
  fs.mkdirSync(STATE_DIR, { recursive: true });
  fs.writeFileSync(ACK_PATH, JSON.stringify({ at: nowISO(), reason }, null, 2));
  console.log(`product-doc-guard: ack registrado — "${reason}". Cite-o no FEITO.`);
}

function cmdStatus(cfg) {
  let files = [];
  try { files = fs.readdirSync(STATE_DIR).filter((f) => f !== 'ack.json').map((f) => path.join(STATE_DIR, f)); } catch { /* none */ }
  files.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  const st = files.length ? parseJSON(safeRead(files[0]), null) : null;
  const ack = parseJSON(safeRead(ACK_PATH), null);
  console.log('product-doc-guard status');
  console.log(`  root:      ${ROOT}`);
  console.log(`  docsRoot:  ${cfg.docsRoot}`);
  console.log(`  state:     ${st ? path.basename(files[0]) : '(nenhum)'}`);
  if (st) {
    console.log(`  impacts:   ${st.impacts.length}  docs tocados: ${st.docs.join(', ') || '-'}  blocks: ${st.blocks}`);
    for (const i of st.impacts.slice(-10)) console.log(`    • ${i.file} [${i.area}] ${i.reason}`);
  }
  console.log(`  ack:       ${ack ? `${ack.at} — ${ack.reason}` : '(nenhum)'}`);
  const { violations } = collectViolations(cfg, {}, st || loadState('status'));
  console.log(`  pendências agora: ${violations.length}`);
  for (const v of violations) console.log(`    • ${v}`);
}

// ---------------------------------------------------------------- selftest
function cmdSelftest() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pdg-'));
  const env = { ...process.env, PRODUCT_DOC_GUARD_STATE_DIR: tmp, PRODUCT_DOC_GUARD_NO_GIT: '1', CLAUDE_PROJECT_DIR: ROOT };
  const sid = 'selftest';
  const run = (cmd, input) => {
    const r = spawnSync(process.execPath, [__filename, cmd], { input: input ? JSON.stringify(input) : '', env, encoding: 'utf8' });
    return { code: r.status, out: r.stdout || '', err: r.stderr || '', json: parseJSON(r.stdout || '', null) };
  };
  const post = (tool_name, tool_input) => run('post-tool', { session_id: sid, hook_event_name: 'PostToolUse', tool_name, tool_input });
  const stop = () => run('stop', { session_id: sid, hook_event_name: 'Stop', stop_hook_active: false });
  const abs = (r) => path.join(ROOT, r);
  const results = []; let failed = 0;
  const check = (name, ok, detail) => { results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !detail ? '' : '  → ' + detail}`); if (!ok) failed++; };
  const cfg = loadConfig();

  // 0) glob + refs (unitário)
  check('glob **/router* casa src/app/router.tsx', globToRegExp('**/router*').test('src/app/router.tsx'));
  check('glob **/nav/** não casa src/navbar.tsx', !globToRegExp('**/nav/**').test('src/navbar.tsx'));
  check('docRefs ignora linha com (no change)', [...docRefsInText(cfg, 'Impacts: journeys.md (no change)\nVer information-architecture.md')].join() === 'information-architecture.md');

  // 1) cosmético fora de área → nada
  let r = post('Edit', { file_path: abs('src/components/Button.tsx'), old_string: 'padding: 16', new_string: 'padding: 20' });
  check('Edit cosmético em componente → sem output', r.code === 0 && r.out === '');
  // 2) cosmético em arquivo de navegação → nada (sem sinal estrutural)
  r = post('Edit', { file_path: abs('src/app/router.tsx'), old_string: 'padding: 16', new_string: 'padding: 20' });
  check('Edit cosmético em router → sem output', r.code === 0 && r.out === '');
  // 3) stop limpo
  r = stop();
  check('Stop sem impactos → libera', r.code === 0 && r.out === '');
  // 4) estrutural em navegação → impacto
  r = post('Edit', { file_path: abs('src/app/router.tsx'), old_string: '// routes', new_string: "{ path: '/intelligence', element: <Intelligence/> }" });
  check('Edit estrutural em router → additionalContext', r.code === 0 && r.json && /information-architecture\.md/.test(r.json.hookSpecificOutput && r.json.hookSpecificOutput.additionalContext || ''));
  // 5) stop → bloqueia (1/2)
  r = stop();
  check('Stop com impacto sem doc → block', r.json && r.json.decision === 'block' && /information-architecture/.test(r.json.reason));
  // 6) doc atualizado → libera
  r = post('Edit', { file_path: abs('docs/product/information-architecture.md'), old_string: 'a', new_string: 'b' });
  check('Edit em docs/product → sem output (registra)', r.code === 0 && r.out === '');
  r = stop();
  check('Stop após doc atualizado → libera', r.code === 0 && r.out === '');
  // 7) nova tela (Write) → impacto; ack → libera
  r = post('Write', { file_path: abs('src/screens/Explorer.tsx'), content: 'export default function Explorer(){return null}' });
  check('Write em screens/ → additionalContext screen-contracts', r.json && /screen-contracts\.md/.test(r.json.hookSpecificOutput && r.json.hookSpecificOutput.additionalContext || ''));
  r = stop();
  check('Stop nova tela sem contrato → block (2/2)', r.json && r.json.decision === 'block' && /screen-contracts/.test(r.json.reason));
  r = run('ack', null); // sem motivo → erro
  check('ack sem motivo → exit 1', r.code === 1);
  const rr = spawnSync(process.execPath, [__filename, 'ack', 'selftest: arquivo de fixture, sem impacto'], { env, encoding: 'utf8' });
  r = stop();
  check('ack + Stop → libera', rr.status === 0 && r.code === 0 && r.out === '');
  // 8) novo impacto após ack → bloqueios esgotados → libera com aviso em stderr
  r = post('Write', { file_path: abs('src/flows/onboarding/Step2.tsx'), content: 'x' });
  r = stop();
  check('maxBlocks atingido → libera com stderr', r.code === 0 && r.out === '' && /liberando/.test(r.err));
  // 9) area scope: qualquer edit em flags → impacto
  const sid2 = 'selftest2';
  r = spawnSync(process.execPath, [__filename, 'post-tool'], { input: JSON.stringify({ session_id: sid2, tool_name: 'Edit', tool_input: { file_path: abs('src/config/feature-flags.ts'), old_string: 'x: true', new_string: 'x: false' } }), env, encoding: 'utf8' });
  check('Edit em feature-flags → impacto scope', /v1-scope\.md/.test(r.stdout));
  // 10) ignore list vence área
  r = post('Write', { file_path: abs('src/pages/Home.test.tsx'), content: 'test' });
  check('Write em *.test.* dentro de pages/ → ignorado', r.out === '');

  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* ignore */ }
  console.log(results.join('\n'));
  console.log(failed ? `\n${failed} FAIL` : '\nALL PASS');
  process.exit(failed ? 1 : 0);
}

// ---------------------------------------------------------------- main
(function main() {
  const cmd = process.argv[2] || '';
  if (cmd === 'selftest') return cmdSelftest();
  const cfg = loadConfig();
  if (!cfg) { if (cmd === 'status' || cmd === 'ack') console.error('product-doc-guard: guard.config.json inválido'); return; }
  try {
    if (cmd === 'ack') return cmdAck(process.argv.slice(3).join(' ').trim());
    if (cmd === 'status') return cmdStatus(cfg);
    const input = parseJSON(readStdin(), {});
    if (cmd === 'post-tool') return cmdPostTool(cfg, input);
    if (cmd === 'stop') return cmdStop(cfg, input);
    console.error('uso: guard.js post-tool | stop | status | ack "<motivo>" | selftest');
  } catch (e) {
    // Nunca travar o trabalho por erro interno do guard.
    process.stderr.write(`product-doc-guard: erro interno ignorado: ${e && e.message}\n`);
  }
})();
