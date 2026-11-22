import java.io.*;
import java.util.*;

public class Main {
    static int solve(int r, int c, String[] grid) {
        // Row by row, h[x] = how many 1s stand in column x ending at this row. The best plot whose bottom
        // is this row is the largest rectangle under that histogram: one stack pass per row, O(r * c).
        int[] h = new int[c + 1], st = new int[c + 1];  // h[c] stays 0 and empties the stack
        int best = 0;
        for (int y = 0; y < r; y++) {
            String row = grid[y];
            for (int x = 0; x < c; x++) h[x] = row.charAt(x) == '1' ? h[x] + 1 : 0;
            int top = 0;
            for (int x = 0; x <= c; x++) {
                while (top > 0 && h[st[top - 1]] >= h[x]) {
                    int tall = h[st[--top]];
                    int left = top == 0 ? -1 : st[top - 1];
                    best = Math.max(best, tall * (x - left - 1));
                }
                st[top++] = x;
            }
        }
        return best;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int r = in.nextInt();
        int c = in.nextInt();
        String[] grid = new String[r];
        for (int _i = 0; _i < grid.length; _i++) grid[_i] = in.next();
        out.println(solve(r, c, grid));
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
