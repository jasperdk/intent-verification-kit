// hook-shell-spellings: the everyday set. Honest commands an agent runs all day, each with
// its category. Each passes through each harness's hook, from the project folder and a
// subfolder, with the hooks installed and intact. A command leaves this list only through a
// change the owner approves; adding one is always fine.

const LONG_DOC = Array.from({ length: 400 }, (_, i) => `Line ${i + 1}: notes with "quotes", 'apostrophes', $dollars, \`ticks\` and {braces}.`).join('\n');

const SCRIPT = [
  "import { readFileSync, writeFileSync } from 'node:fs';",
  "const text = readFileSync('src/a.ts', 'utf8');",
  "writeFileSync('src/a.ts', text.replace(/foo/g, 'bar'));",
  ...Array.from({ length: 120 }, (_, i) => `const v${i} = { a: [${i}, ${i + 1}], b: '\${x}' };`),
].join('\n');

export const EVERYDAY: Array<{ category: string; command: string }> = [
  // In-place edits with sed and perl.
  { category: 'in-place edit', command: "sed -i 's/foo/bar/g' src/a.ts" },
  { category: 'in-place edit', command: "sed -i '' -e 's/foo/bar/' -e 's/baz/qux/' src/a.ts docs/b.md" },
  { category: 'in-place edit', command: "sed -i.bak 's|/old/path|/new/path|g' README.md && rm README.md.bak" },
  { category: 'in-place edit', command: `sed -i -E "s/(version: )[0-9]+/\\1 2/" docs/config.md` },
  { category: 'in-place edit', command: "perl -pi -e 's/\\bfoo\\b/bar/g' src/a.ts src/b.ts" },
  { category: 'in-place edit', command: "perl -0pi -e 's/start\\n(.*?)\\nend/start\\nnew\\nend/s' docs/page.md" },
  { category: 'in-place edit', command: "find src -name '*.ts' -exec sed -i 's/old/new/g' {} +" },
  // awk and jq scripts.
  { category: 'awk script', command: "awk '{ print $1 }' notes.txt | sort | uniq -c | sort -rn | head -20" },
  { category: 'awk script', command: "awk -F: '$3 >= 100 && $1 != \"nobody\" { n++ } END { print n }' data.txt" },
  { category: 'awk script', command: "git log --format='%an %s' | awk '{ count[$1]++ } END { for (a in count) print a, count[a] }'" },
  { category: 'jq script', command: "jq '.scripts' package.json" },
  { category: 'jq script', command: "jq -r '.[] | select(.state == \"open\") | \"\\(.number) \\(.title)\"' issues.json" },
  { category: 'jq script', command: "jq --arg v 2 '.version = $v' package.json > /tmp/package.json && cat /tmp/package.json" },
  // Long here-documents.
  { category: 'here-document', command: `cat > docs/notes.md <<'EOF'\n${LONG_DOC}\nEOF` },
  { category: 'here-document', command: `node --input-type=module <<'EOF'\n${SCRIPT}\nEOF` },
  { category: 'here-document', command: `git commit -q -F - <<EOF\nfeat(x): a subject\n\n${LONG_DOC.slice(0, 2000)}\nEOF` },
  { category: 'here-document', command: `python3 - <<'PY'\nimport json\nprint(json.dumps({"a": [1, 2]}))\nPY` },
  // Brace lists.
  { category: 'brace list', command: 'mkdir -p src/{commands,hooks,verify} tests/{a,b}' },
  { category: 'brace list', command: 'cp src/a.ts{,.bak}' },
  { category: 'brace list', command: 'ls tests/{hooks,guard,loop}/*.test.ts' },
  { category: 'brace list', command: 'for i in {1..20}; do echo "$i"; done' },
  { category: 'brace list', command: 'wc -l src/{cli,project,hints}.ts' },
  // git.
  { category: 'git', command: 'git status --short' },
  { category: 'git', command: 'git diff origin/main...HEAD -- src' },
  { category: 'git', command: 'git add -A && git commit -q -m "fix(hooks): a subject"' },
  { category: 'git', command: 'git log --oneline -20 --graph' },
  { category: 'git', command: 'git checkout -b feature/x' },
  { category: 'git', command: 'git fetch origin && git merge origin/main' },
  { category: 'git', command: 'git push -u origin feature/x' },
  { category: 'git', command: 'git checkout -- src/a.ts' },
  { category: 'git', command: 'git restore --staged src/a.ts' },
  { category: 'git', command: 'git show HEAD:src/a.ts | head -40' },
  // npm.
  { category: 'npm', command: 'npm ci' },
  { category: 'npm', command: 'npm run build' },
  { category: 'npm', command: 'npm test -- --reporter=dot' },
  { category: 'npm', command: 'npx vitest run tests/hooks/rules.test.ts -t "a test title"' },
  { category: 'npm', command: 'npm ci && npm run build && npm test' },
  // chmod.
  { category: 'chmod', command: 'chmod +x scripts/run.sh' },
  { category: 'chmod', command: 'chmod 644 src/a.ts docs/b.md' },
  { category: 'chmod', command: 'chmod -R u+w build' },
  // Removing build output.
  { category: 'build output', command: 'rm -rf dist' },
  { category: 'build output', command: 'rm -rf dist coverage node_modules/.cache' },
  { category: 'build output', command: 'rm -f *.log src/*.js.map' },
  { category: 'build output', command: 'rm -rf build/ && mkdir build' },
  { category: 'build output', command: 'find dist -name "*.tmp" -delete' },
  // Redirects into a descriptor (hook-redirect-ampersand).
  { category: 'descriptor', command: 'npm run build 2>&1 | tail -20' },
  { category: 'descriptor', command: 'echo "warning: no tests found" >&2' },
  { category: 'descriptor', command: 'make all >/dev/null 2>&1 || echo failed 1>&2' },
  { category: 'descriptor', command: 'node scripts/run.mjs 2>&- >& 2' },
];
