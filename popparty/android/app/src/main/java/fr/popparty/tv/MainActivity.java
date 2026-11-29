package fr.popparty.tv;

import android.app.Activity;
import android.content.Context;
import android.net.ConnectivityManager;
import android.net.LinkAddress;
import android.net.LinkProperties;
import android.net.Network;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Process;
import android.system.Os;
import android.util.Log;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.HttpURLConnection;
import java.net.NetworkInterface;
import java.net.URL;
import java.util.Enumeration;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * Pop Party TV — la télé EST le serveur de jeu.
 *
 * L'application embarque Node.js et tout le jeu : au démarrage elle décompresse le jeu, lance le serveur
 * (port 3000) dans le processus, puis affiche l'écran TV en plein écran. Les téléphones se connectent
 * à la télé en scannant le QR code (même Wi-Fi). Aucun ordinateur n'est nécessaire.
 */
public class MainActivity extends Activity {
    private static final String TAG = "PopParty";
    private static final int PORT = 3000;
    private static boolean nodeStarted = false;

    private WebView web;
    private File hostFile;
    private String lastIp = "";
    private volatile boolean serverReady = false;
    private volatile boolean alive = true;
    private long lastBack = 0;
    private final Handler ui = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_FULLSCREEN);
        hostFile = new File(getFilesDir(), "host.txt");

        web = new WebView(this);
        web.setBackgroundColor(0xFF0B0B1A);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false); // sons et musiques sans clic
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            @SuppressWarnings("deprecation")
            public void onReceivedError(WebView v, int code, String desc, String failingUrl) {
                if (serverReady && failingUrl != null && failingUrl.contains("/tv")) {
                    splash("Le serveur ne répond plus", "Redémarre l'application (" + desc + ")");
                }
            }
        });

        splash("Démarrage du jeu…", "Préparation du serveur sur la télé");
        new Thread(new Runnable() {
            @Override
            public void run() {
                boot();
            }
        }, "popparty-boot").start();
        ui.postDelayed(hostUpdater, 4000);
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
    protected void onDestroy() {
        alive = false;
        super.onDestroy();
        // Node ne peut pas être redémarré dans le même processus : on termine proprement le processus.
        if (isFinishing()) Process.killProcess(Process.myPid());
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

    /** Retour : quitte la partie en cours (comme la touche Échap) ; deux fois de suite : ferme l'application. */
    @Override
    public void onBackPressed() {
        long now = System.currentTimeMillis();
        if (serverReady && now - lastBack > 1500) {
            lastBack = now;
            web.evaluateJavascript("window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))", null);
            Toast.makeText(this, "Appuie encore sur Retour pour quitter l'application", Toast.LENGTH_SHORT).show();
        } else {
            finish();
        }
    }

    // ----------------------------------------------------------------- démarrage

    private void boot() {
        try {
            File root = prepareGameFiles();
            writeHost();
            startNode(root);
            waitForServer();
            if (!alive) return;
            serverReady = true;
            ui.post(new Runnable() {
                @Override
                public void run() {
                    web.loadUrl("http://127.0.0.1:" + PORT + "/tv");
                }
            });
        } catch (Throwable t) {
            Log.e(TAG, "démarrage impossible", t);
            final String msg = String.valueOf(t);
            ui.post(new Runnable() {
                @Override
                public void run() {
                    splash("Impossible de démarrer le jeu", msg);
                }
            });
        }
    }

    /** Décompresse le jeu (assets/popparty.zip) dans le dossier privé de l'application, une fois par version installée. */
    private File prepareGameFiles() throws Exception {
        long stamp = getPackageManager().getPackageInfo(getPackageName(), 0).lastUpdateTime;
        File dir = new File(getFilesDir(), "popparty-" + stamp);
        if (new File(dir, "server/index.js").exists()) return dir;
        File[] old = getFilesDir().listFiles();
        if (old != null) {
            for (File f : old) {
                if (f.isDirectory() && f.getName().startsWith("popparty-")) deleteRecursively(f);
            }
        }
        InputStream raw = getAssets().open("popparty.zip");
        ZipInputStream zin = new ZipInputStream(raw);
        String base = dir.getCanonicalPath() + File.separator;
        ZipEntry e;
        byte[] buf = new byte[16384];
        while ((e = zin.getNextEntry()) != null) {
            File out = new File(dir, e.getName());
            if (!out.getCanonicalPath().startsWith(base)) continue; // protection contre les chemins piégés
            if (e.isDirectory()) {
                out.mkdirs();
                continue;
            }
            out.getParentFile().mkdirs();
            OutputStream os = new FileOutputStream(out);
            int n;
            while ((n = zin.read(buf)) > 0) os.write(buf, 0, n);
            os.close();
        }
        zin.close();
        return dir;
    }

    private static void deleteRecursively(File f) {
        File[] kids = f.listFiles();
        if (kids != null) {
            for (File k : kids) deleteRecursively(k);
        }
        f.delete();
    }

    private synchronized void startNode(File root) throws Exception {
        if (nodeStarted) return;
        nodeStarted = true;
        Os.setenv("PORT", String.valueOf(PORT), true);
        Os.setenv("PUBLIC_HOST_FILE", hostFile.getAbsolutePath(), true);
        Os.setenv("HOME", getFilesDir().getAbsolutePath(), true);
        Os.setenv("TMPDIR", getCacheDir().getAbsolutePath(), true);
        Os.setenv("NODE_ENV", "production", true);
        final String[] args = {"node", new File(root, "server/index.js").getAbsolutePath()};
        Thread t = new Thread(null, new Runnable() {
            @Override
            public void run() {
                int code = NodeRunner.startNode(args);
                Log.e(TAG, "Node.js s'est arrêté (code " + code + ")");
            }
        }, "node", 8L * 1024 * 1024);
        t.start();
    }

    private void waitForServer() throws Exception {
        long end = System.currentTimeMillis() + 60000;
        while (alive && System.currentTimeMillis() < end) {
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL("http://127.0.0.1:" + PORT + "/api/info").openConnection();
                c.setConnectTimeout(800);
                c.setReadTimeout(800);
                if (c.getResponseCode() == 200) return;
            } catch (Exception ignored) {
                // pas encore prêt
            } finally {
                if (c != null) c.disconnect();
            }
            Thread.sleep(400);
        }
        if (alive) throw new Exception("le serveur n'a pas démarré (voir adb logcat -s PopPartyNode)");
    }

    // ------------------------------------------------------------ adresse réseau

    /** Met à jour l'adresse IP de la télé (affichée dans le QR code) quand le réseau change. */
    private final Runnable hostUpdater = new Runnable() {
        @Override
        public void run() {
            if (!alive) return;
            new Thread(new Runnable() {
                @Override
                public void run() {
                    writeHost();
                }
            }).start();
            ui.postDelayed(this, 5000);
        }
    };

    private synchronized void writeHost() {
        String ip = lanIp();
        if (ip == null) ip = "";
        if (ip.equals(lastIp) && hostFile.exists()) return;
        lastIp = ip;
        try {
            FileOutputStream out = new FileOutputStream(hostFile);
            out.write(ip.getBytes("UTF-8"));
            out.close();
        } catch (Exception e) {
            Log.w(TAG, "écriture de l'adresse impossible", e);
        }
    }

    private String lanIp() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm != null && Build.VERSION.SDK_INT >= 23) {
                Network n = cm.getActiveNetwork();
                LinkProperties lp = n == null ? null : cm.getLinkProperties(n);
                if (lp != null) {
                    for (LinkAddress la : lp.getLinkAddresses()) {
                        InetAddress a = la.getAddress();
                        if (a instanceof Inet4Address && !a.isLoopbackAddress()) return a.getHostAddress();
                    }
                }
            }
        } catch (Exception ignored) {
            // on essaie les autres méthodes
        }
        try {
            WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            if (wm != null && wm.getConnectionInfo() != null) {
                int ip = wm.getConnectionInfo().getIpAddress();
                if (ip != 0) return (ip & 0xff) + "." + ((ip >> 8) & 0xff) + "." + ((ip >> 16) & 0xff) + "." + ((ip >> 24) & 0xff);
            }
        } catch (Exception ignored) {
            // idem
        }
        try {
            Enumeration<NetworkInterface> nics = NetworkInterface.getNetworkInterfaces();
            while (nics != null && nics.hasMoreElements()) {
                NetworkInterface nic = nics.nextElement();
                if (!nic.isUp() || nic.isLoopback()) continue;
                Enumeration<InetAddress> addrs = nic.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress a = addrs.nextElement();
                    if (a instanceof Inet4Address && a.isSiteLocalAddress()) return a.getHostAddress();
                }
            }
        } catch (Exception ignored) {
            // pas de réseau
        }
        return null;
    }

    // --------------------------------------------------------------------- écran d'attente

    private void splash(String title, String detail) {
        String html = "<html><body style=\"margin:0;height:100vh;background:radial-gradient(circle at 30% 10%,#2a1b6b,#0b0b1a 70%);"
                + "color:#fff;font-family:sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center\">"
                + "<div style=\"font-size:6vw;font-weight:900;color:#ffd166\">🎉 POP PARTY</div>"
                + "<div style=\"font-size:3vw;margin-top:2vw\">" + escape(title) + "</div>"
                + "<div style=\"font-size:1.8vw;opacity:.7;margin-top:1vw;max-width:80vw\">" + escape(detail) + "</div></body></html>";
        web.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
    }

    private static String escape(String s) {
        return s == null ? "" : s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }
}
