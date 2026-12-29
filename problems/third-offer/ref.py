import sys
from heapq import heappop, heappush


def solve(n: int, p: list[int]) -> list[int]:
    # cheap: the ceil(i / 3) cheapest offers, negated, so its top is the answer. rest: a min-heap with the
    # others. Each offer goes to its side, then at most one offer crosses the border: O(n log n).
    cheap, rest, fair = [], [], []
    for i, x in enumerate(p, 1):
        want = (i + 2) // 3
        if cheap and x <= -cheap[0]:
            heappush(cheap, -x)
        else:
            heappush(rest, x)
        if len(cheap) > want:
            heappush(rest, -heappop(cheap))
        if len(cheap) < want:
            heappush(cheap, -heappop(rest))
        fair.append(-cheap[0])
    return fair


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    p = [int(next(_it)) for _ in range(n)]
    _out.append(" ".join(map(str, solve(n, p))))
    sys.stdout.write("\n".join(_out) + "\n")


main()
