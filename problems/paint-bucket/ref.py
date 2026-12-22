import sys


def solve(r: int, c: int, sr: int, sc: int, grid: list[str]) -> int:
    # Flood fill with BFS from the clicked cell: visit each same-coloured neighbour once and count
    # the cells taken off the queue. O(r * c). The grid gets a one-cell border of '#' so no bounds checks.
    w = c + 2
    flat = bytearray(b"#" * w + b"".join(b"#" + row.encode() + b"#" for row in grid) + b"#" * w)
    start = sr * w + sc
    col = flat[start]
    flat[start] = 0  # 0 marks a visited cell
    q = [start]
    for p in q:
        for nb in (p - w, p + w, p - 1, p + 1):
            if flat[nb] == col:
                flat[nb] = 0
                q.append(nb)
    return len(q)


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    r = int(next(_it))
    c = int(next(_it))
    sr = int(next(_it))
    sc = int(next(_it))
    grid = [next(_it).decode() for _ in range(r)]
    _out.append(str(solve(r, c, sr, sc, grid)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
