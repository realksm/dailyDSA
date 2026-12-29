import sys


def solve(n: int, c: list[int]) -> int:
    # Every house is served exactly when a well is never more than 3 houses after the one before it.
    # House 2 needs a well at house 1, 2 or 3. Fix which one, and the circle becomes a line that starts
    # and ends at that well: three linear runs, O(n).
    inf = 10**18
    best = inf
    for first in range(3):
        a, b, last = inf, inf, 0  # cheapest with the newest well 3, 2, 1 houses back
        for x in c[first + 1:] + c[:first + 1]:
            a, b, last = b, last, min(a, b, last) + x
        best = min(best, last)  # the line ends at the first well again, paid once
    return best


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    c = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, c)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
