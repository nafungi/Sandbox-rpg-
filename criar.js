// Criações do jogador (seres, itens, construções). São só DADOS: o texto é lido com JSON.parse,
// conferido campo por campo e copiado; nada do que o jogador escreve é executado.
// Sem tela: roda em Node (testes).
const Cria = (() => {
  const TIPOS = ['ser', 'item', 'construcao', 'enfeite', 'pet', 'montaria'], LUGARES = ['cabeça', 'rosto', 'corpo'], TAMS = [8, 16, 32], LETRAS = 'abcdefghijklmnop';
  const EFEITOS = ['nenhum', 'cura', 'veneno', 'fogo', 'luz', 'roubar vida', 'veloz'];
  const COMPORTAMENTOS = ['animal', 'predador', 'monstro', 'chefe', 'npc'], AO_MORRER = ['nenhum', 'explodir'], BIOMAS = ['campo', 'floresta', 'floresta negra', 'pantano', 'deserto', 'neve', 'montanha', 'cemiterio', 'caverna'];
  const CLASSES_ITEM = ['arma', 'armadura', 'acessorio', 'objeto'], FUNCOES = ['casa', 'enfeite', 'luz'];
  const MAX_TEXTO = 60000, MAX_BYTES = 40000;
  const PROPRIOS = { ser: ['comportamento', 'vida', 'ataque', 'velocidade', 'bioma', 'efeito', 'falas', 'aoMorrer', 'raioExplosao', 'danoExplosao'], item: ['classe', 'ataque', 'defesa', 'efeito'], construcao: ['funcao', 'efeito'], enfeite: ['lugar'], pet: [], montaria: [] };

  class Erro extends Error { }
  const falha = m => { throw new Erro(m); };
  const objeto = (o, onde) => (o && typeof o === 'object' && !Array.isArray(o)) ? o : falha(`${onde} deve ser um objeto { ... }`);
  const soCampos = (o, ok, onde) => { for (const k of Object.keys(o)) if (!ok.includes(k)) falha(`${onde}: o campo "${String(k).slice(0, 30)}" não existe no formato`); };
  const lista = (a, min, max, onde) => (Array.isArray(a) && a.length >= min && a.length <= max) ? a : falha(`${onde}: precisa de ${min} a ${max}`);
  const inteiro = (v, min, max, pad, onde) => v === undefined ? pad : (Number.isInteger(v) && v >= min && v <= max) ? v : falha(`${onde} deve ser um número inteiro de ${min} a ${max}`);
  const escolha = (v, ops, pad, onde) => v === undefined ? pad : ops.includes(v) ? v : falha(`${onde} deve ser um destes: ${ops.join(', ')}`);
  const frase = (v, max, onde) => {
    if (typeof v !== 'string') falha(`${onde} deve ser um texto`);
    const s = v.replace(/[\u0000-\u001f\u007f<>]/g, '').trim();
    return (s && s.length <= max) ? s : falha(`${onde} deve ter de 1 a ${max} letras`);
  };

  function conferirDados(d) {
    objeto(d, 'O código');
    soCampos(d, ['v', 'tipo', 'nome', 'tam', 'cores', 'fps', 'quadros', ...TIPOS], 'O código');
    if (d.v !== 1) falha('"v" deve ser 1');
    const tipo = TIPOS.includes(d.tipo) ? d.tipo : falha(`"tipo" deve ser um destes: ${TIPOS.join(', ')}`);
    for (const t of TIPOS) if (t !== tipo && d[t] !== undefined) falha(`O bloco "${t}" não combina com o tipo "${tipo}"`);
    const nome = frase(d.nome, 24, 'O nome');
    const tam = TAMS.includes(d.tam) ? d.tam : falha('"tam" deve ser 8, 16 ou 32');
    const cores = {}, c0 = objeto(d.cores, '"cores"'), letras = Object.keys(c0);
    if (!letras.length || letras.length > 16) falha('"cores" precisa de 1 a 16 cores');
    for (const l of letras) {
      if (l.length !== 1 || !LETRAS.includes(l)) falha(`"cores": use letras de a até p (achei "${String(l).slice(0, 10)}")`);
      if (typeof c0[l] !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(c0[l])) falha(`A cor "${l}" deve ser como #3fa34d`);
      cores[l] = c0[l].toLowerCase();
    }
    if (tipo === 'enfeite' && tam !== 16) falha('Enfeite usa "tam": 16');
    const fps = inteiro(d.fps, 1, 12, 6, '"fps"');
    let pintados = 0;
    const quadros = lista(d.quadros, 1, tipo === 'item' || tipo === 'enfeite' ? 1 : 8, `"quadros" (${tipo})`).map((q, i) => {
      const on = `Quadro ${i + 1}`;
      soCampos(objeto(q, on), ['camadas'], on);
      return {
        camadas: lista(q.camadas, 1, 4, `${on}: "camadas"`).map((cam, j) => {
          const onc = `${on}, camada ${j + 1}`;
          if (!Array.isArray(cam) || cam.length !== tam) falha(`${onc}: precisa de ${tam} linhas, veio ${Array.isArray(cam) ? cam.length : 0}`);
          return cam.map((linha, y) => {
            if (typeof linha !== 'string') falha(`${onc}, linha ${y + 1}: deve ser um texto`);
            if (linha.length !== tam) falha(`${onc}, linha ${y + 1}: tem ${linha.length} pixels, o tamanho é ${tam}`);
            for (const p of linha) if (p !== '.') { if (!cores[p]) falha(`${onc}, linha ${y + 1}: a letra "${p}" não está em "cores"`); pintados++; }
            return linha;
          });
        })
      };
    });
    if (!pintados) falha('O desenho está vazio');
    const b = d[tipo] === undefined ? {} : objeto(d[tipo], `"${tipo}"`);
    soCampos(b, PROPRIOS[tipo], `"${tipo}"`);
    const visual = tipo === 'enfeite' || tipo === 'pet' || tipo === 'montaria';
    const efeito = visual ? undefined : escolha(b.efeito, EFEITOS, 'nenhum', `"${tipo}.efeito"`);
    let extra;
    if (tipo === 'ser') {
      extra = {
        comportamento: escolha(b.comportamento, COMPORTAMENTOS, 'animal', '"ser.comportamento"'),
        vida: inteiro(b.vida, 1, 300, 20, '"ser.vida"'), ataque: inteiro(b.ataque, 0, 40, 0, '"ser.ataque"'),
        velocidade: inteiro(b.velocidade, 1, 5, 2, '"ser.velocidade"'), bioma: escolha(b.bioma, BIOMAS, 'campo', '"ser.bioma"'), efeito,
        aoMorrer: escolha(b.aoMorrer, AO_MORRER, 'nenhum', '"ser.aoMorrer"'),
        raioExplosao: inteiro(b.raioExplosao, 1, 4, 2, '"ser.raioExplosao"'),
        danoExplosao: inteiro(b.danoExplosao, 1, 30, 8, '"ser.danoExplosao"')
      };
      if (b.falas !== undefined) {
        if (extra.comportamento !== 'npc') { if (!Array.isArray(b.falas) || b.falas.length) falha('"ser.falas" é só para npc'); }
        else extra.falas = lista(b.falas, 0, 5, '"ser.falas"').map((f, i) => frase(f, 80, `Fala ${i + 1}`));
      }
    } else if (tipo === 'item') {
      extra = { classe: escolha(b.classe, CLASSES_ITEM, 'objeto', '"item.classe"'), ataque: inteiro(b.ataque, 0, 40, 0, '"item.ataque"'), defesa: inteiro(b.defesa, 0, 20, 0, '"item.defesa"'), efeito };
    } else if (tipo === 'enfeite') extra = { lugar: escolha(b.lugar, LUGARES, 'cabeça', '"enfeite.lugar"') };
    else if (visual) extra = {};
    else extra = { funcao: escolha(b.funcao, FUNCOES, 'enfeite', '"construcao.funcao"'), efeito };
    const c = { v: 1, tipo, nome, tam, cores, fps, quadros, [tipo]: extra };
    if (bytes(c) > MAX_BYTES) falha('A criação ficou grande demais (máximo 40 KB). Use menos quadros ou camadas');
    return c;
  }

  const bytes = c => unescape(encodeURIComponent(JSON.stringify(c))).length;

  // texto colado (aceita a resposta da IA com ```json em volta) -> { ok, c } ou { ok: false, erro }
  function conferir(entrada) {
    try {
      let d = entrada;
      if (typeof entrada === 'string') {
        if (entrada.length > MAX_TEXTO) falha('Texto grande demais (máximo 60 mil caracteres)');
        const a = entrada.indexOf('{'), z = entrada.lastIndexOf('}');
        if (a < 0 || z < a) falha('Não achei o código: ele começa com { e termina com }');
        try { d = JSON.parse(entrada.slice(a, z + 1)); } catch { falha('O código tem um erro de escrita (vírgula, aspas ou chave faltando)'); }
      }
      return { ok: true, c: conferirDados(d) };
    } catch (e) { return { ok: false, erro: e instanceof Erro ? e.message : 'Não consegui ler esse código' }; }
  }

  // um texto compacto, mas com cada linha do desenho em sua própria linha
  const paraTexto = c => JSON.stringify(c, null, 1);

  return { LUGARES, TIPOS, TAMS, LETRAS, EFEITOS, COMPORTAMENTOS, AO_MORRER, BIOMAS, CLASSES_ITEM, FUNCOES, conferir, paraTexto, bytes };
})();
if (typeof module !== 'undefined') module.exports = Cria;
