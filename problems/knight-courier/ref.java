import java.io.*;
import java.util.*;

public class Main {
    static int[] solve(int n, int sr, int sc, int q, int[][] target) {
        // Every letter starts from the same home, so one BFS from home gives the fewest rides to every
        // field at once (-1 where it never arrives); each letter is then a lookup. O(n^2 + q).
        int[] dr = {1, 1, -1, -1, 2, 2, -2, -2}, dc = {2, -2, 2, -2, 1, -1, 1, -1};
        int[] dist = new int[n * n], bfs = new int[n * n];
        Arrays.fill(dist, -1);
        int head = 0, tail = 0;
        bfs[tail++] = (sr - 1) * n + (sc - 1);
        dist[bfs[0]] = 0;
        while (head < tail) {
            int p = bfs[head++], r = p / n, c = p % n;
            for (int d = 0; d < 8; d++) {
                int nr = r + dr[d], nc = c + dc[d];
                if (nr < 0 || nr >= n || nc < 0 || nc >= n || dist[nr * n + nc] >= 0) continue;
                dist[nr * n + nc] = dist[p] + 1;
                bfs[tail++] = nr * n + nc;
            }
        }
        int[] rides = new int[q];
        for (int k = 0; k < q; k++) rides[k] = dist[(target[k][0] - 1) * n + (target[k][1] - 1)];
        return rides;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int sr = in.nextInt();
        int sc = in.nextInt();
        int q = in.nextInt();
        int[][] target = new int[q][2];
        for (int[] _row : target)
            for (int _j = 0; _j < _row.length; _j++) _row[_j] = in.nextInt();
        int[] _res = solve(n, sr, sc, q, target);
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
