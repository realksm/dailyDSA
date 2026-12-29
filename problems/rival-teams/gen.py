import random
import sys

i = int(sys.argv[1])
rng = random.Random(94_000 + i)
N = 200_000


def emit(n, pairs):
    assert 2 <= n <= N and 1 <= len(pairs) <= N
    assert all(1 <= a <= n and 1 <= b <= n and a != b for a, b in pairs)
    print(n, len(pairs))
    print("\n".join(f"{a} {b}" for a, b in pairs))


def rand(n, m):
    out = []
    while len(out) < m:
        a, b = rng.randint(1, n), rng.randint(1, n)
        if a != b:
            out.append((a, b))
    return out


def relabel(n, pairs):
    """The same graph under random names, listed in random order."""
    name = list(range(1, n + 1))
    rng.shuffle(name)
    out = [(name[a - 1], name[b - 1]) if rng.random() < 0.5 else (name[b - 1], name[a - 1]) for a, b in pairs]
    rng.shuffle(out)
    return out


def path(lo, hi):
    """lo - lo+1 - ... - hi, listed from the far end."""
    return [(v, v + 1) for v in range(hi - 1, lo - 1, -1)]


def two_sided(n, m, left):
    """Rivalries only between 1..left and left+1..n, so a split always exists."""
    return [(rng.randint(1, left), rng.randint(left + 1, n)) for _ in range(m)]


if i == 1:
    emit(6, [(1, 2), (2, 3), (4, 2), (5, 6)])
elif i == 2:
    emit(4, [(1, 2), (2, 3), (3, 1)])
elif i == 3:
    emit(2, [(2, 1), (1, 2)])
elif i <= 5:
    n = rng.randint(4, 10)
    emit(n, relabel(n, two_sided(n, rng.randint(2, n - 1), n // 3 + 1)))
elif i <= 7:
    n = rng.randint(4, 9)
    emit(n, rand(n, rng.randint(2, n)))
elif i == 8:
    emit(2000, relabel(2000, two_sided(2000, 1500, 700)))
elif i == 9:
    emit(N, path(1, N))
elif i == 10:
    emit(N, relabel(N, path(1, N)))
elif i == 11:
    emit(N, path(1, N - 1) + [(1, N - 1)])  # one cycle of odd length
elif i == 12:
    emit(N, path(1, N) + [(1, N)])  # one cycle of even length
elif i == 13:
    emit(N, relabel(N, two_sided(N, 120_000, 60_000)))
elif i == 14:
    # stars of different sizes: one centre against its rivals
    pairs, v = [], 1
    while v + 12 < N:
        size = rng.randint(1, 11)
        pairs += [(v, v + j) for j in range(1, size + 1)]
        v += size + 1
    emit(N, relabel(N, pairs))
else:
    emit(N, relabel(N, two_sided(N, N - 1, 100_000)) + [(1, 2)])
