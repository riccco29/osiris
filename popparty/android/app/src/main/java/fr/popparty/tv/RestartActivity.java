package fr.popparty.tv;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Process;

/**
 * Tourne dans son propre processus (":restart") : quand le serveur intégré plante, MainActivity lance cette activité
 * puis termine son processus ; ici on attend un instant et on relance MainActivity dans un processus tout neuf
 * (Node.js ne peut pas être redémarré dans le même processus).
 */
public class RestartActivity extends Activity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
            @Override
            public void run() {
                Intent i = new Intent(RestartActivity.this, MainActivity.class);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
                startActivity(i);
                finish();
                Process.killProcess(Process.myPid());
            }
        }, 800);
    }
}
