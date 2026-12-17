#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function printUsage(): void {
  console.log('Usage: npx @nlsdotdev-aegis/launcher <project-name> [--no-install]');
}

function parseArgs(argv: string[]): { projectName: string; install: boolean } | null {
  let install = true;
  const positional: string[] = [];

  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') {
      return null;
    }
    if (arg === '--no-install') {
      install = false;
      continue;
    }
    if (arg.startsWith('-')) {
      console.error(`Unknown option: ${arg}`);
      return null;
    }
    positional.push(arg);
  }

  if (positional.length !== 1 || !positional[0].trim()) {
    return null;
  }

  return { projectName: positional[0].trim(), install };
}

function resolveTemplateDir(): string {
  // dist/index.js -> ../bin/templates/default
  return path.resolve(__dirname, '..', 'bin', 'templates', 'default');
}

function ensureEmptyTargetDir(targetDir: string): void {
  if (fs.existsSync(targetDir)) {
    const entries = fs.readdirSync(targetDir);
    if (entries.length > 0) {
      throw new Error(`Target directory "${targetDir}" already exists and is not empty.`);
    }
  } else {
    fs.mkdirSync(targetDir, { recursive: true });
  }
}

function copyTemplate(templateDir: string, targetDir: string, packageName: string): void {
  fs.cpSync(templateDir, targetDir, { recursive: true });

  const gitignoreSrc = path.join(targetDir, '_gitignore');
  const gitignoreDest = path.join(targetDir, '.gitignore');
  if (fs.existsSync(gitignoreSrc)) {
    fs.renameSync(gitignoreSrc, gitignoreDest);
  }

  const pkgPath = path.join(targetDir, 'package.json');
  if (fs.existsSync(pkgPath)) {
    const raw = fs.readFileSync(pkgPath, 'utf8');
    fs.writeFileSync(pkgPath, raw.replaceAll('{{projectName}}', packageName), 'utf8');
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
    throw new Error(`npm install exited with status ${result.status ?? 'unknown'}.`);
  }
}

function main(): void {
  const parsed = parseArgs(process.argv.slice(2));
  if (!parsed) {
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
