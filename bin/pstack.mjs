#!/usr/bin/env node
// pstack-any: distilled, harness-neutral pstack tooling (cross-platform).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const VERSION = '1.0.0';
const SELF_FILE = fs.realpathSync(fileURLToPath(import.meta.url));
const SELF_DIR = path.dirname(SELF_FILE);

function resolveDir(value, label) {
  const abs = path.resolve(value);
  try {
    return fs.realpathSync(abs);
  } catch {
    process.stderr.write(`pstack: ${label} is not a directory: ${abs}\n`);
    process.exit(1);
  }
}

const PKG_DIR = process.env.PSTACK_HOME
  ? resolveDir(process.env.PSTACK_HOME, 'PSTACK_HOME')
  : path.dirname(SELF_DIR);

function defaultHub() {
  if (process.env.PSTACK_HUB) return path.resolve(process.env.PSTACK_HUB);
  const grand = path.dirname(path.dirname(PKG_DIR));
  if (fs.existsSync(path.join(grand, 'skillhub'))) return grand;
  return path.join(os.homedir(), '.pstack', 'hub');
}

const HUB = defaultHub();
const HOME = os.homedir();
const SKILLS = ['pstack-any', 'pstack-verify', 'pstack-pulse'];
const AGENTS = ['claude', 'codex', 'pi', 'agents', 'codebuddy', 'opencode'];

const die = (msg) => {
  process.stderr.write(`pstack: ${msg}\n`);
  process.exit(1);
};
const say = (msg = '') => process.stdout.write(`${msg}\n`);

function agentDir(agent) {
  switch (agent) {
    case 'claude': return path.join(HOME, '.claude', 'skills');
    case 'codex': return path.join(HOME, '.codex', 'skills');
    case 'pi': return path.join(HOME, '.pi', 'agent', 'skills');
    case 'agents': return path.join(HOME, '.agents', 'skills');
    case 'codebuddy': return path.join(HOME, '.codebuddy', 'skills');
    case 'opencode': return path.join(HOME, '.config', 'opencode', 'skill');
    default: return null;
  }
}

function isAgent(value) {
  return AGENTS.includes(value);
}

function usage() {
  say(`usage: pstack <command> [args]

  install [agent..]          link the three core package skills into each
                             agent's skill directory and put \`pstack\` on PATH
                             options: --dry-run  --agents a,b
  sync                       repair existing links so they point at this package
                             options: --dry-run
  status                     skill-by-agent link table
  doctor                     missing skills, broken or stale links, PATH
  uninstall [agent..]        remove the links; package files stay

  verify init [repo]         generate <repo>/.pstack/verify-<app>/ with a
                             runnable scripts/verify.sh
                             options: --name <app>  --force  --dry-run
  verify run [repo]          run the generated verify.sh

  pulse <query>              fetch usage signal from X and GitHub, write a digest
                             options: --source x|github|all  --limit N
                                      --from <file.json>  --out <dir>
  rules install [claude|cursor|all] [--budget large|medium|small] [--dry-run]
  panel                      resolve the review panel from models.json and
                             print the distinct model ids and families
                             options: --hosts

  principles [name]          print the distilled principles
  playbook [name]            list playbooks, or print one
  route <sentence>           show which understanding skill the entry routes to
                             (--test runs the six trigger checks;
                              --check-paths also fails if the target is missing)
  route --playbook <sentence>  show which playbook the entry routes to
                             (--playbook --test runs eight routing checks)
  brief [kind]               print a goal brief template
  harness [name]             list adapters, or print one
  lint                       fail if a skill carries a harness-specific name
  version

agents: claude codex pi agents codebuddy opencode`);
}

function isDirectory(p) {
  try { return fs.statSync(p).isDirectory(); } catch { return false; }
}

function isSymlink(p) {
  try { return fs.lstatSync(p).isSymbolicLink(); } catch { return false; }
}

function exists(p) {
  try { fs.lstatSync(p); return true; } catch { return false; }
}

function samePath(a, b) {
  const left = path.resolve(a);
  const right = path.resolve(b);
  return process.platform === 'win32'
    ? left.toLowerCase() === right.toLowerCase()
    : left === right;
}

function readText(file) {
  return fs.readFileSync(file, 'utf8');
}

function writeText(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, 'utf8');
}

function packageSkillDir(name) {
  return path.join(PKG_DIR, 'skills', name);
}

function packageSkillFile(name) {
  return path.join(packageSkillDir(name), 'SKILL.md');
}

function installedSkillFile(name) {
  const local = packageSkillFile(name);
  if (fs.existsSync(local)) return local;
  const hubFile = path.join(HUB, name, 'SKILL.md');
  if (fs.existsSync(hubFile)) return hubFile;
  return null;
}

function listPackageSkills() {
  const dir = path.join(PKG_DIR, 'skills');
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return []; }
  return entries
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(dir, e.name, 'SKILL.md')))
    .map((e) => e.name)
    .sort();
}

function copyDir(src, dst) {
  fs.rmSync(dst, { recursive: true, force: true });
  fs.cpSync(src, dst, { recursive: true });
}

function linkOne(name, agent) {
  const ad = agentDir(agent);
  if (!ad) die(`unknown agent: ${agent}`);
  const target = packageSkillDir(name);
  if (!fs.existsSync(path.join(target, 'SKILL.md'))) die(`missing package skill: ${target}`);
  fs.mkdirSync(ad, { recursive: true });
  const link = path.join(ad, name);

  if (isSymlink(link)) {
    let current = fs.readlinkSync(link);
    if (!path.isAbsolute(current)) current = path.resolve(ad, current);
    if (samePath(current, target)) return;
    fs.rmSync(link, { force: true });
  } else if (exists(link)) {
    const backup = path.join(HOME, '.pstack', 'replaced', `${agent}-${name}-${Math.floor(Date.now() / 1000)}`);
    fs.mkdirSync(path.dirname(backup), { recursive: true });
    fs.renameSync(link, backup);
    say(`moved existing real dir ${link} -> ${backup}`);
  }

  if (process.platform === 'win32') {
    try {
      fs.symlinkSync(target, link, 'junction');
    } catch {
      copyDir(target, link);
      say(`copied instead of junction ${link}`);
    }
  } else {
    fs.symlinkSync(target, link, 'dir');
  }
}

function relinkOne(name, agent) {
  const ad = agentDir(agent);
  const target = packageSkillDir(name);
  const link = path.join(ad, name);
  fs.rmSync(link, { force: true });
  fs.symlinkSync(target, link, process.platform === 'win32' ? 'junction' : 'dir');
}

function cmdInstall(args) {
  let dry = false;
  let agents = [];
  while (args.length) {
    const value = args.shift();
    if (value === '--dry-run') dry = true;
    else if (value === '--no-deploy') { /* compatibility */ }
    else if (value === '--agents') agents.push(...(args.shift() || '').split(',').filter(Boolean));
    else if (value.startsWith('--agents=')) agents.push(...value.slice(9).split(',').filter(Boolean));
    else if (value.startsWith('-')) die(`unknown option: ${value}`);
    else agents.push(value);
  }
  if (!agents.length) agents = [...AGENTS];
  for (const agent of agents) if (!isAgent(agent)) die(`unknown agent: ${agent}`);
  if (!isDirectory(path.join(PKG_DIR, 'skills'))) die(`missing skills directory: ${path.join(PKG_DIR, 'skills')}`);
  for (const name of SKILLS) {
    if (!fs.existsSync(packageSkillFile(name))) die(`missing package skill: ${name}`);
  }

  if (dry) {
    say(`package: ${PKG_DIR}`);
    say(`would link: ${SKILLS.join(' ')}`);
    say(`would link to: ${agents.join(' ')}`);
    say(`would symlink: ${path.join(HOME, '.local', 'bin', 'pstack')} -> ${path.join(SELF_DIR, 'pstack')}`);
    return 0;
  }

  for (const agent of agents) {
    for (const name of SKILLS) linkOne(name, agent);
    say(`linked ${SKILLS.length} skills -> ${agent}`);
  }

  if (process.platform === 'win32') {
    say(`note: Windows: add ${SELF_DIR} to PATH or run pstack.cmd from this directory`);
  } else {
    const binDir = path.join(HOME, '.local', 'bin');
    const cli = path.join(binDir, 'pstack');
    fs.mkdirSync(binDir, { recursive: true });
    if (isSymlink(cli) || !exists(cli)) {
      fs.rmSync(cli, { force: true });
      fs.symlinkSync(path.join(SELF_DIR, 'pstack'), cli);
      say(`pstack -> ${cli}`);
    } else {
      say(`note: ${cli} exists and is not a symlink; left alone`);
    }
  }
  say('done. open a new agent session for the skills to load.');
  return 0;
}

function cmdSync(args) {
  let dry = false;
  while (args.length) {
    const value = args.shift();
    if (value === '--dry-run') dry = true;
    else die(`unknown option: ${value}`);
  }
  let bad = 0;
  let linked = 0;
  for (const name of SKILLS) {
    if (!fs.existsSync(packageSkillFile(name))) {
      say(`MISSING package skill: ${name}`);
      bad += 1;
    }
  }
  for (const agent of AGENTS) {
    const ad = agentDir(agent);
    if (!isDirectory(ad)) continue;
    for (const name of SKILLS) {
      const target = packageSkillDir(name);
      const link = path.join(ad, name);
      if (!isSymlink(link)) continue;
      linked += 1;
      if (dry) {
        let current = fs.readlinkSync(link);
        if (!path.isAbsolute(current)) current = path.resolve(ad, current);
        if (!samePath(current, target)) say(`would relink ${agent}/${name}`);
      } else {
        relinkOne(name, agent);
        if (!fs.existsSync(link)) {
          say(`BROKEN ${agent}/${name}`);
          bad += 1;
        }
      }
    }
  }
  if (bad === 0) {
    if (dry) say('sync: dry run, nothing written');
    else if (linked === 0) say('sync: nothing installed (run: pstack install)');
    else say(`sync: ok (${SKILLS.length} skills, links resolve)`);
  } else {
    say(`sync: ${bad} problem(s)`);
  }
  return bad;
}

function cmdStatus() {
  let header = 'skill'.padEnd(16) + ' ' + 'package'.padEnd(8);
  for (const agent of AGENTS) header += ' ' + agent.padEnd(10);
  say(header);
  for (const name of SKILLS) {
    const state = fs.existsSync(packageSkillFile(name)) ? 'ok' : 'missing';
    let line = name.padEnd(16) + ' ' + state.padEnd(8);
    for (const agent of AGENTS) {
      const ad = agentDir(agent);
      const link = path.join(ad, name);
      let cell = '-';
      if (isSymlink(link) && fs.existsSync(link)) cell = 'ok';
      else if (isSymlink(link)) cell = 'BROKEN';
      else if (exists(link)) cell = 'real-dir';
      line += ' ' + cell.padEnd(10);
    }
    say(line);
  }
}

function whichPstack() {
  const pathValue = process.env.PATH || '';
  const names = process.platform === 'win32'
    ? ['pstack.cmd', 'pstack.exe', 'pstack']
    : ['pstack'];
  for (const dir of pathValue.split(path.delimiter)) {
    if (!dir) continue;
    for (const name of names) {
      const file = path.join(dir, name);
      if (fs.existsSync(file)) return file;
    }
  }
  return null;
}

function cmdDoctor() {
  let bad = 0;
  if (!isDirectory(path.join(PKG_DIR, 'skills'))) {
    say(`missing package skills: ${path.join(PKG_DIR, 'skills')}`);
    return 1;
  }
  for (const name of SKILLS) {
    if (!fs.existsSync(packageSkillFile(name))) {
      say(`MISSING package skill: ${name}`);
      bad += 1;
    }
    const expected = packageSkillDir(name);
    for (const agent of AGENTS) {
      const ad = agentDir(agent);
      const link = path.join(ad, name);
      if (!isSymlink(link)) continue;
      let target = fs.readlinkSync(link);
      if (!path.isAbsolute(target)) target = path.resolve(ad, target);
      if (!fs.existsSync(link)) {
        say(`BROKEN ${agent}/${name} -> ${target}`);
        bad += 1;
      } else if (!samePath(target, expected)) {
        say(`MISLINK ${agent}/${name} -> ${target}`);
        bad += 1;
      }
    }
  }
  const found = whichPstack();
  say(found ? `path: pstack=${found}` : 'path: pstack not on PATH');
  say(process.env.X_BEARER_TOKEN ? 'x: token set' : 'x: no X_BEARER_TOKEN (pulse will skip X)');
  say(bad === 0 ? 'doctor: ok' : `doctor: ${bad} problem(s)`);
  return bad;
}

function cmdUninstall(args) {
  let agents = args.length ? args : [...AGENTS];
  for (const agent of agents) {
    if (!isAgent(agent)) die(`unknown agent: ${agent}`);
    const ad = agentDir(agent);
    for (const name of SKILLS) {
      const link = path.join(ad, name);
      if (isSymlink(link)) {
        fs.rmSync(link, { force: true });
        say(`unlinked ${name} from ${agent}`);
      }
    }
  }
  return 0;
}

function readModels() {
  const file = path.join(PKG_DIR, 'models.json');
  if (!fs.existsSync(file)) die(`missing ${file}`);
  return JSON.parse(readText(file));
}

function cmdPanel(args) {
  const models = readModels();
  if (args[0] === '--hosts') {
    say('host\tselectable\tmodels\tsource');
    for (const [host, value] of Object.entries(models.hosts || {})) {
      say(`${host}\t${String(value.selectable)}\t${(value.models || []).length}\t${value.source}`);
    }
    return 0;
  }
  const seats = (models.panel && models.panel.seats) || [];
  if (!seats.length) {
    say('panel: 0 seats configured in models.json');
    return 1;
  }
  say('seat\thost\tfamily\tmodel');
  seats.forEach((seat, index) => {
    say(`${index + 1}\t${seat.host}\t${seat.family}\t${seat.id}`);
  });

  const families = [...new Set(seats.map((s) => s.family))];
  const ids = [...new Set(seats.map((s) => s.id))];
  const min = models.panel.min_families ?? 3;
  say(`distinct model ids: ${ids.length}`);
  say(`distinct families: ${families.length}/${min}`);
  const host = (name) => (models.hosts || {})[name] || {};
  const usable = seats.filter((s) => host(s.host).selectable === true || host(s.host).session_selectable === true).length;
  say(`usable seats: ${usable}/${ids.length}`);
  if (usable < ids.length) {
    say('note: at least one seat host has no confirmed model selection; record the returned model id on the first real panel run');
  }
  const percall = seats.filter((s) => host(s.host).selectable === true).length;
  if (percall < usable) {
    say(`note: ${usable - percall} seat(s) are chosen at session start, not per call; run separate sessions and record each returned model id`);
  }
  if (families.length < min) {
    const have = families.slice().sort().join(' ') + ' ';
    const catalog = models.panel.catalog_families || [];
    const missing = catalog
      .filter((family) => !families.includes(family))
      .sort()
      .map((family) => `${family} `)
      .join('');
    say(`panel: ${families.length}/${min}, have: ${have}; missing: ${missing || 'unknown'}`);
    say('do not run this as a multi-model panel; report the shortfall instead');
    return 1;
  }
  return 0;
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

function dateOnly(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function timeOnly(date = new Date()) {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

function stamp(date = new Date()) {
  return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}T${pad2(date.getHours())}${pad2(date.getMinutes())}${pad2(date.getSeconds())}`;
}

function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

function readJson(file) {
  try { return JSON.parse(readText(file)); } catch { return null; }
}

function detectStack(repo) {
  const build = [];
  const test = [];
  const lint = [];
  let dev = '';
  const notes = [];

  if (fs.existsSync(path.join(repo, 'package.json'))) {
    let pm = 'npm';
    if (fs.existsSync(path.join(repo, 'pnpm-lock.yaml'))) pm = 'pnpm';
    if (fs.existsSync(path.join(repo, 'yarn.lock'))) pm = 'yarn';
    if (fs.existsSync(path.join(repo, 'bun.lockb')) || fs.existsSync(path.join(repo, 'bun.lock'))) pm = 'bun';
    const pkg = readJson(path.join(repo, 'package.json')) || {};
    const scripts = pkg.scripts || {};
    if (scripts.build) build.push(pm === 'yarn' ? 'yarn build' : `${pm} run build`);
    if (scripts.test) test.push(pm === 'yarn' ? 'yarn test' : `${pm} run test`);
    if (scripts.lint) lint.push(pm === 'yarn' ? 'yarn lint' : `${pm} run lint`);
    if (scripts.dev) dev = pm === 'yarn' ? 'yarn dev' : `${pm} run dev`;
    else if (scripts.start) dev = pm === 'yarn' ? 'yarn start' : `${pm} run start`;
    notes.push(`- package manager: ${pm}`);
    const portPattern = /^(PORT|VITE_PORT|APP_PORT)=/;
    for (const name of ['.env.example', '.env']) {
      const file = path.join(repo, name);
      if (!fs.existsSync(file)) continue;
      const line = readText(file).split(/\r?\n/).find((row) => portPattern.test(row));
      if (line) {
        notes.push(`- port hint: ${line}`);
        break;
      }
    }
  }

  let python = ['pyproject.toml', 'requirements.txt', 'pytest.ini', 'setup.py']
    .some((name) => fs.existsSync(path.join(repo, name)));
  try {
    if (fs.readdirSync(repo).some((name) => name.endsWith('.py'))) python = true;
  } catch { /* repo is readable, checked earlier */ }
  if (python) {
    const pyproject = path.join(repo, 'pyproject.toml');
    const pyText = fs.existsSync(pyproject) ? readText(pyproject) : '';
    if (fs.existsSync(path.join(repo, 'tests')) || fs.existsSync(path.join(repo, 'pytest.ini')) || pyText.includes('pytest')) {
      test.push('python3 -m pytest -q');
    }
    if (pyText.includes('[build-system]')) {
      build.push('python3 -m build');
      notes.push('- python build needs the `build` package installed');
    }
    notes.push('- python: uses the interpreter on PATH; activate the project venv first if it has one');
  }

  if (fs.existsSync(path.join(repo, 'Cargo.toml'))) {
    build.push('cargo build');
    test.push('cargo test');
  }
  if (fs.existsSync(path.join(repo, 'go.mod'))) {
    build.push('go build ./...');
    test.push('go test ./...');
  }
  if (fs.existsSync(path.join(repo, 'Package.swift'))) {
    build.push('swift build');
    test.push('swift test');
  }
  const makefile = ['Makefile', 'makefile'].map((name) => path.join(repo, name)).find((file) => fs.existsSync(file));
  if (makefile) {
    const text = readText(makefile);
    if (!build.length && /^[a-zA-Z0-9_-]*build[a-zA-Z0-9_-]*:/m.test(text)) build.push('make build');
    if (!test.length && /^[a-zA-Z0-9_-]*test[a-zA-Z0-9_-]*:/m.test(text)) test.push('make test');
  }
  try {
    if (fs.readdirSync(repo).some((name) => name.endsWith('.xcodeproj'))) {
      notes.push('- Xcode project detected; add the simulator build and UI drive commands by hand');
    }
  } catch { /* ignore */ }

  if (!build.length && !test.length && !lint.length) {
    notes.push('- no build or test command detected; fill the script by hand');
  }
  if (!notes.length) notes.push('- none');
  return { build, test, lint, dev, notes };
}

function makeRows(kind, commands) {
  return commands.map((command) => `| ${kind} | \`${command}\` | detected |`).join('\n');
}

function verifyBlock(commands, label) {
  if (!commands.length) return `# no ${label} command detected`;
  return commands
    .map((command, index) => `run ${label}${index ? index + 1 : ''} ${command}`)
    .join('\n');
}

function cmdVerifyInit(args) {
  let repoArg = '.';
  let name = '';
  let force = false;
  let dry = false;
  while (args.length) {
    const value = args.shift();
    if (value === '--name') name = args.shift() || '';
    else if (value.startsWith('--name=')) name = value.slice(7);
    else if (value === '--force') force = true;
    else if (value === '--dry-run') dry = true;
    else if (value.startsWith('-')) die(`unknown option: ${value}`);
    else repoArg = value;
  }
  const repo = path.resolve(repoArg);
  if (!isDirectory(repo)) die(`not a directory: ${repoArg}`);
  const app = path.basename(repo);
  const slug = slugify(name || app);
  if (!slug) die('cannot derive a skill name; pass --name');
  const outdir = path.join(repo, '.pstack', `verify-${slug}`);
  const stack = detectStack(repo);
  const rows = [
    makeRows('build', stack.build),
    makeRows('test', stack.test),
    makeRows('lint', stack.lint),
  ].filter(Boolean).join('\n') || '| - | _none detected_ | - |';

  if (dry) {
    say(`repo: ${repo}`);
    say(`skill: verify-${slug}`);
    say(`out: ${outdir}`);
    say(rows);
    if (stack.dev) say(`dev: ${stack.dev}`);
    for (const note of stack.notes) say(note);
    return 0;
  }
  if (exists(outdir) && !force) die(`${outdir} exists; pass --force to replace it`);
  if (force) fs.rmSync(outdir, { recursive: true, force: true });
  fs.mkdirSync(path.join(outdir, 'scripts'), { recursive: true });
  fs.mkdirSync(path.join(outdir, 'features'), { recursive: true });

  const values = {
    '{{SLUG}}': slug,
    '{{APP}}': app,
    '{{REPO}}': repo,
    '{{DATE}}': dateOnly(),
    '{{VERSION}}': VERSION,
    '{{BUILD_ROWS}}': rows.replace(/\n+$/, ''),
    '{{NOTES}}': stack.notes.join('\n').replace(/\n+$/, ''),
    '{{DEV}}': stack.dev || '_none detected_',
  };
  let skillText = readText(path.join(PKG_DIR, 'templates', 'verify-SKILL.md.tpl'));
  for (const [key, value] of Object.entries(values)) skillText = skillText.split(key).join(value);
  writeText(path.join(outdir, 'SKILL.md'), skillText);

  let scriptText = readText(path.join(PKG_DIR, 'templates', 'verify.sh.tpl'));
  const scriptValues = {
    '{{REPO}}': repo,
    '{{APP}}': app,
    '{{DATE}}': dateOnly(),
    '{{VERSION}}': VERSION,
    '{{BUILD_BLOCK}}': verifyBlock(stack.build, 'build'),
    '{{TEST_BLOCK}}': verifyBlock(stack.test, 'test'),
    '{{LINT_BLOCK}}': verifyBlock(stack.lint, 'lint'),
  };
  for (const [key, value] of Object.entries(scriptValues)) scriptText = scriptText.split(key).join(value);
  const scriptFile = path.join(outdir, 'scripts', 'verify.sh');
  writeText(scriptFile, scriptText);
  if (process.platform !== 'win32') fs.chmodSync(scriptFile, 0o755);

  const featuresFile = path.join(outdir, 'features', 'README.md');
  if (!fs.existsSync(featuresFile)) {
    writeText(featuresFile, `# Feature map

| Feature | File | What proves it works |
| --- | --- | --- |
| TODO(agent) | \`features/<name>.md\` | TODO(agent) |

Seed the top three to five user-facing features. Each file answers: what it is, how a user reaches it,
how to drive it, the observable end state, and gotchas.
`);
  }

  say(`generated ${outdir}`);
  say('  SKILL.md, scripts/verify.sh, features/README.md');
  if (stack.dev) say(`  dev command detected: ${stack.dev}`);
  say('next: fill every TODO(agent) in SKILL.md, then run the script once.');
  return 0;
}

function cmdVerifyRun(args) {
  const repo = path.resolve(args[0] || '.');
  if (!isDirectory(repo)) die(`not a directory: ${args[0] || '.'}`);
  const root = path.join(repo, '.pstack');
  let dirs = [];
  try {
    dirs = fs.readdirSync(root, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && entry.name.startsWith('verify-'))
      .map((entry) => path.join(root, entry.name, 'scripts', 'verify.sh'))
      .filter((file) => fs.existsSync(file))
      .sort();
  } catch { /* no .pstack */ }
  if (!dirs.length) die(`no .pstack/verify-*/scripts/verify.sh under ${repo} (run: pstack verify init ${repo})`);
  say(`running ${dirs[0]}`);
  const run = process.platform === 'win32'
    ? spawnSync('bash', [dirs[0]], { stdio: 'inherit' })
    : spawnSync(dirs[0], [], { stdio: 'inherit' });
  return run.status ?? 1;
}

async function fetchJson(url, headers) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(url, { headers, signal: controller.signal });
    const text = await response.text();
    let data = null;
    try { data = JSON.parse(text); } catch { data = null; }
    return { ok: response.ok, text, data };
  } catch (error) {
    return { ok: false, text: '', data: null, error };
  } finally {
    clearTimeout(timer);
  }
}

function tableText(value) {
  return String(value ?? '')
    .replace(/[\n\r]+/g, ' ')
    .replace(/\|/g, '\\|')
    .slice(0, 200);
}

async function cmdPulse(args) {
  let query = '';
  let source = 'all';
  let limit = 50;
  let from = '';
  let outdir = '';
  while (args.length) {
    const value = args.shift();
    if (value === '--source') source = args.shift() || 'all';
    else if (value.startsWith('--source=')) source = value.slice(9);
    else if (value === '--limit') limit = Number(args.shift() || 50);
    else if (value.startsWith('--limit=')) limit = Number(value.slice(8));
    else if (value === '--from') from = args.shift() || '';
    else if (value.startsWith('--from=')) from = value.slice(7);
    else if (value === '--out') outdir = args.shift() || '';
    else if (value.startsWith('--out=')) outdir = value.slice(6);
    else if (value.startsWith('-')) die(`unknown option: ${value}`);
    else query = value;
  }
  if (!query) die('usage: pstack pulse <query> [--source x|github|all] [--limit N] [--from file.json]');
  if (!['x', 'github', 'all'].includes(source)) die('--source must be x, github, or all');
  if (!Number.isFinite(limit)) die('--limit must be a number');
  limit = Math.max(10, Math.min(100, Math.trunc(limit)));
  const slug = String(query).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').replace(/-+$/, '');
  if (!outdir) outdir = path.join(HOME, '.pstack', 'pulse', `${stamp()}-${slug}`);
  fs.mkdirSync(outdir, { recursive: true });

  let xStatus = 'skipped';
  let ghStatus = 'skipped';
  let xCount = 0;
  let ghCount = 0;
  let xData = null;
  let ghData = null;
  let manualData = null;
  const encoded = encodeURIComponent(query);

  if (from) {
    if (!fs.existsSync(from)) die(`no such file: ${from}`);
    fs.copyFileSync(from, path.join(outdir, 'manual.json'));
    manualData = readJson(from);
    xStatus = 'manual';
    xCount = Array.isArray(manualData) ? manualData.length : ((manualData && manualData.data) || []).length;
  } else {
    if (source === 'x' || source === 'all') {
      if (!process.env.X_BEARER_TOKEN) {
        xStatus = 'skipped (no X_BEARER_TOKEN)';
      } else {
        const url = `https://api.x.com/2/tweets/search/recent?query=${encoded}&max_results=${limit}&tweet.fields=created_at,public_metrics,lang&expansions=author_id&user.fields=username,verified`;
        const result = await fetchJson(url, { Authorization: `Bearer ${process.env.X_BEARER_TOKEN}` });
        if (result.data) {
          writeText(path.join(outdir, 'x.json'), JSON.stringify(result.data, null, 2));
          xData = result.data;
          if (Array.isArray(xData.data)) {
            xCount = xData.data.length;
            xStatus = 'ok';
          } else {
            const detail = xData.detail || xData.title || (xData.errors && xData.errors[0] && xData.errors[0].message) || 'api error';
            xStatus = `error (${String(detail).split(/\r?\n/)[0]})`;
          }
        } else {
          xStatus = 'error (fetch)';
        }
      }
    }
    if (source === 'github' || source === 'all') {
      const headers = { Accept: 'application/vnd.github+json' };
      if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
      const url = `https://api.github.com/search/issues?q=${encoded}&per_page=${limit}&sort=reactions`;
      const result = await fetchJson(url, headers);
      if (result.data) {
        writeText(path.join(outdir, 'github.json'), JSON.stringify(result.data, null, 2));
        ghData = result.data;
        if (Array.isArray(ghData.items)) {
          ghCount = ghData.items.length;
          ghStatus = 'ok';
        } else {
          ghStatus = `error (${String(ghData.message || 'api error').split(/\r?\n/)[0]})`;
        }
      } else {
        ghStatus = 'error (fetch)';
      }
    }
  }

  const lines = [];
  lines.push(`# pulse: ${query}`, '');
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  lines.push(`- generated: ${dateOnly()} ${timeOnly()} ${tz}`);
  if (xStatus === 'ok' || xStatus === 'manual') lines.push(`- x: ${xStatus} (${xCount} items)`);
  else lines.push(`- x: ${xStatus}`);
  if (ghStatus === 'ok') lines.push(`- github: ok (${ghCount} items)`);
  else lines.push(`- github: ${ghStatus}`);
  lines.push('');

  if (xData) {
    const users = (xData.includes && xData.includes.users) || [];
    const rows = (xData.data || [])
      .map((tweet) => {
        const author = users.find((user) => user.id === tweet.author_id) || {};
        return {
          likes: (tweet.public_metrics && tweet.public_metrics.like_count) || 0,
          user: author.username || 'unknown',
          date: (tweet.created_at || '').slice(0, 10),
          text: tableText(tweet.text),
          url: `https://x.com/${author.username || 'i'}/status/${tweet.id}`,
        };
      })
      .sort((a, b) => b.likes - a.likes)
      .slice(0, limit);
    lines.push('## X, by likes', '', '| likes | author | date | text | link |', '| --- | --- | --- | --- | --- |');
    for (const row of rows) lines.push(`| ${row.likes} | @${row.user} | ${row.date} | ${row.text} | ${row.url} |`);
    lines.push('');
  }
  if (ghData) {
    const rows = (ghData.items || [])
      .map((item) => ({
        state: item.state,
        title: tableText(item.title),
        comments: item.comments,
        reactions: (item.reactions && item.reactions.total_count) || 0,
        created: (item.created_at || '').slice(0, 10),
        url: item.html_url,
      }))
      .sort((a, b) => b.reactions - a.reactions)
      .slice(0, limit);
    lines.push('## GitHub issues, by reactions', '', '| state | title | comments | reactions | created | link |', '| --- | --- | --- | --- | --- | --- |');
    for (const row of rows) lines.push(`| ${row.state} | ${row.title} | ${row.comments} | ${row.reactions} | ${row.created} | ${row.url} |`);
    lines.push('');
  }
  if (manualData) {
    const rows = Array.isArray(manualData) ? manualData : (manualData.data || []);
    lines.push('## Manual input', '', '| source | author | date | text | link |', '| --- | --- | --- | --- | --- |');
    for (const row of rows) {
      lines.push(`| ${row.source || 'manual'} | ${row.author || row.user || '?'} | ${row.date || row.created_at || ''} | ${tableText(row.text)} | ${row.url || ''} |`);
    }
    lines.push('');
  }
  lines.push(
    '## Buckets',
    '',
    '| bucket | test |',
    '| --- | --- |',
    '| recurring, independent | 3+ unrelated users report the same effect |',
    '| single report | one user, one setup, no corroboration |',
    '| vendor claim | author or seller, no runnable artifact |',
    '| reproduced locally | you ran it and saw the effect |',
    '',
    'Only the first and last justify changing a default. Then write the adoption brief in the pstack-pulse skill.',
  );
  const digest = path.join(outdir, 'digest.md');
  writeText(digest, lines.join('\n'));
  say(`digest: ${digest}`);
  if (xStatus === 'skipped (no X_BEARER_TOKEN)') say(`note: X not read (no X_BEARER_TOKEN). github: ${ghStatus}.`);
  if (xStatus.includes('ok') || xStatus.includes('manual') || ghStatus.includes('ok')) return 0;
  say('no source returned data');
  return 3;
}

function cmdRules(args) {
  const sub = args.shift();
  if (sub !== 'install') die('usage: pstack rules install [claude|cursor|all] [--budget large|medium|small] [--dry-run]');
  let target = 'all';
  let budget = 'large';
  let dry = false;
  while (args.length) {
    const value = args.shift();
    if (value === '--budget') budget = args.shift() || 'large';
    else if (value.startsWith('--budget=')) budget = value.slice(9);
    else if (value === '--dry-run') dry = true;
    else if (value.startsWith('-')) die(`unknown option: ${value}`);
    else target = value;
  }
  if (!['large', 'medium', 'small'].includes(budget)) die('--budget must be large, medium, or small');
  if (!['claude', 'cursor', 'all'].includes(target)) die('target must be claude, cursor, or all');
  const levels = {
    large: { hi: 'xhigh', mid: 'high' },
    medium: { hi: 'high', mid: 'medium' },
    small: { hi: 'medium', mid: 'low' },
  };
  const { hi, mid } = levels[budget];
  const writeRule = (file, kind) => {
    let body;
    if (kind === 'claude') {
      body = `# pstack-any model roles (generated ${dateOnly()})
# budget: ${budget} (${hi})
# One line per role. Delete a line to use the skill default.
# \`inherit-parent\` runs the role on the session model.
feature, refactoring: opus ${hi}
bug-fix: opus ${hi}
perf-issue: opus ${hi}
judgment and prose: opus ${hi}
verification: opus ${mid}
swarm workers: opus ${mid}
review panel: opus ${mid}, sonnet ${mid}`;
    } else if (kind === 'cursor') {
      body = `---
description: pstack-any per-role model choices
alwaysApply: true
---
# pstack-any model roles (generated ${dateOnly()})
# budget: ${budget} (${hi})
# One line per role. Delete a line to use the skill default.
# \`inherit-parent\` runs the role on the parent chat model.
feature, refactoring: inherit-parent ${hi}
bug-fix: inherit-parent ${hi}
perf-issue: inherit-parent ${hi}
judgment and prose: inherit-parent ${hi}
verification: inherit-parent ${mid}
swarm workers: inherit-parent ${mid}
review panel: inherit-parent ${mid}`;
    } else {
      body = `# pstack-any model roles (generated ${dateOnly()})
# budget: ${budget} (${hi})
# Harness-neutral fallback for agents with no per-role rule file.
feature, refactoring: inherit-parent
bug-fix: inherit-parent
perf-issue: inherit-parent
judgment and prose: inherit-parent
verification: inherit-parent
swarm workers: inherit-parent
review panel: inherit-parent`;
    }
    if (dry) {
      say(`--- would write ${file}`);
      say(body);
      return;
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    writeText(file, body + '\n');
    say(`wrote ${file}`);
  };
  if (target === 'claude' || target === 'all') writeRule(path.join(HOME, '.claude', 'rules', 'pstack-models.md'), 'claude');
  if (target === 'cursor' || target === 'all') writeRule(path.join(HOME, '.cursor', 'rules', 'pstack-any.mdc'), 'cursor');
  writeRule(path.join(HOME, '.pstack', 'models.md'), 'generic');
  return 0;
}

function principleFile() {
  const primary = path.join(packageSkillDir('pstack-any'), 'references', 'principles.md');
  if (fs.existsSync(primary)) return primary;
  const legacy = path.join(packageSkillDir('pstack-any'), 'PRINCIPLES.md');
  if (fs.existsSync(legacy)) return legacy;
  die(`missing ${primary}`);
}

function cmdPrinciples(args) {
  const file = principleFile();
  const lines = readText(file).split(/\r?\n/);
  if (!args.length) {
    say(lines.join('\n'));
    return 0;
  }
  const needle = args[0].toLowerCase();
  const index = lines.findIndex((line) => line.toLowerCase().includes(needle));
  if (index < 0) die(`no principle matching: ${args[0]}`);
  const chunk = lines.slice(index, index + 4);
  say(chunk.map((line, offset) => `${index + offset + 1}${offset ? '-' : ':'}${line}`).join('\n'));
  return 0;
}

function playbookFile() {
  const primary = path.join(packageSkillDir('pstack-any'), 'references', 'playbooks.md');
  if (fs.existsSync(primary)) return primary;
  const legacy = path.join(packageSkillDir('pstack-any'), 'PLAYBOOKS.md');
  if (fs.existsSync(legacy)) return legacy;
  die(`missing ${primary}`);
}

function cmdPlaybook(args) {
  const file = playbookFile();
  const lines = readText(file).split(/\r?\n/);
  if (!args.length) {
    say(lines.filter((line) => line.startsWith('## ')).map((line) => line.slice(3)).join('\n'));
    return 0;
  }
  const heading = `## ${args[0]}`;
  const start = lines.indexOf(heading);
  if (start < 0) die(`no playbook: ${args[0]}`);
  const body = [];
  for (let index = start + 1; index < lines.length; index += 1) {
    if (lines[index].startsWith('## ')) break;
    body.push(lines[index]);
  }
  const text = body.join('\n').replace(/\n+$/, '');
  if (!text) die(`no playbook: ${args[0]}`);
  say(text);
  return 0;
}

function routeName(sentence) {
  const q = String(sentence).toLowerCase();
  if (/为什么|为何|当初|why|决策/.test(q)) return 'why';
  if (/怎么跑|怎么工作|怎么实现|该放哪|哪个包|哪一层|架构|how does|how do|how is/.test(q)) return 'how';
  if (/复述|理解对|我的意思|in your own words/.test(q)) return 'in-your-own-words';
  if (/讲懂|教会|teach|解释给/.test(q)) return 'teach';
  if (/行话|术语|专业词|怎么称呼|reframe/.test(q)) return 'reframe';
  if (/做得更深|深化|sharpen|重写.*prompt/.test(q)) return 'sharpen';
  return null;
}

function playbookName(sentence) {
  const q = String(sentence).toLowerCase();
  if (/bug|报错|崩溃|坏了|不工作|复现|crash|broken/.test(q)) return 'bug-fix';
  if (/性能|变慢|太慢|延迟|耗时|perf/.test(q)) return 'perf-issue';
  if (/重构|refactor|行为不变|结构调整/.test(q)) return 'refactoring';
  if (/新功能|加功能|新增功能|feature/.test(q)) return 'feature';
  if (/对比|评测|评估|哪个好|eval/.test(q)) return 'eval';
  if (/原型|prototype|试做|验证设计/.test(q)) return 'prototype';
  if (/盯|babysit|review thread/.test(q)) return 'babysit';
  if (/进程|内存|线上|运行时|forensics/.test(q)) return 'runtime-forensics';
  if (/接手|上次|继续之前|pickup/.test(q)) return 'session-pickup';
  if (/上线|发布|合入主干|ship/.test(q)) return 'shipping';
  if (/开pr|提交pr|open a pr/.test(q)) return 'opening-a-pr';
  if (/一直跑|不要停|自动跑完|autonomous/.test(q)) return 'autonomous-run';
  if (/多阶段|分阶段|排期|multi-phase/.test(q)) return 'multi-phase-plan';
  if (/暂停|先停|保存进度|pause/.test(q)) return 'pause-safely';
  if (/技能|skill/.test(q)) return 'authoring-a-skill';
  if (/指标|分数|刷分|hillclimb/.test(q)) return 'hillclimb';
  if (/查清|搞清|怎么回事|为什么|调查|investigat/.test(q)) return 'investigation';
  return null;
}

function cmdRoute(args) {
  let playbook = false;
  let test = false;
  let check = false;
  while (args.length) {
    const value = args[0];
    if (value === '--playbook') playbook = true;
    else if (value === '--test') test = true;
    else if (value === '--check-paths') check = true;
    else if (value === '--') { args.shift(); break; }
    else if (value.startsWith('-')) die(`unknown option: ${value}`);
    else break;
    args.shift();
  }

  if (playbook) {
    if (test) {
      const cases = [
        ['修一下登录崩溃的 bug', 'bug-fix'],
        ['这个接口性能太慢', 'perf-issue'],
        ['把结构重构成两层', 'refactoring'],
        ['加一个新功能支持导出', 'feature'],
        ['对比两个 prompt 哪个好', 'eval'],
        ['先写个原型验证这个设计', 'prototype'],
        ['线上进程内存一直涨', 'runtime-forensics'],
        ['接手上次没做完的活', 'session-pickup'],
      ];
      let bad = 0;
      for (const [sentence, want] of cases) {
        const got = playbookName(sentence) || 'none';
        if (got === want) say(`PASS ${want}  <- ${sentence}`);
        else {
          say(`FAIL want=${want} got=${got}  <- ${sentence}`);
          bad += 1;
        }
      }
      say(bad === 0 ? `playbook-route: ${cases.length}/${cases.length}` : `playbook-route: ${bad} failure(s)`);
      return bad;
    }
    if (!args.length) die('usage: pstack route --playbook <sentence> | pstack route --playbook --test');
    const out = playbookName(args.join(' '));
    if (!out) {
      say('none; no playbook matched. Run investigation first, then re-route.');
      return 0;
    }
    say(out);
    return 0;
  }

  if (test) {
    const cases = [
      ['为什么当初选这个方案', 'why'],
      ['这个模块该放哪个包', 'how'],
      ['我要做的其实是 X，你复述一下', 'in-your-own-words'],
      ['讲懂我这套调度', 'teach'],
      ['这行话怎么说', 'reframe'],
      ['这活怎么做得更深', 'sharpen'],
    ];
    let bad = 0;
    for (const [sentence, want] of cases) {
      const got = routeName(sentence);
      if (got !== want) {
        say(`FAIL want=${want} got=${got || 'none'}  <- ${sentence}`);
        bad += 1;
      } else if (check && !installedSkillFile(want)) {
        say(`FAIL ${want} (该技能未安装 / skill not installed)  <- ${sentence}`);
        bad += 1;
      } else {
        say(`PASS ${want}  <- ${sentence}`);
      }
    }
    if (check) {
      const entry = packageSkillFile('pstack-any');
      const refs = [...new Set(readText(entry).match(/references\/[A-Za-z0-9._-]+\.md/g) || [])];
      for (const ref of refs) {
        if (!fs.existsSync(path.join(packageSkillDir('pstack-any'), ref))) {
          say(`FAIL ${ref} (引用文件不存在 / missing reference)`);
          bad += 1;
        }
      }
    }
    say(bad === 0 ? 'route: 6/6' : `route: ${bad} failure(s)`);
    return bad;
  }

  if (!args.length) die('usage: pstack route <sentence> | pstack route --test [--check-paths] | pstack route --playbook <sentence> | pstack route --playbook --test');
  const name = routeName(args.join(' '));
  if (!name) {
    say('none; no understanding skill matched; route with PLAYBOOKS.md');
    return 0;
  }
  const file = installedSkillFile(name);
  if (!file) {
    say(`${name}\t该技能未安装 (skill not installed)`);
    return 1;
  }
  say(`${name}\t${file}`);
  return 0;
}

function cmdHarness(args) {
  const dir = path.join(PKG_DIR, 'adapters');
  if (!args.length) {
    say('adapters:');
    let files = [];
    try { files = fs.readdirSync(dir).filter((name) => name.endsWith('.md')).sort(); } catch { /* none */ }
    for (const file of files) say(`  ${file.slice(0, -3)}`);
    say('usage: pstack harness <name>');
    return 0;
  }
  const name = args[0];
  let files = [];
  try { files = fs.readdirSync(dir).sort(); } catch { /* none */ }
  const match = files.find((file) => file === `${name}.md`) || files.find((file) => file.startsWith(name));
  if (!match) die(`no adapter: ${name}`);
  process.stdout.write(readText(path.join(dir, match)));
  return 0;
}

function cmdBrief() {
  say(`# Goal brief

1. Goal: what is broken, or what you want. One sentence.
2. Done when: a checkable predicate. pass/fail, not "better".
3. Evidence I want: the command output, artifact path, or before/after number.
4. Known: repro steps, error line, job id, links.
5. Constraints: "reproduce first", "do not change behaviour", "do not deploy".

Leave out: how to do it, and your guessed cause.

Examples

  /pstack the CSV export drops the last row after a retry, job 4812. Reproduce first, then fix.
  Done when a 60k-row fixture exports every row. Show me row counts before and after.

  /pstack new task. Why does the cache survive logout? Do not change code.

  /pstack I am going to bed. Keep going until every fixture passes. Keep a decision log.`);
  return 0;
}

function cmdLint() {
  let bad = 0;
  const deny = ['\\.cursor', '\\.mdc', 'subagent_type', 'AskQuestion', 'Bugbot', 'Automations', '/loop', 'Task tool', 'poteto-agent'];
  const core = ['pstack-any', 'pstack-verify', 'pstack-pulse'];
  for (const name of listPackageSkills()) {
    const file = packageSkillFile(name);
    const text = readText(file);
    const match = text.match(/^name: *(.*)$/m);
    const expected = match ? match[1] : '';
    if (name !== expected) {
      say(`LINT frontmatter name '${expected}' != directory '${name}' (${file})`);
      bad = 1;
    }
    if (!core.includes(name)) continue;
    const lines = text.split(/\r?\n/);
    for (const term of deny) {
      const re = new RegExp(term);
      const hit = lines.some((line) => re.test(line) && !/HARNESS\.md|Skip(ped)? in/.test(line));
      if (hit) {
        say(`LINT harness term /${term}/ in ${file}`);
        bad = 1;
      }
    }
  }
  say(bad === 0 ? 'lint: ok' : `lint: ${bad} issue(s)`);
  return bad;
}

async function main() {
  const args = process.argv.slice(2);
  const command = args.shift() || '';
  switch (command) {
    case 'install': return cmdInstall(args);
    case 'sync': return cmdSync(args);
    case 'uninstall': return cmdUninstall(args);
    case 'status': cmdStatus(); return 0;
    case 'doctor': return cmdDoctor();
    case 'verify': {
      const sub = args.shift();
      if (sub === 'init') return cmdVerifyInit(args);
      if (sub === 'run') return cmdVerifyRun(args);
      die('usage: pstack verify init|run');
      break;
    }
    case 'pulse': return cmdPulse(args);
    case 'rules': return cmdRules(args);
    case 'panel': return cmdPanel(args);
    case 'principles': return cmdPrinciples(args);
    case 'playbook': return cmdPlaybook(args);
    case 'route': return cmdRoute(args);
    case 'brief': return cmdBrief();
    case 'harness': return cmdHarness(args);
    case 'lint': return cmdLint();
    case 'version':
    case '--version':
    case '-v':
      say(`pstack-any ${VERSION}`);
      return 0;
    case '':
    case '-h':
    case '--help':
    case 'help':
      usage();
      return 0;
    default:
      usage();
      return 2;
  }
}

main().then((code) => {
  process.exit(code ?? 0);
}).catch((error) => {
  process.stderr.write(`pstack: ${error && error.message ? error.message : error}\n`);
  process.exit(1);
});
