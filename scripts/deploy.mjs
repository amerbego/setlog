// Zet dist/ als enige commit op de branch gh-pages en pusht die (GitHub Pages: "Deploy from a branch").
import { execFileSync } from 'node:child_process';
import { mkdtempSync, cpSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: 'inherit' });
const remote = execFileSync('git', ['remote', 'get-url', 'origin']).toString().trim();
const rev = execFileSync('git', ['rev-parse', '--short', 'HEAD']).toString().trim();
const dir = mkdtempSync(join(tmpdir(), 'setlog-pages-'));
try {
  cpSync('dist', dir, { recursive: true });
  writeFileSync(join(dir, '.nojekyll'), '');
  run('git', ['init', '-q', '-b', 'gh-pages'], dir);
  run('git', ['add', '-A'], dir);
  run('git', ['-c', 'user.name=Setlog deploy', '-c', 'user.email=deploy@setlog.invalid', 'commit', '-q', '-m', `Deploy ${rev}`], dir);
  run('git', ['push', '-f', remote, 'gh-pages'], dir);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
