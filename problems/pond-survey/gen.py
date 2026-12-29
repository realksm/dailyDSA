import random
import sys

i = int(sys.argv[1])
rng = random.Random(89_000 + i)


def emit(g):
    r, c = len(g), len(g[0])
    assert 1 <= r <= 500 and 1 <= c <= 500
    assert all(len(row) == c and set(row) <= set("~.") for row in g)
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


def rand(r, c, p):
    return [["~" if rng.random() < p else "." for _ in range(c)] for _ in range(r)]


if i == 1:
    emit(["~~..~.", "~~..~.", "~..~..", "....~~"])
elif i == 2:
    emit(["..", ".."])
elif i == 3:
    emit(["~"])
elif i == 4:
    emit(["~.~~" * 125])
elif i <= 6:
    emit(rand(rng.randint(2, 8), rng.randint(2, 8), 0.5))
elif i == 7:
    emit([["~" if (y + x) % 2 == 0 else "." for x in range(500)] for y in range(500)])  # only corners touch
elif i == 8:
    emit(rand(500, 500, 0.6))
elif i == 9:
    emit([["~"] * 500 for _ in range(500)])
elif i == 10:
    emit(snake(500, 500, ".", "~"))
elif i == 11:
    emit([list(row) for row in zip(*snake(500, 500, ".", "~"))])
elif i == 12:
    g = snake(500, 500, ".", "~")
    g[250][250] = "."  # the corridor cut into two ponds
    emit(g)
else:
    emit(rand(500, 500, 0.45))
