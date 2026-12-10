(function () {
  'use strict';
  var tabs = document.querySelector('.menu-tabs');
  if (!tabs) return;
  var buttons = tabs.querySelectorAll('button');
  var lists = document.querySelectorAll('.menu-list');

  function show(id) {
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.show === id)); });
    lists.forEach(function (l) { l.hidden = l.id !== id; });
  }

  tabs.addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (button) show(button.dataset.show);
  });

  tabs.hidden = false;          
  show(buttons[0].dataset.show);
})();
