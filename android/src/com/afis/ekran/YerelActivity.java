package com.afis.ekran;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.storage.StorageManager;
import android.os.storage.StorageVolume;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.AdapterView;
import android.widget.BaseAdapter;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.TextView;

import java.io.File;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/** TV'nin hafızasındaki ya da takılı USB bellekteki bir klasörü seçip oynatmak için basit tarayıcı. */
public class YerelActivity extends Activity {
    private static final int IZIN = 7;
    static final String[] FOTO = { ".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp" };
    static final String[] VIDEO = { ".mp4", ".m4v", ".mkv", ".webm", ".mov", ".3gp", ".ts" };

    private File simdiki = null; // null: kök (sürücüler)
    private final List<Satir> satirlar = new ArrayList<Satir>();
    private ListView liste;
    private TextView yolYazi;
    private Uyarlayici uy;

    private static final class Satir {
        final String ad, alt; final File dosya; final int tur; // 0 sürücü/klasör, 1 oynat, 2 üst, 3 dosya
        Satir(String ad, String alt, File dosya, int tur) { this.ad = ad; this.alt = alt; this.dosya = dosya; this.tur = tur; }
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Ui.tamEkran(this);
        LinearLayout kok = Ui.dikey(this);
        kok.setBackgroundColor(Ui.ZEMIN);
        int k = Ui.dp(this, 40);
        kok.setPadding(k, Ui.dp(this, 28), k, Ui.dp(this, 20));
        kok.addView(Ui.yazi(this, "TV'deki veya USB'deki dosyalar", 28, Ui.YAZI, true));
        yolYazi = Ui.yazi(this, "", 16, Ui.YAZI2, false);
        LinearLayout.LayoutParams y = Ui.lp(-1, -2);
        y.topMargin = Ui.dp(this, 6);
        y.bottomMargin = Ui.dp(this, 14);
        kok.addView(yolYazi, y);
        liste = new ListView(this);
        liste.setDivider(null);
        liste.setSelector(new android.graphics.drawable.ColorDrawable(0));
        uy = new Uyarlayici();
        liste.setAdapter(uy);
        kok.addView(liste, new LinearLayout.LayoutParams(-1, 0, 1f));
        TextView bilgi = Ui.yazi(this, "Fotoğraflar " + Ayarlar.fotoSuresi(this) + " saniye ekranda kalır, videolar sonuna kadar oynar. Klasördeki her şey sırayla, durmadan döner.", 15, Ui.YAZI3, false);
        LinearLayout.LayoutParams bl = Ui.lp(-1, -2);
        bl.topMargin = Ui.dp(this, 10);
        kok.addView(bilgi, bl);
        setContentView(kok);

        liste.setOnItemClickListener(new AdapterView.OnItemClickListener() {
            @Override public void onItemClick(AdapterView<?> a, View v, int i, long id) { sec(satirlar.get(i)); }
        });
        // Seçili satırın yazısı koyulaşsın (zemin beyaz olur)
        liste.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
            @Override public void onItemSelected(AdapterView<?> a, View v, int i, long id) { uy.notifyDataSetChanged(); }
            @Override public void onNothingSelected(AdapterView<?> a) { uy.notifyDataSetChanged(); }
        });

        if (izinVar()) goster(null); else izinIste();
    }

    private boolean izinVar() {
        if (Build.VERSION.SDK_INT < 23) return true;
        if (Build.VERSION.SDK_INT >= 33) {
            return checkSelfPermission(Manifest.permission.READ_MEDIA_IMAGES) == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(Manifest.permission.READ_MEDIA_VIDEO) == PackageManager.PERMISSION_GRANTED;
        }
        return checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED;
    }

    private void izinIste() {
        if (Build.VERSION.SDK_INT >= 33) requestPermissions(new String[] { Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO }, IZIN);
        else if (Build.VERSION.SDK_INT >= 23) requestPermissions(new String[] { Manifest.permission.READ_EXTERNAL_STORAGE }, IZIN);
    }

    @Override
    public void onRequestPermissionsResult(int kod, String[] izinler, int[] sonuc) {
        if (kod != IZIN) return;
        if (izinVar()) goster(null);
        else {
            satirlar.clear();
            uy.notifyDataSetChanged();
            yolYazi.setText("Dosyaları görmek için izin gerekiyor. Geri'ye basıp yeniden deneyin ya da TV ayarlarından Afiş Ekran'a dosya izni verin.");
        }
    }

    private void goster(File klasor) {
        simdiki = klasor;
        satirlar.clear();
        if (klasor == null) {
            yolYazi.setText("Bir sürücü seçin");
            satirlar.addAll(suruculer(this));
            if (satirlar.isEmpty()) yolYazi.setText("Okunabilir bir sürücü bulunamadı. USB belleği takıp bu ekranı yeniden açın.");
        } else {
            yolYazi.setText(klasor.getAbsolutePath());
            File[] icerik = klasor.listFiles();
            if (icerik == null) icerik = new File[0];
            Arrays.sort(icerik, new Comparator<File>() {
                @Override public int compare(File a, File b) { return a.getName().compareToIgnoreCase(b.getName()); }
            });
            List<File> medya = new ArrayList<File>();
            List<File> klasorler = new ArrayList<File>();
            for (File f : icerik) {
                if (f.getName().startsWith(".")) continue;
                if (f.isDirectory()) klasorler.add(f); else if (medyaMi(f)) medya.add(f);
            }
            if (!medya.isEmpty()) satirlar.add(new Satir("Bu klasörü oynat", medya.size() + " dosya", klasor, 1));
            satirlar.add(new Satir("Üst klasör", "", klasor, 2));
            for (File f : klasorler) satirlar.add(new Satir(f.getName(), "Klasör", f, 0));
            for (File f : medya) satirlar.add(new Satir(f.getName(), videoMu(f) ? "Video" : "Fotoğraf", f, 3));
        }
        uy.notifyDataSetChanged();
        liste.setSelection(0);
        liste.requestFocus();
    }

    private void sec(Satir s) {
        if (s.tur == 0) goster(s.dosya);
        else if (s.tur == 2) goster(ustu(s.dosya));
        else {
            File klasor = s.tur == 1 ? s.dosya : s.dosya.getParentFile();
            Ayarlar.klasorKaydet(this, klasor.getAbsolutePath());
            Ayarlar.modKaydet(this, Ayarlar.MOD_YEREL);
            Intent i = new Intent(this, YerelOynaticiActivity.class).putExtra(YerelOynaticiActivity.KLASOR, klasor.getAbsolutePath());
            if (s.tur == 3) i.putExtra(YerelOynaticiActivity.ILK, s.dosya.getName());
            startActivity(i);
        }
    }

    /** Sürücünün köküne gelince bir üst seviye, sürücü listesidir. */
    private File ustu(File f) {
        for (Satir s : suruculer(this)) if (s.dosya.getAbsolutePath().equals(f.getAbsolutePath())) return null;
        File u = f.getParentFile();
        return u == null || !u.canRead() ? null : u;
    }

    @Override
    public void onBackPressed() {
        if (simdiki != null) goster(ustu(simdiki)); else super.onBackPressed();
    }

    static boolean medyaMi(File f) { return uzanti(f, FOTO) || uzanti(f, VIDEO); }
    static boolean videoMu(File f) { return uzanti(f, VIDEO); }
    private static boolean uzanti(File f, String[] l) {
        String a = f.getName().toLowerCase(Locale.ROOT);
        for (String u : l) if (a.endsWith(u)) return true;
        return false;
    }

    /** TV'nin kendi hafızası ve takılı USB bellekler / SD kartlar. */
    private static List<Satir> suruculer(Context c) {
        List<Satir> l = new ArrayList<Satir>();
        File ic = Environment.getExternalStorageDirectory();
        if (ic != null && ic.canRead()) l.add(new Satir("TV hafızası", ic.getAbsolutePath(), ic, 0));
        StorageManager sm = (StorageManager) c.getSystemService(Context.STORAGE_SERVICE);
        File[] depo = new File("/storage").listFiles();
        if (depo != null) for (File f : depo) {
            String n = f.getName();
            if (n.equals("emulated") || n.equals("self") || n.equals("sdcard0") || !f.canRead()) continue;
            String ad = "USB bellek / kart (" + n + ")";
            if (Build.VERSION.SDK_INT >= 24 && sm != null) {
                for (StorageVolume v : sm.getStorageVolumes()) if (n.equals(v.getUuid())) ad = v.getDescription(c);
            }
            l.add(new Satir(ad, f.getAbsolutePath(), f, 0));
        }
        return l;
    }

    private class Uyarlayici extends BaseAdapter {
        @Override public int getCount() { return satirlar.size(); }
        @Override public Object getItem(int i) { return satirlar.get(i); }
        @Override public long getItemId(int i) { return i; }
        @Override public View getView(int i, View v, ViewGroup p) {
            LinearLayout s;
            if (v == null) {
                s = Ui.yatay(YerelActivity.this);
                s.setBackground(Ui.satirZemini(YerelActivity.this));
                int k = Ui.dp(YerelActivity.this, 16);
                s.setPadding(k, Ui.dp(YerelActivity.this, 14), k, Ui.dp(YerelActivity.this, 14));
                TextView ad = Ui.yazi(YerelActivity.this, "", 20, Ui.YAZI, false);
                ad.setSingleLine(true);
                ad.setEllipsize(android.text.TextUtils.TruncateAt.MIDDLE);
                TextView alt = Ui.yazi(YerelActivity.this, "", 16, Ui.YAZI2, false);
                alt.setGravity(Gravity.END);
                s.addView(ad, new LinearLayout.LayoutParams(0, -2, 1f));
                s.addView(alt, Ui.lp(-2, -2));
                s.setTag(new TextView[] { ad, alt });
            } else {
                s = (LinearLayout) v;
            }
            TextView[] t = (TextView[]) s.getTag();
            Satir r = satirlar.get(i);
            t[0].setText((r.tur == 1 ? "▶  " : r.tur == 2 ? "↑  " : r.tur == 0 ? "▸  " : "     ") + r.ad);
            t[0].setTypeface(null, r.tur == 1 ? android.graphics.Typeface.BOLD : android.graphics.Typeface.NORMAL);
            t[1].setText(r.alt);
            boolean secili = liste.getSelectedItemPosition() == i && liste.hasFocus();
            s.setSelected(secili);
            t[0].setTextColor(secili ? Ui.KOYU : Ui.YAZI);
            t[1].setTextColor(secili ? Ui.KOYU : Ui.YAZI2);
            return s;
        }
    }
}
