import random
import sys

i = int(sys.argv[1])
rng = random.Random(109_000 + i)
N, M, V = 100_000, 200_000, 10**9


def emit(w, roads):
    n = len(w)
    assert 2 <= n <= N and 1 <= len(roads) <= M
    assert all(1 <= x <= V for x in w)
    assert all(1 <= x <= n and 1 <= y <= n and x != y and 1 <= t <= V for x, y, t in roads)
    print(n, len(roads))
    print(*w)
    for r in roads:
        print(*r)


def rand(n, lo, hi):
    return [rng.randint(lo, hi) for _ in range(n)]


def road(n, hi):
    x, y = rng.sample(range(1, n + 1), 2)
    return x, y, rng.randint(1, hi)


def chain(n, hi):
    """Town 1 to town n one after another, the far roads first."""
    return [(x, x + 1, rng.randint(1, hi)) for x in range(n - 1, 0, -1)]


if i == 1:
    emit([5, 4, 10, 1], [(1, 2, 3), (1, 3, 1), (2, 4, 7), (3, 4, 2)])
elif i == 2:
    emit([1, 1, 1], [(1, 2, 5)])
elif i == 3:
    emit([V, V], [(2, 1, V)])
elif i == 4:
    emit([3, 7, 2], [(1, 2, 7), (2, 1, 9), (3, 2, 4), (1, 3, 12)])
elif i <= 9:
    n = rng.randint(4, 8)
    emit(rand(n, 1, 9), [road(n, 12) for _ in range(rng.randint(n, 2 * n))])
elif i == 10:
    emit(rand(500, 1, 50), chain(500, 30) + [road(500, 3_000) for _ in range(500)])
elif i == 11:
    emit([V - x for x in range(N)], chain(N, V))  # 64-bit answer
elif i == 12:
    # a chain with shortcuts that look good but cost a little too much
    roads = chain(N, 100)
    roads += [(x, x + 2, rng.randint(80, 260)) for x in range(N - 2, 0, -1)]
    emit(rand(N, 1, 60), roads)
elif i == 13:
    emit(rand(N, 1, V), [(rng.randint(1, x - 1), x, rng.randint(1, V)) for x in range(2, N + 1)]
         + [road(N, V) for _ in range(M - N + 1)])
elif i == 14:
    # a map of 250 x 400 towns
    r, c = 250, 400
    roads = [(y * c + x + 1, y * c + x + 2, rng.randint(1, 1_000)) for y in range(r) for x in range(c - 1)]
    roads += [(y * c + x + 1, (y + 1) * c + x + 1, rng.randint(1, 1_000)) for y in range(r - 1) for x in range(c)]
    rng.shuffle(roads)
    emit(rand(N, 1, 500), roads)
else:
    # the last town is cut off from the rest
    emit(rand(N, 1, V), chain(N - 1, V) + [road(N - 1, V) for _ in range(M - N)])
