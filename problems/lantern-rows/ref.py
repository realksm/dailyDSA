import sys


def spots_by(lit, day, k):
    spots = run = 0
    for x in lit:
        if x <= day:
            run += 1
            if run == k:
                spots += 1
                run = 0
        else:
            run = 0
    return spots


def solve(n: int, m: int, k: int, lit: list[int]) -> int:
    # If m spots exist on some day, they still exist on every later day. Binary search the first good
    # day in [1, latest d]; a day is checked with one scan that closes a spot after each k lit lanterns.
    if m * k > n:
        return -1
    lo, hi = 1, max(lit)  # hi always works
    while lo < hi:
        day = (lo + hi) // 2
        if spots_by(lit, day, k) >= m:
            hi = day
        else:
            lo = day + 1
    return lo


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    m = int(next(_it))
    k = int(next(_it))
    lit = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, m, k, lit)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
