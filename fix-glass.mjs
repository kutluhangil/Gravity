import fs from 'fs';

const path = './src/App.tsx';
let content = fs.readFileSync(path, 'utf8');

// replace common button class
content = content.replace(/bg-white\/10 hover:bg-white\/10 transition-colors backdrop-blur-md px-4 py-2 rounded-full border border-white\/10 shadow-\[0_8px_32px_rgba\(0,0,0,0\.4\)\] cursor-pointer outline-none/g, 
  'bg-black/30 hover:bg-black/40 transition-colors backdrop-blur-xl px-4 py-2 rounded-full border border-white/10 border-t-white/20 shadow-[0_8px_32px_rgba(0,0,0,0.4)] cursor-pointer outline-none');

content = content.replace(/bg-white\/10 hover:bg-white\/20 transition-colors backdrop-blur-md px-4 py-2 rounded-full border border-white\/10 shadow-lg cursor-pointer outline-none/g, 
  'bg-black/30 hover:bg-black/40 transition-colors backdrop-blur-xl px-4 py-2 rounded-full border border-white/10 border-t-white/20 shadow-[0_8px_32px_rgba(0,0,0,0.4)] cursor-pointer outline-none');

content = content.replace(/bg-white\/10 hover:bg-white\/10 border-white\/10/g, 'bg-black/30 hover:bg-black/40 border-white/10 border-t-white/20');

content = content.replace(/backdrop-blur-md px-4 py-2/g, 'backdrop-blur-xl px-4 py-2');

fs.writeFileSync(path, content);
console.log('done fixing glass');
