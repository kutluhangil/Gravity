import fs from 'fs';

const path = './src/App.tsx';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(/border-t border-white\/20 px-4 py-2 rounded-full border border-white\/10/g, 'px-4 py-2 rounded-full border border-white/10 border-t-white/20');

fs.writeFileSync(path, content);
console.log('done fixing borders');
