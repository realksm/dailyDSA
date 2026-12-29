import sys
from collections import deque


def solve(r: int, c: int, grid: list[str]) -> int:
    # 0-1 breadth-first search: free steps go to the front of the deque and paid ones to the back, so
    # blocks come out in order of tickets, without a heap: O(r * c). The border "#" is never entered.
    w = c + 2
    zone = "#" * w + "".join("#" + row + "#" for row in grid) + "#" * w
    start, goal = w + 1, r * w + c
    tickets = [-1 if ch == "#" else r * c for ch in zone]
    tickets[start] = 0
    done = bytearray(len(zone))
    dq = deque([start])
    while dq:
        cell = dq.popleft()
        if done[cell]:  # an older, dearer entry
            continue
        if cell == goal:
            break
        done[cell] = 1
        here, paid = zone[cell], tickets[cell]
        for nb in (cell - w, cell + w, cell - 1, cell + 1):
            if zone[nb] == here:
                if paid < tickets[nb]:
                    tickets[nb] = paid
                    dq.appendleft(nb)
            elif paid + 1 < tickets[nb]:
                tickets[nb] = paid + 1
                dq.append(nb)
    return tickets[goal]


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    r = int(next(_it))
    c = int(next(_it))
    grid = [next(_it).decode() for _ in range(r)]
    _out.append(str(solve(r, c, grid)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
