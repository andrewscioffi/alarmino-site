// 13/12: monta os depoimentos da página. Só passa o que é de pessoa real e autorizado; o texto é escapado.
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function validos(lista) {
  return (Array.isArray(lista) ? lista : [])
    .filter((d) => d && d.real === true && d.autorizou === true && String(d.frase || '').trim() && String(d.nome || '').trim())
    .slice(0, 3);
}

export function depoimentosHtml(lista) {
  return validos(lista).map((d) => `<figure class="depo"><blockquote>“${esc(d.frase.trim())}”</blockquote>`
    + `<figcaption><b>${esc(d.nome.trim())}</b>${d.quem ? `<span>${esc(String(d.quem).trim())}</span>` : ''}</figcaption></figure>`).join('');
}

export function ligarDepoimentos(doc, lista) {
  const sec = doc.querySelector('[data-depoimentos]');
  const alvo = doc.querySelector('[data-depo-lista]');
  const html = depoimentosHtml(lista);
  if (!sec || !alvo || !html) return 0;
  alvo.innerHTML = html;
  sec.hidden = false;
  return validos(lista).length;
}
