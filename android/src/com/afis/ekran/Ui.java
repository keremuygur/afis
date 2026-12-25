package com.afis.ekran;

import android.app.Activity;
import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.StateListDrawable;
import android.os.Build;
import android.text.InputType;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * Yönetim panelinin koyu tonları (DESIGN.md): zemin, panel, alan, yükseltilmiş.
 * TV'de kumandayla gezildiği için odaktaki öğe beyaz zeminle, uzaktan görünür biçimde belli olur.
 */
final class Ui {
    static final int ZEMIN = 0xFF0E0E10;
    static final int PANEL = 0xFF161618;
    static final int ALAN = 0xFF1F1F22;
    static final int YUKSEK = 0xFF2A2A2F;
    static final int CIZGI = 0xFF4A4A52;
    static final int YAZI = 0xFFF3F3F4;
    static final int YAZI2 = 0xFFA8A8AF;
    static final int YAZI3 = 0xFF8B8B92;
    static final int KOYU = 0xFF111113;
    static final int YESIL = 0xFF35C46A;
    static final int HATA = 0xFFFF8A80;

    private Ui() {}

    static int dp(Context c, float v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, c.getResources().getDisplayMetrics()));
    }

    static void tamEkran(Activity a) {
        a.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_FULLSCREEN);
        a.getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        a.getWindow().getDecorView().setBackgroundColor(Color.BLACK);
    }

    static TextView yazi(Context c, String s, float sp, int renk, boolean kalin) {
        TextView t = new TextView(c);
        t.setText(s);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        t.setTextColor(renk);
        if (kalin) t.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        return t;
    }

    private static GradientDrawable kutu(int renk, int kenar, int cizgiRenk, float r) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(renk);
        g.setCornerRadius(r);
        if (kenar > 0) g.setStroke(kenar, cizgiRenk);
        return g;
    }

    /** Ana düğme: odakta ve basılıyken beyaz, değilken yükseltilmiş gri. */
    static Button dugme(Context c, String s, boolean ana) {
        Button b = new Button(c);
        b.setText(s);
        b.setAllCaps(false);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        b.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        float r = dp(c, 10);
        StateListDrawable d = new StateListDrawable();
        d.addState(new int[] { android.R.attr.state_focused }, kutu(YAZI, 0, 0, r));
        d.addState(new int[] { android.R.attr.state_pressed }, kutu(YAZI, 0, 0, r));
        d.addState(new int[0], kutu(ana ? 0xFF3A3A40 : YUKSEK, 0, 0, r));
        b.setBackground(d);
        b.setTextColor(new ColorStateList(
            new int[][] { { android.R.attr.state_focused }, { android.R.attr.state_pressed }, {} },
            new int[] { KOYU, KOYU, YAZI }));
        b.setPadding(dp(c, 24), dp(c, 14), dp(c, 24), dp(c, 14));
        b.setMinHeight(dp(c, 56));
        b.setFocusable(true);
        if (Build.VERSION.SDK_INT >= 21) b.setStateListAnimator(null);
        return b;
    }

    static EditText alan(Context c, String ipucu, boolean sayi) {
        EditText e = new EditText(c);
        e.setHint(ipucu);
        e.setHintTextColor(YAZI3);
        e.setTextColor(YAZI);
        e.setTextSize(TypedValue.COMPLEX_UNIT_SP, 22);
        e.setSingleLine(true);
        e.setInputType(sayi ? InputType.TYPE_CLASS_NUMBER : InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        float r = dp(c, 10);
        StateListDrawable d = new StateListDrawable();
        d.addState(new int[] { android.R.attr.state_focused }, kutu(ALAN, dp(c, 3), YAZI, r));
        d.addState(new int[0], kutu(ALAN, dp(c, 1), CIZGI, r));
        e.setBackground(d);
        e.setPadding(dp(c, 18), dp(c, 14), dp(c, 18), dp(c, 14));
        return e;
    }

    /** Liste satırı (klasör tarayıcısı): odakta beyaz. */
    static StateListDrawable satirZemini(Context c) {
        float r = dp(c, 8);
        StateListDrawable d = new StateListDrawable();
        d.addState(new int[] { android.R.attr.state_focused }, kutu(YAZI, 0, 0, r));
        d.addState(new int[] { android.R.attr.state_selected }, kutu(YAZI, 0, 0, r));
        d.addState(new int[] { android.R.attr.state_pressed }, kutu(YAZI, 0, 0, r));
        d.addState(new int[0], kutu(0x00000000, 0, 0, r));
        return d;
    }

    static LinearLayout dikey(Context c) {
        LinearLayout l = new LinearLayout(c);
        l.setOrientation(LinearLayout.VERTICAL);
        return l;
    }

    static LinearLayout yatay(Context c) {
        LinearLayout l = new LinearLayout(c);
        l.setOrientation(LinearLayout.HORIZONTAL);
        l.setGravity(Gravity.CENTER_VERTICAL);
        return l;
    }

    static LinearLayout.LayoutParams lp(int w, int h) { return new LinearLayout.LayoutParams(w, h); }
}
