import java.io.*;
import java.util.*;

public class Main {
    static int[] solve(int n, int[] height) {
        // Walk the ring twice (index i, beacon i % n). The stack holds beacons still waiting for a taller
        // one, heights falling to the top; a taller beacon answers them all. Push only on the first lap.
        int[] steps = new int[n], st = new int[n];
        Arrays.fill(steps, -1);
        int top = 0;
        for (int i = 0; i < 2 * n; i++) {
            int h = height[i % n];
            while (top > 0 && height[st[top - 1]] < h) {
                top--;
                steps[st[top]] = i - st[top];
            }
            if (i < n) st[top++] = i;
        }
        return steps;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int[] height = new int[n];
        for (int _i = 0; _i < height.length; _i++) height[_i] = in.nextInt();
        int[] _res = solve(n, height);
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
