import sys


def solve(r: int, c: int, grid: list[str]) -> list[int]:
    # Every unvisited water square starts a new pond; a stack then visits the whole pond. The map gets a
    # border of land, so neighbours never fall off it. Each square is marked once: O(r * c).
    w = c + 2
    area = "." * w + "".join("." + row + "." for row in grid) + "." * w
    seen = bytearray(ch != "~" for ch in area)  # land counts as already seen
    ponds = biggest = 0
    for start in range(len(area)):
        if seen[start]:
            continue
        ponds += 1
        size = 0
        todo = [start]
        seen[start] = 1
        while todo:
            cell = todo.pop()
            size += 1
            for nb in (cell - w, cell + w, cell - 1, cell + 1):
                if not seen[nb]:
                    seen[nb] = 1
                    todo.append(nb)
        biggest = max(biggest, size)
    return [ponds, biggest]


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    r = int(next(_it))
    c = int(next(_it))
    grid = [next(_it).decode() for _ in range(r)]
    _out.append(" ".join(map(str, solve(r, c, grid))))
    sys.stdout.write("\n".join(_out) + "\n")


main()
