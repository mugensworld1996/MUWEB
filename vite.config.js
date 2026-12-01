import {defineConfig} from 'vite';
import {cp,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('./web/',import.meta.url)),out=fileURLToPath(new URL('./dist/',import.meta.url));
export default defineConfig({root,base:'./',publicDir:false,build:{outDir:out,emptyOutDir:true,rollupOptions:{input:{main:path.join(root,'index.html'),guest:path.join(root,'guest.html')}}},plugins:[{name:'muweb-copy-dynamic-content',async closeBundle(){await mkdir(out,{recursive:true});for(const name of ['chars','stages','config','extras','sounds','vendor'])await cp(path.join(root,name),path.join(out,name),{recursive:true})}}]});
