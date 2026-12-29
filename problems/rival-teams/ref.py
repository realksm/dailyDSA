import sys


def solve(n: int, m: int, pairs: list[list[int]]) -> int:
    # Inside a connected group, one member's team decides everyone else's: rivals alternate. A search
    # gives each member a side (0 or 1); two rivals on the same side make the split impossible. The
    # groups are independent, so Red takes the bigger side of each: O(n + m).
    rivals = [[] for _ in range(n + 1)]
    for a, b in pairs:
        rivals[a].append(b)
        rivals[b].append(a)
    side = [-1] * (n + 1)
    red = 0
    for start in range(1, n + 1):
        if side[start] != -1:
            continue
        side[start] = 0
        group = [start]
        ones = 0
        for v in group:  # the list grows while we walk it: a queue
            other = 1 - side[v]
            ones += side[v]
            for u in rivals[v]:
                if side[u] == -1:
                    side[u] = other
                    group.append(u)
                elif side[u] != other:
                    return -1
        red += max(ones, len(group) - ones)
    return red


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    m = int(next(_it))
    pairs = [[int(next(_it)) for _ in range(2)] for _ in range(m)]
    _out.append(str(solve(n, m, pairs)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
