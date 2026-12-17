if (typeof document !== 'undefined') document.documentElement.classList.replace('no-js', 'js');

const FREE_SHIPPING_THRESHOLD = 1500;
const DELIVERY_FEE = 180;

function calculateShipping(subtotal, method) {
  return method === 'delivery' && subtotal > 0 && subtotal < FREE_SHIPPING_THRESHOLD
    ? DELIVERY_FEE : 0;
}

function normalizePhone(phone) {
  return phone.replace(/[\s-]/g, '');
}

function isValidPhone(phone) {
  return /^09[0-9]{8}$/.test(normalizePhone(phone));
}

function formatLocalDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function getMinDate(today, hasGift) {
  const date = new Date(today.getTime());
  date.setDate(date.getDate() + (hasGift ? 7 : 3));
  return formatLocalDate(date);
}

function getWeekday(dateString) {
  // 加上本地時間，避免只有年月日的字串被解析成 UTC 午夜。
  const date = new Date(`${dateString}T12:00:00`);
  if (Number.isNaN(date.getTime()) || formatLocalDate(date) !== dateString) return '';
  return '日一二三四五六'[date.getDay()];
}

function formatNumber(amount) {
  return amount.toLocaleString('en-US');
}

function money(amount) {
  return `NT$ ${formatNumber(amount)}`;
}

function clampQuantity(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(20, Math.max(0, Math.trunc(number))) : 0;
}

function summarizeOrder(items, method) {
  let subtotal = 0;
  const lines = [];
  for (const { name, price, quantity } of items) {
    if (!quantity) continue;
    const amount = price * quantity;
    subtotal += amount;
    lines.push(`${name} × ${quantity} 盒　${money(amount)}`);
  }
  const shipping = calculateShipping(subtotal, method);
  return { lines, subtotal, shipping, total: subtotal + shipping };
}

function buildMessage({ items, method, date, name, phone, address, note = '' }) {
  const delivery = method === 'delivery';
  const { lines, subtotal, shipping, total } = summarizeOrder(items, method);
  const shippingNote = delivery
    ? `（${subtotal >= FREE_SHIPPING_THRESHOLD ? '已達' : '滿'} ${money(FREE_SHIPPING_THRESHOLD)} 免運）`
    : '（工作坊自取免運）';
  return [
    '【竹里手作麻糬 預訂】',
    `姓名：${name.trim()}`,
    `手機：${normalizePhone(phone)}`,
    `取貨方式：${delivery ? '冷藏宅配' : '工作坊自取'}`,
    `${delivery ? '希望到貨日' : '取貨日'}：${date}（${getWeekday(date)}）`,
    ...(delivery ? [`地址：${address.trim()}`] : []),
    '—— 品項 ——',
    ...lines,
    `小計：${money(subtotal)}`,
    `運費：${money(shipping)}${shippingNote}`,
    `總計：${money(total)}`,
    `備註：${note.trim() || '無'}`,
    '※ 此為作品集示範訊息，不會傳送給任何人',
  ].join('\n');
}

function initNavigation() {
  const toggle = document.getElementById('menu-toggle');
  const nav = document.getElementById('site-nav');
  if (!toggle || !nav) return;

  function setOpen(open) {
    nav.classList.toggle('is-open', open);
    nav.style.maxHeight = '';
    if (open) {
      // 依選單實際位置扣掉底部行動條，矮螢幕時選單可自行捲動。
      const bar = document.querySelector('.mobile-bar');
      const barHeight = bar && getComputedStyle(bar).display !== 'none' ? bar.offsetHeight : 0;
      const room = window.innerHeight - nav.getBoundingClientRect().top - barHeight;
      nav.style.maxHeight = `${Math.max(160, Math.floor(room))}px`;
    }
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
  }

  setOpen(false);
  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });
  nav.addEventListener('focusout', (event) => {
    // 鍵盤 Tab 離開手機選單時自動收合，避免焦點落在被選單蓋住的內容。
    if (nav.classList.contains('is-open') && event.relatedTarget && !nav.contains(event.relatedTarget)
      && event.relatedTarget !== toggle) setOpen(false);
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth >= 960 && nav.classList.contains('is-open')) setOpen(false);
  });
}

function initSteppers() {
  for (const card of document.querySelectorAll('.product, .gift')) {
    const input = card.querySelector('input.qty');
    if (!input) continue;
    input.value = '0';
    input.addEventListener('input', () => {
      // 暫時允許清空，讓使用者可以直接鍵入新數量。
      if (input.value !== '') input.value = String(clampQuantity(input.value));
    });
    input.addEventListener('change', () => {
      input.value = String(clampQuantity(input.value));
    });
    for (const button of card.querySelectorAll('button[data-action="dec"], button[data-action="inc"]')) {
      button.addEventListener('click', (event) => {
        event.preventDefault();
        const delta = button.dataset.action === 'inc' ? 1 : -1;
        const next = String(clampQuantity(clampQuantity(input.value) + delta));
        if (next === input.value) return;
        input.value = next;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
    }
  }
}

function setError(field, message, errorId = `err-${field.id}`) {
  const error = document.getElementById(errorId);
  if (error) {
    error.textContent = message;
    const ids = new Set((field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
    ids.add(errorId);
    field.setAttribute('aria-describedby', [...ids].join(' '));
  }
  if (message) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
}

function initOrderBuilder() {
  const byId = (id) => document.getElementById(id);
  const builder = byId('order-builder');
  if (!builder) return;

  const method = byId('pickup-method');
  const date = byId('pickup-date');
  const name = byId('cust-name');
  const phone = byId('cust-phone');
  const address = byId('cust-address');
  const note = byId('cust-note');
  const list = byId('order-lines');
  const panel = byId('message-panel');
  const message = byId('line-message');
  const status = byId('order-status');
  const build = byId('build-message');
  if (!method || !date || !name || !phone || !address || !list || !panel || !message || !build) return;

  const products = [];
  for (const card of document.querySelectorAll('.product, .gift')) {
    const input = card.querySelector('input.qty');
    const price = Number(card.dataset.price);
    if (!input || !card.dataset.name || !Number.isInteger(price) || price <= 0) continue;
    products.push({ input, price, name: card.dataset.name, gift: card.classList.contains('gift') });
  }
  const firstQty = products[0]?.input;
  // 沿用 HTML 內含連結的空狀態；找不到時才自行建立。
  let emptyLine = list.querySelector?.('li.empty');
  if (!emptyLine) {
    emptyLine = document.createElement('li');
    emptyLine.className = 'empty';
    emptyLine.textContent = '尚未選擇任何商品，請先到招牌口味或年節禮盒點選「＋」增加盒數。';
  }
  let hasGift = false;
  for (const field of [method, date, name, phone]) field.required = true;

  function showText(id, text) {
    const element = byId(id);
    if (element) element.textContent = text;
  }

  function clearPreview() {
    panel.hidden = true;
    message.value = '';
    if (status) status.textContent = '';
  }

  function syncMethod() {
    const delivery = method.value === 'delivery';
    const wrapper = byId('address-field');
    if (wrapper) wrapper.hidden = !delivery;
    address.required = delivery;
    if (!delivery) setError(address, '');
    showText('pickup-date-label', delivery ? '希望到貨日（必填）' : '取貨日（必填）');
  }

  function dateError() {
    if (!date.value || !getWeekday(date.value)) return '請選擇取貨日或希望到貨日。';
    if (method.value === 'pickup' && getWeekday(date.value) === '一') {
      return '工作坊週一公休，請選擇其他自取日期。';
    }
    if (date.value >= date.min) return '';
    return hasGift
      ? `訂單包含禮盒須於 7 天前預訂，請選擇 ${date.min}（含）之後的日期。`
      : `一般口味須於 3 天前預訂，請選擇 ${date.min}（含）之後的日期。`;
  }

  function freeShippingHint(subtotal) {
    if (method.value !== 'delivery' || subtotal <= 0) return '';
    return subtotal >= FREE_SHIPPING_THRESHOLD
      ? `已達 ${money(FREE_SHIPPING_THRESHOLD)}，冷藏宅配免運。`
      : `再買 ${money(FREE_SHIPPING_THRESHOLD - subtotal)} 即享冷藏宅配免運。`;
  }

  function refreshOrder(announce = false) {
    const items = products.map(({ input, ...item }) => ({
      ...item, quantity: clampQuantity(input.value),
    })).filter((item) => item.quantity > 0);
    hasGift = items.some((item) => item.gift);
    date.min = getMinDate(new Date(), hasGift);
    if (date.value) setError(date, dateError());
    if (items.length) setError(firstQty, '', 'err-items');
    const summary = summarizeOrder(items, method.value);
    const lines = summary.lines.map((line) => {
      const li = document.createElement('li');
      li.textContent = line;
      return li;
    });
    list.replaceChildren(...(lines.length ? lines : [emptyLine]));
    showText('order-subtotal', money(summary.subtotal));
    showText('order-shipping', money(summary.shipping));
    showText('order-total', money(summary.total));
    const boxes = items.reduce((sum, item) => sum + item.quantity, 0);
    const hint = byId('free-ship-hint');
    if (hint) {
      hint.textContent = freeShippingHint(summary.subtotal);
      hint.hidden = !hint.textContent;
    }
    const count = byId('cart-count');
    if (count) {
      count.textContent = boxes ? `（${boxes}）` : '';
      count.hidden = !boxes;
    }
    if (announce) {
      showText('cart-status', boxes
        ? `已選 ${boxes} 盒，試算總計 ${money(summary.total)}。`
        : '尚未選擇任何商品。');
    }
    return items;
  }

  const checks = new Map([
    [method, () => ['delivery', 'pickup'].includes(method.value) ? '' : '請選擇取貨方式。'],
    [date, dateError],
    [name, () => name.value.trim() ? '' : '請填寫訂購人姓名。'],
    [phone, () => {
      if (!phone.value.trim()) return '請填寫聯絡手機號碼。';
      return isValidPhone(phone.value) ? '' : '手機格式不正確，請輸入 09 開頭共 10 碼數字。';
    }],
    [address, () => method.value === 'delivery' && !address.value.trim()
      ? '選擇冷藏宅配時，請填寫完整收件地址。' : ''],
  ]);

  function onEdit(event) {
    clearPreview();
    const field = event.currentTarget;
    if (field === method) syncMethod();
    if (field === method || field.classList.contains('qty')) refreshOrder(true);
    if (checks.has(field) && (field.hasAttribute('aria-invalid') || field === date)) {
      setError(field, checks.get(field)());
    }
  }

  for (const field of [...checks.keys(), note, ...products.map((item) => item.input)]) {
    if (!field) continue;
    field.addEventListener('input', onEdit);
    field.addEventListener('change', onEdit);
  }

  build.addEventListener('click', (event) => {
    event.preventDefault();
    clearPreview();
    syncMethod();
    const items = refreshOrder();
    if (!items.length) {
      const error = '請至少選擇 1 盒麻糬或禮盒，再產生預訂訊息。';
      if (firstQty) setError(firstQty, error, 'err-items');
      else showText('err-items', error);
    }
    for (const [field, check] of checks) setError(field, check());
    if (!items.length) {
      firstQty?.focus();
      return;
    }
    const invalid = builder.querySelector('[aria-invalid="true"]');
    if (invalid) {
      invalid.focus();
      return;
    }
    message.value = buildMessage({
      items, method: method.value, date: date.value, name: name.value,
      phone: phone.value, address: address.value, note: note?.value,
    });
    panel.hidden = false;
    showText('order-status', '已產生 LINE 預訂訊息，請核對內容後點選「複製預訂訊息」。此為作品集示範，不會傳送任何資料。');
  });

  byId('copy-message')?.addEventListener('click', async (event) => {
    event.preventDefault();
    const text = message.value;
    if (panel.hidden || !text) return;
    try {
      await navigator.clipboard.writeText(text);
      if (message.value === text) {
        showText('order-status', '已成功複製預訂訊息！真實商家網站可引導顧客貼至官方 LINE 完成訂購（本網站僅為示範）。');
      }
    } catch {
      if (message.value !== text) return;
      message.focus();
      message.select();
      showText('order-status', '目前瀏覽器無法自動複製，已為你全選上方訊息文字，請按 Ctrl+C（手機請長按選取複製）。');
    }
  });

  clearPreview();
  syncMethod();
  refreshOrder();
}

function initialize() {
  for (const init of [initNavigation, initSteppers, initOrderBuilder]) {
    try {
      init();
    } catch (error) {
      console.error(`${init.name} 初始化失敗`, error);
    }
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
  } else {
    initialize();
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = {
  calculateShipping, normalizePhone, isValidPhone, formatLocalDate, getMinDate, getWeekday,
  formatNumber, money, clampQuantity, summarizeOrder, buildMessage,
};
