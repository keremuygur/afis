package com.afis.ekran;

import android.content.Context;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;

import org.json.JSONArray;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * TV'nin hafızasındaki kopya. Sunucu kapalıyken ya da ağ yokken oynatıcı buradan açılır.
 *  - Sayfa, betik, stil, yazı tipi: önce sunucudan (güncel kalsın), olmazsa kopyadan.
 *  - /medya/ dosyaları: adları değişmez; kopya varsa doğrudan kopyadan, video için parça parça (Range).
 *    Kopyası yoksa WebView sunucudan alır, uygulama arka planda indirir.
 *  - /api/ isteklerine dokunulmaz: canlı bağlantı ve son akışın saklanması oynatıcı sayfasında.
 */
final class Onbellek {
    private static final long BOS_YER = 300L * 1024 * 1024; // diskte en az bu kadar yer kalsın

    private final File statik, medya;
    private final String host;
    private final int port;
    private final ExecutorService indirici = Executors.newSingleThreadExecutor();
    private final Set<String> sirada = new HashSet<String>();

    Onbellek(Context c, String host, int port) {
        File kok = new File(c.getFilesDir(), "onbellek");
        statik = new File(kok, "statik");
        medya = new File(kok, "medya");
        statik.mkdirs();
        medya.mkdirs();
        this.host = host;
        this.port = port;
    }

    private boolean bizim(Uri u) {
        if (u == null || u.getHost() == null || !"http".equals(u.getScheme())) return false;
        int p = u.getPort() < 0 ? 80 : u.getPort();
        return u.getHost().equalsIgnoreCase(host) && p == port;
    }

    WebResourceResponse karsila(WebResourceRequest r) {
        if (!"GET".equalsIgnoreCase(r.getMethod())) return null;
        Uri u = r.getUrl();
        if (!bizim(u)) return null;
        String yol = u.getPath() == null ? "/" : u.getPath();
        if (yol.startsWith("/api/")) return null;
        if (yol.startsWith("/medya/")) return medyaKarsila(yol.substring(7), r.getRequestHeaders());
        return statikKarsila(u, yol);
    }

    // ------------------------------------------------------------ Sayfa ve betikler
    private WebResourceResponse statikKarsila(Uri u, String yol) {
        File f = new File(statik, anahtar(yol));
        File tur = new File(statik, anahtar(yol) + ".tur");
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(u.toString()).openConnection();
            c.setConnectTimeout(3000);
            c.setReadTimeout(10000);
            c.setUseCaches(false);
            int kod = c.getResponseCode();
            if (kod == 200) {
                byte[] veri = oku(c.getInputStream(), 20 * 1024 * 1024);
                String mime = c.getContentType();
                yaz(f, veri);
                yaz(tur, (mime == null ? "" : mime).getBytes("UTF-8"));
                return yanit(mime, new java.io.ByteArrayInputStream(veri), veri.length);
            }
            if (kod == 404) return null;
        } catch (IOException e) {
            // Sunucuya ulaşılamadı: kopyaya düş
        } finally {
            if (c != null) c.disconnect();
        }
        if (!f.isFile()) return null;
        try {
            String mime = tur.isFile() ? new String(oku(new FileInputStream(tur), 1024), "UTF-8") : tahmin(yol);
            return yanit(mime, new FileInputStream(f), f.length());
        } catch (IOException e) {
            return null;
        }
    }

    private static WebResourceResponse yanit(String mime, InputStream in, long boy) {
        String tip = mime == null || mime.length() == 0 ? "application/octet-stream" : mime;
        String kod = null;
        int nk = tip.indexOf(';');
        if (nk >= 0) {
            String ek = tip.substring(nk + 1).trim();
            tip = tip.substring(0, nk).trim();
            if (ek.toLowerCase(Locale.ROOT).startsWith("charset=")) kod = ek.substring(8);
        }
        WebResourceResponse w = new WebResourceResponse(tip, kod, in);
        Map<String, String> b = new HashMap<String, String>();
        b.put("Cache-Control", "no-cache");
        b.put("Content-Length", String.valueOf(boy));
        w.setResponseHeaders(b);
        return w;
    }

    // ------------------------------------------------------------ Medya
    private WebResourceResponse medyaKarsila(String adKodlu, Map<String, String> basliklar) {
        String ad = Uri.decode(adKodlu);
        if (!gecerliAd(ad)) return null;
        File f = new File(medya, ad);
        if (!f.isFile()) { indir(ad); return null; }
        long boy = f.length();
        String aralik = null;
        if (basliklar != null) for (Map.Entry<String, String> e : basliklar.entrySet()) {
            if ("range".equalsIgnoreCase(e.getKey())) aralik = e.getValue();
        }
        String mime = tahmin(ad);
        try {
            long bas = 0, son = boy - 1;
            boolean parca = false;
            if (aralik != null && aralik.startsWith("bytes=")) {
                String[] ab = aralik.substring(6).split(",")[0].trim().split("-", -1);
                if (ab.length == 2) {
                    if (ab[0].length() == 0 && ab[1].length() > 0) { bas = Math.max(0, boy - Long.parseLong(ab[1])); }
                    else {
                        bas = Long.parseLong(ab[0]);
                        if (ab[1].length() > 0) son = Math.min(boy - 1, Long.parseLong(ab[1]));
                    }
                    parca = true; // Range istendiyse yanıt her zaman 206
                }
            }
            if (bas >= boy || bas > son) { bas = 0; son = boy - 1; parca = false; }
            long uz = son - bas + 1;
            FileInputStream in = new FileInputStream(f);
            atla(in, bas);
            Map<String, String> b = new HashMap<String, String>();
            b.put("Accept-Ranges", "bytes");
            b.put("Content-Length", String.valueOf(uz));
            b.put("Cache-Control", "no-cache");
            WebResourceResponse w;
            if (parca) {
                b.put("Content-Range", "bytes " + bas + "-" + son + "/" + boy);
                w = new WebResourceResponse(mime, null, 206, "Partial Content", b, new Sinirli(in, uz));
            } else {
                w = new WebResourceResponse(mime, null, 200, "OK", b, in);
            }
            return w;
        } catch (Exception e) {
            return null;
        }
    }

    private static void atla(InputStream in, long n) throws IOException {
        while (n > 0) {
            long s = in.skip(n);
            if (s <= 0) throw new IOException("atlanamadı");
            n -= s;
        }
    }

    private static boolean gecerliAd(String ad) {
        return ad != null && ad.length() > 0 && ad.length() < 200 && ad.indexOf('/') < 0 && ad.indexOf('\\') < 0 && !ad.startsWith(".");
    }

    /** Oynatıcı sayfası bu ekranın oynattığı dosyaları bildirir: eksikleri indir, artık kullanılmayanları sil. */
    void liste(String json) {
        final Set<String> ad = new HashSet<String>();
        try {
            JSONArray a = new JSONArray(json);
            for (int i = 0; i < a.length(); i++) { String s = a.optString(i); if (gecerliAd(s)) ad.add(s); }
        } catch (Exception e) {
            return;
        }
        for (String s : ad) indir(s);
        indirici.execute(new Runnable() {
            @Override public void run() {
                if (ad.isEmpty()) return;
                File[] l = medya.listFiles();
                if (l == null) return;
                for (File f : l) {
                    String n = f.getName();
                    if (n.endsWith(".part")) continue;
                    if (!ad.contains(n)) f.delete();
                }
            }
        });
    }

    private void indir(final String ad) {
        synchronized (sirada) {
            if (sirada.contains(ad) || new File(medya, ad).isFile()) return;
            sirada.add(ad);
        }
        indirici.execute(new Runnable() {
            @Override public void run() {
                try { indirBekle(ad); } finally { synchronized (sirada) { sirada.remove(ad); } }
            }
        });
    }

    private void indirBekle(String ad) {
        File hedef = new File(medya, ad), part = new File(medya, ad + ".part");
        if (hedef.isFile()) return;
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL("http", host, port, "/medya/" + Uri.encode(ad)).openConnection();
            c.setConnectTimeout(5000);
            c.setReadTimeout(30000);
            if (c.getResponseCode() != 200) return;
            long boy = c.getContentLength();
            if (medya.getUsableSpace() - Math.max(0, boy) < BOS_YER) return;
            InputStream in = c.getInputStream();
            OutputStream o = new FileOutputStream(part);
            try {
                byte[] buf = new byte[64 * 1024];
                int n;
                long top = 0;
                while ((n = in.read(buf)) > 0) {
                    o.write(buf, 0, n);
                    top += n;
                    if ((top & 0x3FFFFFF) < n && medya.getUsableSpace() < BOS_YER) throw new IOException("yer yok");
                }
            } finally {
                o.close();
            }
            if (boy >= 0 && part.length() != boy) { part.delete(); return; }
            if (!part.renameTo(hedef)) part.delete();
        } catch (IOException e) {
            part.delete();
        } finally {
            if (c != null) c.disconnect();
        }
    }

    void kapat() { indirici.shutdownNow(); }

    // ------------------------------------------------------------ Yardımcılar
    private static String anahtar(String yol) {
        String s = yol.equals("/") || yol.length() == 0 ? "_kok" : yol;
        if (s.endsWith("/")) s = s + "_dizin";
        return Uri.encode(s);
    }

    private static String tahmin(String ad) {
        String a = ad.toLowerCase(Locale.ROOT);
        if (a.equals("/tv") || a.endsWith(".html") || a.endsWith("/")) return "text/html; charset=utf-8";
        if (a.endsWith(".js")) return "text/javascript; charset=utf-8";
        if (a.endsWith(".css")) return "text/css; charset=utf-8";
        if (a.endsWith(".svg")) return "image/svg+xml";
        if (a.endsWith(".png")) return "image/png";
        if (a.endsWith(".jpg") || a.endsWith(".jpeg")) return "image/jpeg";
        if (a.endsWith(".gif")) return "image/gif";
        if (a.endsWith(".webp")) return "image/webp";
        if (a.endsWith(".avif")) return "image/avif";
        if (a.endsWith(".mp4") || a.endsWith(".m4v")) return "video/mp4";
        if (a.endsWith(".webm")) return "video/webm";
        if (a.endsWith(".mov")) return "video/quicktime";
        if (a.endsWith(".ttf")) return "font/ttf";
        if (a.endsWith(".woff2")) return "font/woff2";
        if (a.endsWith(".woff")) return "font/woff";
        return "application/octet-stream";
    }

    private static byte[] oku(InputStream in, int sinir) throws IOException {
        try {
            java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) {
                o.write(buf, 0, n);
                if (o.size() > sinir) throw new IOException("çok büyük");
            }
            return o.toByteArray();
        } finally {
            in.close();
        }
    }

    private static void yaz(File f, byte[] veri) throws IOException {
        File gecici = new File(f.getPath() + ".yeni");
        FileOutputStream o = new FileOutputStream(gecici);
        try { o.write(veri); } finally { o.close(); }
        if (!gecici.renameTo(f)) { f.delete(); if (!gecici.renameTo(f)) gecici.delete(); }
    }

    /** Dosyanın yalnızca istenen bölümünü okutan akış. */
    private static final class Sinirli extends InputStream {
        private final InputStream in;
        private long kalan;
        Sinirli(InputStream in, long uz) { this.in = in; this.kalan = uz; }
        @Override public int read() throws IOException {
            if (kalan <= 0) return -1;
            int b = in.read();
            if (b >= 0) kalan--;
            return b;
        }
        @Override public int read(byte[] b, int o, int n) throws IOException {
            if (kalan <= 0) return -1;
            int r = in.read(b, o, (int) Math.min(n, kalan));
            if (r > 0) kalan -= r;
            return r;
        }
        @Override public int available() throws IOException { return (int) Math.min(in.available(), kalan); }
        @Override public void close() throws IOException { in.close(); }
    }
}
