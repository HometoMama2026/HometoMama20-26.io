const PLANS = [
  { id: 'basic', n: 'Basic', p: 25, per: '/mes', f: ['Cafetería y áreas sociales', 'Eventos sociales', '2 clases grupales al mes'] },
  { id: 'premium', n: 'Premium', p: 45, per: '/mes', f: ['Gimnasio y clases de yoga', 'Beneficios en spa', 'Cuidado infantil en horarios definidos'] },
  { id: 'vip', n: 'VIP', p: 65, per: '/mes', f: ['Acceso a todas las áreas', 'Eventos exclusivos y asesoría personalizada', 'Cuidado infantil ilimitado'] },
  { id: 'infantil', n: 'Cuidado infantil', p: 5, per: '/hora', f: ['Sin membresía mensual', 'Baby Care, Mini Exploradores, Kids Club y Zona Creativa', 'Hasta 3 horas por reserva'] },
];
const AGES = [['Baby Care', '6 m – 2 años', 'Estimulación temprana, descanso y atención especializada.'], ['Mini Exploradores', '3 – 5 años', 'Juegos didácticos y habilidades sociales.'], ['Kids Club', '6 – 8 años', 'Deporte, manualidades y juegos grupales.'], ['Zona Creativa', '9 – 12 años', 'Arte, tecnología y lectura.']];
const SERV = ['Yoga', 'Pilates', 'Zumba', 'Entrenamiento funcional', 'Spa y masajes', 'Manicure y pedicure', 'Taller', 'Cafetería y áreas sociales'];
const HORAS = [7, 8, 9, 10, 11, 12, 13, 14, 15];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hr = h => `${h % 12 || 12}:00 ${h < 12 ? 'a.m.' : 'p.m.'}`;
const planName = id => PLANS.find(p => p.id === id)?.n || id;

// ---- Precios (deben coincidir con el Apps Script) ----
const INF_HORA = 5, INF_GRATIS = ['vip']; // VIP incluye cuidado infantil
const usd = n => '$' + Number(n).toFixed(2);
function cobro(plan, area, horas) {
  const p = PLANS.find(x => x.id === plan), lineas = []; let total = 0;
  if (p && p.per === '/mes') { lineas.push([`Plan ${p.n} (mensual)`, p.p]); total += p.p; }
  if (area) {
    const h = +horas || 1, gratis = INF_GRATIS.includes(plan), m = gratis ? 0 : h * INF_HORA;
    lineas.push([`Cuidado infantil · ${area} · ${h} h${gratis ? ' (incluido)' : ' × ' + usd(INF_HORA)}`, m]); total += m;
  }
  return { lineas, total };
}
function resumen() {
  const r = cobro(me.plan, $('#ar')?.value, $('#hi')?.value);
  $('#rs').innerHTML = r.lineas.map(l => `<div><span>${esc(l[0])}</span><b>${usd(l[1])}</b></div>`).join('')
    + `<div class="tot"><span>Total</span><b>${usd(r.total)}</b></div>`
    + (r.lineas.some(l => l[0].includes('mensual')) ? '<small>La membresía se cobra una vez al mes.</small>' : '');
}

let tok = sessionStorage.tok || '', me = JSON.parse(sessionStorage.me || 'null');

// Pega aquí la URL de tu Apps Script publicado como aplicación web (termina en /exec)
const API_URL = 'https://script.google.com/macros/s/AKfycbzD864b0SVzLDiRFytXDW_kGYPgTFrPeG1qF88bfFDVFcj2gmuuDKj_ZrKKape5v3WFRQ/exec';
async function api(url, method = 'GET', body) {
  const [path, query] = url.replace('/api/', '').split('?');
  const action = method === 'PATCH' ? 'admin/estado' : path;
  let d;
  try {
    const r = await fetch(API_URL, { method: 'POST', body: JSON.stringify({ ...Object.fromEntries(new URLSearchParams(query || '')), ...body, action, token: tok }) });
    d = await r.json();
  } catch (e) { throw new Error('No se pudo conectar. Revisa tu internet o la URL de la API.'); }
  if (!d.ok) throw new Error(d.error || 'Ocurrió un error.');
  return d.data;
}
fetch(API_URL, { mode: 'no-cors' }).catch(() => {}); // despierta el script de Google mientras la persona navega
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); setTimeout(() => e.classList.remove('on'), 5500); }
function session(t, u) { tok = t; me = u; sessionStorage.tok = t; sessionStorage.me = JSON.stringify(u || null); drawAcct(); }
function logout() { session('', null); location.hash = '#/'; route(); }

// ---------- Público ----------
$('#ages').innerHTML = AGES.map(a => `<div class="age"><b>${a[1]}</b><h3>${a[0]}</h3><p>${a[2]}</p></div>`).join('');
$('#plans').innerHTML = PLANS.map(p => `<article class="plan ${p.id}"><h3>${p.n}</h3><div class="price">$${p.p}<small>${p.per}</small></div><ul>${p.f.map(f => `<li>${f}</li>`).join('')}</ul><button class="btn" data-plan="${p.id}">Elegir ${p.n}</button></article>`).join('');
$('#plans').addEventListener('click', e => { const id = e.target.dataset.plan; if (id) startPlan(id); });

function drawAcct() {
  const a = $('#acct');
  if (me?.role === 'admin') a.innerHTML = `<a class="btn sm ghost" href="#/admin">Panel</a><button class="btn sm" id="out">Salir</button>`;
  else if (me) a.innerHTML = `<span>Hola, ${esc(me.nombre.split(' ')[0])}</span><button class="btn sm ghost" id="bk">Reservar</button><button class="btn sm" id="out">Salir</button>`;
  else a.innerHTML = `<button class="btn sm ghost" id="in">Iniciar sesión</button>`;
  $('#out') && ($('#out').onclick = logout);
  $('#bk') && ($('#bk').onclick = () => booking());
  $('#in') && ($('#in').onclick = () => auth(null, 'login'));
}

// ---------- Modal ----------
function modal(html) { $('#mbody').innerHTML = html; $('#modal').hidden = false; }
$('#mx').onclick = () => ($('#modal').hidden = true);
$('#modal').onclick = e => { if (e.target.id === 'modal') $('#modal').hidden = true; };
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#modal').hidden = true; });

async function startPlan(id) {
  if (!(me && me.role === 'user')) return auth(id, 'register');
  if (me.plan !== id) { // ya tiene cuenta: se cambia al plan que eligió
    if (!confirm(`Tu plan actual es ${planName(me.plan)}. ¿Quieres cambiarlo a ${planName(id)}?`)) return;
    try { const r = await api('/api/plan', 'POST', { plan: id }); session(tok, { ...me, plan: id }); toast('Tu plan ahora es ' + planName(id) + (r.correoEnviado ? '. Te enviamos un correo 💜' : '.')); } catch (x) { return toast(x.message); }
  }
  booking();
}

function auth(plan, mode) {
  const reg = mode === 'register', pl = PLANS.find(p => p.id === plan);
  modal(`<h2>${reg ? 'Crea tu cuenta' : 'Inicia sesión'}</h2>
  ${reg && pl ? `<p>Plan elegido: <b>${esc(pl.n)}</b> · ${usd(pl.p)}${pl.per}</p>` : ''}
  <form id="af" novalidate>
    ${reg ? '<label for="n">Nombre completo</label><input id="n" autocomplete="name" required>' : ''}
    <label for="c">Correo electrónico</label><input id="c" type="email" autocomplete="email" required>
    <label for="k">Contraseña${reg ? ' (mínimo 6 caracteres)' : ''}</label><input id="k" type="password" autocomplete="${reg ? 'new' : 'current'}-password" required>
    <p class="msg" id="msg" role="alert"></p>
    <button class="btn" style="width:100%">${reg ? 'Registrarme y elegir horario' : 'Entrar'}</button>
  </form>
  <button class="link" id="sw">${reg ? 'Ya tengo cuenta' : 'Quiero crear una cuenta'}</button>`);
  $('#sw').onclick = () => auth(plan || 'basic', reg ? 'login' : 'register');
  $('#af').onsubmit = async e => {
    e.preventDefault();
    try {
      const d = reg ? await api('/api/register', 'POST', { nombre: $('#n').value, correo: $('#c').value, clave: $('#k').value, plan })
                    : await api('/api/login', 'POST', { correo: $('#c').value, clave: $('#k').value });
      session(d.token, { ...d.user, role: 'user' });
      if (reg) { toast(d.correoEnviado ? '¡Cuenta creada! Te enviamos un correo de bienvenida 💜' : 'Cuenta creada. No pudimos enviar el correo de bienvenida.'); if (!d.correoEnviado) console.warn('Correo:', d.correoError); }
      booking();
    } catch (x) { $('#msg').textContent = x.message; }
  };
}

const fmt = f => f.split('-').reverse().join('/');
const slotCache = {};
async function loadSlots(f) { const c = slotCache[f]; if (c && Date.now() - c.t < 20000) return c.d; const d = await api('/api/slots?fecha=' + f); slotCache[f] = { t: Date.now(), d }; return d; }
const dayList = () => { const out = []; for (let d = new Date(), i = 0; out.length < 12 && i < 40; i++, d = new Date(d.getTime() + 864e5)) if (d.getDay() !== 0) out.push(new Date(d)); return out; };
const pickerHTML = () => `<label>Día</label><div class="chips" id="days">${dayList().map(d => `<button type="button" class="chip" data-d="${ymd(d)}" aria-pressed="false">${DIAS[d.getDay()].slice(0, 3)}<small>${d.getDate()}/${d.getMonth() + 1}</small></button>`).join('')}</div><label>Hora</label><div class="chips" id="hours"><small>Primero elige un día.</small></div>`;
// st guarda lo elegido; actual = reserva que se está cambiando (su hora no se puede volver a elegir)
function wirePicker(st, actual) {
  const press = (box, el) => box.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === el));
  $('#days').onclick = async e => {
    const b = e.target.closest('.chip'); if (!b) return; press($('#days'), b); st.fecha = b.dataset.d; st.hora = null;
    $('#hours').innerHTML = '<small>Cargando horarios…</small>';
    try {
      const sl = await loadSlots(st.fecha), hoy = st.fecha === ymd(new Date()), now = new Date().getHours();
      $('#hours').innerHTML = sl.map(x => {
        const mia = actual && actual.fecha === st.fecha && +actual.hora.slice(0, 2) === x.hora, lleno = x.libres <= 0;
        return `<button type="button" class="chip" data-h="${x.hora}" aria-pressed="false" ${mia || lleno || (hoy && x.hora <= now) ? 'disabled' : ''}>${hr(x.hora)}<small>${mia ? 'Tu hora actual' : lleno ? 'Lleno' : x.libres + ' cupos'}</small></button>`;
      }).join('');
    } catch (x) { $('#hours').innerHTML = ''; $('#msg').textContent = x.message; }
  };
  $('#hours').onclick = e => { const b = e.target.closest('.chip'); if (!b || b.disabled) return; press($('#hours'), b); st.hora = +b.dataset.h; };
}

function booking() {
  const inf = me.plan === 'infantil', canInf = inf || me.plan === 'premium' || me.plan === 'vip', st = { fecha: '', hora: null };
  modal(`<h2>Elige tu día y hora</h2><p>Plan <b>${esc(planName(me.plan))}</b> <button type="button" class="link" id="cp" style="margin:0">(cambiar)</button> · Lunes a sábado, 7:00 a.m. a 4:00 p.m.</p>${pickerHTML()}
  ${inf ? '' : `<label for="sv">¿Qué quieres hacer?</label><select id="sv">${SERV.map(x => `<option>${x}</option>`).join('')}</select>`}
  ${canInf ? `<label for="ar">${inf ? 'Área según la edad de tu hijo/a' : 'Cuidado infantil (opcional)'}</label><select id="ar">${inf ? '' : '<option value="">No necesito</option>'}${AGES.map(a => `<option value="${a[0]}">${a[0]} (${a[1]})</option>`).join('')}</select>
  <div id="hiBox" ${inf ? '' : 'hidden'}><label for="hi">Horas de cuidado</label><select id="hi"><option>1</option><option>2</option><option>3</option></select></div>` : ''}
  <div class="resumen" id="rs" aria-live="polite"></div>
  <p class="msg" id="msg" role="alert"></p><button class="btn" id="go" style="width:100%">Confirmar reserva</button><button class="link" id="mine">Ver y cambiar mis reservas</button>`);
  wirePicker(st); $('#days .chip').click(); // ya carga los horarios del primer día
  if ($('#ar')) $('#ar').onchange = () => { $('#hiBox').hidden = !$('#ar').value; resumen(); }; // sin área elegida, no se piden horas
  if ($('#hi')) $('#hi').onchange = resumen;
  resumen();
  $('#mine').onclick = mine;
  $('#cp').onclick = () => { $('#modal').hidden = true; $('#membresias').scrollIntoView({ behavior: 'smooth' }); };
  $('#go').onclick = async () => {
    if (!st.fecha || st.hora == null) return ($('#msg').textContent = 'Elige un día y una hora.');
    const g = $('#go'); g.disabled = true; g.textContent = 'Reservando…'; $('#msg').textContent = '';
    try {
      const res = await api('/api/reservas', 'POST', { fecha: st.fecha, hora: st.hora, servicio: $('#sv')?.value, areaInfantil: $('#ar')?.value, horasInfantil: $('#ar')?.value ? $('#hi')?.value : '' });
      delete slotCache[st.fecha]; $('#modal').hidden = true;
      toast(`¡Reserva confirmada! ${DIAS[new Date(st.fecha + 'T00:00').getDay()]} ${fmt(st.fecha)} a las ${hr(st.hora)}.${res.correoEnviado ? ' Te enviamos un correo con los detalles 💜' : ' No pudimos enviar el correo.'}`);
      if (!res.correoEnviado) console.warn('Correo:', res.correoError);
    } catch (x) { $('#msg').textContent = x.message; g.disabled = false; g.textContent = 'Confirmar reserva'; delete slotCache[st.fecha]; }
  };
}
async function mine() {
  modal('<h2>Mis reservas</h2><p>Cargando…</p>');
  try {
    const r = await api('/api/mis-reservas'), hoy = ymd(new Date());
    modal(`<h2>Mis reservas</h2>${r.length ? r.map((x, i) => `<div class="rsv"><p><b>${fmt(x.fecha)} · ${hr(+x.hora.slice(0, 2))}</b><br>${esc(x.servicio)}${x.areaInfantil ? ' + ' + esc(x.areaInfantil) : ''} · <span class="tag ${x.estado === 'Cancelada' ? 'c' : ''}">${esc(x.estado)}</span></p>${x.estado === 'Confirmada' && x.fecha >= hoy ? `<button class="btn sm ghost" data-re="${i}">Cambiar día u hora</button>` : ''}</div>`).join('') : '<p class="empty">Aún no tienes reservas.</p>'}<button class="btn" id="nb">Nueva reserva</button>`);
    $('#nb').onclick = booking;
    $('#mbody').querySelectorAll('[data-re]').forEach(b => b.onclick = () => reschedule(r[+b.dataset.re]));
  } catch (x) { modal(`<h2>Mis reservas</h2><p class="msg">${esc(x.message)}</p>`); }
}
function reschedule(x) {
  const st = { fecha: '', hora: null };
  modal(`<h2>Cambiar mi reserva</h2><p>Ahora: <b>${fmt(x.fecha)} · ${hr(+x.hora.slice(0, 2))}</b> (${esc(x.servicio)}). Elige el nuevo día y hora; revisamos que haya cupo.</p>${pickerHTML()}<p class="msg" id="msg" role="alert"></p><button class="btn" id="go" style="width:100%">Confirmar cambio</button><button class="link" id="back">Volver a mis reservas</button>`);
  wirePicker(st, x); $('#back').onclick = mine;
  $('#go').onclick = async () => {
    if (!st.fecha || st.hora == null) return ($('#msg').textContent = 'Elige el nuevo día y hora.');
    const g = $('#go'); g.disabled = true; g.textContent = 'Revisando cupos…'; $('#msg').textContent = '';
    try {
      const res = await api('/api/reprogramar', 'POST', { id: x.id, fecha: st.fecha, hora: st.hora });
      delete slotCache[st.fecha]; delete slotCache[x.fecha]; toast(`¡Listo! Tu reserva ahora es el ${fmt(st.fecha)} a las ${hr(st.hora)}.${res.correoEnviado ? ' Te enviamos el nuevo detalle por correo 💜' : ''}`); mine();
    } catch (e) { $('#msg').textContent = e.message; g.disabled = false; g.textContent = 'Confirmar cambio'; delete slotCache[st.fecha]; }
  };
}

// ---------- Administración (un solo administrador) ----------
let chartTab = 'dia';
function chartHTML(st, tab) {
  const mes = st.mes.map((_, i) => i + 1), horas = HORAS.map(h => (h % 12 || 12) + (h < 12 ? 'a' : 'p'));
  const c = { dia: { l: horas, v: st.dia, t: 'Reservas de hoy, por hora' }, mes: { l: mes, v: st.mes, t: 'Reservas de este mes, por día' }, anio: { l: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'], v: st.anio, t: 'Reservas de este año, por mes' } }[tab];
  const max = Math.max(1, ...c.v), total = c.v.reduce((a, b) => a + b, 0);
  return `<div class="chart-head"><b>${c.t}</b><span>Total: <b>${total}</b></span></div><div class="bars">${c.v.map((v, i) => `<div class="bar-col" title="${c.l[i]}: ${v}"><span class="bv">${v || ''}</span><i style="height:${v ? Math.max(4, v / max * 100) : 0}%;animation-delay:${i * 25}ms"></i><span class="bl">${c.l[i]}</span></div>`).join('')}</div>`;
}
function rsvForm(r, vista) {
  const nuevo = !r; r = r || { nombre: '', correo: '', plan: 'basic', servicio: SERV[0], fecha: ymd(new Date()), hora: '09:00', areaInfantil: '', horasInfantil: '1', estado: 'Confirmada' };
  const servs = [...new Set([...SERV, 'Cuidado infantil', 'Visita general', r.servicio])], sel = (a, b) => (a == b ? 'selected' : '');
  modal(`<h2>${nuevo ? 'Nueva reserva' : 'Editar reserva'}</h2><form id="rf2" novalidate>
  <label for="f1">Nombre</label><input id="f1" value="${esc(r.nombre)}"><label for="f2">Correo</label><input id="f2" type="email" value="${esc(r.correo)}">
  <label for="f3">Plan</label><select id="f3">${PLANS.map(p => `<option value="${p.id}" ${sel(p.id, r.plan)}>${p.n}</option>`).join('')}</select>
  <label for="f4">Servicio</label><select id="f4">${servs.map(x => `<option ${sel(x, r.servicio)}>${esc(x)}</option>`).join('')}</select>
  <label for="f5">Día</label><input id="f5" type="date" value="${esc(r.fecha)}">
  <label for="f6">Hora</label><select id="f6">${HORAS.map(h => `<option value="${h}" ${sel(pad(h) + ':00', r.hora)}>${hr(h)}</option>`).join('')}</select>
  <label for="f7">Cuidado infantil</label><select id="f7"><option value="">Ninguno</option>${AGES.map(a => `<option value="${a[0]}" ${sel(a[0], r.areaInfantil)}>${a[0]} (${a[1]})</option>`).join('')}</select>
  <div id="f8box" ${r.areaInfantil ? '' : 'hidden'}><label for="f8">Horas de cuidado</label><select id="f8">${[1, 2, 3].map(n => `<option ${sel(n, r.horasInfantil)}>${n}</option>`).join('')}</select></div>
  <label for="f9">Estado</label><select id="f9">${['Confirmada', 'Atendida', 'Cancelada'].map(x => `<option ${sel(x, r.estado)}>${x}</option>`).join('')}</select>
  <p class="msg" id="msg" role="alert"></p><button class="btn" style="width:100%">Guardar</button></form>`);
  $('#f7').onchange = () => ($('#f8box').hidden = !$('#f7').value);
  $('#rf2').onsubmit = async e => {
    e.preventDefault(); const b = e.submitter || $('#rf2 .btn'); b.disabled = true; b.textContent = 'Guardando…';
    try {
      await api(nuevo ? '/api/admin/crear' : '/api/admin/editar', 'POST', { id: r.id, nombre: $('#f1').value, correo: $('#f2').value, plan: $('#f3').value, servicio: $('#f4').value, fecha: $('#f5').value, hora: $('#f6').value, areaInfantil: $('#f7').value, horasInfantil: $('#f7').value ? $('#f8').value : '', estado: $('#f9').value });
      $('#modal').hidden = true; toast(nuevo ? 'Reserva creada' : 'Reserva actualizada'); adminView(vista);
    } catch (x) { $('#msg').textContent = x.message; b.disabled = false; b.textContent = 'Guardar'; }
  };
}
async function adminView(vista = ymd(new Date())) {
  const el = $('#admin'), hoy = ymd(new Date()), prox = vista === 'proximas';
  if (me?.role !== 'admin') {
    el.innerHTML = `<div class="login-card"><h2>Administración</h2><form id="lf"><label for="u">Nombre de usuario</label><input id="u" autocomplete="username"><label for="p">Contraseña</label><input id="p" type="password" autocomplete="current-password"><p class="msg" id="msg" role="alert"></p><button class="btn">Entrar</button></form></div>`;
    $('#lf').onsubmit = async e => { e.preventDefault(); try { const d = await api('/api/admin/login', 'POST', { usuario: $('#u').value, clave: $('#p').value }); session(d.token, { role: 'admin' }); adminView(); } catch (x) { $('#msg').textContent = x.message; } };
    return;
  }
  try {
    const d = await api('/api/admin/reservas?' + (prox ? 'modo=proximas' : 'fecha=' + vista));
    const act = d.reservas.filter(r => r.estado !== 'Cancelada');
    const titulo = prox ? 'Próximas reservaciones' : vista === hoy ? 'Reservaciones de hoy' : 'Reservaciones del ' + fmt(vista);
    const row = r => `<tr>${prox ? `<td>${fmt(r.fecha)}</td>` : ''}<td>${hr(+String(r.hora).slice(0, 2))}</td><td>${esc(r.nombre)}</td><td>${esc(r.correo)}</td><td>${esc(planName(r.plan))}</td><td>${esc(r.servicio)}</td><td>${r.areaInfantil ? esc(r.areaInfantil) + ' · ' + esc(r.horasInfantil) + ' h' : '—'}</td><td><select data-id="${esc(r.id)}" aria-label="Estado de la reserva de ${esc(r.nombre)}">${['Confirmada', 'Atendida', 'Cancelada'].map(x => `<option ${x === r.estado ? 'selected' : ''}>${x}</option>`).join('')}</select></td><td class="acts"><button class="ic" data-ed="${esc(r.id)}" aria-label="Editar reserva de ${esc(r.nombre)}" title="Editar">✎</button><button class="ic del" data-del="${esc(r.id)}" aria-label="Eliminar reserva de ${esc(r.nombre)}" title="Eliminar">🗑</button></td></tr>`;
    el.innerHTML = `<div class="adm-top"><h2>${titulo}</h2><div class="adm-actions"><button class="btn sm" id="nw">+ Nueva reserva</button><button class="btn sm ghost" id="rf">↻ Actualizar</button><button class="btn sm ghost" id="xl">Abrir Google Sheets</button></div></div>
    <div class="adm-tabs"><button class="tab" id="t1" aria-pressed="${!prox && vista === hoy}">Hoy</button><button class="tab" id="t2" aria-pressed="${prox}">Próximas</button><label class="tab">Otro día <input type="date" id="df" value="${prox ? hoy : vista}"></label></div>
    <div class="stats"><div class="stat"><b>${act.length}</b>reservas activas</div><div class="stat"><b>${act.filter(r => r.areaInfantil).length}</b>con cuidado infantil</div><div class="stat"><b>${d.reservas.length - act.length}</b>canceladas</div></div>
    <div class="chart"><div class="adm-tabs"><button class="tab" data-ch="dia">Día</button><button class="tab" data-ch="mes">Mes</button><button class="tab" data-ch="anio">Año</button></div><div id="chbox"></div></div>
    <div class="tw">${d.reservas.length ? `<table><thead><tr>${prox ? '<th>Fecha</th>' : ''}<th>Hora</th><th>Nombre</th><th>Correo</th><th>Plan</th><th>Servicio</th><th>Cuidado infantil</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${d.reservas.map(row).join('')}</tbody></table>` : `<p class="empty">No hay reservas ${prox ? 'próximas' : 'para este día'}.</p>`}</div>`;
    const draw = () => { $('#chbox').innerHTML = chartHTML(d.stats, chartTab); el.querySelectorAll('[data-ch]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ch === chartTab)); };
    el.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { chartTab = b.dataset.ch; draw(); }); draw();
    $('#t1').onclick = () => adminView(); $('#t2').onclick = () => adminView('proximas'); $('#rf').onclick = () => adminView(vista);
    $('#nw').onclick = () => rsvForm(null, vista);
    $('#df').onchange = e => e.target.value && adminView(e.target.value);
    $('#xl').onclick = async () => { try { open((await api('/api/admin/sheet')).url, '_blank'); } catch (x) { toast(x.message); } };
    el.querySelectorAll('select[data-id]').forEach(x => x.onchange = async () => { try { await api('/api/admin/estado', 'PATCH', { id: x.dataset.id, estado: x.value }); adminView(vista); toast('Estado actualizado'); } catch (e) { toast(e.message); } });
    el.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => rsvForm(d.reservas.find(r => r.id === b.dataset.ed), vista));
    el.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      const r = d.reservas.find(x => x.id === b.dataset.del);
      if (!confirm(`¿Eliminar la reserva de ${r.nombre} (${fmt(r.fecha)}, ${hr(+r.hora.slice(0, 2))})? Esta acción no se puede deshacer.`)) return;
      try { await api('/api/admin/eliminar', 'POST', { id: r.id }); toast('Reserva eliminada'); adminView(vista); } catch (x) { toast(x.message); }
    });
  } catch (x) { session('', null); adminView(); }
}

function route() {
  const adm = location.hash === '#/admin';
  $('#public').hidden = adm; $('#admin').hidden = !adm; $('#nav').hidden = adm;
  if (adm) adminView(); else if (!location.hash || location.hash === '#/') scrollTo(0, 0);
}
addEventListener('hashchange', route);
drawAcct(); route();

// ================= EFECTOS Y ANIMACIONES =================
(() => {
  const $ = s => document.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

  const bar = Object.assign(document.createElement('div'), { className: 'progress' });
  document.body.prepend(bar);
  const topEl = $('.top'); let tick = false;
  addEventListener('scroll', () => {
    if (tick) return; tick = true;
    requestAnimationFrame(() => {
      const h = document.documentElement;
      bar.style.width = (scrollY / Math.max(1, h.scrollHeight - innerHeight)) * 100 + '%';
      topEl.classList.toggle('small', scrollY > 40); tick = false;
    });
  }, { passive: true });
  if (calm) return;

  const countUp = el => {
    const n = el.firstChild, to = parseInt(n.textContent.replace(/\D/g, ''), 10), t0 = performance.now();
    (function tick(t) {
      const k = Math.min(1, (t - t0) / 900);
      n.textContent = '$' + Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  };

  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
    if (e.target.classList.contains('plan')) countUp(e.target.querySelector('.price'));
  }), { threshold: .15 });
  document.querySelectorAll('.sec h2, .sub, .areas article, .age, .plan, .two > div').forEach(el => {
    el.classList.add('rv');
    el.style.setProperty('--d', [...el.parentNode.children].indexOf(el) * .12 + 's');
    io.observe(el);
  });

  const hero = $('.hero'), glyphs = ['♥', '✿', '✦'];
  for (let i = 0; i < 6; i++) {
    const s = document.createElement('span');
    s.className = 'fl'; s.setAttribute('aria-hidden', 'true'); s.textContent = glyphs[i % 3];
    s.style.cssText = `left:${5 + i * 11}%;--s:${14 + (i * 7) % 16}px;--t:${9 + (i * 3) % 7}s;--w:${-i * 1.7}s;--dx:${(i % 2 ? 1 : -1) * 40}px`;
    hero.append(s);
  }

  if (!fine) return;
  const arch = $('.arch');
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    arch.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5) * -28 + 'px');
    arch.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5) * -28 + 'px');
  });

  const sec = $('#membresias'), plans = [...document.querySelectorAll('.plan')], M = 90;
  const reset = c => { c.classList.remove('near'); c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); };
  sec.addEventListener('pointermove', e => plans.forEach(c => {
    const r = c.getBoundingClientRect();
    const near = e.clientX > r.left - M && e.clientX < r.right + M && e.clientY > r.top - M && e.clientY < r.bottom + M;
    if (!near) return reset(c);
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    c.classList.add('near');
    c.style.setProperty('--ry', (x - .5) * 14 + 'deg'); c.style.setProperty('--rx', (.5 - y) * 14 + 'deg');
    c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%');
  }));
  sec.addEventListener('pointerleave', () => plans.forEach(reset));

  document.addEventListener('click', e => {
    if (!e.target.closest('.btn')) return;
    for (let i = 0; i < 7; i++) {
      const s = document.createElement('span');
      s.className = 'burst'; s.textContent = '♥';
      s.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--dx:${(Math.random() - .5) * 130}px;--dy:${-40 - Math.random() * 80}px`;
      document.body.append(s); setTimeout(() => s.remove(), 800);
    }
  });
})();