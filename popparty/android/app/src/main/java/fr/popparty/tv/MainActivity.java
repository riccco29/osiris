package fr.popparty.tv;

import android.app.Activity;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.KeyEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONArray;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.HttpURLConnection;
import java.net.NetworkInterface;
import java.net.Socket;
import java.net.URL;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Enumeration;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/**
 * Pop Party TV : l'écran de jeu à installer sur la télé.
 *
 * Le serveur du jeu tourne sur ton ordinateur (start.bat / start.command). Cette appli retrouve
 * automatiquement l'ordinateur sur le réseau Wi-Fi et affiche la page « TV » en plein écran :
 * plus besoin de caster. Les téléphones, eux, scannent toujours le QR code affiché à l'écran.
 */
public class MainActivity extends Activity {
    private static final int PORT = 3000;

    private WebView web;
    private SharedPreferences prefs;
    private boolean onLauncher = true;
    private long lastBack = 0;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private volatile int scanId = 0;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_FULLSCREEN);
        prefs = getSharedPreferences("popparty", MODE_PRIVATE);

        web = new WebView(this);
        web.setBackgroundColor(0xFF0B0B1A);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false); // la musique et les sons du jeu démarrent sans clic
        web.addJavascriptInterface(new Bridge(), "Native");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            @SuppressWarnings("deprecation")
            public void onReceivedError(WebView v, int code, String desc, String failingUrl) {
                if (!onLauncher && failingUrl != null && failingUrl.contains("/tv")) {
                    showLauncher("Connexion perdue avec l'ordinateur (" + desc + ")");
                }
            }
        });

        String saved = prefs.getString("url", "");
        if (saved.isEmpty()) showLauncher(null);
        else tryConnect(saved);
    }

    @Override
    protected void onResume() {
        super.onResume();
        hideSystemUi();
        web.onResume();
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }

    @SuppressWarnings("deprecation")
    private void hideSystemUi() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override
    public void onBackPressed() {
        if (onLauncher) {
            super.onBackPressed();
            return;
        }
        long now = System.currentTimeMillis();
        if (now - lastBack < 2000) {
            showLauncher(null);
        } else {
            lastBack = now;
            Toast.makeText(this, "Appuie encore sur Retour pour changer d'ordinateur", Toast.LENGTH_SHORT).show();
        }
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_MENU && !onLauncher) {
            showLauncher(null);
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    // ------------------------------------------------------------------ navigation

    private void showLauncher(String message) {
        onLauncher = true;
        String q = "";
        try {
            if (message != null) q = "?msg=" + URLEncoder.encode(message, "UTF-8");
        } catch (Exception ignored) {
            // encodage UTF-8 toujours disponible
        }
        web.loadUrl("file:///android_asset/launcher.html" + q);
    }

    private void openTv(String base) {
        prefs.edit().putString("url", base).apply();
        onLauncher = false;
        web.loadUrl(base + "/tv");
    }

    /** Vérifie que le serveur répond, puis ouvre l'écran TV ; sinon retour à l'écran de connexion. */
    private void tryConnect(final String addr) {
        final String base = normalize(addr);
        if (base == null) {
            showLauncher("Adresse invalide");
            return;
        }
        new Thread(new Runnable() {
            @Override
            public void run() {
                final boolean ok = probe(base);
                ui.post(new Runnable() {
                    @Override
                    public void run() {
                        if (ok) openTv(base);
                        else showLauncher("Serveur introuvable à l'adresse " + base.replace("http://", "") + " — vérifie que start.bat tourne sur l'ordinateur");
                    }
                });
            }
        }).start();
    }

    static String normalize(String in) {
        if (in == null) return null;
        String s = in.trim();
        if (s.isEmpty()) return null;
        String scheme = "http://";
        if (s.startsWith("https://")) {
            scheme = "https://";
            s = s.substring(8);
        } else if (s.startsWith("http://")) {
            s = s.substring(7);
        }
        int slash = s.indexOf('/');
        if (slash >= 0) s = s.substring(0, slash);
        if (s.isEmpty()) return null;
        if (!s.contains(":")) s = s + ":" + PORT;
        return scheme + s;
    }

    /** Le serveur Pop Party répond sur /api/info. */
    static boolean probe(String base) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(base + "/api/info").openConnection();
            c.setConnectTimeout(1500);
            c.setReadTimeout(1500);
            if (c.getResponseCode() != 200) return false;
            InputStream in = new BufferedInputStream(c.getInputStream());
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[1024];
            int n;
            while ((n = in.read(buf)) > 0 && out.size() < 8192) out.write(buf, 0, n);
            String body = out.toString("UTF-8");
            return body.contains("lan") || body.contains("rooms") || body.contains("port");
        } catch (Exception e) {
            return false;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    // ------------------------------------------------------------ détection réseau

    private static List<String> localPrefixes() {
        List<String> out = new ArrayList<String>();
        try {
            Enumeration<NetworkInterface> nics = NetworkInterface.getNetworkInterfaces();
            while (nics != null && nics.hasMoreElements()) {
                NetworkInterface nic = nics.nextElement();
                if (!nic.isUp() || nic.isLoopback()) continue;
                Enumeration<InetAddress> addrs = nic.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress a = addrs.nextElement();
                    if (a instanceof Inet4Address && a.isSiteLocalAddress()) {
                        String ip = a.getHostAddress();
                        String p = ip.substring(0, ip.lastIndexOf('.') + 1);
                        if (!out.contains(p)) out.add(p);
                    }
                }
            }
        } catch (Exception ignored) {
            // pas de réseau
        }
        return out;
    }

    private static boolean portOpen(String ip) {
        Socket s = new Socket();
        try {
            s.connect(new InetSocketAddress(ip, PORT), 350);
            return true;
        } catch (Exception e) {
            return false;
        } finally {
            try {
                s.close();
            } catch (Exception ignored) {
                // déjà fermé
            }
        }
    }

    /** Parcourt le réseau local (192.168.x.1–254, port 3000) à la recherche du serveur Pop Party. */
    private void startScan() {
        final int id = ++scanId;
        new Thread(new Runnable() {
            @Override
            public void run() {
                final List<String> found = Collections.synchronizedList(new ArrayList<String>());
                ExecutorService ex = Executors.newFixedThreadPool(64);
                for (String prefix : localPrefixes()) {
                    for (int i = 1; i < 255; i++) {
                        final String ip = prefix + i;
                        ex.submit(new Runnable() {
                            @Override
                            public void run() {
                                if (id != scanId) return;
                                if (portOpen(ip)) {
                                    String base = "http://" + ip + ":" + PORT;
                                    if (probe(base)) {
                                        found.add(base);
                                        push(found, false);
                                    }
                                }
                            }
                        });
                    }
                }
                ex.shutdown();
                try {
                    ex.awaitTermination(45, TimeUnit.SECONDS);
                } catch (InterruptedException ignored) {
                    // arrêt demandé
                }
                push(found, true);
            }
        }).start();
    }

    private void push(List<String> found, boolean done) {
        final String js = "window.onServers && window.onServers(" + new JSONArray(new ArrayList<String>(found)).toString() + "," + done + ")";
        ui.post(new Runnable() {
            @Override
            public void run() {
                web.evaluateJavascript(js, null);
            }
        });
    }

    /** Fonctions appelables depuis l'écran de connexion (launcher.html). */
    private class Bridge {
        @JavascriptInterface
        public String saved() {
            return prefs.getString("url", "");
        }

        @JavascriptInterface
        public void scan() {
            startScan();
        }

        @JavascriptInterface
        public void connect(final String addr) {
            ui.post(new Runnable() {
                @Override
                public void run() {
                    tryConnect(addr);
                }
            });
        }

        @JavascriptInterface
        public void quit() {
            ui.post(new Runnable() {
                @Override
                public void run() {
                    finish();
                }
            });
        }
    }
}
