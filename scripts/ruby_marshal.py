"""Minimal reader for Ruby's Marshal format (version 4.8), enough for the
Pokémon Essentials .dat files Infinite Fusion ships. Used by build_if_game_data.py."""
import struct
class RObj:
    def __init__(s, cls): s.cls = cls; s.ivars = {}
    def __repr__(s): return f"<{s.cls} {list(s.ivars)[:6]}>"
class Sym(str): pass
class Reader:
    def __init__(s, data): s.d = data; s.i = 2; s.syms = []; s.objs = []
    def b(s): v = s.d[s.i]; s.i += 1; return v
    def long(s):
        c = struct.unpack('b', bytes([s.b()]))[0]
        if c == 0: return 0
        if 5 < c < 128: return c - 5
        if -129 < c < -5: return c + 5
        if c > 0:
            v = 0
            for k in range(c): v |= s.b() << (8 * k)
            return v
        c = -c; v = -1
        for k in range(c): v &= ~(0xff << (8 * k)); v |= s.b() << (8 * k)
        return v
    def raw(s): n = s.long(); v = s.d[s.i:s.i + n]; s.i += n; return v
    def sym(s):
        t = chr(s.b())
        if t == ':': v = Sym(s.raw().decode('utf-8', 'replace')); s.syms.append(v); return v
        if t == ';': return s.syms[s.long()]
        if t == 'I':
            v = s.sym(); n = s.long()
            for _ in range(n): s.sym(); s.read()
            return v
        raise ValueError('sym ' + t)
    def read(s):
        t = chr(s.b())
        if t == '0': return None
        if t == 'T': return True
        if t == 'F': return False
        if t == 'i': return s.long()
        if t in ':;': s.i -= 1; return s.sym()
        if t == '@': return s.objs[s.long()]
        if t == 'I':
            v = s.read(); n = s.long()
            for _ in range(n): s.sym(); s.read()
            return v
        if t == '"': v = s.raw().decode('utf-8', 'replace'); s.objs.append(v); return v
        if t == 'f': v = float(s.raw().decode()); s.objs.append(v); return v
        if t == 'l':
            sign = chr(s.b()); n = s.long(); v = int.from_bytes(s.d[s.i:s.i + n * 2], 'little'); s.i += n * 2
            v = -v if sign == '-' else v; s.objs.append(v); return v
        if t == '[':
            a = []; s.objs.append(a)
            for _ in range(s.long()): a.append(s.read())
            return a
        if t in '{}':
            h = {}; s.objs.append(h)
            for _ in range(s.long()):
                k = s.read(); h[k if not isinstance(k, (list, dict, RObj)) else id(k)] = s.read()
            if t == '}': s.read()
            return h
        if t == 'o':
            o = RObj(s.sym()); s.objs.append(o)
            for _ in range(s.long()): k = s.sym(); o.ivars[k] = s.read()
            return o
        if t == 'u': c = s.sym(); v = s.raw(); o = RObj(c); o.ivars['_dump'] = v; s.objs.append(o); return o
        if t == 'U': o = RObj(s.sym()); s.objs.append(o); o.ivars['_data'] = s.read(); return o
        if t == 'e': s.sym(); return s.read()
        if t == 'c' or t == 'm': v = s.raw().decode(); s.objs.append(v); return v
        if t == 'S':
            o = RObj(s.sym()); s.objs.append(o)
            for _ in range(s.long()): k = s.sym(); o.ivars[k] = s.read()
            return o
        if t == '/': v = s.raw(); s.b(); s.objs.append(v); return v
        raise ValueError(f'type {t!r} at {s.i}')
def loads(data):
    return Reader(data).read()
