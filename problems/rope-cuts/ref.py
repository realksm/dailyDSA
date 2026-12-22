import sys


def solve(n: int, m: int, rope: list[int]) -> int:
    # Longer pieces never give more pieces, so "at least m pieces" is true up to some L and false after.
    # Binary search that last true L in [1, longest coil], counting pieces in O(n) per guess.
    lo, hi = 0, max(rope)  # lo: works (0 = nothing yet)
    while lo < hi:
        L = (lo + hi + 1) // 2
        if sum(x // L for x in rope) >= m:
            lo = L
        else:
            hi = L - 1
    return lo


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    m = int(next(_it))
    rope = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, m, rope)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
