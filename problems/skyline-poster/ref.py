import sys


def solve(n: int, height: list[int]) -> int:
    # The best poster is as tall as the lowest building it covers. Keep a stack of buildings with
    # heights rising to the top; when a lower building arrives it is the right boundary of every
    # taller one it pops, and the stack entry below each popped one is its left boundary.
    hs = height + [0]  # a 0 at the end pops everything
    st = [-1]  # -1 is the left wall, never popped
    best = 0
    for i, h in enumerate(hs):
        while len(st) > 1 and hs[st[-1]] >= h:
            tall = hs[st.pop()]
            area = tall * (i - st[-1] - 1)
            if area > best:
                best = area
        st.append(i)
    return best


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    height = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, height)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
