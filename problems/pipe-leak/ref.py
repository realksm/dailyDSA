import sys


def solve(r: int, c: int, grid: list[str]) -> int:
    # One breadth-first search that starts from every leak at minute 0, one minute at a time. The floor
    # gets a border of walls, so neighbours never fall off it. Each room gets wet once: O(r * c).
    w = c + 2
    floor = "#" * w + "".join("#" + row + "#" for row in grid) + "#" * w
    done = bytearray(ch != "." for ch in floor)  # walls and leaks need no visit
    dry = floor.count(".")
    layer = [cell for cell, ch in enumerate(floor) if ch == "L"]
    minute = 0
    while dry and layer:
        nxt = []
        for cell in layer:
            for nb in (cell - w, cell + w, cell - 1, cell + 1):
                if not done[nb]:
                    done[nb] = 1
                    nxt.append(nb)
        dry -= len(nxt)
        layer = nxt
        minute += 1
    return -1 if dry else minute


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    r = int(next(_it))
    c = int(next(_it))
    grid = [next(_it).decode() for _ in range(r)]
    _out.append(str(solve(r, c, grid)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
