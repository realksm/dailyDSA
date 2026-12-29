import random
import sys

i = int(sys.argv[1])
rng = random.Random(95_000 + i)


def emit(g, p):
    r, c = len(g), len(g[0])
    assert 1 <= r <= 200 and 1 <= c <= 200 and 1 <= p <= 6
    flat = "".join("".join(row) for row in g)
    assert all(len(row) == c for row in g) and set(flat) <= set("#.SE" + "012345"[:p])
    assert flat.count("S") == 1 and flat.count("E") == 1
    print(r, c, p)
    for row in g:
        print("".join(row))


def snake(r, c, wall, free):
    """One corridor: wall columns at odd x, each with a single gap, at the bottom and the top in turn."""
    g = [[free] * c for _ in range(r)]
    for x in range(1, c, 2):
        gap = r - 1 if x % 4 == 1 else 0
        for y in range(r):
            if y != gap:
                g[y][x] = wall
    return g


def ends(g, s, e):
    g[s[0]][s[1]] = "S"
    g[e[0]][e[1]] = "E"
    return g


def rand(r, c, p, wall, gate):
    def square():
        u = rng.random()
        return "#" if u < wall else str(rng.randrange(p)) if u < wall + gate else "."
    return ends([[square() for _ in range(c)] for _ in range(r)], (0, 0), (r - 1, c - 1))


def gated_snake(p, every):
    """The winding corridor with a gate on every so many of its open squares."""
    g = snake(200, 199, "#", ".")
    for y in range(200):
        for x in range(0, 199, 2):
            if (y + x) % every == every - 1 and 0 < y < 199:
                g[y][x] = str(rng.randrange(p))
    return ends(g, (0, 0), (199, 198))


if i == 1:
    emit(["S0.E", ".##.", "..1."], 3)
elif i == 2:
    emit(["S02E"], 4)
elif i == 3:
    emit(["ES"], 1)
elif i == 4:
    emit(["S012345012345E"], 6)
elif i <= 8:
    p = rng.randint(2, 4)
    emit(rand(rng.randint(3, 6), rng.randint(3, 6), p, 0.2, 0.4), p)
elif i == 9:
    emit(gated_snake(6, 5), 6)
elif i == 10:
    emit([list(row) for row in zip(*gated_snake(6, 7))], 6)
elif i == 11:
    emit(ends(snake(200, 199, "#", "."), (0, 0), (199, 198)), 6)
elif i == 12:
    emit(rand(200, 200, 6, 0.1, 0.6), 6)
elif i == 13:
    emit(rand(200, 200, 6, 0.0, 1.0), 6)
elif i == 14:
    emit(rand(200, 200, 5, 0.25, 0.2), 5)
elif i == 15:
    g = [["."] * 200 for _ in range(200)]
    for y in range(200):
        g[y][100], g[y][101] = "2", "2"  # two gates in a row that are never open one after the other
    emit(ends(g, (0, 0), (199, 199)), 6)
else:
    emit(rand(200, 200, 1, 0.3, 0.3), 1)
