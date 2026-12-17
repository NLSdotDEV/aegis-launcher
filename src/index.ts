#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type ParsedCommand =
  | { kind: 'new'; projectName: string; install: boolean }
  | { kind: 'help' }
  | { kind: 'version' }
  | { kind: 'error' };

function printUsage(): void {
  console.log('Usage:');
  console.log('  aegis new <project-name> [--no-install]');
  console.log(
    '  npx @nlsdotdev-aegis/launcher new <project-name> [--no-install]',
  );
}

function readVersion(): string {
  const pkgPath = path.resolve(__dirname, '..', 'package.json');
  const raw = fs.readFileSync(pkgPath, 'utf8');
  return (JSON.parse(raw) as { version?: string }).version ?? '0.0.0';
}

function parseArgs(argv: string[]): ParsedCommand {
  let install = true;
  const positional: string[] = [];

  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') {
      return { kind: 'help' };
    }
    if (arg === '--version' || arg === '-v') {
      return { kind: 'version' };
    }
    if (arg === '--no-install') {
      install = false;
      continue;
    }
    if (arg.startsWith('-')) {
      console.error(`Unknown option: ${arg}`);
      return { kind: 'error' };
    }
    positional.push(arg);
  }

  if (positional.length === 0) {
    return { kind: 'error' };
  }

  const [command, ...rest] = positional;

  if (command === 'help') {
    return { kind: 'help' };
  }

  if (command !== 'new') {
    console.error(`Unknown command: ${command}`);
    return { kind: 'error' };
  }

  if (rest.length === 0 || !rest[0].trim()) {
    console.error('Missing required argument: <project-name>');
    return { kind: 'error' };
  }

  if (rest.length > 1) {
    console.error(`Unexpected argument: ${rest[1]}`);
    return { kind: 'error' };
  }

  return { kind: 'new', projectName: rest[0].trim(), install };
}

function resolveTemplateDir(): string {
  // dist/index.js -> ../bin/templates/default
  return path.resolve(__dirname, '..', 'bin', 'templates', 'default');
}

function ensureEmptyTargetDir(targetDir: string): void {
  if (fs.existsSync(targetDir)) {
    const entries = fs.readdirSync(targetDir);
    if (entries.length > 0) {
      throw new Error(
        `Target directory "${targetDir}" already exists and is not empty.`,
      );
    }
  } else {
    fs.mkdirSync(targetDir, { recursive: true });
  }
}

function copyTemplate(
  templateDir: string,
  targetDir: string,
  packageName: string,
): void {
  fs.cpSync(templateDir, targetDir, { recursive: true });

  const gitignoreSrc = path.join(targetDir, '_gitignore');
  const gitignoreDest = path.join(targetDir, '.gitignore');
  if (fs.existsSync(gitignoreSrc)) {
    fs.renameSync(gitignoreSrc, gitignoreDest);
  }

  const pkgPath = path.join(targetDir, 'package.json');
  if (fs.existsSync(pkgPath)) {
    const raw = fs.readFileSync(pkgPath, 'utf8');
    fs.writeFileSync(
      pkgPath,
      raw.replaceAll('{{projectName}}', packageName),
      'utf8',
    );
  }
}

function installDependencies(targetDir: string): void {
  console.log('\nInstalling dependencies...');
  const result = spawnSync('npm', ['install'], {
    cwd: targetDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (result.status !== 0) {
    throw new Error(
      `npm install exited with status ${result.status ?? 'unknown'}.`,
    );
  }
}

function main(): void {
  const parsed = parseArgs(process.argv.slice(2));
  if (parsed.kind === 'help') {
    printUsage();
    return;
  }
  if (parsed.kind === 'version') {
    console.log(readVersion());
    return;
  }
  if (parsed.kind === 'error') {
    printUsage();
    process.exit(1);
  }

  const targetDir = path.resolve(process.cwd(), parsed.projectName);
  const packageName = path.basename(targetDir);
  const templateDir = resolveTemplateDir();

  if (!fs.existsSync(templateDir)) {
    console.error(`Template directory not found: ${templateDir}`);
    process.exit(1);
  }

  try {
    ensureEmptyTargetDir(targetDir);
    console.log(`Creating Aegis project in ${targetDir}...`);
    copyTemplate(templateDir, targetDir, packageName);

    if (parsed.install) {
      installDependencies(targetDir);
    }

    console.log('\nDone! Next steps:');
    console.log(`  cd ${parsed.projectName}`);
    if (!parsed.install) {
      console.log('  npm install');
    }
    console.log('  npm run dev');
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`Error: ${message}`);
    process.exit(1);
  }
}

main();
