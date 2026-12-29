import random
import sys

i = int(sys.argv[1])
rng = random.Random(100_000 + i)
N, M, V = 100_000, 20, 10**9


def emit(n, packs):
    assert 1 <= n <= N and 1 <= len(packs) <= M
    assert all(1 <= s <= N and 1 <= t <= V for s, t in packs)
    print(n, len(packs))
    print(*(s for s, _ in packs))
    print(*(t for _, t in packs))


if i == 1:
    emit(10, [(3, 40), (4, 50), (7, 120)])
elif i == 2:
    emit(5, [(2, 10), (4, 15)])
elif i == 3:
    emit(1, [(1, V)])
elif i == 4:
    emit(6, [(6, V), (1, 1)])  # one pack, and it is free
elif i <= 9:
    kinds = rng.randint(1, 5)
    emit(rng.randint(5, 20), [(rng.randint(2, 9), rng.randint(1, 30)) for _ in range(kinds)])
elif i == 10:
    emit(2_000, [(rng.randint(3, 400), rng.randint(1, 5_000)) for _ in range(M)])
elif i == 11:
    emit(N, [(1, V)])  # 64-bit answer
elif i == 12:
    emit(N, [(s, s * 10_000 + rng.randint(-5_000, 5_000)) for s in range(1, M + 1)])
elif i == 13:
    emit(N - 1, [(2 * s, rng.randint(1, V)) for s in range(1, M + 1)])  # even packs, odd amount
elif i == 14:
    # small packs are cheap per bolt, big ones dear: which big pack should be free?
    small = [(s, 1_000 * s + rng.randint(0, 900)) for s in range(1, 11)]
    big = [(rng.randint(30_000, 90_000), rng.randint(V // 2, V)) for _ in range(10)]
    emit(N, small + big)
else:
    emit(N - 7, [(rng.randint(2, 60), rng.randint(V // 2, V)) for _ in range(M)])
