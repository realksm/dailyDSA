import sys
from heapq import heapify, heappop, heapreplace


def solve(n: int, m: int, k: int, a: list[int], b: list[int]) -> int:
    # With sorted mains, the menus of one starter are a list from cheap to dear. The heap holds the next menu
    # of each starter; taking one out brings in the following one: O((n + m + k) log).
    b.sort()
    menus = [(x + b[0], x, 0) for x in a]
    heapify(menus)
    total = 0
    for _ in range(k):
        cost, x, j = menus[0]
        total += cost
        if j + 1 < m:
            heapreplace(menus, (x + b[j + 1], x, j + 1))
        else:
            heappop(menus)
    return total


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    m = int(next(_it))
    k = int(next(_it))
    a = [int(next(_it)) for _ in range(n)]
    b = [int(next(_it)) for _ in range(m)]
    _out.append(str(solve(n, m, k, a, b)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
