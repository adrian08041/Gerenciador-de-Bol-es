// Popula o bolão de teste com dados representativos (concursos + cartelas + pagamentos)
// dos PDFs de exemplo do cliente, para gerar PDFs comparáveis. Idempotente.
// Rodar: npx tsx prisma/seed-exemplo.mts
import { prisma } from '../lib/db';
import { unirDezenasSorteadas, calcularAcertos } from '../lib/bolao/acertos';

const bolaoId = 'cmrsqc86d0001tbk0g0uyp1ge';

const bolao = await prisma.bolao.findUnique({ where: { id: bolaoId }, select: { organizadorId: true } });
if (!bolao) {
  console.log('BOLÃO não encontrado:', bolaoId);
  process.exit(1);
}
const orgId = bolao.organizadorId;

// Limpa dados anteriores deste bolão (idempotência); pagamentos caem em cascata com as cartelas.
await prisma.concurso.deleteMany({ where: { bolaoId } });
await prisma.cartela.deleteMany({ where: { bolaoId } });

// Pontos de venda (do organizador) — garante sem duplicar.
async function pdv(nome: string) {
  const existente = await prisma.pontoDeVenda.findFirst({ where: { organizadorId: orgId, nome } });
  return existente ?? prisma.pontoDeVenda.create({ data: { nome, organizadorId: orgId } });
}
const barValmir = await pdv('Bar Valmir');
const cp = await pdv('CP');

// Config do bolão (regulamento + início) a partir do exemplo.
await prisma.bolao.update({
  where: { id: bolaoId },
  data: {
    status: 'ATIVO',
    dataInicio: new Date('2026-06-20T00:00:00Z'),
    regulamentoTexto:
      'Bolão entre amigos através do sorteio da MEGA SENA, iniciando dia 20/06/2026 com o concurso 3021. ' +
      'Prêmio para 10 dezenas = R$ 26.000,00; 9 dezenas = R$ 3.300,00; menos pontos = R$ 2.300,00. ' +
      'Caso haja mais de um ganhador o prêmio é dividido em partes iguais. Sem ganhador de 9 dezenas, ' +
      'divide-se 50% para mais pontos e 50% para menos pontos. O ganhador só recebe se estiver em dia.',
  },
});

// Concursos (dados reais dos exemplos)
const concursos = [
  { numero: 3021, data: '2026-06-20', dezenas: [16, 19, 22, 24, 46, 58] },
  { numero: 3022, data: '2026-06-23', dezenas: [2, 3, 8, 11, 17, 22] },
  { numero: 3023, data: '2026-06-25', dezenas: [22, 25, 30, 31, 39, 60] },
  { numero: 3024, data: '2026-06-27', dezenas: [13, 39, 42, 44, 47, 49] },
  { numero: 3025, data: '2026-06-30', dezenas: [7, 14, 16, 21, 33, 58] },
  { numero: 3026, data: '2026-07-02', dezenas: [14, 19, 42, 45, 48, 54] },
];
for (const c of concursos) {
  await prisma.concurso.create({
    data: { bolaoId, numero: c.numero, data: new Date(`${c.data}T00:00:00Z`), dezenasSorteadas: c.dezenas },
  });
}

// Cartelas (dados reais dos exemplos)
const cartelas = [
  { nome: 'A familia 01', dezenas: [4, 8, 10, 19, 26, 30, 33, 41, 55, 57], pdv: null as string | null },
  { nome: 'A familia 02', dezenas: [3, 7, 11, 16, 25, 35, 42, 53, 59, 60], pdv: null },
  { nome: 'A familia 03', dezenas: [1, 6, 9, 10, 18, 27, 38, 43, 50, 60], pdv: null },
  { nome: 'A.B.C. Dico (Bar Valmir) 01', dezenas: [3, 10, 16, 25, 33, 35, 44, 47, 53, 59], pdv: barValmir.id },
  { nome: 'A-009 (CP)', dezenas: [3, 7, 14, 21, 28, 30, 33, 40, 43, 50], pdv: cp.id },
  { nome: 'Alessandro coreia santana 1', dezenas: [3, 8, 13, 16, 21, 26, 33, 39, 46, 54], pdv: barValmir.id },
  { nome: 'Altair gervasio', dezenas: [3, 8, 17, 19, 22, 33, 38, 42, 48, 54], pdv: cp.id },
  { nome: 'Disk bebidas cruzeiro 4', dezenas: [1, 4, 9, 18, 32, 38, 51, 52, 57, 59], pdv: null },
  { nome: 'Abel vitor pereira', dezenas: [3, 4, 6, 7, 11, 24, 26, 30, 58, 60], pdv: null },
  { nome: 'Abreu (bar Valmir)', dezenas: [1, 5, 14, 21, 23, 27, 33, 48, 51, 60], pdv: barValmir.id },
  { nome: 'Abadia Santos (Bjp)', dezenas: [6, 11, 13, 28, 29, 36, 37, 41, 43, 44], pdv: null },
  { nome: 'Murilo (Bar Valmir) 02', dezenas: [3, 13, 16, 24, 29, 33, 42, 44, 46, 48], pdv: barValmir.id },
];
let numero = 1;
for (const c of cartelas) {
  await prisma.cartela.create({
    data: { bolaoId, numero: numero++, nome: c.nome, dezenas: c.dezenas, pontoDeVendaId: c.pdv, acertos: 0 },
  });
}

// Recalcula os caches (dezenasSorteadas do bolão + acertos das cartelas).
const todosConcursos = await prisma.concurso.findMany({ where: { bolaoId }, select: { numero: true, dezenasSorteadas: true } });
const sorteadas = unirDezenasSorteadas(todosConcursos.map((c) => ({ numero: c.numero, dezenas: c.dezenasSorteadas })));
await prisma.bolao.update({ where: { id: bolaoId }, data: { dezenasSorteadas: Array.from(sorteadas).sort((a, b) => a - b) } });
const todasCartelas = await prisma.cartela.findMany({ where: { bolaoId }, select: { id: true, numero: true, nome: true, dezenas: true } });
for (const c of todasCartelas) {
  await prisma.cartela.update({ where: { id: c.id }, data: { acertos: calcularAcertos(c.dezenas, sorteadas) } });
}

// Pagamentos (deixa a maioria "em dia"; 3, 8 e 11 ficam devendo).
const devendo = new Set([3, 8, 11]);
for (const c of todasCartelas) {
  if (!devendo.has(c.numero)) {
    await prisma.pagamento.create({ data: { cartelaId: c.id, valor: 50, data: new Date('2026-06-19T00:00:00Z') } });
  }
}

// Resumo
const comAcertos = await prisma.cartela.findMany({ where: { bolaoId }, select: { numero: true, nome: true, acertos: true }, orderBy: { numero: 'asc' } });
console.log('Concursos:', todosConcursos.length, '| Dezenas sorteadas:', Array.from(sorteadas).sort((a, b) => a - b).join(' '));
console.log('Cartelas (nº · nome · acertos):');
for (const c of comAcertos) console.log(`  ${c.numero} · ${c.nome} · ${c.acertos}`);
console.log('Em dia:', comAcertos.length - devendo.size, '| Devendo:', devendo.size);
await prisma.$disconnect();
