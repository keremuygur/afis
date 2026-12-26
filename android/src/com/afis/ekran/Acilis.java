package com.afis.ekran;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** TV açılınca, ayarlarda açıldıysa oynatıcı kendiliğinden başlar. Android 10+ için üstte gösterme izni gerekir. */
public class Acilis extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        if (!Intent.ACTION_BOOT_COMPLETED.equals(i.getAction())) return;
        if (!Ayarlar.otomatik(c)) return;
        if (!Ayarlar.adresVar(c) && !Ayarlar.MOD_YEREL.equals(Ayarlar.mod(c))) return;
        Intent a = new Intent(c, GirisActivity.class);
        a.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { c.startActivity(a); } catch (Exception e) { /* Bazı TV'ler arka plandan başlatmaya izin vermez */ }
    }
}
