// generated: lazy loader so each shard is evaluated only when first searched
/* eslint-disable */
const decode = (s) => s.replace(/~u([0-9a-f]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
export function loadShard(letter) {
  switch (letter) {
    case '0': return decode(require('./0.js').default);
    case 'a': return decode(require('./a.js').default);
    case 'b': return decode(require('./b.js').default);
    case 'c': return decode(require('./c.js').default);
    case 'd': return decode(require('./d.js').default);
    case 'e': return decode(require('./e.js').default);
    case 'f': return decode(require('./f.js').default);
    case 'g': return decode(require('./g.js').default);
    case 'h': return decode(require('./h.js').default);
    case 'i': return decode(require('./i.js').default);
    case 'j': return decode(require('./j.js').default);
    case 'k': return decode(require('./k.js').default);
    case 'l': return decode(require('./l.js').default);
    case 'm': return decode(require('./m.js').default);
    case 'n': return decode(require('./n.js').default);
    case 'o': return decode(require('./o.js').default);
    case 'p': return decode(require('./p.js').default);
    case 'q': return decode(require('./q.js').default);
    case 'r': return decode(require('./r.js').default);
    case 's': return decode(require('./s.js').default);
    case 't': return decode(require('./t.js').default);
    case 'u': return decode(require('./u.js').default);
    case 'v': return decode(require('./v.js').default);
    case 'w': return decode(require('./w.js').default);
    case 'x': return decode(require('./x.js').default);
    case 'y': return decode(require('./y.js').default);
    case 'z': return decode(require('./z.js').default);
    default: return '';
  }
}
