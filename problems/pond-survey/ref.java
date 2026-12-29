import java.io.*;
import java.util.*;

public class Main {
    static int[] solve(int r, int c, String[] grid) {
        // Every unvisited water square starts a new pond; a stack then visits the whole pond. Squares are
        // marked when they are pushed, so each one is handled once: O(r * c).
        boolean[] seen = new boolean[r * c];
        int[] stack = new int[r * c];
        int[] dy = {-1, 1, 0, 0}, dx = {0, 0, -1, 1};
        int ponds = 0, biggest = 0;
        for (int start = 0; start < r * c; start++) {
            if (seen[start] || grid[start / c].charAt(start % c) != '~') continue;
            ponds++;
            int size = 0, top = 0;
            stack[top++] = start;
            seen[start] = true;
            while (top > 0) {
                int cell = stack[--top], y = cell / c, x = cell % c;
                size++;
                for (int d = 0; d < 4; d++) {
                    int ny = y + dy[d], nx = x + dx[d];
                    if (ny < 0 || ny >= r || nx < 0 || nx >= c) continue;
                    if (seen[ny * c + nx] || grid[ny].charAt(nx) != '~') continue;
                    seen[ny * c + nx] = true;
                    stack[top++] = ny * c + nx;
                }
            }
            biggest = Math.max(biggest, size);
        }
        return new int[] {ponds, biggest};
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int r = in.nextInt();
        int c = in.nextInt();
        String[] grid = new String[r];
        for (int _i = 0; _i < grid.length; _i++) grid[_i] = in.next();
        int[] _res = solve(r, c, grid);
        for (int _i = 0; _i < _res.length; _i++) {
            if (_i > 0) out.print(' ');
            out.print(_res[_i]);
        }
        out.println();
        out.flush();
    }

    static final PrintWriter out = new PrintWriter(new BufferedWriter(new OutputStreamWriter(System.out), 1 << 16));

    /** Fast whitespace-separated token reader. */
    static final class FastReader {
        private final InputStream in;
        private final byte[] buf = new byte[1 << 16];
        private int len = 0, ptr = 0;

        FastReader(InputStream in) { this.in = in; }

        private int read() throws IOException {
            if (ptr == len) { len = in.read(buf, 0, buf.length); ptr = 0; if (len <= 0) return -1; }
            return buf[ptr++] & 0xff;
        }

        private int skip() throws IOException {
            int c = read();
            while (c != -1 && c <= ' ') c = read();
            return c;
        }

        String next() throws IOException {
            StringBuilder sb = new StringBuilder();
            for (int c = skip(); c > ' '; c = read()) sb.append((char) c);
            return sb.toString();
        }

        long nextLong() throws IOException {
            int c = skip();
            boolean neg = c == '-';
            if (neg) c = read();
            long r = 0;
            while (c >= '0' && c <= '9') { r = r * 10 + (c - '0'); c = read(); }
            return neg ? -r : r;
        }

        int nextInt() throws IOException { return (int) nextLong(); }
    }
}
