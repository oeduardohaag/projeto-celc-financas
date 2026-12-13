const XLSX = require('xlsx');
const { TextDecoder } = require('util');
const { contasSchema } = require('../schemas/contasSchema');
const contasModel = require('../models/contasModel');

const COLUNAS = [
  'nome_conta', 'tipo', 'categoria', 'valor', 'metodo_pgto',
  'status_conta', 'data_vencimento', 'data_pgto', 'origem',
];

function normalizarCabecalho(valor) {
  return String(valor ?? '').trim().toLowerCase().replace(/\s+/g, '_');
}

function decodificarCsv(buffer) {
  let texto;
  try {
    texto = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    texto = new TextDecoder('windows-1252').decode(buffer);
  }
  texto = texto.replace(/^\uFEFF/, '');
  if (/[ÃÂ][\u0080-\u00BF]/.test(texto)) {
    try {
      texto = Buffer.from(texto, 'latin1').toString('utf8');
    } catch {
      // Mantém o texto original se não for possível reparar a codificação.
    }
  }
  return texto.replace(/\r\n?/g, '\n');
}

function analisarCsv(texto, delimitador) {
  const linhas = [];
  const numerosLinha = [];
  let linha = [];
  let campo = '';
  let entreAspas = false;
  let numeroFisico = 1;
  let inicioLinha = 1;

  for (let indice = 0; indice < texto.length; indice += 1) {
    const caractere = texto[indice];
    if (caractere === '"') {
      if (entreAspas && texto[indice + 1] === '"') {
        campo += '"';
        indice += 1;
      } else {
        entreAspas = !entreAspas;
      }
    } else if (caractere === delimitador && !entreAspas) {
      linha.push(campo);
      campo = '';
    } else if (caractere === '\n') {
      numeroFisico += 1;
      if (entreAspas) {
        campo += '\n';
      } else {
        linha.push(campo);
        linhas.push(linha);
        numerosLinha.push(inicioLinha);
        linha = [];
        campo = '';
        inicioLinha = numeroFisico;
      }
    } else {
      campo += caractere;
    }
  }

  if (campo.length || linha.length) {
    linha.push(campo);
    linhas.push(linha);
    numerosLinha.push(inicioLinha);
  }
  return { linhas, numerosLinha };
}

function lerCsv(buffer) {
  const texto = decodificarCsv(buffer);
  const delimitadores = [';', ',', '\t'];
  const melhor = delimitadores
    .map((delimitador) => ({ delimitador, leitura: analisarCsv(texto, delimitador) }))
    .sort((a, b) => (b.leitura.linhas[0]?.length || 0) - (a.leitura.linhas[0]?.length || 0))[0];
  return melhor.leitura;
}

function normalizarData(valor, workbook) {
  if (valor === '' || valor === null || valor === undefined) return null;
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
    return `${valor.getFullYear()}-${String(valor.getMonth() + 1).padStart(2, '0')}-${String(valor.getDate()).padStart(2, '0')}`;
  }
  if (typeof valor === 'number') {
    const partes = XLSX.SSF.parse_date_code(valor, { date1904: Boolean(workbook.Workbook?.WBProps?.date1904) });
    if (!partes) return null;
    return `${partes.y}-${String(partes.m).padStart(2, '0')}-${String(partes.d).padStart(2, '0')}`;
  }

  const texto = String(valor).trim();
  const br = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  const iso = texto.match(/^(\d{4})[-/](\d{2})[-/](\d{2})$/);
  if (!br && !iso) return null;
  const ano = Number(br ? br[3] : iso[1]);
  const mes = Number(br ? br[2] : iso[2]);
  const dia = Number(br ? br[1] : iso[3]);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  if (data.getUTCFullYear() !== ano || data.getUTCMonth() !== mes - 1 || data.getUTCDate() !== dia) return null;
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

function normalizarValor(valor) {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : NaN;
  let texto = String(valor ?? '').trim().replace(/^R\$\s*/i, '').replace(/\s/g, '');
  if (!texto) return NaN;
  if (texto.includes(',')) texto = texto.replace(/\./g, '').replace(',', '.');
  const numero = Number(texto);
  return Number.isFinite(numero) ? numero : NaN;
}

function mensagemZod(erro) {
  return erro.issues.map((issue) => {
    const campo = issue.path.join('.') === 'classificacao' ? 'tipo' : (issue.path.join('.') || 'linha');
    return `${campo}: ${issue.message}`;
  });
}

async function importar(buffer, nomeArquivo = '') {
  const csv = /\.csv$/i.test(nomeArquivo);
  let workbook;
  let linhas;
  let numerosLinha;
  if (csv) {
    ({ linhas, numerosLinha } = lerCsv(buffer));
  } else {
    try {
      workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });
    } catch {
      throw Object.assign(new Error('Não foi possível ler a planilha. Confira se o arquivo não está corrompido.'), { status: 400 });
    }
    const nomeAba = workbook.SheetNames[0];
    if (!nomeAba) throw Object.assign(new Error('A planilha não possui abas para leitura.'), { status: 400 });
    linhas = XLSX.utils.sheet_to_json(workbook.Sheets[nomeAba], { header: 1, raw: true, defval: '', blankrows: true });
    numerosLinha = linhas.map((_, indice) => indice + 1);
  }
  if (!linhas.length) throw Object.assign(new Error('A planilha está vazia.'), { status: 400 });

  const cabecalhos = linhas[0].map(normalizarCabecalho);
  const indices = new Map(cabecalhos.map((cabecalho, indice) => [cabecalho, indice]));
  if (indices.has('tipo')) indices.set('classificacao', indices.get('tipo'));
  const importadas = [];
  const erros = [];

  for (let indiceLinha = 1; indiceLinha < linhas.length; indiceLinha += 1) {
    let linha = [...linhas[indiceLinha]];
    if (linha.every((celula) => celula === '' || celula === null || celula === undefined)) continue;
    const numeroLinha = numerosLinha[indiceLinha] || indiceLinha + 1;
    const indiceColunaValor = indices.get('valor');
    if (indiceColunaValor !== undefined && linha.length > cabecalhos.length) {
      const partesExtras = linha.length - cabecalhos.length;
      const fimValor = indiceColunaValor + partesExtras + 1;
      linha.splice(indiceColunaValor, partesExtras + 1, linha.slice(indiceColunaValor, fimValor).join(','));
    }
    const dadosLinha = Object.fromEntries(cabecalhos.map((cabecalho, indice) => [cabecalho, linha[indice] ?? '']));
    const mensagens = [];
    const faltantes = COLUNAS.filter((coluna) => coluna !== 'data_pgto' && !indices.has(coluna));
    if (faltantes.length) mensagens.push(`Colunas obrigatórias ausentes no cabeçalho: ${faltantes.join(', ')}.`);

    const obter = (chave) => indices.has(chave) ? linha[indices.get(chave)] : undefined;
    const valor = normalizarValor(obter('valor'));
    if (!Number.isFinite(valor)) mensagens.push('valor: informe um número válido (ex.: 1.250,50).');

    const vencimento = normalizarData(obter('data_vencimento'), workbook);
    if (!vencimento) mensagens.push('data_vencimento: informe uma data válida no formato DD/MM/AAAA ou uma data do Excel.');
    const pagamentoOriginal = obter('data_pgto');
    const pagamento = pagamentoOriginal === '' || pagamentoOriginal === null || pagamentoOriginal === undefined
      ? null : normalizarData(pagamentoOriginal, workbook);
    if (pagamentoOriginal !== '' && pagamentoOriginal !== null && pagamentoOriginal !== undefined && !pagamento) {
      mensagens.push('data_pgto: informe uma data válida no formato DD/MM/AAAA ou deixe em branco.');
    }

    const classificacao = String(obter('tipo') ?? '').trim();
    let categoria = String(obter('categoria') ?? '').trim();
    if (categoria === 'Subsídio Pastoral') categoria = 'Subsidio Pastoral';
    let statusConta = String(obter('status_conta') ?? '').trim();
    if (vencimento && statusConta === 'Pendente' && vencimento < new Date().toISOString().slice(0, 10)) statusConta = 'Atrasado';

    const dadosConta = {
      nome_conta: String(obter('nome_conta') ?? '').trim(),
      classificacao,
      categoria,
      valor,
      metodo_pgto: String(obter('metodo_pgto') ?? '').trim(),
      status_conta: statusConta,
      data_vencimento: vencimento || '',
      data_pgto: pagamento,
      origem: String(obter('origem') ?? '').trim(),
      membro_id: null,
    };

    const validacao = contasSchema.safeParse(dadosConta);
    if (!validacao.success) {
      const problemasSchema = validacao.error.issues.filter((issue) => {
        if (issue.path[0] === 'data_vencimento' && !vencimento) return false;
        if (issue.path[0] === 'data_pgto' && pagamentoOriginal && !pagamento) return false;
        return true;
      });
      mensagens.push(...mensagemZod({ issues: problemasSchema }));
    }
    if (mensagens.length) {
      erros.push({ linha: numeroLinha, dados: dadosLinha, mensagens });
      continue;
    }

    try {
      const conta = await contasModel.criarConta(validacao.data);
      importadas.push({ linha: numeroLinha, conta });
    } catch (erro) {
      erros.push({ linha: numeroLinha, dados: dadosLinha, mensagens: [erro.code === '22P02' ? 'Um dos valores não é compatível com o tipo de dado aceito pelo banco.' : 'Não foi possível salvar esta linha no banco de dados. Verifique os valores e tente novamente.'] });
    }
  }

  return {
    resumo: { totalLinhas: importadas.length + erros.length, importadasCount: importadas.length, errosCount: erros.length },
    importadas,
    erros,
  };
}

module.exports = { importar };
