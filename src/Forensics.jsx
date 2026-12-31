// Le dessin d'une empreinte et d'un ADN, sur la fiche d'un suspect ou dans un indice.
import {
  DNA_HEIGHT, DNA_WIDTH, PRINT_HEIGHT, PRINT_WIDTH, bandY, dna, fingerprint,
} from './forensics.js'

export const Fingerprint = ({name, title}) => (
  <svg className="fingerprint" viewBox={`0 0 ${PRINT_WIDTH} ${PRINT_HEIGHT}`} role="img" aria-label={title}>
    <path d={fingerprint(name)}/>
  </svg>
)

export const Dna = ({name, title}) => (
  <svg className="dna" viewBox={`0 0 ${DNA_WIDTH} ${DNA_HEIGHT}`} role="img" aria-label={title}>
    {dna(name).map((height, i) => height > 0 && (
      <rect key={i} x="5" width={DNA_WIDTH - 10} y={bandY(i) - height / 2} height={height} rx="0.8"/>
    ))}
  </svg>
)
