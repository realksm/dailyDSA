import java.io.*;
import java.util.*;

public class Main {
    static int solve(int r, int c, int sr, int sc, String[] grid) {
        // Flood fill with BFS from the clicked cell: visit each same-coloured neighbour once and count
        // the cells taken off the queue. O(r * c).
        char col = grid[sr - 1].charAt(sc - 1);
        boolean[][] seen = new boolean[r][c];
        int[] q = new int[r * c];
        int head = 0, tail = 0;
        q[tail++] = (sr - 1) * c + (sc - 1);
        seen[sr - 1][sc - 1] = true;
        int[] dy = {-1, 1, 0, 0}, dx = {0, 0, -1, 1};
        while (head < tail) {
            int y = q[head] / c, x = q[head] % c;
            head++;
            for (int d = 0; d < 4; d++) {
                int ny = y + dy[d], nx = x + dx[d];
                if (ny < 0 || ny >= r || nx < 0 || nx >= c || seen[ny][nx] || grid[ny].charAt(nx) != col) continue;
                seen[ny][nx] = true;
                q[tail++] = ny * c + nx;
            }
        }
        return tail;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int r = in.nextInt();
        int c = in.nextInt();
        int sr = in.nextInt();
        int sc = in.nextInt();
        String[] grid = new String[r];
        for (int _i = 0; _i < grid.length; _i++) grid[_i] = in.next();
        out.println(solve(r, c, sr, sc, grid));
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
