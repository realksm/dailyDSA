import sys
from heapq import heappush, heapreplace


def solve(n: int, start: list[int], stay: list[int]) -> int:
    # Groups in order of start, and a min-heap with the return time of every boat. If the first boat back is
    # there in time, use it again; otherwise a new boat is needed: O(n log n).
    back = []
    for s, t in sorted(zip(start, stay)):
        if back and back[0] <= s:
            heapreplace(back, s + t)
        else:
            heappush(back, s + t)
    return len(back)


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    start = [int(next(_it)) for _ in range(n)]
    stay = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, start, stay)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
