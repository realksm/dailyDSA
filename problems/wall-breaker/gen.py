import random
import sys

i = int(sys.argv[1])
rng = random.Random(93_000 + i)


def emit(g, k):
    r, c = len(g), len(g[0])
    assert 1 <= r <= 200 and 1 <= c <= 200 and 0 <= k <= 8
    assert all(len(row) == c and set(row) <= set("#.") for row in g)
    assert g[0][0] == "." and g[-1][-1] == "."
    print(r, c, k)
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


def rand(r, c, wall):
    g = [["#" if rng.random() < wall else "." for _ in range(c)] for _ in range(r)]
    g[0][0] = g[-1][-1] = "."
    return g


if i == 1:
    emit([".#...", ".#.#.", ".#.#.", "...#."], 1)
elif i == 2:
    emit([".##", "###", "##."], 2)
elif i == 3:
    emit(["."], 0)
elif i == 4:
    emit([["."] + ["#"] * 8 + ["."]], 8)
elif i <= 8:
    emit(rand(rng.randint(2, 7), rng.randint(2, 7), 0.5), rng.randint(0, 3))
elif i == 9:
    emit(snake(200, 199, "#", "."), 8)
elif i == 10:
    emit([list(row) for row in zip(*snake(200, 199, "#", "."))], 8)
elif i == 11:
    emit(snake(200, 199, "#", "."), 0)
elif i == 12:
    emit(rand(200, 200, 0.45), 8)
elif i == 13:
    emit(rand(200, 200, 0.75), 8)
elif i == 14:
    emit(rand(200, 200, 0.0), 8)
else:
    g = snake(200, 199, "#", ".")
    for y in range(200):
        for x in range(90, 99):
            g[y][x] = "#"  # nine walls thick: one charge short
    emit(g, 8)
