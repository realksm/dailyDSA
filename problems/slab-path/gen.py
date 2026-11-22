# python3 gen.py <i>  → prints test i. Deterministic: the RNG is seeded from i.
import random
import sys

i = int(sys.argv[1])
rnd = random.Random(78_000 + i)
MAXT = 100_000
MAXN = 1_000_000


def emit(ns):
    assert 1 <= len(ns) <= MAXT
    assert all(1 <= x <= MAXN for x in ns)
    sys.stdout.write(f"{len(ns)}\n{' '.join(map(str, ns))}\n")


if i == 1:  # sample
    emit([1, 2, 3, 4])
elif i == 2:  # sample
    emit([10, 6])
elif i == 3:  # the shortest path
    emit([1])
elif i == 4:  # every length up to 30
    emit(list(range(1, 31)))
elif i == 5:  # lengths where the count first passes 10^9 + 7 (the modulo starts to matter)
    emit(list(range(40, 50)))
elif i <= 8:  # small random
    emit([rnd.randint(1, 35) for _ in range(rnd.randint(5, 30))])
elif i == 9:  # medium lengths, beyond what plain recursion can count
    emit([rnd.randint(60, 1000) for _ in range(1000)])
elif i == 10:  # one longest path
    emit([MAXN])
elif i == 11:  # max t, all the longest path
    emit([MAXN] * MAXT)
elif i == 12:  # max t, random lengths
    emit([rnd.randint(1, MAXN) for _ in range(MAXT)])
elif i == 13:  # max t, short lengths only
    emit([rnd.randint(1, 50) for _ in range(MAXT)])
else:  # max t, lengths near the top
    emit([rnd.randint(MAXN - 1000, MAXN) for _ in range(MAXT)])
