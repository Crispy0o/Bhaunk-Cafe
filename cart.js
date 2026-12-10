const CONFIG = window.BHAUNK_CONFIG || {};
const WHATSAPP_NUMBER = CONFIG.whatsapp || '';
const CAFE_NAME = CONFIG.name || 'Bhaunk Café';
const BACKEND_URL = CONFIG.backendUrl || '';   

let cart = {};
let renderOrderPage = null;  

try {
  cart = JSON.parse(localStorage.getItem('bhaunk-cart')) || {};
} catch (error) {
  cart = {};
}

function saveCart() {
  try {
    localStorage.setItem('bhaunk-cart', JSON.stringify(cart));
  } catch (error) {
  }
}

function countItems() {
  let total = 0;
  for (const id in cart) {
    total = total + cart[id];
  }
  return total;
}

function updateBadge() {
  const badge = document.querySelector('[data-cart-count]');
  const count = countItems();
  badge.textContent = count;
  badge.hidden = count === 0;      
}

const addButtons = document.querySelectorAll('[data-add]');

addButtons.forEach(function (button) {
  button.dataset.label = button.textContent;     
  button.addEventListener('click', function () {
    const id = button.dataset.add;          
    cart[id] = (cart[id] || 0) + 1;          
    saveCart();
    updateBadge();

    const oldText = button.textContent;
    button.textContent = 'Added ♥';
    setTimeout(function () { button.textContent = oldText; }, 1000);
  });
});


const orderList = document.querySelector('.order-list');

if (orderList) {                             
  const summaryList = document.querySelector('#summary-list');
  const summaryEmpty = document.querySelector('#summary-empty');
  const totalEl = document.querySelector('#order-total');
  const form = document.querySelector('#order-form');
  const preview = document.querySelector('#order-preview');
  const message = document.querySelector('#order-message');
  const rows = document.querySelectorAll('.order-item');

  function render() {
    let total = 0;
    summaryList.innerHTML = '';

    rows.forEach(function (row) {
      const id = row.dataset.id;
      const name = row.dataset.name;
      const price = Number(row.dataset.price);   
      const qty = cart[id] || 0;

      row.querySelector('output').textContent = qty;  
      if (qty > 0) {
        total = total + qty * price;
        summaryList.innerHTML += '<li>' + qty + ' × ' + name + '<data value="' + (qty * price) + '">₹' + (qty * price) + '</data></li>';
      }
    });

    summaryEmpty.hidden = countItems() > 0;
    totalEl.textContent = '₹' + total;
    updateBadge();
  }

  orderList.addEventListener('click', function (event) {
    const button = event.target.closest('button');
    if (!button) return;

    const id = button.closest('.order-item').dataset.id;
    if (button.hasAttribute('data-inc') && (cart[id] || 0) < 10) {
      cart[id] = (cart[id] || 0) + 1;
    }
    if (button.hasAttribute('data-dec') && cart[id] > 0) {
      cart[id] = cart[id] - 1;
      if (cart[id] === 0) delete cart[id];      
    }
    saveCart();
    render();
  });

  document.querySelector('#clear-order').addEventListener('click', function () {
    cart = {};
    saveCart();
    preview.hidden = true;
    render();
  });

  function buildMessage() {
    let text = 'Hi ' + CAFE_NAME + '! New pre-order 🐾\n';
    text += 'Name: ' + form.elements.customer.value + '\n';
    text += 'Phone: ' + form.elements.phone.value + '\n';
    text += 'Pickup: today at ' + form.elements.pickup.value + '\n\nItems:\n';
    let total = 0;
    rows.forEach(function (row) {
      const qty = cart[row.dataset.id] || 0;
      if (qty > 0) {
        const price = Number(row.dataset.price);
        total = total + qty * price;
        text += '- ' + qty + ' x ' + row.dataset.name + ' (₹' + (qty * price) + ')\n';
      }
    });
    text += '\nTotal: ₹' + total + ' (pay at pickup)';
    if (form.elements.notes.value) text += '\nNotes: ' + form.elements.notes.value;
    return text;
  }

  function showMessage(text, kind) {
    message.textContent = text;
    message.dataset.kind = kind || '';
    message.hidden = false;
  }

  function formIsValid() {
    if (countItems() === 0) { showMessage('Your order is empty. Add something yummy first 🍪', 'warn'); return false; }
    if (!form.elements.customer.value.trim()) { showMessage('Please enter your name.', 'error'); return false; }
    const phone = form.elements.phone.value.replace(/\D/g, '').slice(-10);   // keep the last 10 digits
    if (!/^[6-9][0-9]{9}$/.test(phone)) { showMessage('Please enter a valid 10-digit mobile number.', 'error'); return false; }
    return true;
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();                     
    if (!formIsValid()) return;

    if (!BACKEND_URL) { sendOnWhatsApp(); return; }   
    const items = [];
    for (const id in cart) items.push({ id: id, qty: cart[id] });   
    const button = document.querySelector('#place-btn');
    button.disabled = true;                      
    showMessage('Placing your order…', '');

    fetch(BACKEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },   
      body: JSON.stringify({
        name: form.elements.customer.value.trim(),
        phone: form.elements.phone.value,
        time: form.elements.pickup.value,
        notes: form.elements.notes.value.trim(),
        items: items
      })
    })
      .then(function (response) { return response.json(); })
      .then(function (result) {
        if (result.ok) {
          cart = {};
          saveCart();
          render();
          showMessage('✅ Order ' + result.orderNumber + ' placed! Total ₹' + result.total + '. Show this number at the counter and pay at pickup.', '');
        } else {
          showMessage(result.error || 'Something went wrong. Please try again.', 'error');
          loadMenuStatus();                      
        }
      })
      .catch(function () {
        showMessage('Could not reach the server. Please use the WhatsApp button instead.', 'error');
      })
      .then(function () { button.disabled = false; });
  });

  function sendOnWhatsApp() {
    if (!formIsValid()) return;
    const text = buildMessage();
    preview.textContent = text;                
    preview.hidden = false;
    if (WHATSAPP_NUMBER) {
    
      window.open('https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(text), '_blank');
      showMessage('Opening WhatsApp. Press send there to place your order.', '');
    } else {
      showMessage('Demo mode: add the café WhatsApp number in config.js to send this for real.', 'warn');
    }
  }
  document.querySelector('#whatsapp-btn').addEventListener('click', sendOnWhatsApp);

  renderOrderPage = render;
  render();
}

updateBadge();


function loadMenuStatus() {
  if (!BACKEND_URL) return;                      
  fetch(BACKEND_URL + '?action=menu')
    .then(function (response) { return response.json(); })
    .then(function (data) {
      if (!data.ok) return;
      data.items.forEach(function (item) {
        const soldOut = !item.available;
        document.querySelectorAll('[data-add="' + item.id + '"]').forEach(function (button) {
          button.disabled = soldOut;
          button.textContent = soldOut ? 'Sold out today' : button.dataset.label;
        });
        document.querySelectorAll('.order-item[data-id="' + item.id + '"]').forEach(function (row) {
          row.classList.toggle('is-soldout', soldOut);
          row.querySelectorAll('[data-inc]').forEach(function (b) { b.disabled = soldOut; });
        });
        if (soldOut && cart[item.id]) { delete cart[item.id]; saveCart(); }   
      });
      updateBadge();
      if (renderOrderPage) renderOrderPage();
    })
    .catch(function () {  });
}
loadMenuStatus();
setInterval(loadMenuStatus, 60000);
