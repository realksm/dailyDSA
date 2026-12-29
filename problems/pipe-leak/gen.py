import random
import sys

i = int(sys.argv[1])
rng = random.Random(91_000 + i)


def emit(g):
    r, c = len(g), len(g[0])
    assert 1 <= r <= 500 and 1 <= c <= 500
    assert all(len(row) == c and set(row) <= set("#.L") for row in g)
    print(r, c)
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


def rand(r, c, wall, leaks):
    g = [["#" if rng.random() < wall else "." for _ in range(c)] for _ in range(r)]
    for _ in range(leaks):
        g[rng.randrange(r)][rng.randrange(c)] = "L"
    return g


if i == 1:
    emit(["L..#.", ".#...", "...#L"])
elif i == 2:
    emit(["L.#.", "..#."])
elif i == 3:
    emit(["#L", "L#"])
elif i == 4:
    emit(["."])
elif i <= 7:
    emit(rand(rng.randint(2, 7), rng.randint(2, 7), 0.2, rng.randint(1, 3)))
elif i == 8:
    g = [["."] * 500 for _ in range(500)]
    g[0][0] = "L"
    emit(g)
elif i == 9:
    emit(rand(500, 500, 0.0, 40))
elif i == 10:
    g = snake(500, 500, "#", ".")
    g[0][0] = "L"
    emit(g)
elif i == 11:
    g = snake(500, 500, "#", ".")
    g[0][0] = g[0][498] = "L"  # the two floods meet in the middle
    emit(g)
elif i == 12:
    g = snake(499, 500, "#", ".")
    g[498][0] = "L"
    emit([list(row) for row in zip(*g)])
elif i == 13:
    g = snake(500, 500, "#", ".")
    g[0][0] = "L"
    g[250][496] = "#"  # the far end stays dry
    emit(g)
else:
    emit(rand(500, 500, 0.02, 3))
