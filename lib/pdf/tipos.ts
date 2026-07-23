export interface CartelaPdf {
  numero: number;
  nome: string;
  dezenas: number[];
  acertos: number;
}

export interface ConcursoPdf {
  numero: number;
  data: string; // dd/mm/aaaa
  dezenas: number[];
}

export interface DadosPdf {
  nome: string;
  regulamentoTexto: string;
  dataInicio: string | null; // dd/mm/aaaa
  universoMin: number;
  universoMax: number;
  dezenasPorCartela: number;
  concursos: ConcursoPdf[];
  dezenasSorteadas: number[];
  cartelas: CartelaPdf[];
  maxAcertos: number;
  minAcertos: number;
  qtdMax: number;
  qtdUmaAbaixo: number;
  lideresMaisPontos: CartelaPdf[];
  lideresMenosPontos: CartelaPdf[];
  ultimoConcurso: ConcursoPdf | null;
}
