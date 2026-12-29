import random
import sys

i = int(sys.argv[1])
rng = random.Random(96_000 + i)
N, V = 200_000, 10**9


def emit(k, p):
    assert 1 <= len(p) <= N and 0 <= k <= V
    assert all(1 <= x <= V for x in p)
    print(len(p), k)
    print(*p)


def rand(n, lo, hi):
    return [rng.randint(lo, hi) for _ in range(n)]


if i == 1:
    emit(2, [4, 7, 6, 1, 5])
elif i == 2:
    emit(10, [3, 4, 5])
elif i == 3:
    emit(0, [1])
elif i == 4:
    emit(3, [9, 9])
elif i <= 8:
    emit(rng.randint(0, 6), rand(rng.randint(3, 12), 1, 15))
elif i == 9:
    emit(300, rand(2_000, 1, 1_000))
elif i == 10:
    emit(V, rand(N, V - 1000, V))  # a joint ticket never pays: 64-bit answer
elif i == 11:
    emit(0, [V] * (N - 1))  # odd length, every joint ticket is half price
elif i == 12:
    emit(V // 4, rand(N, 1, V))
elif i == 13:
    emit(0, rand(N, 1, V))
else:
    # pairs that look good but start one section too early
    p = []
    while len(p) < N:
        a = rng.randint(1, V // 2)
        p += [a, 2 * a, 2 * a - rng.randint(0, a // 2)]
    emit(1_000, p[:N])
