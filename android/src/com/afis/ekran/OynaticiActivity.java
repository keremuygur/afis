package com.afis.ekran;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

/**
 * Sistemden gelen akışı, tarayıcıdaki TV sayfasıyla birebir aynı biçimde oynatır (/tv).
 * Kumandanın medya tuşları sayfaya iletilir; ok tuşları ve OK oynatma çubuğunu açar.
 */
public class OynaticiActivity extends Activity {
    static final String YENI_ADRES = "yeniAdres";

    private WebView w;
    private Onbellek ob;
    private LinearLayout hataKutu;
    private TextView hataAlt;
    private final Handler h = new Handler(Looper.getMainLooper());
    private boolean hataVar = false;
    private long sonGeri = 0;
    private String adres;

    private final Runnable yenidenDene = new Runnable() {
        @Override public void run() { if (w != null) yukle(); }
    };

    @SuppressLint({ "SetJavaScriptEnabled", "AddJavascriptInterface" })
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (!Ayarlar.adresVar(this)) { ayaraDon(); return; }
        Ui.tamEkran(this);
        adres = Ayarlar.adres(this);
        ob = new Onbellek(this, Ayarlar.sunucu(this), Ayarlar.port(this));

        FrameLayout kok = new FrameLayout(this);
        kok.setBackgroundColor(Color.BLACK);
        w = new WebView(this);
        w.setBackgroundColor(Color.BLACK);
        w.setFocusable(true);
        w.setFocusableInTouchMode(true);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setUseWideViewPort(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        if (Build.VERSION.SDK_INT >= 26) s.setSafeBrowsingEnabled(false); // Google'a adres göndermesin
        w.addJavascriptInterface(new Kopru(), "AfisAndroid");
        w.setWebViewClient(new Istemci());
        w.setWebChromeClient(new WebChromeClient() {
            // Video başlamadan önce gri "oynat" simgesi görünmesin
            @Override public Bitmap getDefaultVideoPoster() { return Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888); }
        });
        kok.addView(w, new FrameLayout.LayoutParams(-1, -1));

        hataKutu = Ui.dikey(this);
        hataKutu.setGravity(Gravity.CENTER);
        hataKutu.setBackgroundColor(Color.BLACK);
        TextView hb = Ui.yazi(this, "Sunucuya ulaşılamıyor", 30, Ui.YAZI, true);
        hb.setGravity(Gravity.CENTER);
        hataAlt = Ui.yazi(this, "", 18, Ui.YAZI2, false);
        hataAlt.setGravity(Gravity.CENTER);
        hataAlt.setLineSpacing(0, 1.3f);
        hataKutu.addView(hb);
        LinearLayout.LayoutParams lp = Ui.lp(-2, -2);
        lp.topMargin = Ui.dp(this, 14);
        hataKutu.addView(hataAlt, lp);
        hataKutu.setVisibility(View.GONE);
        kok.addView(hataKutu, new FrameLayout.LayoutParams(-1, -1));

        setContentView(kok);
        w.requestFocus();
        yukle();
    }

    private void yukle() {
        hataVar = false;
        w.loadUrl(adres + "/tv?cihaz=" + Uri.encode(Ayarlar.cihaz(this)));
    }

    private void hataGoster() {
        hataVar = true;
        hataAlt.setText(Ayarlar.sunucu(this) + ":" + Ayarlar.port(this)
            + "\n\nAfiş'in bilgisayarda açık olduğundan emin olun. 15 saniye sonra yeniden denenecek.\nAdresi değiştirmek için Geri'ye iki kez ya da Menü tuşuna basın.");
        hataKutu.setVisibility(View.VISIBLE);
        h.removeCallbacks(yenidenDene);
        h.postDelayed(yenidenDene, 15000);
    }

    private class Istemci extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            return ob.karsila(r);
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            // Yalnızca Afiş sunucusunun sayfaları açılır; dışarıya hiçbir yere gidilmez
            return !r.getUrl().toString().startsWith(adres + "/");
        }

        @SuppressWarnings("deprecation")
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, String url) {
            return !url.startsWith(adres + "/");
        }

        @Override
        public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (r.isForMainFrame()) hataGoster();
        }

        @SuppressWarnings("deprecation")
        @Override
        public void onReceivedError(WebView v, int kod, String aciklama, String url) {
            if (Build.VERSION.SDK_INT < 23 && url != null && url.startsWith(adres + "/tv")) hataGoster();
        }

        @Override
        public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse e) {
            if (r.isForMainFrame() && e.getStatusCode() >= 500) hataGoster();
        }

        @Override
        public void onPageFinished(WebView v, String url) {
            if (!hataVar) hataKutu.setVisibility(View.GONE);
        }
    }

    /** Oynatıcı sayfasının çağırdığı uygulama işlevleri (window.AfisAndroid). */
    private class Kopru {
        @JavascriptInterface public void onbellek(String json) { if (ob != null) ob.liste(json); }
        @JavascriptInterface public void ayarlar() { h.post(new Runnable() { @Override public void run() { ayaraDon(); } }); }
        @JavascriptInterface public String surum() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; }
        }
    }

    private void js(String k) {
        if (w != null) w.evaluateJavascript("window.afisKumanda&&afisKumanda('" + k + "')", null);
    }

    /** Kumanda: medya tuşları doğrudan çalışır; ok tuşları ve OK sayfaya gider (çubuğu açar). */
    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        String k = null;
        switch (e.getKeyCode()) {
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE:
            case KeyEvent.KEYCODE_HEADSETHOOK:
            case KeyEvent.KEYCODE_SPACE: k = "dur"; break;
            case KeyEvent.KEYCODE_MEDIA_PLAY: k = "oynat"; break;
            case KeyEvent.KEYCODE_MEDIA_PAUSE:
            case KeyEvent.KEYCODE_MEDIA_STOP: k = "durdur"; break;
            case KeyEvent.KEYCODE_MEDIA_NEXT:
            case KeyEvent.KEYCODE_CHANNEL_UP: k = "sonraki"; break;
            case KeyEvent.KEYCODE_MEDIA_PREVIOUS:
            case KeyEvent.KEYCODE_CHANNEL_DOWN: k = "onceki"; break;
            case KeyEvent.KEYCODE_MEDIA_FAST_FORWARD: k = "ileri"; break;
            case KeyEvent.KEYCODE_MEDIA_REWIND: k = "geri"; break;
            case KeyEvent.KEYCODE_MENU:
            case KeyEvent.KEYCODE_SETTINGS:
                if (e.getAction() == KeyEvent.ACTION_UP) ayaraDon();
                return true;
            case KeyEvent.KEYCODE_BACK:
                if (e.getAction() == KeyEvent.ACTION_UP) geri();
                return true;
            default: break;
        }
        if (k != null) {
            if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) js(k);
            return true;
        }
        return super.dispatchKeyEvent(e);
    }

    /** Geri: çubuk açıksa kapatır; değilse iki kez basınca giriş ekranına döner. */
    private void geri() {
        if (hataVar) { ayaraDon(); return; }
        if (w == null) { finish(); return; }
        w.evaluateJavascript("(window.afisGeri&&afisGeri())?1:0", new ValueCallback<String>() {
            @Override public void onReceiveValue(String v) {
                if ("1".equals(v)) return;
                long t = SystemClock.uptimeMillis();
                if (t - sonGeri < 2500) { ayaraDon(); return; }
                sonGeri = t;
                Toast.makeText(OynaticiActivity.this, "Ayarlar için Geri'ye bir kez daha basın", Toast.LENGTH_SHORT).show();
            }
        });
    }

    private void ayaraDon() {
        startActivity(new Intent(this, GirisActivity.class).putExtra(GirisActivity.AYAR, true));
        finish();
    }

    @Override
    public void onWindowFocusChanged(boolean f) {
        super.onWindowFocusChanged(f);
        if (f) Ui.tamEkran(this);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (w != null) w.onResume();
    }

    @Override
    protected void onPause() {
        if (w != null) w.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        h.removeCallbacksAndMessages(null);
        if (ob != null) ob.kapat();
        if (w != null) {
            w.removeJavascriptInterface("AfisAndroid");
            w.destroy();
            w = null;
        }
        super.onDestroy();
    }
}
