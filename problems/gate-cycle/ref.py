import sys


def solve(r: int, c: int, p: int, grid: list[str]) -> int:
    # Whether a move is allowed depends on the square and on the minute, but only on t mod p. So search
    # breadth-first over the states (square, t mod p), one minute at a time. closed[phase] marks the
    # squares that can't be entered in that phase, and later also those already visited in it.
    w = c + 2
    hall = "#" * w + "".join("#" + row + "#" for row in grid) + "#" * w
    closed = [bytearray(ch == "#" or (ch.isdigit() and int(ch) != phase) for ch in hall) for phase in range(p)]
    gate = [ch.isdigit() for ch in hall]
    start, goal = hall.index("S"), hall.index("E")
    closed[0][start] = 1
    layer, minute = [start], 0
    while layer:
        minute += 1
        shut = closed[minute % p]
        nxt = []
        for cell in layer:
            for nb in (cell - w, cell + w, cell - 1, cell + 1):
                if not shut[nb]:
                    shut[nb] = 1
                    nxt.append(nb)
            if not shut[cell] and not gate[cell]:  # wait here
                shut[cell] = 1
                nxt.append(cell)
        if shut[goal]:
            return minute
        layer = nxt
    return -1


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    r = int(next(_it))
    c = int(next(_it))
    p = int(next(_it))
    grid = [next(_it).decode() for _ in range(r)]
    _out.append(str(solve(r, c, p, grid)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
