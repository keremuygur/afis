package com.afis.ekran;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.VideoView;

import java.io.File;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;

/**
 * TV'deki ya da USB'deki bir klasörü durmadan döndürür: fotoğraflar süre kadar kalır, videolar
 * sonuna kadar oynar. Kumandada OK ve oynat/durdur dondurur; sağ/sol ve ileri/geri tuşları
 * içerikler arasında geçer; herhangi bir tuş ya da fare hareketi bilgi çubuğunu gösterir.
 */
public class YerelOynaticiActivity extends Activity {
    static final String KLASOR = "klasor";
    static final String ILK = "ilk";
    private static final int GECIS_MS = 600;

    private final List<File> dosyalar = new ArrayList<File>();
    private int sira = 0;
    private boolean durdu = false;
    private long kalanMs = 0, basladi = 0;
    private int yukleme = 0;

    private ImageView[] foto = new ImageView[2];
    private int onde = 0;
    private VideoView video;
    private LinearLayout cubuk;
    private TextView cAd, cSira, cDurum, cIpucu;
    private final Handler h = new Handler(Looper.getMainLooper());
    private long sonGeri = 0;

    private final Runnable ilerle = new Runnable() { @Override public void run() { git(1); } };
    private final Runnable cubukGizle = new Runnable() {
        @Override public void run() { cubuk.animate().alpha(0f).setDuration(200).start(); }
    };

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Ui.tamEkran(this);
        FrameLayout kok = new FrameLayout(this);
        kok.setBackgroundColor(Color.BLACK);
        for (int i = 0; i < 2; i++) {
            foto[i] = new ImageView(this);
            foto[i].setScaleType(ImageView.ScaleType.FIT_CENTER);
            foto[i].setAlpha(0f);
            kok.addView(foto[i], new FrameLayout.LayoutParams(-1, -1));
        }
        video = new VideoView(this);
        video.setVisibility(View.GONE);
        kok.addView(video, new FrameLayout.LayoutParams(-1, -1, Gravity.CENTER));

        cubuk = Ui.yatay(this);
        GradientDrawable z = new GradientDrawable();
        z.setColor(0xE6161618);
        z.setCornerRadius(Ui.dp(this, 12));
        cubuk.setBackground(z);
        int p = Ui.dp(this, 18);
        cubuk.setPadding(p, Ui.dp(this, 12), p, Ui.dp(this, 12));
        cDurum = Ui.yazi(this, "", 20, Ui.YAZI, true);
        cAd = Ui.yazi(this, "", 18, Ui.YAZI, false);
        cAd.setSingleLine(true);
        cAd.setEllipsize(android.text.TextUtils.TruncateAt.MIDDLE);
        cSira = Ui.yazi(this, "", 16, Ui.YAZI2, false);
        cIpucu = Ui.yazi(this, "", 15, Ui.YAZI3, false);
        LinearLayout metin = Ui.dikey(this);
        metin.addView(cAd);
        metin.addView(cIpucu);
        cubuk.addView(cDurum, Ui.lp(Ui.dp(this, 40), -2));
        LinearLayout.LayoutParams ml = new LinearLayout.LayoutParams(0, -2, 1f);
        ml.leftMargin = Ui.dp(this, 10);
        cubuk.addView(metin, ml);
        cubuk.addView(cSira, Ui.lp(-2, -2));
        FrameLayout.LayoutParams cl = new FrameLayout.LayoutParams(Math.min(Ui.dp(this, 760), getResources().getDisplayMetrics().widthPixels - Ui.dp(this, 32)), -2, Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
        cl.bottomMargin = Ui.dp(this, 24);
        cubuk.setAlpha(0f);
        kok.addView(cubuk, cl);
        setContentView(kok);

        video.setOnCompletionListener(new MediaPlayer.OnCompletionListener() {
            @Override public void onCompletion(MediaPlayer m) { git(1); }
        });
        video.setOnErrorListener(new MediaPlayer.OnErrorListener() {
            @Override public boolean onError(MediaPlayer m, int a, int b) { h.removeCallbacks(ilerle); h.postDelayed(ilerle, 1500); return true; }
        });
        video.setOnPreparedListener(new MediaPlayer.OnPreparedListener() {
            @Override public void onPrepared(MediaPlayer m) { m.setLooping(dosyalar.size() == 1); }
        });

        String yol = getIntent().getStringExtra(KLASOR);
        File klasor = yol == null ? null : new File(yol);
        if (klasor != null) topla(klasor);
        if (dosyalar.isEmpty()) {
            TextView t = Ui.yazi(this, "Bu klasörde oynatılacak fotoğraf ya da video yok\n" + (yol == null ? "" : yol) + "\n\nGeri'ye basıp başka bir klasör seçin.", 22, Ui.YAZI, false);
            t.setGravity(Gravity.CENTER);
            kok.addView(t, new FrameLayout.LayoutParams(-1, -1));
            return;
        }
        String ilk = getIntent().getStringExtra(ILK);
        if (ilk != null) for (int i = 0; i < dosyalar.size(); i++) if (dosyalar.get(i).getName().equals(ilk)) sira = i;
        goster();
    }

    private void topla(File klasor) {
        File[] l = klasor.listFiles();
        if (l == null) return;
        Arrays.sort(l, new Comparator<File>() {
            @Override public int compare(File a, File b) { return a.getName().compareToIgnoreCase(b.getName()); }
        });
        for (File f : l) if (f.isFile() && !f.getName().startsWith(".") && YerelActivity.medyaMi(f)) dosyalar.add(f);
    }

    private void git(int n) {
        if (dosyalar.isEmpty()) return;
        sira = ((sira + n) % dosyalar.size() + dosyalar.size()) % dosyalar.size();
        durdu = false;
        goster();
    }

    private void goster() {
        h.removeCallbacks(ilerle);
        final File f = dosyalar.get(sira);
        cubukYaz();
        if (YerelActivity.videoMu(f)) {
            for (ImageView i : foto) i.animate().alpha(0f).setDuration(GECIS_MS).start();
            video.setVisibility(View.VISIBLE);
            video.setVideoURI(Uri.fromFile(f));
            video.start();
            kalanMs = 0;
            return;
        }
        if (video.isPlaying()) video.stopPlayback();
        video.setVisibility(View.GONE);
        final int bu = ++yukleme;
        final int gw = getResources().getDisplayMetrics().widthPixels, gh = getResources().getDisplayMetrics().heightPixels;
        new Thread(new Runnable() {
            @Override public void run() {
                final Bitmap bm = coz(f, gw, gh);
                h.post(new Runnable() {
                    @Override public void run() {
                        if (bu != yukleme || isFinishing()) return;
                        if (bm == null) { h.postDelayed(ilerle, 1000); return; }
                        int arka = 1 - onde;
                        foto[arka].setImageBitmap(bm);
                        foto[arka].bringToFront();
                        cubuk.bringToFront();
                        foto[arka].animate().alpha(1f).setDuration(GECIS_MS).start();
                        final ImageView eski = foto[onde];
                        eski.animate().alpha(0f).setDuration(GECIS_MS).withEndAction(new Runnable() {
                            @Override public void run() { eski.setImageDrawable(null); }
                        }).start();
                        onde = arka;
                        kalanMs = Ayarlar.fotoSuresi(YerelOynaticiActivity.this) * 1000L;
                        basladi = SystemClock.uptimeMillis();
                        if (!durdu && dosyalar.size() > 1) h.postDelayed(ilerle, kalanMs);
                    }
                });
            }
        }).start();
    }

    /** Ekrandan büyük fotoğrafı ekran boyuna yakın küçültüp açar; bellek taşmasın. */
    private static Bitmap coz(File f, int gw, int gh) {
        try {
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            BitmapFactory.decodeFile(f.getAbsolutePath(), o);
            int s = 1;
            while (o.outWidth / (s * 2) >= gw && o.outHeight / (s * 2) >= gh) s *= 2;
            BitmapFactory.Options o2 = new BitmapFactory.Options();
            o2.inSampleSize = s;
            return BitmapFactory.decodeFile(f.getAbsolutePath(), o2);
        } catch (Throwable t) {
            return null;
        }
    }

    private void durdurAc() {
        File f = dosyalar.get(sira);
        durdu = !durdu;
        if (YerelActivity.videoMu(f)) {
            if (durdu) video.pause(); else video.start();
        } else if (durdu) {
            h.removeCallbacks(ilerle);
            kalanMs = Math.max(1000, kalanMs - (SystemClock.uptimeMillis() - basladi));
        } else {
            basladi = SystemClock.uptimeMillis();
            if (dosyalar.size() > 1) h.postDelayed(ilerle, kalanMs);
        }
        cubukYaz();
    }

    private void sar(int sn) {
        File f = dosyalar.get(sira);
        if (YerelActivity.videoMu(f) && video.getDuration() > 0) {
            video.seekTo(Math.max(0, Math.min(video.getDuration() - 500, video.getCurrentPosition() + sn * 1000)));
        } else {
            git(sn > 0 ? 1 : -1);
        }
    }

    private void cubukYaz() {
        if (dosyalar.isEmpty()) return;
        cDurum.setText(durdu ? "▶" : "❚❚");
        cIpucu.setText((durdu ? "OK: oynat" : "OK: durdur") + " · ◀ ▶: önceki / sonraki · Geri: çık");
        cAd.setText(dosyalar.get(sira).getName());
        cSira.setText((sira + 1) + " / " + dosyalar.size());
    }

    private void cubukGoster() {
        cubuk.animate().cancel();
        cubuk.setAlpha(1f);
        h.removeCallbacks(cubukGizle);
        h.postDelayed(cubukGizle, 4000);
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        int k = e.getKeyCode();
        if (k == KeyEvent.KEYCODE_BACK) {
            if (e.getAction() == KeyEvent.ACTION_UP) {
                long t = SystemClock.uptimeMillis();
                if (cubuk.getAlpha() > 0.5f && t - sonGeri > 2500) { h.removeCallbacks(cubukGizle); cubukGizle.run(); sonGeri = t; }
                else cik();
            }
            return true;
        }
        if (k == KeyEvent.KEYCODE_VOLUME_UP || k == KeyEvent.KEYCODE_VOLUME_DOWN || k == KeyEvent.KEYCODE_VOLUME_MUTE
            || k == KeyEvent.KEYCODE_HOME) return super.dispatchKeyEvent(e);
        if (e.getAction() != KeyEvent.ACTION_DOWN) return true;
        cubukGoster();
        if (dosyalar.isEmpty() || e.getRepeatCount() > 0 && k != KeyEvent.KEYCODE_MEDIA_FAST_FORWARD && k != KeyEvent.KEYCODE_MEDIA_REWIND) return true;
        switch (k) {
            case KeyEvent.KEYCODE_DPAD_CENTER:
            case KeyEvent.KEYCODE_ENTER:
            case KeyEvent.KEYCODE_SPACE:
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE:
            case KeyEvent.KEYCODE_HEADSETHOOK: durdurAc(); break;
            case KeyEvent.KEYCODE_MEDIA_PLAY: if (durdu) durdurAc(); break;
            case KeyEvent.KEYCODE_MEDIA_PAUSE:
            case KeyEvent.KEYCODE_MEDIA_STOP: if (!durdu) durdurAc(); break;
            case KeyEvent.KEYCODE_DPAD_RIGHT:
            case KeyEvent.KEYCODE_MEDIA_NEXT:
            case KeyEvent.KEYCODE_CHANNEL_UP: git(1); break;
            case KeyEvent.KEYCODE_DPAD_LEFT:
            case KeyEvent.KEYCODE_MEDIA_PREVIOUS:
            case KeyEvent.KEYCODE_CHANNEL_DOWN: git(-1); break;
            case KeyEvent.KEYCODE_MEDIA_FAST_FORWARD: sar(10); break;
            case KeyEvent.KEYCODE_MEDIA_REWIND: sar(-10); break;
            case KeyEvent.KEYCODE_MENU:
            case KeyEvent.KEYCODE_SETTINGS: cik(); break;
            default: break;
        }
        return true;
    }

    /** Hava faresi ya da fare oynayınca bilgi çubuğu görünür. */
    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent e) {
        if (e.getAction() == MotionEvent.ACTION_HOVER_MOVE) cubukGoster();
        return super.dispatchGenericMotionEvent(e);
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent e) {
        if (e.getAction() == MotionEvent.ACTION_UP && !dosyalar.isEmpty()) { cubukGoster(); durdurAc(); }
        return true;
    }

    private void cik() {
        startActivity(new Intent(this, GirisActivity.class).putExtra(GirisActivity.AYAR, true).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP));
        finish();
    }

    @Override
    public void onWindowFocusChanged(boolean f) {
        super.onWindowFocusChanged(f);
        if (f) Ui.tamEkran(this);
    }

    @Override
    protected void onDestroy() {
        h.removeCallbacksAndMessages(null);
        if (video != null) video.stopPlayback();
        super.onDestroy();
    }
}
