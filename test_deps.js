const fs = require('fs');
const content = fs.readFileSync('src/components/translate/TranslatePanel.tsx', 'utf8');

const regex = /useEffect\(\(\) => \{\n\s*if \(\!open \|\| \!editor\) return\n\s*const sel = editor\.state\.selection\n\s*if \(sel\.from \!\=\= sel\.to\) \{\n\s*const text = editor\.state\.doc\.textBetween\(sel\.from, sel\.to, '\\n', '\\n'\)\n\s*setSource\(text\)\n\s*setTarget\(''\)\n\s*\} else if \(\!source\.trim\(\)\) \{\n\s*const text = editor\.getText\(\)\.slice\(0, 800\)\n\s*if \(text\.trim\(\)\) setSource\(text\)\n\s*\}\n\s*\/\/ intentional: only react when panel is opened\n\s*\/\/ eslint-disable-next-line react-hooks\/exhaustive-deps\n\s*\}, \[open, editor\]\)/g;

if(regex.test(content)) {
  console.log("Match");
} else {
  console.log("No match");
}
