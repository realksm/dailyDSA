import java.io.*;
import java.util.*;

public class Main {
    static int solve(int n, int m, int[][] pairs) {
        // Each student gets a list of friends. Every unvisited student starts a new circle, and a stack
        // visits all of it. Each student and each friendship is handled once: O(n + m).
        List<List<Integer>> friends = new ArrayList<>();
        for (int v = 0; v <= n; v++) friends.add(new ArrayList<>());
        for (int[] p : pairs) {
            friends.get(p[0]).add(p[1]);
            friends.get(p[1]).add(p[0]);
        }
        boolean[] seen = new boolean[n + 1];
        int[] stack = new int[n];
        int biggest = 0;
        for (int start = 1; start <= n; start++) {
            if (seen[start]) continue;
            int size = 0, top = 0;
            stack[top++] = start;
            seen[start] = true;
            while (top > 0) {
                int v = stack[--top];
                size++;
                for (int u : friends.get(v))
                    if (!seen[u]) { seen[u] = true; stack[top++] = u; }
            }
            biggest = Math.max(biggest, size);
        }
        return biggest;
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
