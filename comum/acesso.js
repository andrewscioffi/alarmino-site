// O CAMINHO DE VOLTA AO CADASTRO (18/12/2026). Quem pagou e saiu sem salvar o cadastro voltava para a página de venda e comprava
// de novo (17/12: 1 pessoa pagou 4 vezes em 7 minutos). Se este navegador guarda o código de acesso (o mesmo que a página
// pagamento-confirmado/ guarda), a página de venda mostra no topo o caminho de volta. O código nunca vai no endereço:
// a página do cadastro lê o código daqui mesmo (localStorage).
export const CHAVE_ACESSO = 'alarmino:acesso';
const RX_TOKEN = /^[0-9a-f]{64}$/;

/** O código guardado neste navegador, ou null (nada guardado, estragado, aba anônima ou navegador bloqueando). */
export function codigoGuardado(janela = globalThis) {
  try {
    const v = janela.localStorage?.getItem(CHAVE_ACESSO);
    return RX_TOKEN.test(v ?? '') ? v : null;
  } catch { return null; }
}

/** Mostra o aviso "Você já assinou neste aparelho" se este navegador já comprou. Devolve true se mostrou. */
export function avisarQuemJaAssinou(doc = document, janela = globalThis) {
  const aviso = doc.querySelector('[data-ja-assinou]');
  if (!aviso || !codigoGuardado(janela)) return false;
  aviso.hidden = false;
  return true;
}
