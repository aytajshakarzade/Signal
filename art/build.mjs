import {build} from 'esbuild';
import {copyFileSync,writeFileSync} from 'node:fs';
const dir='../public/assets/';
const result=await build({write:false,entryPoints:['studio.js'],bundle:true,minify:true,target:'es2020',format:'esm',outfile:dir+'signal-3d.js'});
// Normalize trailing whitespace in bundled shader sources.
for(const file of result.outputFiles)writeFileSync(file.path,file.text.replace(/[ \t]+$/gm,''));
for(const type of ['latin','latin-ext','cyrillic']){
  copyFileSync('node_modules/@fontsource-variable/manrope/files/manrope-'+type+'-wght-normal.woff2',dir+'studio-'+type+'.woff2');
}
copyFileSync('node_modules/three/LICENSE',dir+'three-license.txt');
copyFileSync('node_modules/@fontsource-variable/manrope/LICENSE',dir+'manrope-license.txt');
