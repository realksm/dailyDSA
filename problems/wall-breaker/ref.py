import sys


def solve(r: int, c: int, k: int, grid: list[str]) -> int:
    # Breadth-first search over (square, walls broken), one step at a time. A visit only helps if it has
    # broken fewer walls than every earlier visit to the square: O(r * c * k).
    w = c + 2
    floor = "x" * w + "".join("x" + row + "x" for row in grid) + "x" * w
    wall = [ch == "#" for ch in floor]
    least = [-1 if ch == "x" else k + 1 for ch in floor]  # the border is never entered
    start, goal = w + 1, r * w + c
    least[start] = 0
    layer, steps = [(start, 0)], 0
    while layer:
        nxt = []
        for cell, broken in layer:
            if cell == goal:
                return steps
            for nb in (cell - w, cell + w, cell - 1, cell + 1):
                walls = broken + wall[nb]
                if walls < least[nb]:  # also stops at walls = k + 1
                    least[nb] = walls
                    nxt.append((nb, walls))
        layer, steps = nxt, steps + 1
    return -1


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    r = int(next(_it))
    c = int(next(_it))
    k = int(next(_it))
    grid = [next(_it).decode() for _ in range(r)]
    _out.append(str(solve(r, c, k, grid)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
