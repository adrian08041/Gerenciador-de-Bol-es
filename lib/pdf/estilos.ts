import { StyleSheet } from '@react-pdf/renderer';

/** Paleta alinhada ao tema do app (verde forest + dourado + roxo), reusada nos 3 PDFs. */
export const CORES = {
  verde: '#1B7A3E',
  verdeEscuro: '#0D5229',
  verdeClaro: '#E8F5EC',
  menta: '#F0FAF4',
  dourado: '#F59E0B',
  douradoClaro: '#FEF3E2',
  roxo: '#8B5CF6',
  roxoClaro: '#F1ECFD',
  texto: '#1A2E1F',
  textoSuave: '#4A6B55',
  cinzaCel: '#EEF2EF',
  cinzaTexto: '#6B8577',
  borda: '#CFE0D6',
} as const;

export const estilos = StyleSheet.create({
  page: {
    paddingVertical: 22,
    paddingHorizontal: 26,
    fontSize: 8.5,
    fontFamily: 'Helvetica',
    color: CORES.texto,
  },

  // ── Banner (cabeçalho) ────────────────────────────────────────────────
  banner: {
    backgroundColor: CORES.verde,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bannerNome: { color: '#FFFFFF', fontSize: 17, fontFamily: 'Helvetica-Bold' },
  bannerSub: { color: '#CDEBD8', fontSize: 7.5, marginTop: 3 },
  bannerLabel: { color: '#CDEBD8', fontSize: 7, textAlign: 'right' },
  bannerData: { color: '#FFFFFF', fontSize: 11, fontFamily: 'Helvetica-Bold', textAlign: 'right', marginTop: 1 },

  // ── Título de seção (barra verde + rótulo) ────────────────────────────
  secao: { flexDirection: 'row', alignItems: 'center', marginTop: 11, marginBottom: 5 },
  secaoBarra: { width: 3, height: 11, backgroundColor: CORES.verde, borderRadius: 2, marginRight: 5 },
  secaoTexto: { fontSize: 9.5, fontFamily: 'Helvetica-Bold', color: CORES.verdeEscuro, letterSpacing: 0.3 },

  // ── Regulamento ───────────────────────────────────────────────────────
  regulamento: {
    fontSize: 7.5,
    lineHeight: 1.4,
    color: CORES.textoSuave,
    backgroundColor: CORES.menta,
    borderRadius: 6,
    padding: 9,
    borderLeft: `2 solid ${CORES.verde}`,
  },

  // ── Tabelas ───────────────────────────────────────────────────────────
  row: { flexDirection: 'row', alignItems: 'center' },
  thead: { flexDirection: 'row', backgroundColor: CORES.verde, borderRadius: 3, marginBottom: 1 },
  th: { color: '#FFFFFF', fontFamily: 'Helvetica-Bold', fontSize: 7, paddingVertical: 3.5, paddingHorizontal: 3 },
  td: { paddingVertical: 2.5, paddingHorizontal: 4, fontSize: 8 },
  zebra: { backgroundColor: CORES.menta },

  // ── Célula de dezena (cartelas) ───────────────────────────────────────
  dz: {
    width: 14.5,
    height: 12.5,
    textAlign: 'center',
    paddingTop: 2.5,
    fontSize: 6.5,
    fontFamily: 'Helvetica-Bold',
    borderRadius: 2,
    marginRight: 1.5,
  },
  dzOn: { backgroundColor: CORES.verde, color: '#FFFFFF' },
  dzOff: { backgroundColor: CORES.cinzaCel, color: CORES.cinzaTexto },

  // ── Grade 1..N de dezenas sorteadas ───────────────────────────────────
  grade: { flexDirection: 'row', flexWrap: 'wrap' },
  gradeCel: {
    width: 17,
    height: 15,
    textAlign: 'center',
    paddingTop: 3.5,
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    borderRadius: 2,
    marginRight: 1.5,
    marginBottom: 1.5,
  },

  // ── Círculos do último concurso ───────────────────────────────────────
  circulo: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: CORES.verde,
    color: '#FFFFFF',
    textAlign: 'center',
    paddingTop: 8,
    fontSize: 9.5,
    fontFamily: 'Helvetica-Bold',
    marginRight: 5,
  },

  // ── Caixas (legenda, contadores) ──────────────────────────────────────
  caixa: { borderRadius: 6, border: `1 solid ${CORES.borda}`, padding: 8, backgroundColor: '#FFFFFF' },
  legendaItem: { flexDirection: 'row', alignItems: 'center', marginRight: 14 },
  legendaBolinha: { width: 9, height: 9, borderRadius: 5, marginRight: 4 },
  legendaTexto: { fontSize: 7.5, color: CORES.textoSuave },

  // Chip de contagem (número grande + rótulo)
  contador: { alignItems: 'center', flexGrow: 1 },
  contadorNum: { fontSize: 15, fontFamily: 'Helvetica-Bold' },
  contadorLabel: { fontSize: 6.5, color: CORES.textoSuave, marginTop: 1, textAlign: 'center' },

  // Chip de acertos na tabela
  acertoChip: { width: 26, textAlign: 'center', paddingVertical: 2, borderRadius: 8, fontSize: 8, fontFamily: 'Helvetica-Bold' },
});
