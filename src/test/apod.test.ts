import { describe,it,expect } from 'vitest';
import { clampSamplePosition,fromCMYK,toCMYK,sampleMessage,type Pattern } from '@/lib/apod';
import { prepareSvg } from '@/lib/svg.server';
describe('APOD production specifications',()=>{
 it('keeps the 300 mm selection inside the production panel',()=>{expect(clampSamplePosition(-50,2500)).toEqual({x:0,y:2100});expect(clampSamplePosition(1300,50.4)).toEqual({x:900,y:50});});
 it('includes selected sample coordinates only for actual scale',()=>{const p={name:'Floral Grid',code:'APOD-GEO-001',layers:[]} as unknown as Pattern;expect(sampleMessage(p,'actual',[],{x:450,y:1050})).toContain('Sample origin: 450 mm from left / 1050 mm from top');expect(sampleMessage(p,'compressed',[],{x:450,y:1050})).not.toContain('Sample origin');});
 it('handles black and white',()=>{expect(toCMYK('#000000')).toEqual([0,0,0,100]);expect(toCMYK('#ffffff')).toEqual([0,0,0,0]);expect(fromCMYK([0,100,100,0])).toBe('#ff0000');});
 it('includes original CMYK values in WhatsApp',()=>{const p={name:'Floral Grid',code:'APOD-GEO-001',layers:[{name:'Base',color:'#000000'}]} as Pattern;const text=sampleMessage(p,'actual',[[32,15,10,80]]);expect(text).toContain('C 32% / M 15% / Y 10% / K 80%');expect(text).toContain('$10');expect(text).toContain('Actual');expect(text).not.toContain('#000000');});
 it('removes active content and applies default colour mappings',()=>{const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 2400"><script>alert(1)</script><rect width="1200" height="2400" fill="#ffffff" onclick="alert(2)"/><image href="https://evil.test/x"/></svg>';const prepared=prepareSvg(svg,[{name:'Base',sourceColor:'#ffffff',color:'#231F20'}]);expect(prepared).not.toContain('script');expect(prepared).not.toContain('onclick');expect(prepared).not.toContain('evil.test');expect(prepared).toContain('var(--area-0, #231F20)');});
 it('rejects document entities',()=>{expect(()=>prepareSvg('<!DOCTYPE svg><svg/>',[])).toThrow();});
});
