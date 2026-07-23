import { Document, Page, View, Text } from '@react-pdf/renderer';
import { estilos, CORES } from './estilos';
import { Banner, Secao, Dezenas, GradeDezenas, Bolinhas } from './componentes';
import type { DadosPdf } from './tipos';

function Contador({ num, label, cor }: { num: number; label: string; cor: string }) {
  return (
    <View style={estilos.contador}>
      <Text style={[estilos.contadorNum, { color: cor }]}>{num}</Text>
      <Text style={estilos.contadorLabel}>{label}</Text>
    </View>
  );
}

function LegendaItem({ cor, texto }: { cor: string; texto: string }) {
  return (
    <View style={estilos.legendaItem}>
      <View style={[estilos.legendaBolinha, { backgroundColor: cor }]} />
      <Text style={estilos.legendaTexto}>{texto}</Text>
    </View>
  );
}

export default function PrincipalPdf({ dados }: { dados: DadosPdf }) {
  const sorteadas = new Set(dados.dezenasSorteadas);

  return (
    <Document>
      <Page size="A4" style={estilos.page}>
        <Banner
          nome={dados.nome}
          labelDireita={dados.dataInicio ? 'INÍCIO DO CONCURSO' : undefined}
          valorDireita={dados.dataInicio ?? undefined}
        />

        <Secao>REGULAMENTO</Secao>
        <Text style={estilos.regulamento}>{dados.regulamentoTexto}</Text>

        {/* Concursos realizados (esquerda) + grade de dezenas sorteadas (direita) */}
        <View style={[estilos.row, { alignItems: 'flex-start' }]}>
          <View style={{ flexGrow: 1, marginRight: 12 }}>
            <Secao>CONCURSOS REALIZADOS</Secao>
            <View style={estilos.thead}>
              <Text style={[estilos.th, { width: 54 }]}>DATA</Text>
              <Text style={[estilos.th, { width: 58 }]}>CONCURSO</Text>
              <Text style={[estilos.th, { flexGrow: 1 }]}>DEZENAS</Text>
            </View>
            {dados.concursos.map((c, i) => (
              <View key={c.numero} style={[estilos.row, i % 2 === 1 ? estilos.zebra : {}]}>
                <Text style={[estilos.td, { width: 54 }]}>{c.data}</Text>
                <Text style={[estilos.td, { width: 58 }]}>{c.numero}</Text>
                <Text style={[estilos.td, { flexGrow: 1, letterSpacing: 0.5 }]}>
                  {c.dezenas.map((d) => String(d).padStart(2, '0')).join('  ')}
                </Text>
              </View>
            ))}
          </View>
          <View>
            <Secao>DEZENAS JÁ SORTEADAS</Secao>
            <GradeDezenas min={dados.universoMin} max={dados.universoMax} sorteadas={sorteadas} />
          </View>
        </View>

        {/* Situação atual: último concurso + contadores */}
        <Secao>SITUAÇÃO ATUAL</Secao>
        {dados.ultimoConcurso ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Text style={{ fontSize: 8, color: CORES.textoSuave, width: 96 }}>
              Último concurso{'\n'}
              <Text style={{ fontFamily: 'Helvetica-Bold', color: CORES.texto }}>
                {dados.ultimoConcurso.data} · nº {dados.ultimoConcurso.numero}
              </Text>
            </Text>
            <Bolinhas dezenas={dados.ultimoConcurso.dezenas} />
          </View>
        ) : (
          <Text style={{ fontSize: 8, color: CORES.textoSuave, marginBottom: 8 }}>
            Nenhum concurso lançado ainda.
          </Text>
        )}

        <View style={[estilos.caixa, { flexDirection: 'row', marginBottom: 4 }]}>
          <Contador num={dados.qtdMax} label={`${dados.dezenasPorCartela} pontos`} cor={CORES.verde} />
          <Contador num={dados.qtdUmaAbaixo} label={`${dados.dezenasPorCartela - 1} pontos`} cor={CORES.verdeEscuro} />
          <Contador num={dados.lideresMaisPontos.length} label={`Mais pontos (${dados.maxAcertos})`} cor={CORES.dourado} />
          <Contador num={dados.lideresMenosPontos.length} label={`Menos pontos (${dados.minAcertos})`} cor={CORES.roxo} />
        </View>
        <View style={{ flexDirection: 'row', marginTop: 6, marginBottom: 2 }}>
          <LegendaItem cor={CORES.verde} texto="Dezena sorteada" />
          <LegendaItem cor={CORES.dourado} texto="Mais pontos (líder)" />
          <LegendaItem cor={CORES.roxo} texto="Menos pontos" />
        </View>

        {/* Participantes */}
        <Secao>PARTICIPANTES</Secao>
        <View style={estilos.thead}>
          <Text style={[estilos.th, { width: 26 }]}>Nº</Text>
          <Text style={[estilos.th, { flexGrow: 1 }]}>PARTICIPANTE</Text>
          <Text style={[estilos.th, { width: 172 }]}>DEZENAS</Text>
          <Text style={[estilos.th, { width: 50, textAlign: 'center' }]}>ACERTOS</Text>
        </View>
        {dados.cartelas.map((c, i) => (
          <View key={c.numero} style={[estilos.row, i % 2 === 1 ? estilos.zebra : {}]} wrap={false}>
            <Text style={[estilos.td, { width: 26 }]}>{c.numero}</Text>
            <Text style={[estilos.td, { flexGrow: 1 }]}>{c.nome}</Text>
            <View style={[estilos.td, { width: 172 }]}>
              <Dezenas dezenas={c.dezenas} sorteadas={sorteadas} />
            </View>
            <View style={[estilos.td, { width: 50, alignItems: 'center' }]}>
              <Text
                style={[
                  estilos.acertoChip,
                  dados.maxAcertos !== dados.minAcertos && c.acertos === dados.maxAcertos
                    ? { backgroundColor: CORES.dourado, color: '#FFFFFF' }
                    : dados.maxAcertos !== dados.minAcertos && c.acertos === dados.minAcertos
                      ? { backgroundColor: CORES.roxo, color: '#FFFFFF' }
                      : { backgroundColor: CORES.cinzaCel, color: CORES.texto },
                ]}
              >
                {c.acertos}
              </Text>
            </View>
          </View>
        ))}
      </Page>
    </Document>
  );
}
