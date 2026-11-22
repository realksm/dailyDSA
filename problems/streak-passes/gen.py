# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(69_000 + i)
MAXN = 200_000


def emit(k, s):
    assert 1 <= len(s) <= MAXN
    assert 0 <= k <= len(s)
    assert set(s) <= {"G", "B"}
    sys.stdout.write(f"{len(s)} {k}\n{s}\n")


def rand(n, p_bad):
    return "".join("B" if rnd.random() < p_bad else "G" for _ in range(n))


if i == 1:  # sample
    emit(1, "BGGBGGGB")
elif i == 2:  # sample: no passes, plain longest run
    emit(0, "GBGGGBBGG")
elif i == 3:  # one bad day, one pass
    emit(1, "B")
elif i == 4:  # one bad day, no pass
    emit(0, "B")
elif i == 5:  # all bad, a few passes
    emit(4, "B" * 20)
elif i == 6:  # more passes than bad days: whole log
    s = rand(50, 0.3)
    emit(min(50, s.count("B") + 3), s)
elif i <= 9:  # small random
    n = rnd.randint(5, 60)
    emit(rnd.randint(0, 6), rand(n, rnd.choice([0.2, 0.5, 0.8])))
elif i == 10:  # medium
    emit(300, rand(5_000, 0.4))
elif i == 11:  # max, alternating, k = n/2: every start's streak runs to the end (naive killer)
    emit(MAXN // 2, "GB" * (MAXN // 2))
elif i == 12:  # max, mostly good, no passes
    emit(0, rand(MAXN, 0.01))
elif i == 13:  # max, mostly bad, many passes
    emit(5_000, rand(MAXN, 0.9))
else:  # max random half and half, k large
    emit(60_000, rand(MAXN, 0.5))
