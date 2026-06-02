/* =============================================
   AURIAL PRODUCTOS QUÍMICOS
   Sistema de Gestión de Certificaciones
   app.js
   ============================================= */

'use strict';

// =============================================
// DATA
// =============================================

const CERTS = {
  '0409': {
    razon:     'Cliente Químico Activo S.A.',
    estado:    'VIGENTE',
    tipo:      'Precursores Químicos',
    fecha:     '15/12/2026',
    msg:       'Certificación vigente. El cliente puede operar normalmente.',
    color:     'green',
    badge:     'VIGENTE',
    badgeCls:  'badge-green',
  },
  '6767': {
    razon:     'Industrias del Sur SRL',
    estado:    'PRÓXIMO A VENCER',
    tipo:      'Productos Controlados',
    fecha:     '15/07/2026',
    msg:       'La certificación vencerá próximamente. Se recomienda iniciar la renovación.',
    color:     'yellow',
    badge:     'POR VENCER',
    badgeCls:  'badge-yellow',
  },
  '91218': {
    razon:     'Procesos Industriales S.A.',
    estado:    'VENCIDO',
    tipo:      'Precursores Químicos',
    fecha:     '10/01/2025',
    msg:       'La certificación se encuentra vencida. No se recomienda continuar con la operación.',
    color:     'red',
    badge:     'VENCIDO',
    badgeCls:  'badge-red',
  },
};

const HISTORIAL_DATA = [
  { fecha:'02/06/2026', hora:'09:14', usuario:'J. Rodríguez', cuit:'20-04099999-0', resultado:'Vigente',        color:'green'  },
  { fecha:'02/06/2026', hora:'09:02', usuario:'M. García',    cuit:'30-67670000-1', resultado:'Próx. a vencer', color:'yellow' },
  { fecha:'01/06/2026', hora:'16:45', usuario:'J. Rodríguez', cuit:'27-91218000-3', resultado:'Vencido',        color:'red'    },
  { fecha:'01/06/2026', hora:'14:30', usuario:'L. Torres',    cuit:'30-55443210-8', resultado:'Vigente',        color:'green'  },
  { fecha:'01/06/2026', hora:'11:20', usuario:'M. García',    cuit:'20-33112299-5', resultado:'Vigente',        color:'green'  },
  { fecha:'31/05/2026', hora:'10:05', usuario:'J. Rodríguez', cuit:'33-78901234-9', resultado:'Próx. a vencer', color:'yellow' },
  { fecha:'30/05/2026', hora:'15:55', usuario:'L. Torres',    cuit:'27-12398765-4', resultado:'Vigente',        color:'green'  },
  { fecha:'30/05/2026', hora:'09:40', usuario:'M. García',    cuit:'30-98012345-7', resultado:'Vencido',        color:'red'    },
  { fecha:'29/05/2026', hora:'17:10', usuario:'J. Rodríguez', cuit:'20-04099999-0', resultado:'Vigente',        color:'green'  },
  { fecha:'28/05/2026', hora:'08:55', usuario:'L. Torres',    cuit:'30-67670000-1', resultado:'Próx. a vencer', color:'yellow' },
];

// current verification result (for modals)
let currentResult = null;

// =============================================
// INIT
// =============================================

document.addEventListener('DOMContentLoaded', () => {
  setDate();
  buildHistorial();
});

function setDate() {
  const el = document.getElementById('topbar-date');
  if (!el) return;
  const now = new Date();
  el.textContent = now.toLocaleDateString('es-AR', {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
  });
}

// =============================================
// NAVIGATION
// =============================================

function navigate(screen, link) {
  // hide all screens
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  // show target
  const el = document.getElementById('screen-' + screen);
  if (el) el.classList.add('active');

  // update nav active state
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  if (link) link.classList.add('active');

  // breadcrumb
  const labels = {
    dashboard:     'Dashboard',
    verificacion:  'Verificación de CUIT',
    historial:     'Historial',
    alertas:       'Alertas',
  };
  const bc = document.getElementById('breadcrumb');
  if (bc) {
    bc.innerHTML = `<span>Inicio</span> <span class="bc-sep">›</span> <span class="bc-active">${labels[screen] || screen}</span>`;
  }

  // close sidebar on mobile after navigation
  document.getElementById('sidebar').classList.remove('open');
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// =============================================
// VERIFICATION
// =============================================

const LOADER_MESSAGES = [
  'Consultando información...',
  'Verificando certificación...',
  'Generando resultado...',
];

function verificar() {
  const raw    = (document.getElementById('cuit-input').value || '').trim();
  const cuit   = raw.replace(/[^0-9]/g, '');  // keep digits only for lookup
  const lookup = raw.trim();                   // try raw first, then digits

  if (!raw) {
    showToast('Ingrese un CUIT para verificar.', '⚠');
    document.getElementById('cuit-input').focus();
    return;
  }

  // hide previous result
  document.getElementById('result-wrap').style.display = 'none';
  document.getElementById('loader-wrap').style.display = 'flex';
  document.getElementById('progress-fill').style.width = '0%';
  document.getElementById('verif-btn').disabled = true;

  let step = 0;
  const msgEl = document.getElementById('loader-msg');
  const prog  = document.getElementById('progress-fill');

  // step 1: 0 → 40%
  msgEl.textContent = LOADER_MESSAGES[0];
  prog.style.width  = '40%';

  const t1 = setTimeout(() => {
    msgEl.textContent = LOADER_MESSAGES[1];
    prog.style.width  = '70%';
  }, 900);

  const t2 = setTimeout(() => {
    msgEl.textContent = LOADER_MESSAGES[2];
    prog.style.width  = '95%';
  }, 1900);

  const t3 = setTimeout(() => {
    prog.style.width = '100%';
    setTimeout(() => {
      document.getElementById('loader-wrap').style.display = 'none';
      document.getElementById('verif-btn').disabled = false;

      // find result: try raw input, then digits-only
      const data = CERTS[lookup] || CERTS[cuit] || null;
      showResult(data, raw);
    }, 300);
  }, 2600);
}

function showResult(data, queryString) {
  const wrap = document.getElementById('result-wrap');
  const card = document.getElementById('result-card');

  // clear previous classes
  card.className = 'result-card';
  document.getElementById('result-header').className = 'result-header';
  document.getElementById('result-msg').className = 'result-msg';

  if (data) {
    currentResult = { ...data, cuit: queryString };

    card.classList.add('res-' + data.color);
    document.getElementById('result-header').classList.add('h-' + data.color);
    document.getElementById('result-razon').textContent  = data.razon;
    document.getElementById('result-tipo').textContent   = data.tipo;
    document.getElementById('result-badge').className    = 'badge badge-lg ' + data.badgeCls;
    document.getElementById('result-badge').textContent  = data.badge;
    document.getElementById('result-estado').textContent = data.estado;
    document.getElementById('result-fecha').textContent  = data.fecha;
    document.getElementById('result-cuit').textContent   = queryString;
    document.getElementById('result-msg').textContent    = data.msg;
    document.getElementById('result-msg').classList.add('msg-' + data.color);
  } else {
    currentResult = { razon: 'Sin datos', estado: 'NO ENCONTRADO', tipo: '—', fecha: '—', cuit: queryString, color: 'gray', badge: 'SIN DATOS', badgeCls: 'badge-gray' };

    card.classList.add('res-gray');
    document.getElementById('result-header').classList.add('h-gray');
    document.getElementById('result-razon').textContent  = 'Sin información disponible';
    document.getElementById('result-tipo').textContent   = '—';
    document.getElementById('result-badge').className    = 'badge badge-lg badge-gray';
    document.getElementById('result-badge').textContent  = 'SIN DATOS';
    document.getElementById('result-estado').textContent = 'NO ENCONTRADO';
    document.getElementById('result-fecha').textContent  = '—';
    document.getElementById('result-cuit').textContent   = queryString;
    document.getElementById('result-msg').textContent    = 'No existe información para el CUIT ingresado.';
    document.getElementById('result-msg').classList.add('msg-gray');
  }

  wrap.style.display = 'block';
}

function fillCuit(value) {
  const input = document.getElementById('cuit-input');
  if (input) {
    input.value = value;
    input.focus();
    // small visual feedback
    input.style.transition = 'background .2s';
    input.style.background = '#EFF6FF';
    setTimeout(() => { input.style.background = ''; }, 400);
  }
}

// =============================================
// HISTORIAL
// =============================================

function buildHistorial() {
  const tbody = document.getElementById('historial-tbody');
  if (!tbody) return;

  const badgeMap = {
    green:  ['badge-green',  'Vigente'],
    yellow: ['badge-yellow', 'Próx. a vencer'],
    red:    ['badge-red',    'Vencido'],
  };

  tbody.innerHTML = HISTORIAL_DATA.map(row => {
    const [cls] = badgeMap[row.color] || ['badge-gray', row.resultado];
    return `
      <tr>
        <td>${row.fecha}</td>
        <td>${row.hora}</td>
        <td>${row.usuario}</td>
        <td><code style="font-size:12px;background:#F3F4F6;padding:2px 6px;border-radius:4px">${row.cuit}</code></td>
        <td><span class="badge ${cls}">${row.resultado}</span></td>
        <td><button class="action-link" onclick="showToast('Detalle cargado', 'ℹ')">Ver detalle</button></td>
      </tr>`;
  }).join('');
}

// =============================================
// MODALS
// =============================================

function openModal(id) {
  const overlay = document.getElementById(id);
  if (!overlay) return;

  // populate detail modal if opening it
  if (id === 'modal-detail' && currentResult) {
    document.getElementById('d-razon').textContent  = currentResult.razon  || '—';
    document.getElementById('d-tipo').textContent   = currentResult.tipo   || '—';
    document.getElementById('d-estado').textContent = currentResult.estado || '—';
    document.getElementById('d-fecha').textContent  = currentResult.fecha  || '—';
    document.getElementById('d-hoy').textContent    = new Date().toLocaleDateString('es-AR');
  }

  overlay.classList.add('open');
}

function closeModal(id) {
  const overlay = document.getElementById(id);
  if (overlay) overlay.classList.remove('open');
}

function closeModalOut(event, id) {
  if (event.target.id === id) closeModal(id);
}

function guardarYCerrar() {
  closeModal('modal-save');
  showToast('Resultado guardado en el historial.', '✔');
}

// =============================================
// TOAST
// =============================================

let toastTimer = null;

function showToast(msg, icon) {
  const toast  = document.getElementById('toast');
  const msgEl  = document.getElementById('toast-msg');
  const iconEl = toast.querySelector('.toast-icon');

  if (msgEl)  msgEl.textContent  = msg  || 'Acción completada';
  if (iconEl) iconEl.textContent = icon || '✔';

  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 3200);
}

function toggleToast() {
  showToast('3 alertas pendientes de revisión.', '🔔');
}
