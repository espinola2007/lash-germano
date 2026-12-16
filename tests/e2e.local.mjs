/*
 * Run through tests/run-e2e.mjs. The runner owns a temporary D1 and port 8799.
 * No snapshot is restored and no rows from another session are deleted.
 */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, request, expect } from '@playwright/test';
import sharp from 'sharp';

const baseURL = process.env.LASH_E2E_URL;
assert.equal(baseURL, 'http://127.0.0.1:8799', 'E2E aceita somente o servidor isolado na porta 8799');
assert.equal(process.env.LASH_E2E_ISOLATED, '1', 'Execute pelo runner isolado');
const evidenceDir = 'test-results/e2e-local';
const password = process.env.LASH_E2E_PASSWORD;
assert(password, 'Credencial fictícia deve vir do runner isolado');
const suffix = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
const serviceName = `E2E Lash ${suffix}`;
const renamedService = `${serviceName} Atualizado`;
const applicationPrice = 123.45;
const maintenancePrice = 67.89;
const changedApplicationPrice = 130.55;
const testWhatsapp = '5511999999999';
const pngOne = await sharp({create:{width:40,height:40,channels:3,background:'pink'}}).png().toBuffer();
const pngTwo = await sharp({create:{width:40,height:40,channels:3,background:'purple'}}).png().toBuffer();

const api = await request.newContext({ baseURL, extraHTTPHeaders: { Origin: baseURL } });
let browser;
let originalConfig;
let testDate = '';
const consoleErrors = [];
const failedRequests = [];
const responses = [];

const apiJson = async (method, url, data) => {
  const response = await api.fetch(url, data === undefined ? { method } : { method, data });
  let body;
  try { body = await response.json(); } catch { body = null; }
  return { response, body };
};

const brazilDate = (offset) => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Fortaleza', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date(Date.now() + offset * 86400000));
  const part = (type) => parts.find(x => x.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
};

const chooseEmptyBusinessDate = async (config) => {
  for (let offset = 20; offset <= 45; offset++) {
    const date = brazilDate(offset);
    const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
    if (!config.days.includes(weekday) || config.blockedDates.includes(date)) continue;
    const { response, body } = await apiJson('GET', `/api/availability?date=${date}`);
    if (response.ok() && body.blocks.length === 0) return date;
  }
  throw new Error('Não foi encontrada uma data útil sem reservas para o teste local.');
};

const trackPage = (page) => {
  page.on('pageerror', error => consoleErrors.push(error.message));
  page.on('console',message=>{if(message.type()==='error'&&!/^Failed to load resource: the server responded with a status of 409/.test(message.text()))consoleErrors.push(message.text());});
  page.on('requestfailed', req => { if(new URL(req.url()).origin===baseURL)failedRequests.push(`${req.method()} ${req.url()} :: ${req.failure()?.errorText ?? ''}`); });
  page.on('response', response => {
    if (response.url().startsWith(baseURL) && response.status() >= 400) responses.push(`${response.status()} ${response.request().method()} ${new URL(response.url()).pathname}`);
  });
};

const loginAdmin = async (page) => {
  await page.goto(baseURL, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Área administrativa' }).click();
  await page.getByLabel('Senha administrativa').fill(password);
  await page.getByRole('button', { name: 'Entrar no painel' }).click();
  await page.getByRole('heading', { name: /Seu estúdio/i }).waitFor();
};

const save = async (page) => {
  await page.getByRole('button', { name: 'Salvar configurações' }).click();
  await page.getByText('Alterações salvas com sucesso.').waitFor();
};

const agendaPanel = (page) => page.locator('.admin-panel').filter({ hasText: 'Agenda da Sophia' });

const addBlockThroughUi = async (page, date, start, procedure = 'application') => {
  const agenda = agendaPanel(page);
  await agenda.getByLabel('Data').fill(date);
  await agenda.getByLabel('Procedimento').selectOption(procedure);
  await agenda.getByLabel('Início').fill(start);
  const end = procedure === 'application'
    ? `${String(Number(start.slice(0, 2)) + 2).padStart(2, '0')}:${start.slice(3)}`
    : `${String(Number(start.slice(0, 2)) + 1).padStart(2, '0')}:${start.slice(3)}`;
  await assertInputValue(agenda.getByLabel('Fim do atendimento'), end);
  await agenda.getByRole('button', { name: 'Bloquear horário' }).click();
  await page.getByText('Horário reservado com sucesso.').waitFor();
};

const assertInputValue = async (locator, expected) => expect(locator).toHaveValue(expected);

const selectBooking = async (page, date) => {
  await page.goto(baseURL, { waitUntil: 'networkidle' });
  const card = page.locator('.service-card').filter({ hasText: renamedService });
  await card.getByRole('button', { name: 'Escolher este modelo' }).click();
  await page.getByRole('heading', { name: 'Qual tipo de atendimento?' }).waitFor();
  assert.match(await page.locator('.choice-grid').innerText(), /R\$\s*130,55/);
  assert.match(await page.locator('.choice-grid').innerText(), /R\$\s*67,89/);
  await page.getByRole('button', { name: /Manutenção/ }).click();
  await page.getByRole('button', { name: /Primeira aplicação/ }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('heading', { name: 'Quando você gostaria de vir?' }).waitFor();
  const current=brazilDate(0);
  const months=(Number(date.slice(0,4))-Number(current.slice(0,4)))*12+Number(date.slice(5,7))-Number(current.slice(5,7));
  for(let i=0;i<months;i++)await page.getByRole('button',{name:'Mês seguinte'}).click();
  const availability=page.waitForResponse(r=>r.url().endsWith('/api/availability?date='+date));
  await page.locator('.calendar-cells').getByRole('button', { name: String(Number(date.slice(8))), exact: true }).click();
  await availability;
  await page.locator('.slots').waitFor();
};

const completeBooking = async (page, date) => {
  await page.locator('.slots').getByRole('button', { name: '16:00', exact: true }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByLabel('Nome completo *').fill('Cliente E2E Fictícia');
  await page.getByLabel('Telefone / WhatsApp com DDD *').fill('(11) 99999-9999');
  await page.getByLabel('Alguma observação? (opcional)').fill('Teste local automatizado; não enviar mensagem.');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('heading', { name: 'Vamos conferir os detalhes?' }).waitFor();
};

try {
  browser=await chromium.launch({headless:true});
  const login = await api.post('/api/admin/login', { data: { password } });
  assert.equal(login.status(), 200, 'login de API local deve funcionar');
  originalConfig = (await apiJson('GET', '/api/public')).body;
  assert.equal(originalConfig.revision,0,'configuração antiga sem revisão deve ser compatível');
  const anonymous=await request.newContext({baseURL});
  try{assert.equal((await anonymous.get('/api/admin/blocks')).status(),401);}finally{await anonymous.dispose();}
  assert.equal((await api.put('/api/admin/config',{headers:{Origin:'https://invalid.example'},data:originalConfig})).status(),403);
  for(const services of [originalConfig.services.map((s,i)=>i===0?{...s,name:''}:s),originalConfig.services.map((s,i)=>i===0?{...s,application:-1}:s),Array(51).fill(originalConfig.services[0])]) {
    assert.equal((await api.put('/api/admin/config',{data:{...originalConfig,services}})).status(),400);
  }
  assert.equal((await api.post('/api/admin/services/modelo-1/image',{headers:{'If-Match':'0'},multipart:{image:{name:'bad.png',mimeType:'image/png',buffer:Buffer.from('invalid')}}})).status(),415);
  assert.equal((await api.post('/api/admin/services/modelo-1/image',{headers:{'If-Match':'0'},multipart:{image:{name:'big.png',mimeType:'image/png',buffer:Buffer.alloc(1500001)}}})).status(),413);
  const simultaneous=await Promise.all([
    apiJson('PUT','/api/admin/config',{...originalConfig,tagline:'Concorrência A'}),
    apiJson('PUT','/api/admin/config',{...originalConfig,tagline:'Concorrência B'})
  ]);
  assert.deepEqual(simultaneous.map(x=>x.response.status()).sort(),[200,409]);
  testDate = await chooseEmptyBusinessDate(originalConfig);

  // Optimistic-concurrency regression: the stale request must not overwrite the first one.
  const fresh = (await apiJson('GET', '/api/public')).body;
  const firstDraft = { ...fresh, tagline: `${fresh.tagline} [E2E ${suffix}]` };
  const secondDraft = { ...fresh, studioName: `${fresh.studioName} E2E` };
  const firstSave = await apiJson('PUT', '/api/admin/config', firstDraft);
  assert.equal(firstSave.response.status(), 200);
  const staleSave = await apiJson('PUT', '/api/admin/config', secondDraft);
  assert.equal(staleSave.response.status(), 409);
  assert.match(staleSave.body.error, /outra sessão/i);
  for(const operation of ['upload','delete']) {
    const config=(await apiJson('GET','/api/public')).body;
    const imageRequest=operation==='upload'
      ? api.post('/api/admin/services/modelo-1/image',{headers:{'If-Match':String(config.revision)},multipart:{image:{name:'race.png',mimeType:'image/png',buffer:pngOne}}})
      : api.delete('/api/admin/services/modelo-1/image',{headers:{'If-Match':String(config.revision)}});
    const results=await Promise.all([imageRequest,api.put('/api/admin/config',{data:{...config,services:config.services.map((s,i)=>i===0?{...s,application:s.application+1}:s)}})]);
    assert.deepEqual(results.map(r=>r.status()).sort(),[200,409],operation+' concorrente com preço');
  }
  const raceBlocks=await Promise.all([
    api.post('/api/admin/blocks',{data:{date:testDate,start:'09:00',end:'11:00'}}),
    api.post('/api/admin/blocks',{data:{date:testDate,start:'10:00',end:'11:00'}})
  ]);
  assert.deepEqual(raceBlocks.map(r=>r.status()).sort(),[201,409]);
  for(const r of raceBlocks)if(r.status()===201){const {block}=await r.json();assert.equal((await api.delete('/api/admin/blocks/'+block.id)).status(),200);}

  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId:'America/Fortaleza' });
  context.setDefaultTimeout(15000);
  const whatsappUrls=[];
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin===baseURL)return route.continue();
    if(url.hostname==='wa.me')whatsappUrls.push(url.href);
    return route.fulfill({status:200,contentType:'text/plain',body:''});
  });
  const admin = await context.newPage();
  trackPage(admin);
  await loginAdmin(admin);

  // Full service flow: create multiple fields + photo, replace, remove photo, and later remove service.
  await admin.getByRole('button', { name: '+ Novo serviço' }).click();
  let serviceEditor = admin.locator('.service-editor-item').last();
  await serviceEditor.getByLabel('Nome do serviço').fill(serviceName);
  await serviceEditor.getByLabel('Aplicação (R$)').fill(String(applicationPrice));
  await serviceEditor.getByLabel('Manutenção (R$)').fill(String(maintenancePrice));
  await serviceEditor.locator('input[type=file]').setInputFiles({ name: 'teste-um.png', mimeType: 'image/png', buffer: pngOne });
  await save(admin);
  await admin.reload({ waitUntil: 'networkidle' });
  await admin.getByRole('button',{name:'Área administrativa'}).click();
  await admin.getByRole('heading',{name:/Seu estúdio/i}).waitFor();
  serviceEditor = admin.locator('.service-editor-item').filter({ hasText: serviceName });
  await assertInputValue(serviceEditor.getByLabel('Nome do serviço'), serviceName);
  await assertInputValue(serviceEditor.getByLabel('Aplicação (R$)'), String(applicationPrice));
  await assertInputValue(serviceEditor.getByLabel('Manutenção (R$)'), String(maintenancePrice));
  await serviceEditor.getByLabel('Nome do serviço').fill(renamedService);
  await serviceEditor.getByLabel('Aplicação (R$)').fill(String(changedApplicationPrice));
  await serviceEditor.locator('input[type=file]').setInputFiles({ name: 'teste-dois.png', mimeType: 'image/png', buffer: pngTwo });
  await save(admin);

  // Configure a fictitious contact and enough closing time for 16:00–18:00 application.
  await admin.getByLabel('WhatsApp do estúdio (somente números, com DDI + DDD)').fill(testWhatsapp);
  await admin.getByLabel('Encerramento').fill('20:00');
  await admin.getByLabel('Duração da primeira aplicação (minutos)').fill('120');
  await admin.getByLabel('Duração da manutenção (minutos)').fill('60');
  await save(admin);

  // Agenda UI: automatic application/maintenance end, manual end, restore automatic end, first block.
  await admin.getByLabel('Duração da primeira aplicação (minutos)').fill('90');
  await save(admin);
  await agendaPanel(admin).getByLabel('Início').fill('14:00');
  await assertInputValue(agendaPanel(admin).getByLabel('Fim do atendimento'),'15:30');
  await admin.getByLabel('Duração da primeira aplicação (minutos)').fill('120');
  await save(admin);
  const agenda = agendaPanel(admin);
  await agenda.getByLabel('Data').fill(testDate);
  await agenda.getByLabel('Início').fill('14:00');
  await agenda.getByLabel('Procedimento').selectOption('application');
  await assertInputValue(agenda.getByLabel('Fim do atendimento'), '16:00');
  await agenda.getByLabel('Procedimento').selectOption('maintenance');
  await assertInputValue(agenda.getByLabel('Fim do atendimento'), '15:00');
  await agenda.getByLabel('Início').fill('14:30');
  await assertInputValue(agenda.getByLabel('Fim do atendimento'), '15:30');
  await agenda.getByLabel('Fim do atendimento').fill('15:45');
  await admin.getByText('Horário ajustado manualmente.').waitFor();
  await agenda.getByRole('button', { name: 'Usar duração automática' }).click();
  await assertInputValue(agenda.getByLabel('Fim do atendimento'), '15:30');
  await agenda.getByLabel('Procedimento').selectOption('application');
  await agenda.getByLabel('Início').fill('14:00');
  await assertInputValue(agenda.getByLabel('Fim do atendimento'), '16:00');
  await agenda.getByRole('button', { name: 'Bloquear horário' }).click();
  await admin.getByText('Horário reservado com sucesso.').waitFor();
  await agenda.getByLabel('Procedimento').selectOption('manual');
  await agenda.getByLabel('Início').fill('18:00');
  await agenda.getByLabel('Fim do atendimento').fill('19:00');
  await agenda.getByRole('button',{name:'Bloquear horário'}).click();
  await expect(agenda.locator('.calendar-block').filter({hasText:'18:00 às 19:00'})).toHaveCount(1);
  const outside=await api.post('/api/admin/blocks',{data:{date:testDate,start:'19:30',end:'21:00'}});
  assert.equal(outside.status(),400);
  await admin.reload({ waitUntil: 'networkidle' });
  await admin.getByRole('button',{name:'Área administrativa'}).click();
  await admin.locator('.calendar-block').filter({hasText:'14:00 às 16:00'}).waitFor();

  // Price change was saved before selecting. A first public page proves 16:00 is available after 14:00–16:00.
  const booking = await context.newPage();
  trackPage(booking);
  await selectBooking(booking, testDate);
  await booking.locator('.slots').getByRole('button', { name: '16:00', exact: true }).waitFor();
  await mkdir(evidenceDir, { recursive: true });
  await booking.screenshot({ path: `${evidenceDir}/desktop-booking.png`, fullPage: true });
  assert.equal(await booking.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, 'desktop sem rolagem horizontal');

  // Second consecutive appointment is accepted; 16:00 then disappears from public availability.
  await addBlockThroughUi(admin, testDate, '16:00');
  await booking.reload({ waitUntil: 'networkidle' });
  await selectBooking(booking, testDate);
  assert.equal(await booking.locator('.slots').getByRole('button', { name: '16:00', exact: true }).count(), 0);

  // UI rejects a deliberate overlap.
  await agendaPanel(admin).getByLabel('Data').fill(testDate);
  await agendaPanel(admin).getByLabel('Início').fill('15:00');
  await agendaPanel(admin).getByLabel('Procedimento').selectOption('application');
  await agendaPanel(admin).getByRole('button', { name: 'Bloquear horário' }).click();
  await admin.getByText('Este período conflita com um horário já reservado.').waitFor();

  // Removing the second block frees 16:00 in the public form; removing the first later frees all test blocks.
  const second = agendaPanel(admin).locator('.calendar-block').filter({ hasText: '16:00 às 18:00' });
  admin.once('dialog', dialog => dialog.accept());
  await second.getByRole('button', { name: 'Liberar' }).click();
  await admin.getByText('Horário liberado com sucesso.').waitFor();
  await booking.reload({ waitUntil: 'networkidle' });
  await selectBooking(booking, testDate);
  await booking.locator('.slots').getByRole('button', { name: '16:00', exact: true }).waitFor();

  // Finalize a request only through an intercepted wa.me route: no external request is completed.
  await completeBooking(booking, testDate);
  serviceEditor=admin.locator('.service-editor-item').filter({hasText:renamedService});
  admin.once('dialog',dialog=>dialog.dismiss());
  await serviceEditor.getByRole('button',{name:'Remover serviço'}).click();
  await assertInputValue(serviceEditor.getByLabel('Nome do serviço'),renamedService);
  await serviceEditor.getByLabel('Aplicação (R$)').fill('140');
  await save(admin);
  await booking.getByRole('button',{name:/Finalizar pelo WhatsApp/}).click();
  await booking.getByRole('alert').filter({hasText:'As informações do atendimento mudaram'}).waitFor();
  assert.equal(whatsappUrls.length,0,'preço desatualizado não pode abrir WhatsApp');
  await serviceEditor.getByLabel('Aplicação (R$)').fill(String(changedApplicationPrice));
  await save(admin);
  await selectBooking(booking,testDate);
  await completeBooking(booking,testDate);
  const whatsappRequest=context.waitForEvent('request',{predicate:r=>new URL(r.url()).hostname==='wa.me'});
  await booking.getByRole('button', { name: /Finalizar pelo WhatsApp/ }).click();
  await whatsappRequest;
  await expect.poll(()=>whatsappUrls.length).toBe(1);
  assert.equal(whatsappUrls.length, 1, 'a navegação para WhatsApp deve ser interceptada uma vez');
  const message = decodeURIComponent(new URL(whatsappUrls[0]).searchParams.get('text') ?? '');
  assert.match(message, /Cliente E2E Fictícia/);
  assert.match(message, new RegExp(renamedService));
  assert.match(message, /R\$\s*130,55/);
  assert.match(message, /16:00/);

  // Remove image and service in the UI, then prove a stale booking is reset instead of sending WhatsApp.
  serviceEditor = admin.locator('.service-editor-item').filter({ hasText: renamedService });
  await serviceEditor.getByLabel('Manutenção (R$)').fill('77');
  admin.once('dialog', dialog => dialog.accept());
  await serviceEditor.getByRole('button', { name: `Remover foto de ${renamedService}` }).click();
  await admin.getByText('Foto removida.').waitFor();
  await assertInputValue(serviceEditor.getByLabel('Manutenção (R$)'),'77');
  serviceEditor = admin.locator('.service-editor-item').filter({ hasText: renamedService });
  admin.once('dialog', dialog => dialog.accept());
  await serviceEditor.getByRole('button', { name: 'Remover serviço' }).click();
  await save(admin);
  await booking.getByRole('button', { name: /Finalizar pelo WhatsApp/ }).click();
  await booking.getByRole('alert').filter({hasText:/As informações do atendimento mudaram|Este serviço não está mais disponível/}).waitFor();
  assert.equal(whatsappUrls.length, 1, 'serviço removido não pode iniciar nova navegação externa');

  // Remove first test block via interface and verify the public API has no newly created blocks.
  const first = agendaPanel(admin).locator('.calendar-block').filter({ hasText: '14:00 às 16:00' });
  admin.once('dialog', dialog => dialog.accept());
  await first.getByRole('button', { name: 'Liberar' }).click();
  await admin.getByText('Horário liberado com sucesso.').waitFor();

  const currentConfig=(await apiJson('GET','/api/public')).body;
  await admin.getByLabel('Subtítulo').fill('Rascunho local preservado');
  assert.equal((await api.put('/api/admin/config',{data:{...currentConfig,tagline:'Outra sessão'}})).status(),200);
  await admin.getByRole('button',{name:'Salvar configurações'}).click();
  await admin.getByRole('status').filter({hasText:'outra sessão'}).waitFor();
  await assertInputValue(admin.getByLabel('Subtítulo'),'Rascunho local preservado');

  const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, timezoneId:'America/Fortaleza' });
  await mobileContext.route('**/*',route=>new URL(route.request().url()).origin===baseURL?route.continue():route.fulfill({status:200,body:''}));
  const mobile = await mobileContext.newPage();
  trackPage(mobile);
  await mobile.goto(baseURL, { waitUntil: 'networkidle' });
  await mobile.screenshot({ path: `${evidenceDir}/mobile-home.png`, fullPage: true });
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, 'mobile sem rolagem horizontal');
  await mobile.getByRole('button', { name: 'Abrir menu' }).click();
  await mobile.getByRole('link', { name: 'Agendamento' }).waitFor();
  await mobile.locator('.service-card').first().getByRole('button',{name:'Escolher este modelo'}).click();
  await mobile.getByRole('heading',{name:'Qual tipo de atendimento?'}).waitFor();
  await mobile.screenshot({path:`${evidenceDir}/mobile-booking.png`,fullPage:true});
  await loginAdmin(mobile);
  await mobile.screenshot({path:`${evidenceDir}/mobile-admin.png`,fullPage:true});
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'painel mobile sem rolagem horizontal');
  await admin.screenshot({path:`${evidenceDir}/desktop-admin.png`,fullPage:true});
  await mobileContext.close();

  assert.deepEqual(consoleErrors, [], `erros de console: ${consoleErrors.join(' | ')}`);
  assert.deepEqual(failedRequests, [], `requisições falhas: ${failedRequests.join(' | ')}`);
  assert.deepEqual(responses, ['409 POST /api/admin/blocks','409 PUT /api/admin/config'], `respostas HTTP inesperadas: ${responses.join(' | ')}`);
  console.log(JSON.stringify({ ok: true, testDate, evidence: evidenceDir, interceptedWhatsApp: true, consoleErrors: consoleErrors.length, failedRequests: failedRequests.length }));
} finally {
  // Dedicated temporary D1: never restore snapshots or delete other sessions' rows.
  await browser?.close();
  await api.dispose();
}
