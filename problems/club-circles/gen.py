import random
import sys

i = int(sys.argv[1])
rng = random.Random(90_000 + i)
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


if i == 1:
    emit(7, [(1, 2), (2, 3), (4, 5), (3, 1), (6, 7)])
elif i == 2:
    emit(4, [(4, 2)])
elif i == 3:
    emit(2, [(1, 2), (2, 1)])
elif i <= 6:
    n = rng.randint(3, 10)
    emit(n, rand(n, rng.randint(1, n)))
elif i == 7:
    emit(2000, rand(2000, 1500))
elif i == 8:
    emit(N, path(1, N))
elif i == 9:
    emit(N, relabel(N, path(1, N)))
elif i == 10:
    emit(N, relabel(N, path(1, 90_000) + path(90_001, N - 5)))
elif i == 11:
    emit(N, [(N, v) for v in range(1, N)])
elif i == 12:
    emit(N, rand(N, 110_000))
else:
    emit(N, rand(N, N))
