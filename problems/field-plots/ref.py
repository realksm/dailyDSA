import sys


def solve(r: int, c: int, grid: list[str]) -> int:
    # Row by row, h[x] = how many 1s stand in column x ending at this row. The best plot whose bottom
    # is this row is the largest rectangle under that histogram: one stack pass per row, O(r * c).
    h = [0] * (c + 1)  # h[c] stays 0 and empties the stack
    best = 0
    for row in grid:
        h[:c] = [v + 1 if ch == "1" else 0 for v, ch in zip(h, row)]
        st = [-1]  # left wall, never popped
        for x in range(c + 1):
            hx = h[x]
            while len(st) > 1 and h[st[-1]] >= hx:
                tall = h[st.pop()]
                area = tall * (x - st[-1] - 1)
                if area > best:
                    best = area
            st.append(x)
    return best


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    r = int(next(_it))
    c = int(next(_it))
    grid = [next(_it).decode() for _ in range(r)]
    _out.append(str(solve(r, c, grid)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
