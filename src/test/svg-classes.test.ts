import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { inlineClassFills } from '@/lib/svg-classes';
import { prepareSvg } from '@/lib/svg.server';
describe('inlineClassFills', () => {
  it('converts Illustrator class fills to fill attributes', () => {
    const out = inlineClassFills('<svg viewBox="0 0 1 1"><style>.st0{fill:#eea139;}.st1,.x{fill:#fff}</style><path class="st0" d="M0"/><rect class="x"/></svg>');
    expect(out).toContain('<path class="st0" d="M0" fill="#EEA139"/>');
    expect(out).toContain('fill="#FFFFFF"');
  });
  it('keeps existing fill attributes', () => {
    expect(inlineClassFills('<style>.a{fill:#000000}</style><path class="a" fill="#123456"/>')).toContain('fill="#123456"/>');
  });
  it('maps the uploaded Arabic Geometric file to 5 recolourable areas', () => {
    const p = '/mnt/user-uploads/Arabic_Geometric.svg';
    if (!existsSync(p)) return;
    const colors = ['#EEA139','#AED2D9','#F4F0E8','#408592','#146D7D'];
    const out = prepareSvg(readFileSync(p, 'utf8'), colors.map((c, i) => ({ name: `A${i}`, color: c, sourceColor: c })));
    for (let i = 0; i < 5; i++) expect(out).toContain(`var(--area-${i}`);
  });
});
