// O PIXEL DA META NO SITE DO ALARMINO (12/12/2026, o Andrews: "Pode preparar").
// Para quê: o anúncio buscar quem espera a página abrir (visualização da página), e depois quem assina, em vez do clique mais barato.
// É um conjunto de dados só do Alarmino (nunca o "pinecost" da Pineapple): o id fica em valores.js (PIXEL_ID); vazio = desligado.
// Como, sem código de fora no site: cada sinal é uma imagem de 1 ponto pedida a www.facebook.com/tr (o mesmo pedido que o script
// da Meta faria). Assim a gente escolhe exatamente o que vai:
//   - só a página, sem o ? e sem o # (o código de acesso ao cadastro e o código da Stripe nunca saem)
//   - o evento e, na compra, o valor; nada de nome, e-mail, telefone, horário ou nome de remédio
//   - o fbp (um número da visita, guardado no navegador) e o fbc (o fbclid de quem chegou por anúncio)
// Só depois do "Pode medir" no aviso. "Agora não" vale até a pessoa limpar o navegador.
// A página de pagamento confirmado e o cadastro NÃO mandam a página: só o sinal da compra (o cadastro tem dado de saúde).
import { PIXEL_ID } from '../valores.js';

const TR = 'https://www.facebook.com/tr/';
const K_ESCOLHA = 'alarmino:pixel';
const K_FBP = 'alarmino:fbp';
const K_FBC = 'alarmino:fbc';
const K_COMPRAS = 'alarmino:compras-medidas';
const RX_FBCLID = /^[A-Za-z0-9_-]{1,500}$/;
const RX_PIXEL = /^\d{10,20}$/;

/** O armazenamento do navegador (localStorage). Sem ele (aba anônima, bloqueado), tudo devolve null/false. */
export function guarda(janela) {
  return {
    ler: (k) => { try { return janela.localStorage.getItem(k); } catch { return null; } },
    por: (k, v) => { try { janela.localStorage.setItem(k, v); return true; } catch { return false; } },
    tirar: (k) => { try { janela.localStorage.removeItem(k); } catch { /* nada */ } },
  };
}

/** O fbc do anúncio (fb.1.<hora>.<fbclid>), se a pessoa chegou por um clique no anúncio. */
export function fbcDoEndereco(busca, agora = Date.now()) {
  const id = new URLSearchParams(busca ?? '').get('fbclid');
  return id && RX_FBCLID.test(id) ? `fb.1.${agora}.${id}` : null;
}

const novoFbp = (agora, sorte = Math.random) => `fb.1.${agora}.${String(Math.floor(sorte() * 9e9) + 1e9)}`;

/** O endereço do sinal: a página sem ? e sem #, o evento, os números e o fbp/fbc. */
export function enderecoDoSinal(evento, { pixel, pagina, dados = {}, eid, fbp, fbc, agora = Date.now() }) {
  const p = new URLSearchParams({ id: pixel, ev: evento, dl: `${pagina.origin}${pagina.pathname}`, ts: String(agora) });
  for (const [k, v] of Object.entries(dados)) p.set(`cd[${k}]`, String(v));
  if (eid) p.set('eid', eid);
  if (fbp) p.set('fbp', fbp);
  if (fbc) p.set('fbc', fbc);
  return `${TR}?${p}`;
}

/** O pixel de uma página. `enviar(url)` manda o sinal; `g` é o armazenamento. Sem id válido ou sem armazenamento, nada sai. */
export function criarPixel({ g, pagina, enviar, pixel = PIXEL_ID, agora = Date.now }) {
  const ligado = RX_PIXEL.test(pixel ?? '');
  const escolha = () => { const e = g.ler(K_ESCOLHA); return e === 'sim' || e === 'nao' ? e : null; };
  const pode = () => ligado && escolha() === 'sim';
  function ids() {
    let fbp = g.ler(K_FBP);
    if (!fbp) { fbp = novoFbp(agora()); if (!g.por(K_FBP, fbp)) return null; }
    const guardado = g.ler(K_FBC);
    const doLink = fbcDoEndereco(pagina.search, agora());
    const mesmo = doLink && guardado && guardado.split('.').slice(3).join('.') === doLink.split('.').slice(3).join('.');
    if (doLink && !mesmo) { g.por(K_FBC, doLink); return { fbp, fbc: doLink }; }
    return { fbp, fbc: guardado };
  }
  function sinal(evento, dados, eid) {
    if (!pode()) return false;
    const i = ids();
    if (!i) return false;
    enviar(enderecoDoSinal(evento, { pixel, pagina, dados, eid, ...i, agora: agora() }));
    return true;
  }
  /** A assinatura ou a compra, 1 vez só por pagamento. `chave` é um número curto que não diz nada (nunca o código da Stripe). */
  function compra(chave, plano, centavos) {
    if (!/^[a-f0-9]{8,64}$/.test(chave ?? '') || !Number.isInteger(centavos) || centavos <= 0 || !pode()) return false;
    const feitas = (g.ler(K_COMPRAS) ?? '').split(',').filter(Boolean);
    if (feitas.includes(chave)) return false;
    // a mensal começa com o 1º mês grátis: para a Meta é "começou o teste" (StartTrial), com o valor que vem depois
    const evento = plano === 'mensal' ? 'StartTrial' : 'Purchase';
    if (!sinal(evento, { value: centavos / 100, currency: 'BRL' }, `compra-${chave}`)) return false;
    g.por(K_COMPRAS, [...feitas, chave].slice(-20).join(','));
    return true;
  }
  return { ligado, escolha, escolher: (e) => g.por(K_ESCOLHA, e === 'sim' ? 'sim' : 'nao'), sinal, compra };
}

/** O aviso do rodapé. `base` é o caminho até a raiz do site (ex.: "../"). */
export function avisoHtml(base = '') {
  return `<div class="aviso-pixel" role="dialog" aria-live="polite" aria-label="Medição dos anúncios">
  <p>Posso medir esta visita para a Meta (Facebook e Instagram)? Assim a gente sabe quais anúncios ajudam de verdade. Vai só a página e a assinatura, sem nome, sem WhatsApp e sem nada do remédio. <a href="${base}privacidade.html#pixel">Saiba mais</a></p>
  <div class="aviso-pixel-botoes"><button type="button" class="botao pequeno" data-pixel="sim">Pode medir</button><button type="button" class="botao pequeno vidro" data-pixel="nao">Agora não</button></div>
</div>`;
}

let atual = null;
let compraPendente = null; // a compra que chegou antes do "Pode medir"

/**
 * Liga o pixel na página. `visita`: manda a página aberta (a página inicial, os termos, a política); a de pagamento não manda.
 * `valores`: o valor de cada botão de compra (data-assinar / data-pagar), para o "começou a compra".
 */
export function ligarPixel(doc, janela, { visita = true, valores = {}, base = '' } = {}) {
  const g = guarda(janela);
  const px = criarPixel({ g, pagina: janela.location, enviar: (u) => { const img = new janela.Image(1, 1); img.referrerPolicy = 'no-referrer'; img.src = u; } });
  atual = px;
  if (!px.ligado) return px;
  const abriu = () => { if (visita) px.sinal('PageView'); };
  doc.addEventListener('click', (e) => {
    const alvo = e.target?.closest?.('a[data-assinar], a[data-pagar]');
    if (!alvo) return;
    const v = alvo.matches('[data-pagar]') ? valores.pagar : valores.assinar;
    if (v) px.sinal('InitiateCheckout', { value: v, currency: 'BRL' });
  });
  if (px.escolha()) { abriu(); return px; }
  if (!g.por('alarmino:teste', '1')) return px; // sem armazenamento: nem pergunta
  g.tirar('alarmino:teste');
  const caixa = doc.createElement('div');
  caixa.innerHTML = avisoHtml(base);
  const aviso = caixa.firstElementChild;
  aviso.addEventListener('click', (e) => {
    const b = e.target?.closest?.('[data-pixel]');
    if (!b) return;
    px.escolher(b.dataset.pixel);
    aviso.remove();
    abriu();
    if (compraPendente) { px.compra(...compraPendente); compraPendente = null; }
  });
  doc.body.append(aviso);
  return px;
}

/** A compra (página de pagamento confirmado): conta 1 vez só, se a pessoa deixou medir. */
export function medirCompra(chave, plano, centavos) {
  if (!atual || !atual.ligado) return false;
  if (atual.escolha() === null) { compraPendente = [chave, plano, centavos]; return false; }
  return atual.compra(chave, plano, centavos);
}
