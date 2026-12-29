import java.io.*;
import java.util.*;

public class Main {
    static int solve(int r, int c, int k, String[] grid) {
        // Breadth-first search over (square, walls broken). Visits come in order of steps, so a visit only
        // helps if it has broken fewer walls than every earlier visit to the square: O(r * c * k).
        int[] least = new int[r * c]; // fewest walls broken on any visit so far
        Arrays.fill(least, k + 1);
        ArrayDeque<int[]> queue = new ArrayDeque<>(); // square, walls broken, steps
        least[0] = 0;
        queue.add(new int[] {0, 0, 0});
        int[] dy = {-1, 1, 0, 0}, dx = {0, 0, -1, 1};
        while (!queue.isEmpty()) {
            int[] state = queue.poll();
            int cell = state[0], broken = state[1], steps = state[2];
            if (cell == r * c - 1) return steps;
            for (int d = 0; d < 4; d++) {
                int ny = cell / c + dy[d], nx = cell % c + dx[d];
                if (ny < 0 || ny >= r || nx < 0 || nx >= c) continue;
                int next = ny * c + nx, walls = broken + (grid[ny].charAt(nx) == '#' ? 1 : 0);
                if (walls >= least[next]) continue; // also stops at walls = k + 1
                least[next] = walls;
                queue.add(new int[] {next, walls, steps + 1});
            }
        }
        return -1;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int r = in.nextInt();
        int c = in.nextInt();
        int k = in.nextInt();
        String[] grid = new String[r];
        for (int _i = 0; _i < grid.length; _i++) grid[_i] = in.next();
        out.println(solve(r, c, k, grid));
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
