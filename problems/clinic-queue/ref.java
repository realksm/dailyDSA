import java.io.*;
import java.util.*;

public class Main {
    static long[] solve(int n, int k, int[] arrive, int[] urgency, int[] need) {
        // One heap with the time each doctor is free, one with the waiting patients, most urgent first. Each
        // round moves the clock, lets in everyone who has arrived, and starts one patient: O(n log n).
        PriorityQueue<Long> doctors = new PriorityQueue<>();
        for (int j = 0; j < Math.min(n, k); j++) doctors.add(0L); // more doctors than patients never matter
        PriorityQueue<Integer> waiting = new PriorityQueue<>((x, y) ->
            urgency[x] != urgency[y] ? Integer.compare(urgency[y], urgency[x]) : Integer.compare(x, y));
        long[] begin = new long[n];
        long now = 0;
        int next = 0;
        for (int round = 0; round < n; round++) {
            now = Math.max(now, doctors.poll());
            if (waiting.isEmpty()) now = Math.max(now, arrive[next]);
            for (; next < n && arrive[next] <= now; next++) waiting.add(next);
            int patient = waiting.poll();
            begin[patient] = now;
            doctors.add(now + need[patient]);
        }
        return begin;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int k = in.nextInt();
        int[] arrive = new int[n];
        for (int _i = 0; _i < arrive.length; _i++) arrive[_i] = in.nextInt();
        int[] urgency = new int[n];
        for (int _i = 0; _i < urgency.length; _i++) urgency[_i] = in.nextInt();
        int[] need = new int[n];
        for (int _i = 0; _i < need.length; _i++) need[_i] = in.nextInt();
        long[] _res = solve(n, k, arrive, urgency, need);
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
