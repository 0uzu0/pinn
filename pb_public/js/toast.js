/* pinn. – Global short toast (js/toast.js, since 2.9.10.4)
   Shared UI primitive: until now finShowToast lived in the finance module (js/savings.js), although the whole
   app calls it for short feedback. The name stays for every existing caller; window.PinnToast is the shared
   handle for new code. The toast element #finToast is part of the app shell. */
let finToastTimer = null;
function finShowToast(text, isError = false) {
  const el = document.getElementById('finToast');
  if (!el) return;
  el.textContent = text;
  el.style.background = isError ? FIN_RED : '';
  el.classList.remove('hidden');
  clearTimeout(finToastTimer);
  finToastTimer = setTimeout(() => el.classList.add('hidden'), isError ? 5000 : 3500);
}
window.PinnToast = { show: finShowToast };

(window.PINN_PARTS = window.PINN_PARTS || []).push('toast');
