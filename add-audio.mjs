import fs from 'fs';

const path = './src/utils/audioManager.ts';
let content = fs.readFileSync(path, 'utf8');

if (!content.includes('AnalyserNode')) {
  content = content.replace(/filter: BiquadFilterNode \| null = null;/, 
    `filter: BiquadFilterNode | null = null;\n  analyser: AnalyserNode | null = null;\n  dataArray: Uint8Array | null = null;`);
    
  content = content.replace(/this\.filter\.connect\(this\.droneGain\);/,
    `this.analyser = this.ctx.createAnalyser();\n      this.analyser.fftSize = 64;\n      this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);\n      this.filter.connect(this.analyser);\n      this.analyser.connect(this.droneGain);`);
    
  content = content.replace(/update\(activeRatio: number, avgVelocity: number\) {/,
    `getAudioData(): number {
    if (!this.initialized || !this.enabled || !this.analyser || !this.dataArray) return 0;
    this.analyser.getByteFrequencyData(this.dataArray);
    let sum = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      sum += this.dataArray[i];
    }
    return sum / (this.dataArray.length * 255);
  }
  
  update(activeRatio: number, avgVelocity: number) {`);
  
  fs.writeFileSync(path, content);
  console.log('done audioManager');
}
