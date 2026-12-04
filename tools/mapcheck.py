"""Warhost 8x8 screen map: build the exit graph and check every keep is >=3 screens from every other keep
(so at least 2 non-keep screens lie between any two keeps)."""
from collections import deque
N = 8
def ring(r, c): return min(r, c, N-1-r, N-1-c)
cells = {}
for r in range(N):
    for c in range(N):
        k = ring(r, c)
        cells[(r, c)] = ['MARCH', 'OUTSKIRT', 'FIELD', 'CROWN'][k]
edges = set()
def link(a, b): edges.add(frozenset((a, b)))
# side keeps: positions 2..5 on each side, exit inward to their private outskirt
for i in range(2, 6):
    for keep, out in [((0, i), (1, i)), ((N-1, i), (N-2, i)), ((i, 0), (i, 1)), ((i, N-1), (i, N-2))]:
        cells[keep] = 'KEEP'; link(keep, out)
# corner keeps: exit through a private approach on ring 0, then into the ring-1 corner (rotationally symmetric)
for keep, app, out in [((0, 0), (0, 1), (1, 1)), ((0, 7), (1, 7), (1, 6)), ((7, 7), (7, 6), (6, 6)), ((7, 0), (6, 0), (6, 1))]:
    cells[keep] = 'KEEP'; cells[app] = 'APPROACH'; link(keep, app); link(app, out)
# remaining ring-0 cells: bandit holds, open inward only
for hold, out in [((0, 6), (1, 6)), ((6, 7), (6, 6)), ((7, 1), (6, 1)), ((1, 0), (1, 1))]:
    cells[hold] = 'HOLD'; link(hold, out)
# ring 1 (outskirts): ring road all the way round, and every outskirt opens inward
ring1 = [p for p in cells if ring(*p) == 1]
for (r, c) in ring1:
    for dr, dc in ((0, 1), (1, 0)):
        q = (r+dr, c+dc)
        if q in cells and ring(*q) == 1: link((r, c), q)
for (r, c) in ring1:
    for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        q = (r+dr, c+dc)
        if q in cells and ring(*q) == 2: link((r, c), q)
# ring 2 (fields): ring road, plus 4 bridges into the 2x2 Crown
ring2 = [p for p in cells if ring(*p) == 2]
for (r, c) in ring2:
    for dr, dc in ((0, 1), (1, 0)):
        q = (r+dr, c+dc)
        if q in cells and ring(*q) == 2: link((r, c), q)
for a, b in [((2, 3), (3, 3)), ((3, 5), (3, 4)), ((5, 4), (4, 4)), ((4, 2), (4, 3))]:
    link(a, b)
for a, b in [((3, 3), (3, 4)), ((3, 4), (4, 4)), ((4, 4), (4, 3)), ((4, 3), (3, 3))]:
    link(a, b)
# ring-2 roles: shrines at side centres, mines elsewhere
for p in ring2:
    cells[p] = 'MINE'
for p in [(2, 3), (3, 5), (5, 4), (4, 2)]:
    cells[p] = 'SHRINE'
adj = {p: [] for p in cells}
for e in edges:
    a, b = tuple(e); adj[a].append(b); adj[b].append(a)
keeps = [p for p, t in cells.items() if t == 'KEEP']
def bfs(s):
    d = {s: 0}; q = deque([s])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if v not in d: d[v] = d[u]+1; q.append(v)
    return d
worst = 99; reach = True; tocrown = []
for k in keeps:
    d = bfs(k)
    reach &= len(d) == len(cells)
    worst = min(worst, min(d[j] for j in keeps if j != k))
    tocrown.append(d[(3, 3)])
print(f"screens {len(cells)}  keeps {len(keeps)}  min keep-to-keep {worst} edges ({worst-1} screens between)  all reachable {reach}")
print(f"keep->crown screens: min {min(tocrown)} max {max(tocrown)}")
sym = {'KEEP': 'K', 'OUTSKIRT': 'o', 'APPROACH': 'a', 'HOLD': 'H', 'MINE': 'm', 'SHRINE': 'S', 'CROWN': 'C'}
for r in range(N):
    row = ''
    for c in range(N):
        e = '-' if frozenset(((r, c), (r, c+1))) in edges else ' '
        row += sym[cells[(r, c)]] + (e if c < N-1 else '')
    print(row)
    if r < N-1:
        print(' '.join('|' if frozenset(((r, c), (r+1, c))) in edges else ' ' for c in range(N)))
for k in sorted(keeps): print(k, bfs(k)[(3, 3)], min(bfs(k)[c] for c in cells if cells[c] == 'CROWN'))
