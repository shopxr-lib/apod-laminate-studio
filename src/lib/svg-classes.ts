// Browser-safe: converts Illustrator-style CSS class fills (<style>.st0{fill:#abc123}</style>)
// into direct fill attributes so colour areas can be detected and recoloured.
export function inlineClassFills(source: string): string {
  const fills = new Map<string, string>();
  for (const block of source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) {
    const css = (block[1] ?? '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const rule of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
      const fill = /(?:^|;)\s*fill\s*:\s*(#[0-9a-f]{3,6})\b/i.exec(rule[2] ?? '')?.[1];
      if (!fill) continue;
      const hex = fill.length === 4 ? '#' + [...fill.slice(1)].map(c => c + c).join('') : fill;
      for (const sel of (rule[1] ?? '').split(',')) {
        const m = /^\s*\.([\w-]+)\s*$/.exec(sel);
        if (m) fills.set(m[1] ?? '', hex.toUpperCase());
      }
    }
  }
  if (!fills.size) return source;
  return source.replace(/<([a-zA-Z][\w:-]*)(\s[^<>]*?)(\/?)>/g, (tag, name, attrs: string, close) => {
    const cls = /\sclass\s*=\s*"([^"]*)"/.exec(attrs)?.[1];
    if (!cls || /\sfill\s*=/.test(attrs)) return tag;
    const fill = cls.split(/\s+/).reverse().map(c => fills.get(c)).find(Boolean);
    return fill ? `<${name}${attrs} fill="${fill}"${close}>` : tag;
  });
}
