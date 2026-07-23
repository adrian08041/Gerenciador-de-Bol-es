import { View, Text } from '@react-pdf/renderer';
import { estilos, CORES } from './estilos';

/** Cabeçalho verde com nome do bolão + (opcional) rótulo/valor à direita. */
export function Banner({ nome, sub, labelDireita, valorDireita }: {
  nome: string;
  sub?: string;
  labelDireita?: string;
  valorDireita?: string;
}) {
  return (
    <View style={estilos.banner}>
      <View>
        <Text style={estilos.bannerNome}>{nome}</Text>
        <Text style={estilos.bannerSub}>{sub ?? 'Mega Patos Magalhães · Mega-Sena'}</Text>
      </View>
      {valorDireita ? (
        <View>
          {labelDireita ? <Text style={estilos.bannerLabel}>{labelDireita}</Text> : null}
          <Text style={estilos.bannerData}>{valorDireita}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** Título de seção com barra verde à esquerda. */
export function Secao({ children }: { children: string }) {
  return (
    <View style={estilos.secao}>
      <View style={estilos.secaoBarra} />
      <Text style={estilos.secaoTexto}>{children}</Text>
    </View>
  );
}

/** Dezenas de uma cartela como células; as sorteadas ficam verdes. */
export function Dezenas({ dezenas, sorteadas }: { dezenas: number[]; sorteadas: Set<number> }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {dezenas.map((d, i) => (
        <Text key={`${d}-${i}`} style={[estilos.dz, sorteadas.has(d) ? estilos.dzOn : estilos.dzOff]}>
          {String(d).padStart(2, '0')}
        </Text>
      ))}
    </View>
  );
}

/** Grade completa `min..max` (10 colunas); as sorteadas ficam verdes. */
export function GradeDezenas({ min, max, sorteadas }: { min: number; max: number; sorteadas: Set<number> }) {
  const todas = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return (
    <View style={[estilos.grade, { width: 10 * 18.5 }]}>
      {todas.map((n) => (
        <Text
          key={n}
          style={[
            estilos.gradeCel,
            sorteadas.has(n)
              ? { backgroundColor: CORES.verde, color: '#FFFFFF' }
              : { backgroundColor: CORES.cinzaCel, color: CORES.cinzaTexto },
          ]}
        >
          {String(n).padStart(2, '0')}
        </Text>
      ))}
    </View>
  );
}

/** Dezenas de um concurso como círculos verdes (destaque do último sorteio). */
export function Bolinhas({ dezenas }: { dezenas: number[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {dezenas.map((d, i) => (
        <Text key={`${d}-${i}`} style={estilos.circulo}>
          {String(d).padStart(2, '0')}
        </Text>
      ))}
    </View>
  );
}

/** Chip do nº de acertos, colorido por posição (dourado = topo, roxo = menos pontos). */
export function AcertoChip({ acertos, max, min }: { acertos: number; max: number; min: number }) {
  const destaque =
    max !== min && acertos === max
      ? { backgroundColor: CORES.dourado, color: '#FFFFFF' }
      : max !== min && acertos === min
        ? { backgroundColor: CORES.roxo, color: '#FFFFFF' }
        : { backgroundColor: CORES.cinzaCel, color: CORES.texto };
  return <Text style={[estilos.acertoChip, destaque]}>{acertos}</Text>;
}
