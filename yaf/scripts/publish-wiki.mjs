import { execSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const wikiSrcDir = path.resolve(__dirname, '..', '..', 'wiki');
const wikiRepoUrl = 'git@github.com:LeRoiDesPoissons/YaF.wiki.git';

if (!fs.existsSync(wikiSrcDir)) {
  console.error(`[publish:wiki] Wiki directory not found at ${wikiSrcDir}`);
  process.exit(1);
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yaf-wiki-'));

try {
  console.log('[publish:wiki] Cloning wiki repository...');
  execSync(`git clone "${wikiRepoUrl}" "${tmpDir}"`, { stdio: 'inherit' });

  const mdFiles = fs.readdirSync(wikiSrcDir).filter(f => f.endsWith('.md'));
  for (const file of mdFiles) {
    fs.copyFileSync(path.join(wikiSrcDir, file), path.join(tmpDir, file));
  }

  execSync('git add -A', { cwd: tmpDir, stdio: 'inherit' });
  const status = execSync('git status --porcelain', { cwd: tmpDir, encoding: 'utf-8' }).trim();

  if (!status) {
    console.log('[publish:wiki] Wiki is already up to date.');
    process.exit(0);
  }

  execSync('git commit -m "docs: update wiki pages"', { cwd: tmpDir, stdio: 'inherit' });
  execSync('git push', { cwd: tmpDir, stdio: 'inherit' });
  console.log('[publish:wiki] Wiki published successfully.');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
