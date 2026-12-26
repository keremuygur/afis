package com.afis.ekran;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Giriş: sunucunun IP'si ve portu bir kez yazılır, değiştirilene kadar saklanır.
 * Kayıtlı bir adres varsa uygulama açılınca doğrudan oynatıcıya geçer; buraya oynatıcıdan
 * Geri'ye iki kez basarak ya da Menü tuşuyla dönülür.
 */
public class GirisActivity extends Activity {
    static final String AYAR = "ayar";

    private EditText ip, port;
    private TextView durum;
    private Button baglan, yineDe;
    private TextView otoNot;
    private boolean izinEkraniYok = false;
    private final Handler h = new Handler(Looper.getMainLooper());
    private int deneme = 0;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (!getIntent().getBooleanExtra(AYAR, false) && kaldigiYerdenBasla()) { finish(); return; }
        kur();
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
    }

    private boolean kaldigiYerdenBasla() {
        String mod = Ayarlar.mod(this);
        if (Ayarlar.MOD_YEREL.equals(mod) && Ayarlar.klasor(this).length() > 0) {
            startActivity(new Intent(this, YerelOynaticiActivity.class)
                .putExtra(YerelOynaticiActivity.KLASOR, Ayarlar.klasor(this)));
            return true;
        }
        if (Ayarlar.adresVar(this) && !Ayarlar.MOD_YEREL.equals(mod)) {
            startActivity(new Intent(this, OynaticiActivity.class));
            return true;
        }
        return false;
    }

    private void kur() {
        Ui.tamEkran(this);
        int b16 = Ui.dp(this, 16);

        FrameLayout kok = new FrameLayout(this);
        kok.setBackgroundColor(Ui.ZEMIN);

        ScrollView kay = new ScrollView(this);
        kay.setFillViewport(true);
        LinearLayout kart = Ui.dikey(this);
        kart.setPadding(Ui.dp(this, 40), Ui.dp(this, 36), Ui.dp(this, 40), Ui.dp(this, 36));
        kart.setBackgroundColor(Ui.PANEL);

        TextView baslik = Ui.yazi(this, "Afiş Ekran", 34, Ui.YAZI, true);
        TextView alt = Ui.yazi(this, "Bu TV'yi işletmedeki Afiş sunucusuna bağlayın. Adres, Afiş'in bilgisayarda açılan penceresinde ve yönetimde Kurulum sayfasında yazar.", 17, Ui.YAZI2, false);
        alt.setLineSpacing(0, 1.25f);
        kart.addView(baslik);
        LinearLayout.LayoutParams altLp = Ui.lp(-1, -2);
        altLp.topMargin = Ui.dp(this, 8);
        altLp.bottomMargin = Ui.dp(this, 28);
        kart.addView(alt, altLp);

        LinearLayout satir = Ui.yatay(this);
        LinearLayout ipKutu = Ui.dikey(this);
        ipKutu.addView(Ui.yazi(this, "Sunucu adresi (IP)", 15, Ui.YAZI2, false));
        ip = Ui.alan(this, "192.168.1.20", false);
        ip.setImeOptions(EditorInfo.IME_ACTION_NEXT);
        LinearLayout.LayoutParams alanLp = Ui.lp(-1, -2);
        alanLp.topMargin = Ui.dp(this, 6);
        ipKutu.addView(ip, alanLp);
        LinearLayout portKutu = Ui.dikey(this);
        portKutu.addView(Ui.yazi(this, "Port", 15, Ui.YAZI2, false));
        port = Ui.alan(this, "8080", true);
        port.setImeOptions(EditorInfo.IME_ACTION_GO);
        LinearLayout.LayoutParams alanLp2 = Ui.lp(-1, -2);
        alanLp2.topMargin = Ui.dp(this, 6);
        portKutu.addView(port, alanLp2);
        satir.addView(ipKutu, new LinearLayout.LayoutParams(0, -2, 3f));
        LinearLayout.LayoutParams portLp = new LinearLayout.LayoutParams(0, -2, 1.2f);
        portLp.leftMargin = b16;
        satir.addView(portKutu, portLp);
        kart.addView(satir, Ui.lp(-1, -2));

        if (Ayarlar.adresVar(this)) {
            ip.setText(Ayarlar.sunucu(this));
            port.setText(String.valueOf(Ayarlar.port(this)));
        } else {
            port.setText("8080");
        }

        durum = Ui.yazi(this, "", 17, Ui.YAZI2, false);
        durum.setMinHeight(Ui.dp(this, 30));
        LinearLayout.LayoutParams durumLp = Ui.lp(-1, -2);
        durumLp.topMargin = b16;
        kart.addView(durum, durumLp);

        LinearLayout dugmeler = Ui.yatay(this);
        baglan = Ui.dugme(this, "Bağlan ve oynat", true);
        yineDe = Ui.dugme(this, "Yine de kaydet ve başlat", false);
        yineDe.setVisibility(View.GONE);
        Button yerel = Ui.dugme(this, "TV'deki veya USB'deki dosyaları oynat", false);
        dugmeler.addView(baglan, Ui.lp(-2, -2));
        LinearLayout.LayoutParams y1 = Ui.lp(-2, -2);
        y1.leftMargin = Ui.dp(this, 12);
        dugmeler.addView(yineDe, y1);
        LinearLayout.LayoutParams d1 = Ui.lp(-2, -2);
        d1.topMargin = Ui.dp(this, 12);
        kart.addView(dugmeler, d1);
        LinearLayout.LayoutParams d2 = Ui.lp(-2, -2);
        d2.topMargin = Ui.dp(this, 12);
        kart.addView(yerel, d2);

        final CheckBox oto = new CheckBox(this);
        oto.setText("TV açılınca kendiliğinden başlat");
        oto.setTextColor(Ui.YAZI);
        oto.setTextSize(17);
        oto.setChecked(Ayarlar.otomatik(this));
        oto.setBackground(Ui.satirZemini(this));
        oto.setPadding(Ui.dp(this, 10), Ui.dp(this, 10), Ui.dp(this, 16), Ui.dp(this, 10));
        oto.setOnFocusChangeListener(new View.OnFocusChangeListener() {
            @Override public void onFocusChange(View v, boolean f) { oto.setTextColor(f ? Ui.KOYU : Ui.YAZI); }
        });
        LinearLayout.LayoutParams o1 = Ui.lp(-2, -2);
        o1.topMargin = Ui.dp(this, 24);
        kart.addView(oto, o1);
        otoNot = Ui.yazi(this, "", 15, Ui.YAZI2, false);
        otoNot.setLineSpacing(0, 1.2f);
        LinearLayout.LayoutParams o2 = Ui.lp(-1, -2);
        o2.topMargin = Ui.dp(this, 8);
        kart.addView(otoNot, o2);
        otoNotYaz();

        TextView kimlik = Ui.yazi(this, "Bu TV'nin kimliği: " + Ayarlar.cihaz(this) + "   ·   Sürüm " + surum(), 14, Ui.YAZI3, false);
        LinearLayout.LayoutParams k1 = Ui.lp(-2, -2);
        k1.topMargin = Ui.dp(this, 20);
        kart.addView(kimlik, k1);

        kay.addView(kart, new ViewGroup.LayoutParams(-1, -2));
        FrameLayout.LayoutParams kartLp = new FrameLayout.LayoutParams(Math.min(Ui.dp(this, 760), getResources().getDisplayMetrics().widthPixels - Ui.dp(this, 32)), -2, Gravity.CENTER);
        kok.addView(kay, kartLp);
        setContentView(kok);

        baglan.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { dene(false); } });
        yineDe.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { dene(true); } });
        yerel.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { startActivity(new Intent(GirisActivity.this, YerelActivity.class)); }
        });
        oto.setOnCheckedChangeListener(new android.widget.CompoundButton.OnCheckedChangeListener() {
            @Override public void onCheckedChanged(android.widget.CompoundButton c, boolean acik) {
                Ayarlar.otomatikKaydet(GirisActivity.this, acik);
                if (acik && !baslatabilir()) izinIste();
                otoNotYaz();
            }
        });
        port.setOnEditorActionListener(new TextView.OnEditorActionListener() {
            @Override public boolean onEditorAction(TextView v, int a, KeyEvent e) { dene(false); return true; }
        });

        if (Ayarlar.adresVar(this)) baglan.requestFocus(); else ip.requestFocus();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (otoNot != null) otoNotYaz(); // izin ekranından dönüldü
    }

    /** Android 10 ve sonrası, arka plandan ekran açmayı ancak üstte gösterme izniyle kabul eder. */
    private boolean baslatabilir() {
        return Build.VERSION.SDK_INT < 29 || Settings.canDrawOverlays(this);
    }

    private void izinIste() {
        try {
            startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
        } catch (Exception e) {
            try { startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION)); }
            catch (Exception e2) { izinEkraniYok = true; }
        }
    }

    private void otoNotYaz() {
        boolean eksik = Ayarlar.otomatik(this) && !baslatabilir();
        otoNot.setVisibility(eksik ? View.VISIBLE : View.GONE);
        if (!eksik) return;
        otoNot.setText(izinEkraniYok
            ? "Bu TV'de gereken izin ekranı yok. TV açılınca Afiş Ekran'ı ana ekrandan açın."
            : "Bunun için izin gerekiyor: açılan listede Afiş Ekran'a, diğer uygulamaların üzerinde gösterme izni verin. Listeyi yeniden açmak için kutuyu kapatıp açın.");
    }

    private String surum() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; }
    }

    /** Adresi doğrular; sunucu yanıt verirse kaydedip oynatıcıyı açar. */
    private void dene(final boolean zorla) {
        String[] a = Ayarlar.ayir(ip.getText().toString());
        if (a == null || TextUtils.isEmpty(a[0])) { hata("Sunucu adresini 192.168.1.20 biçiminde yazın."); ip.requestFocus(); return; }
        String portYazi = a[1] != null ? a[1] : port.getText().toString().trim();
        int p;
        try { p = Integer.parseInt(portYazi.length() == 0 ? "8080" : portYazi); } catch (NumberFormatException e) { p = -1; }
        if (p < 1 || p > 65535) { hata("Port 1 ile 65535 arasında bir sayı olmalı."); port.requestFocus(); return; }
        ip.setText(a[0]);
        port.setText(String.valueOf(p));
        final String sunucu = a[0];
        final int pt = p;
        if (zorla) { kaydetVeBasla(sunucu, pt); return; }

        final int bu = ++deneme;
        baglan.setEnabled(false);
        durum.setTextColor(Ui.YAZI2);
        durum.setText("Bağlanıyor: " + sunucu + ":" + pt + " …");
        new Thread(new Runnable() {
            @Override public void run() {
                final String ad = bilgiAl("http://" + sunucu + ":" + pt + "/api/info");
                h.post(new Runnable() {
                    @Override public void run() {
                        if (bu != deneme || isFinishing()) return;
                        baglan.setEnabled(true);
                        if (ad != null) {
                            durum.setTextColor(Ui.YESIL);
                            durum.setText(ad.length() > 0 ? "Bağlandı: " + ad : "Bağlandı.");
                            kaydetVeBasla(sunucu, pt);
                        } else {
                            hata("Sunucuya ulaşılamadı. Afiş'in bilgisayarda açık olduğundan ve TV ile aynı ağda olduğundan emin olun. "
                                + "Daha önce bağlandıysanız kaydedip son içerikle başlatabilirsiniz.");
                            yineDe.setVisibility(View.VISIBLE);
                            baglan.requestFocus();
                        }
                    }
                });
            }
        }).start();
    }

    private void hata(String s) {
        durum.setTextColor(Ui.HATA);
        durum.setText(s);
    }

    private void kaydetVeBasla(String sunucu, int p) {
        boolean degisti = !sunucu.equals(Ayarlar.sunucu(this)) || p != Ayarlar.port(this);
        Ayarlar.adresKaydet(this, sunucu, p);
        Ayarlar.modKaydet(this, Ayarlar.MOD_SUNUCU);
        startActivity(new Intent(this, OynaticiActivity.class).putExtra(OynaticiActivity.YENI_ADRES, degisti));
        finish();
    }

    /** Afiş sunucusu mu? İşletme adını döner; ulaşılamazsa null. */
    static String bilgiAl(String url) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(4000);
            c.setReadTimeout(4000);
            if (c.getResponseCode() != 200) return null;
            InputStream in = c.getInputStream();
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] buf = new byte[4096];
            int n;
            while ((n = in.read(buf)) > 0 && o.size() < 65536) o.write(buf, 0, n);
            JSONObject j = new JSONObject(o.toString("UTF-8"));
            if (!j.has("port")) return null;
            return j.optString("name", "");
        } catch (Exception e) {
            return null;
        } finally {
            if (c != null) c.disconnect();
        }
    }
}
