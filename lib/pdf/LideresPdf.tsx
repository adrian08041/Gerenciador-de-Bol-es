import { Document, Page, View, Text } from '@react-pdf/renderer';
import { estilos, CORES } from './estilos';
import { Banner, Secao, Dezenas, AcertoChip } from './componentes';
import type { CartelaPdf } from './tipos';

export default function LideresPdf({
  nomeBolao,
  titulo,
  lideres,
  dezenasSorteadas,
  max,
  min,
  cor = CORES.dourado,
}: {
  nomeBolao: string;
  titulo: string;
  lideres: CartelaPdf[];
  dezenasSorteadas: number[];
  max: number;
  min: number;
  cor?: string;
}) {
  const sorteadas = new Set(dezenasSorteadas);

  return (
    <Document>
      <Page size="A4" style={estilos.page}>
        <Banner nome={nomeBolao} />
        <Secao>{titulo.toUpperCase()}</Secao>

        {lideres.length === 0 ? (
          <Text style={{ fontSize: 9, color: CORES.textoSuave, marginTop: 4 }}>
            Nenhum participante nesta faixa ainda.
          </Text>
        ) : (
          <>
            <View style={estilos.thead}>
              <Text style={[estilos.th, { width: 30 }]}>Nº</Text>
              <Text style={[estilos.th, { flexGrow: 1 }]}>PARTICIPANTE</Text>
              <Text style={[estilos.th, { width: 172 }]}>DEZENAS</Text>
              <Text style={[estilos.th, { width: 50, textAlign: 'center' }]}>ACERTOS</Text>
            </View>
            {lideres.map((c, i) => (
              <View key={c.numero} style={[estilos.row, i % 2 === 1 ? estilos.zebra : {}]} wrap={false}>
                <Text style={[estilos.td, { width: 30 }]}>{c.numero}</Text>
                <Text style={[estilos.td, { flexGrow: 1 }]}>{c.nome}</Text>
                <View style={[estilos.td, { width: 172 }]}>
                  <Dezenas dezenas={c.dezenas} sorteadas={sorteadas} />
                </View>
                <View style={[estilos.td, { width: 50, alignItems: 'center' }]}>
                  <AcertoChip acertos={c.acertos} max={max} min={min} />
                </View>
              </View>
            ))}
          </>
        )}

        <Text style={{ fontSize: 7, color: CORES.cinzaTexto, marginTop: 10 }}>
          <Text style={{ color: cor, fontFamily: 'Helvetica-Bold' }}>■ </Text>
          Dezenas sorteadas destacadas em verde.
        </Text>
      </Page>
    </Document>
  );
}
