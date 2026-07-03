import fs from 'fs';

const path = './src/App.tsx';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(/bg-white\/10 backdrop-blur-md/g, 'bg-black/30 backdrop-blur-xl border-t border-white/20');
content = content.replace(/hover:bg-white\/20/g, 'hover:bg-white/10');
content = content.replace(/shadow-lg/g, 'shadow-[0_8px_32px_rgba(0,0,0,0.4)]');

fs.writeFileSync(path, content);
console.log('done');
