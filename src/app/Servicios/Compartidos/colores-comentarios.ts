const COLORES = [
  '#bfe8ff', '#ffd0bd', '#c4efc4', '#f9d1eb',
  '#ffdf91', '#d9d0ff', '#a8eadf', '#ffc2cc',
  '#d6e99f', '#c5dafa', '#ffd9a8', '#e6c6ef',
  '#aee8c8', '#f3c7b3', '#e1e3a8', '#b5e3eb',
];

export function coloresComentarios(nombres: string[]): Map<string, string> {
  const colores = new Map<string, string>();
  const usados = new Set<number>();
  for (const nombre of [...new Set(nombres)].sort()) {
    if (usados.size === COLORES.length) {
      colores.set(nombre, `hsl(${((colores.size - COLORES.length) * 137.508) % 360} 70% 82%)`);
      continue;
    }
    let hash = 0;
    for (let i = 0; i < nombre.length; i++) hash = (Math.imul(hash, 31) + nombre.charCodeAt(i)) >>> 0;
    let indice = hash % COLORES.length;
    while (usados.has(indice)) indice = (indice + 1) % COLORES.length;
    usados.add(indice);
    colores.set(nombre, COLORES[indice]);
  }
  return colores;
}
