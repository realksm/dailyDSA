import sys


def solve(n: int, m: int, pairs: list[list[int]]) -> int:
    # Each student gets a list of friends. Every unvisited student starts a new circle, and a stack
    # visits all of it. Each student and each friendship is handled once: O(n + m).
    friends = [[] for _ in range(n + 1)]
    for a, b in pairs:
        friends[a].append(b)
        friends[b].append(a)
    seen = bytearray(n + 1)
    biggest = 0
    for start in range(1, n + 1):
        if seen[start]:
            continue
        size = 0
        todo = [start]
        seen[start] = 1
        while todo:
            size += 1
            for u in friends[todo.pop()]:
                if not seen[u]:
                    seen[u] = 1
                    todo.append(u)
        biggest = max(biggest, size)
    return biggest


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    m = int(next(_it))
    pairs = [[int(next(_it)) for _ in range(2)] for _ in range(m)]
    _out.append(str(solve(n, m, pairs)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
