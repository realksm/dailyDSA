import random
import sys

i = int(sys.argv[1])
rng = random.Random(102_000 + i)
N, V = 200_000, 10**9


def emit(k, p):
    assert 1 <= len(p) <= N and 0 <= k <= len(p)
    assert all(1 <= x <= V for x in p)
    print(len(p), k)
    print(*p)


def rand(n, lo, hi):
    return [rng.randint(lo, hi) for _ in range(n)]


def walk(n, step):
    x, out = V // 2, []
    for _ in range(n):
        x = min(V, max(1, x + rng.randint(-step, step)))
        out.append(x)
    return out


if i == 1:
    emit(1, [2, 7, 3, 4, 9, 1, 5])
elif i == 2:
    emit(0, [9, 6, 4, 1])
elif i == 3:
    emit(0, [5])
elif i == 4:
    emit(5, [1, 6, 1, 6, 9])  # the airing never ends: one trade only
elif i <= 9:
    n = rng.randint(6, 13)
    emit(rng.randint(0, 3), rand(n, 1, 20))
elif i == 10:
    emit(7, rand(2_000, 1, 1_000))
elif i == 11:
    emit(0, [V if x % 2 else 1 for x in range(N)])  # 64-bit answer
elif i == 12:
    emit(2, rand(N, 1, V))
elif i == 13:
    emit(400, walk(N, 2_000_000))
elif i == 14:
    emit(N // 3, walk(N, 5_000_000))
else:
    emit(1, [V - 5_000 * x for x in range(N)])  # the price only falls
