import java.io.*;
import java.util.*;

public class Main {
    static int[] solve(int n, int k, int[][] point) {
        // Keep the k best parcels seen so far in a max-heap keyed by (distance, number): a new parcel that
        // beats the worst one on top replaces it. At the end, sort the k survivors. O(n log k).
        long[] dist = new long[n];
        for (int i = 0; i < n; i++) {
            long x = point[i][0], y = point[i][1];
            dist[i] = x * x + y * y;
        }
        Comparator<Integer> worstFirst = (a, b) -> dist[a] != dist[b] ? Long.compare(dist[b], dist[a]) : Integer.compare(b, a);
        PriorityQueue<Integer> heap = new PriorityQueue<>(k + 1, worstFirst);
        for (int i = 0; i < n; i++) {
            if (heap.size() < k) heap.add(i);
            else if (worstFirst.compare(i, heap.peek()) > 0) { heap.poll(); heap.add(i); }
        }
        int[] taken = new int[k];
        for (int j = k - 1; j >= 0; j--) taken[j] = heap.poll() + 1;
        return taken;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int k = in.nextInt();
        int[][] point = new int[n][2];
        for (int[] _row : point)
            for (int _j = 0; _j < _row.length; _j++) _row[_j] = in.nextInt();
        int[] _res = solve(n, k, point);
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
