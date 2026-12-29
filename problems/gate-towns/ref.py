import sys
from heapq import heappop, heappush


def solve(n: int, m: int, w: list[int], road: list[list[int]]) -> int:
    # Always continue from the town with the earliest arrival: no later one can improve it, because waiting
    # and travelling only add time. A heap finds that town (Dijkstra's algorithm): O((n + m) log m).
    roads = [[] for _ in range(n + 1)]
    for x, y, t in road:
        roads[x].append((y, t))
        roads[y].append((x, t))
    reach = [10**18] * (n + 1)
    reach[1] = 0
    heap = [(0, 1)]
    while heap:
        time, town = heappop(heap)
        if town == n:
            return time
        if time > reach[town]:  # an old entry: this town was reached earlier
            continue
        gate = w[town - 1]
        leave = (time + gate - 1) // gate * gate
        for to, t in roads[town]:
            if leave + t < reach[to]:
                reach[to] = leave + t
                heappush(heap, (leave + t, to))
    return -1


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    m = int(next(_it))
    w = [int(next(_it)) for _ in range(n)]
    road = [[int(next(_it)) for _ in range(3)] for _ in range(m)]
    _out.append(str(solve(n, m, w, road)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
