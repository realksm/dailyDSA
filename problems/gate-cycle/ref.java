import java.io.*;
import java.util.*;

public class Main {
    static int solve(int r, int c, int p, String[] grid) {
        // Whether a move is allowed depends on the square and on the minute, but only on t mod p. So search
        // breadth-first over the states (square, t mod p). Waiting is a move to the same square, allowed
        // everywhere but on a gate. Each state is visited once: O(r * c * p).
        int[] minute = new int[r * c * p], queue = new int[r * c * p]; // state = square * p + phase
        Arrays.fill(minute, -1);
        int head = 0, tail = 0;
        for (int y = 0; y < r; y++)
            for (int x = 0; x < c; x++)
                if (grid[y].charAt(x) == 'S') { minute[(y * c + x) * p] = 0; queue[tail++] = (y * c + x) * p; }
        int[] dy = {-1, 1, 0, 0, 0}, dx = {0, 0, -1, 1, 0};
        while (head < tail) {
            int state = queue[head++], y = state / p / c, x = state / p % c;
            if (grid[y].charAt(x) == 'E') return minute[state];
            int then = (state % p + 1) % p;
            for (int d = 0; d < 5; d++) {
                int ny = y + dy[d], nx = x + dx[d];
                if (ny < 0 || ny >= r || nx < 0 || nx >= c || grid[ny].charAt(nx) == '#') continue;
                char ch = grid[ny].charAt(nx);
                if (Character.isDigit(ch) && (d == 4 || ch - '0' != then)) continue;
                int next = (ny * c + nx) * p + then;
                if (minute[next] != -1) continue;
                minute[next] = minute[state] + 1;
                queue[tail++] = next;
            }
        }
        return -1;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int r = in.nextInt();
        int c = in.nextInt();
        int p = in.nextInt();
        String[] grid = new String[r];
        for (int _i = 0; _i < grid.length; _i++) grid[_i] = in.next();
        out.println(solve(r, c, p, grid));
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
