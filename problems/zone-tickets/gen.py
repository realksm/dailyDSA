import random
import sys

i = int(sys.argv[1])
rng = random.Random(92_000 + i)


def emit(g):
    r, c = len(g), len(g[0])
    assert 1 <= r <= 500 and 1 <= c <= 500
    assert all(len(row) == c and all("a" <= ch <= "z" for ch in row) for row in g)
    print(r, c)
    for row in g:
        print("".join(row))


def rand(r, c, letters):
    return [[rng.choice(letters) for _ in range(c)] for _ in range(r)]


def river(r, c):
    """One winding zone 'a'; the blocks between its bends change letter at every step."""
    g = [["a"] * c for _ in range(r)]
    for x in range(1, c, 2):
        gap = r - 1 if x % 4 == 1 else 0
        for y in range(r):
            if y != gap:
                g[y][x] = "bc"[y % 2]
    return g


def patches(r, c, size, letters):
    small = rand(r // size + 1, c // size + 1, letters)
    return [[small[y // size][x // size] for x in range(c)] for y in range(r)]


if i == 1:
    emit(["aacc", "bdda", "aada", "baaa"])
elif i == 2:
    emit(["abc", "bca"])
elif i == 3:
    emit(["z"])
elif i == 4:
    emit(["xy" * 250])
elif i <= 7:
    emit(rand(rng.randint(2, 7), rng.randint(2, 7), "abc"))
elif i == 8:
    emit([["q"] * 500 for _ in range(500)])
elif i == 9:
    emit(river(500, 499))
elif i == 10:
    emit([list(row) for row in zip(*river(500, 499))])
elif i == 11:
    g = river(500, 499)
    for x in range(50, 499, 100):
        g[250][x] = "z"  # the free ride is interrupted a few times
    emit(g)
elif i == 12:
    emit(rand(500, 500, "ab"))
elif i == 13:
    emit(patches(500, 500, 7, "abcdef"))
else:
    emit(rand(500, 500, "abcdefghijklmnopqrstuvwxyz"))
