import java.io.*;
import java.util.*;

public class Main {
    static int solve(int n, int[] start, int[] stay) {
        // Groups in order of start, and a min-heap with the return time of every boat. If the first boat back
        // is there in time, use it again; otherwise a new boat is needed: O(n log n).
        long[] groups = new long[n]; // start and stay packed into one number, so they sort by start
        for (int i = 0; i < n; i++) groups[i] = ((long) start[i] << 32) | stay[i];
        Arrays.sort(groups);
        PriorityQueue<Long> back = new PriorityQueue<>();
        for (long g : groups) {
            long s = g >> 32, t = g & 0xffffffffL;
            if (!back.isEmpty() && back.peek() <= s) back.poll();
            back.add(s + t);
        }
        return back.size();
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int[] start = new int[n];
        for (int _i = 0; _i < start.length; _i++) start[_i] = in.nextInt();
        int[] stay = new int[n];
        for (int _i = 0; _i < stay.length; _i++) stay[_i] = in.nextInt();
        out.println(solve(n, start, stay));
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
