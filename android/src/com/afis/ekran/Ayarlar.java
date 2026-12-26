package com.afis.ekran;

import android.content.Context;
import android.content.SharedPreferences;

import java.security.SecureRandom;

/** Kalıcı ayarlar: sunucu adresi, cihaz kimliği, son oynatma biçimi. Değiştirilene kadar saklanır. */
final class Ayarlar {
    static final String MOD_SUNUCU = "sunucu";
    static final String MOD_YEREL = "yerel";

    private Ayarlar() {}

    private static SharedPreferences p(Context c) {
        return c.getSharedPreferences("afis", Context.MODE_PRIVATE);
    }

    static String sunucu(Context c) { return p(c).getString("sunucu", ""); }
    static int port(Context c) { return p(c).getInt("port", 8080); }

    static boolean adresVar(Context c) { return sunucu(c).length() > 0; }

    /** http://192.168.1.10:8080 biçiminde, sonunda eğik çizgi olmadan. */
    static String adres(Context c) { return "http://" + sunucu(c) + ":" + port(c); }

    static void adresKaydet(Context c, String sunucu, int port) {
        p(c).edit().putString("sunucu", sunucu).putInt("port", port).apply();
    }

    static String mod(Context c) { return p(c).getString("mod", ""); }
    static void modKaydet(Context c, String mod) { p(c).edit().putString("mod", mod).apply(); }

    static String klasor(Context c) { return p(c).getString("klasor", ""); }
    static void klasorKaydet(Context c, String yol) { p(c).edit().putString("klasor", yol).apply(); }

    static boolean otomatik(Context c) { return p(c).getBoolean("otomatik", false); }
    static void otomatikKaydet(Context c, boolean acik) { p(c).edit().putBoolean("otomatik", acik).apply(); }

    static int fotoSuresi(Context c) { return p(c).getInt("fotoSuresi", 10); }

    /**
     * Sunucunun bu TV'yi tanıdığı kimlik. Uygulamada saklanır; sunucunun IP'si değişse de
     * TV yeniden eşleştirme istemez.
     */
    static String cihaz(Context c) {
        String id = p(c).getString("cihaz", "");
        if (id.length() == 0) {
            String harf = "abcdefghijklmnopqrstuvwxyz0123456789";
            SecureRandom r = new SecureRandom();
            StringBuilder b = new StringBuilder("atv");
            for (int i = 0; i < 16; i++) b.append(harf.charAt(r.nextInt(harf.length())));
            id = b.toString();
            p(c).edit().putString("cihaz", id).apply();
        }
        return id;
    }

    /**
     * "192.168.1.10", "192.168.1.10:8080" ya da "http://192.168.1.10:8080/tv" girişini ayırır.
     * Geçersizse null döner; [0] sunucu, [1] port (yazılmadıysa null).
     */
    static String[] ayir(String giris) {
        String s = giris == null ? "" : giris.trim();
        s = s.replaceFirst("(?i)^https?://", "");
        int egik = s.indexOf('/');
        if (egik >= 0) s = s.substring(0, egik);
        String port = null;
        int iki = s.lastIndexOf(':');
        if (iki > 0) { port = s.substring(iki + 1); s = s.substring(0, iki); }
        if (!s.matches("[A-Za-z0-9.\\-]+") || s.length() > 253) return null;
        if (port != null && !port.matches("\\d{1,5}")) return null;
        return new String[] { s, port };
    }
}
