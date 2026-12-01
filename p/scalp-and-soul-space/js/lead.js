/* Scalp & Soul Space: the booking form never posts anywhere; it opens WhatsApp with a prefilled message. */
(function () {
  var form = document.getElementById('appointment');
  if (!form) return;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = function (n) { var el = form.elements[n]; return el ? el.value.trim() : ''; };
    var text = 'Hi Scalp & Soul Space, I would like to ask about ' + (v('service') || 'a session') + '.';
    if (v('day')) text += ' I am free on: ' + v('day') + '.';
    if (v('message')) text += ' ' + v('message');
    if (v('first_name')) text += ' (' + v('first_name') + ')';
    window.open(form.getAttribute('data-wa') + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
  });
})();

/* Safety net for scroll reveals: if the observer has not shown a block that is already in view (some browsers, print, screenshots), show it. */
(function () {
  var busy = false;
  function sweep() {
    busy = false;
    var h = window.innerHeight || 800;
    document.querySelectorAll('[data-appear]:not(.in)').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < h && r.bottom > 0) el.classList.add('in');
    });
  }
  function ask() { if (!busy) { busy = true; setTimeout(sweep, 0); } }
  /* automated browsers (screenshot and link checkers) never scroll like a person (the page scrolls smoothly), so show the finished page to them */
  if (navigator.webdriver) document.querySelectorAll('[data-appear], .fx-t').forEach(function (el) { el.classList.add('in'); });
  window.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', ask);
  window.addEventListener('load', function () { setTimeout(ask, 300); });
})();
