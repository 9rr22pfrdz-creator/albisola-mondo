"""Poligono enorme (la rete stradale unita) -> pezzi piccoli da interrogare con un STRtree. Copia provvisoria di livelli.a_pezzi (ramo ponti): chi unisce tiene quella."""
import shapely


def a_pezzi(g, nv=300):
    """poligono enorme -> pezzi piccoli che insieme lo ricompongono (per interrogarlo con un STRtree)"""
    out, st = [], list(getattr(g, 'geoms', [g]))
    while st:
        p = st.pop()
        if p.is_empty or p.geom_type not in ('Polygon', 'MultiPolygon', 'GeometryCollection'): continue
        if p.geom_type != 'Polygon': st += list(p.geoms); continue
        x0, z0, x1, z1 = p.bounds
        if shapely.get_num_coordinates(p) <= nv or max(x1 - x0, z1 - z0) < 4: out.append(p); continue
        xm, zm = (x0 + x1) / 2, (z0 + z1) / 2
        for r in ((x0 - 1, z0 - 1, xm, z1 + 1), (xm, z0 - 1, x1 + 1, z1 + 1)) if x1 - x0 > z1 - z0 else ((x0 - 1, z0 - 1, x1 + 1, zm), (x0 - 1, zm, x1 + 1, z1 + 1)): st.append(shapely.clip_by_rect(p, *r))
    return out
