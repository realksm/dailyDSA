import sys
from heapq import heappop, heappush, heapreplace


def solve(n: int, k: int, arrive: list[int], urgency: list[int], need: list[int]) -> list[int]:
    # One heap with the time each doctor is free, one with the waiting patients, most urgent first. Each
    # round moves the clock, lets in everyone who has arrived, and starts one patient: O(n log n).
    doctors = [0] * min(n, k)  # more doctors than patients never matter
    waiting = []  # (-urgency, number)
    begin = [0] * n
    now = arrived = 0
    for _ in range(n):
        now = max(now, doctors[0])
        if not waiting:
            now = max(now, arrive[arrived])
        while arrived < n and arrive[arrived] <= now:
            heappush(waiting, (-urgency[arrived], arrived))
            arrived += 1
        patient = heappop(waiting)[1]
        begin[patient] = now
        heapreplace(doctors, now + need[patient])
    return begin


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    k = int(next(_it))
    arrive = [int(next(_it)) for _ in range(n)]
    urgency = [int(next(_it)) for _ in range(n)]
    need = [int(next(_it)) for _ in range(n)]
    _out.append(" ".join(map(str, solve(n, k, arrive, urgency, need))))
    sys.stdout.write("\n".join(_out) + "\n")


main()
