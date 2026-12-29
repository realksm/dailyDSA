import sys
from heapq import heapify, heapreplace


def solve(n: int, m: int, a: list[int]) -> int:
    # A heap of negated amounts always shows the fullest tank. Halve it and put it back: O((n + m) log n).
    tanks = [-x for x in a]
    heapify(tanks)
    for _ in range(m):
        heapreplace(tanks, -(-tanks[0] // 2))
    return -sum(tanks)


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    m = int(next(_it))
    a = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, m, a)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
