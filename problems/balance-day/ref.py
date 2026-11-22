import sys


def solve(n: int, profit: list[int]) -> int:
    # Total everything once. Walking left to right with a running total `before`, the days after
    # day i add up to total - before - p[i], so each day is checked in O(1).
    total = sum(profit)
    before = 0
    for i, x in enumerate(profit):
        if 2 * before == total - x:
            return i + 1
        before += x
    return -1


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    profit = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, profit)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
