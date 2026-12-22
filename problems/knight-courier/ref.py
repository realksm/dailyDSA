import sys


def solve(n: int, sr: int, sc: int, q: int, target: list[list[int]]) -> list[int]:
    # Every letter starts from the same home, so one BFS from home gives the fewest rides to every
    # field at once (-1 where it never arrives); each letter is then a lookup. O(n^2 + q).
    # The board gets a 2-field border marked -2 so a ride off the board needs no bounds check.
    w = n + 4
    dist = [-2] * (w * w)
    for r in range(2, n + 2):
        dist[r * w + 2:r * w + n + 2] = [-1] * n
    moves = (w + 2, w - 2, -w + 2, -w - 2, 2 * w + 1, 2 * w - 1, -2 * w + 1, -2 * w - 1)
    start = (sr + 1) * w + sc + 1
    dist[start] = 0
    frontier = [start]
    step = 0
    while frontier:
        step += 1
        nxt = []
        for p in frontier:
            for m in moves:
                v = p + m
                if dist[v] == -1:
                    dist[v] = step
                    nxt.append(v)
        frontier = nxt
    return [dist[(tr + 1) * w + tc + 1] for tr, tc in target]


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    sr = int(next(_it))
    sc = int(next(_it))
    q = int(next(_it))
    target = [[int(next(_it)) for _ in range(2)] for _ in range(q)]
    _out.append(" ".join(map(str, solve(n, sr, sc, q, target))))
    sys.stdout.write("\n".join(_out) + "\n")


main()
