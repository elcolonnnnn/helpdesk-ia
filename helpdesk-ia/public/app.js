/* Cliente web mínimo. Todo el contenido dinámico se inserta con textContent (nunca innerHTML) para evitar XSS. */
(function () {
  let token = null; // el token vive solo en memoria: no se guarda en localStorage
  let me = null;
  const $ = (id) => document.getElementById(id);

  // El servidor guarda el texto escapado (&lt; etc.); se decodifica solo para mostrarlo como texto plano.
  const unesc = (s) => String(s == null ? '' : s)
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, '/').replace(/&#x5C;/g, '\\').replace(/&#96;/g, '`').replace(/&amp;/g, '&');

  function el(tag, text, cls) {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }

  function notify(text, ok) {
    const m = $('msg');
    m.textContent = text;
    m.className = ok ? 'ok' : '';
    m.hidden = !text;
  }

  async function api(path, opts) {
    const o = opts || {};
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    const res = await fetch('/api' + path, { method: o.method || 'GET', headers, body: o.body ? JSON.stringify(o.body) : undefined });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const e = data.error || {};
      const det = e.details ? ': ' + e.details.map((d) => d.mensaje).join(', ') : '';
      throw new Error((e.message || 'Error') + det);
    }
    return data;
  }

  const guard = (fn) => async (ev) => {
    if (ev && ev.preventDefault) ev.preventDefault();
    try { notify(''); await fn(ev); } catch (err) { notify(err.message); }
  };

  const formData = (form) => Object.fromEntries(new FormData(form).entries());

  async function enterApp(data) {
    token = data.token; me = data.user;
    $('auth').hidden = true; $('app').hidden = false; $('userbox').hidden = false;
    $('whoami').textContent = unesc(me.nombre) + ' (' + me.rol + ')';
    $('newTicketBox').hidden = me.rol === 'agente';
    await loadTickets();
  }

  function logout() {
    token = null; me = null;
    $('auth').hidden = false; $('app').hidden = true; $('userbox').hidden = true; $('detail').hidden = true;
  }

  async function loadTickets() {
    const { data } = await api('/tickets');
    const ul = $('ticketList');
    ul.replaceChildren();
    if (!data.length) ul.append(el('li', 'No hay tickets.', 'meta'));
    data.forEach((t) => {
      const li = el('li', undefined, 'ticket');
      li.append(el('strong', '#' + t.id + ' ' + unesc(t.asunto)));
      li.append(el('div', t.estado + ' · prioridad ' + t.prioridad + (t.creador ? ' · ' + unesc(t.creador.nombre) : ''), 'meta'));
      li.addEventListener('click', guard(() => openTicket(t.id)));
      ul.append(li);
    });
  }

  async function openTicket(id) {
    const { ticket: t } = await api('/tickets/' + id);
    const box = $('detail');
    box.replaceChildren();
    box.hidden = false;
    box.append(el('h3', '#' + t.id + ' ' + unesc(t.asunto)));
    box.append(el('p', 'Estado: ' + t.estado + ' · Prioridad: ' + t.prioridad + ' · Categoría: ' + (t.categoria || 'sin clasificar'), 'meta'));
    box.append(el('p', unesc(t.descripcion)));

    const isStaff = me.rol !== 'cliente';
    if (isStaff) box.append(staffControls(t));

    box.append(el('h4', 'Comentarios'));
    (t.comentarios || []).forEach((c) => {
      const d = el('div', undefined, 'comment');
      d.append(el('div', unesc(c.autor ? c.autor.nombre : '—') + ' (' + (c.autor ? c.autor.rol : '') + ')', 'meta'));
      d.append(el('div', unesc(c.contenido)));
      box.append(d);
    });

    const form = document.createElement('form');
    const ta = document.createElement('textarea');
    ta.id = 'commentText'; ta.required = true; ta.maxLength = 2000; ta.rows = 3; ta.placeholder = 'Escribe un comentario…';
    form.append(ta, el('button', 'Comentar'));
    form.addEventListener('submit', guard(async () => {
      await api('/tickets/' + t.id + '/comments', { method: 'POST', body: { contenido: ta.value } });
      await openTicket(t.id);
    }));
    box.append(form);
  }

  function staffControls(t) {
    const wrap = el('div');
    const row = el('div', undefined, 'row');
    const sel = document.createElement('select');
    ['abierto', 'en_proceso', 'resuelto', 'cerrado'].forEach((s) => {
      const o = el('option', s); o.value = s; o.selected = s === t.estado; sel.append(o);
    });
    const save = el('button', 'Guardar estado');
    save.addEventListener('click', guard(async () => { await api('/tickets/' + t.id, { method: 'PATCH', body: { estado: sel.value } }); await loadTickets(); await openTicket(t.id); notify('Estado actualizado', true); }));
    const assign = el('button', 'Asignarme', 'secondary');
    assign.addEventListener('click', guard(async () => { await api('/tickets/' + t.id, { method: 'PATCH', body: { agenteId: me.id } }); await openTicket(t.id); notify('Ticket asignado', true); }));
    const ai = el('button', 'Sugerencia IA');
    ai.addEventListener('click', guard(async () => {
      const { sugerencia } = await api('/tickets/' + t.id + '/ai-suggestion', { method: 'POST' });
      await loadTickets();
      await openTicket(t.id);
      showSuggestion(sugerencia);
    }));
    row.append(sel, save, assign, ai);
    wrap.append(row);

    if (t.resumenIA) wrap.append(suggestionBox({ resumen: t.resumenIA, borrador: t.borradorIA, categoria: t.categoria, prioridad: t.prioridad }));
    return wrap;
  }

  function suggestionBox(s) {
    const d = el('div', undefined, 'ai');
    d.append(el('strong', 'Sugerencia de IA (revísala antes de usarla)'));
    d.append(el('p', 'Categoría: ' + s.categoria + ' · Prioridad: ' + s.prioridad, 'meta'));
    d.append(el('p', 'Resumen: ' + unesc(s.resumen)));
    d.append(el('p', 'Borrador: ' + unesc(s.borrador)));
    const use = el('button', 'Usar borrador en comentario', 'secondary');
    use.addEventListener('click', () => { const ta = $('commentText'); if (ta) { ta.value = unesc(s.borrador); ta.focus(); } });
    d.append(use);
    return d;
  }

  function showSuggestion() { notify('Sugerencia de IA generada y guardada en el ticket', true); }

  $('loginForm').addEventListener('submit', guard(async (ev) => enterApp(await api('/auth/login', { method: 'POST', body: formData(ev.target) }))));
  $('registerForm').addEventListener('submit', guard(async (ev) => {
    const d = formData(ev.target);
    await api('/auth/register', { method: 'POST', body: d });
    await enterApp(await api('/auth/login', { method: 'POST', body: { email: d.email, password: d.password } }));
  }));
  $('ticketForm').addEventListener('submit', guard(async (ev) => {
    await api('/tickets', { method: 'POST', body: formData(ev.target) });
    ev.target.reset();
    await loadTickets();
    notify('Ticket creado', true);
  }));
  $('logout').addEventListener('click', logout);
})();
