/* ON Hair & Beauty: the booking form never posts anywhere; it opens WhatsApp with a prefilled message. */
(function () {
  var form = document.getElementById('appointment');
  if (!form) return;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = function (n) { var el = form.elements[n]; return el ? el.value.trim() : ''; };
    var text = 'Hi ON Hair & Beauty, I would like to ask about ' + (v('service') || 'a service') + '.';
    if (v('day')) text += ' I am free on: ' + v('day') + '.';
    if (v('message')) text += ' ' + v('message');
    if (v('first_name')) text += ' (' + v('first_name') + ')';
    window.open(form.getAttribute('data-wa') + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
  });
})();
