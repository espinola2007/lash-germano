import { spawn, execFileSync } from 'node:child_process';
import { mkdtemp, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import net from 'node:net';
import assert from 'node:assert/strict';
import { request } from '@playwright/test';

const base='http://127.0.0.1:8799';
if(process.env.LASH_E2E_URL && process.env.LASH_E2E_URL!==base)throw new Error('URL E2E remota ou porta não autorizada.');
await new Promise((ok,fail)=>{const s=net.createServer();s.once('error',fail);s.listen(8799,'127.0.0.1',()=>s.close(ok));});
await mkdir('test-results',{recursive:true});
const persist=await mkdtemp(resolve('test-results','isolated-d1-'));
const cli=resolve('node_modules/wrangler/bin/wrangler.js');
execFileSync(process.execPath,[cli,'d1','execute','lash-germano-db','--local','--persist-to',persist,'--file=./schema.sql'],{stdio:'ignore'});
execFileSync(process.execPath,[cli,'d1','execute','lash-germano-db','--local','--persist-to',persist,'--command',`INSERT INTO settings(key,value) VALUES ('config','{}')`],{stdio:'ignore'});
const password='E2E-only-fictional-password-123';
const args=[cli,'dev','--local','--ip','127.0.0.1','--port','8799','--persist-to',persist,'--var','ADMIN_PASSWORD:'+password,'--var','SESSION_SECRET:e2e-only-fictional-session-secret-123456789'];
let server=spawn(process.execPath,args,{stdio:'inherit'});
const stop=()=>{
  if(process.platform==='win32'){try{execFileSync('taskkill',['/PID',String(server.pid),'/T','/F'],{stdio:'ignore'});}catch{}}
  else server.kill();
};
const readyServer=async()=>{
  let ready=false;
  for(let i=0;i<120;i++){
    try {const r=await fetch(base+'/api/public',{signal:AbortSignal.timeout(2000)});if(r.ok){ready=true;break;}}catch{}
    await new Promise(r=>setTimeout(r,500));
  }
  if(!ready)throw new Error('Worker isolado não iniciou.');
};
const snapshot=async()=>{
  const api=await request.newContext({baseURL:base,extraHTTPHeaders:{Origin:base}});
  try{
    assert.equal((await api.post('/api/admin/login',{data:{password}})).status(),200);
    return {config:await (await api.get('/api/public')).json(),blocks:await (await api.get('/api/admin/blocks')).json()};
  }finally{await api.dispose();}
};
try {
  await readyServer();
  execFileSync(process.execPath,['tests/e2e.local.mjs'],{stdio:'inherit',timeout:240000,env:{...process.env,LASH_E2E_URL:base,LASH_E2E_ISOLATED:'1',LASH_E2E_PASSWORD:password}});
  const before=await snapshot();
  stop();
  server=spawn(process.execPath,args,{stdio:'ignore'});
  await readyServer();
  assert.deepEqual(await snapshot(),before,'configurações e reservas persistem após reiniciar o Worker');
  console.log('Persistência após reiniciar Worker: APROVADA');
} finally {
  stop();
}
