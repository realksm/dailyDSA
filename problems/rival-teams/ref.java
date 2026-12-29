import java.io.*;
import java.util.*;

public class Main {
    static int solve(int n, int m, int[][] pairs) {
        // Inside a connected group, one member's team decides everyone else's: rivals alternate. A search
        // gives each member a side (0 or 1); two rivals on the same side make the split impossible. The
        // groups are independent, so Red takes the bigger side of each: O(n + m).
        List<List<Integer>> rivals = new ArrayList<>();
        for (int v = 0; v <= n; v++) rivals.add(new ArrayList<>());
        for (int[] p : pairs) {
            rivals.get(p[0]).add(p[1]);
            rivals.get(p[1]).add(p[0]);
        }
        int[] side = new int[n + 1], queue = new int[n];
        Arrays.fill(side, -1);
        int red = 0;
        for (int start = 1; start <= n; start++) {
            if (side[start] != -1) continue;
            int[] count = new int[2];
            int head = 0, tail = 0;
            queue[tail++] = start;
            side[start] = 0;
            while (head < tail) {
                int v = queue[head++];
                count[side[v]]++;
                for (int u : rivals.get(v)) {
                    if (side[u] == side[v]) return -1;
                    if (side[u] == -1) { side[u] = 1 - side[v]; queue[tail++] = u; }
                }
            }
            red += Math.max(count[0], count[1]);
        }
        return red;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int m = in.nextInt();
        int[][] pairs = new int[m][2];
        for (int[] _row : pairs)
            for (int _j = 0; _j < _row.length; _j++) _row[_j] = in.nextInt();
        out.println(solve(n, m, pairs));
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
