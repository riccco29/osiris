package fr.popparty.tv;

import android.annotation.TargetApi;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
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
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.ValueCallback;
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

        web = buildWebView();
        setContentView(web);
        markRunning();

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
        if (isFinishing()) {
            new File(getFilesDir(), "running.flag").delete();
            Process.killProcess(Process.myPid());
        }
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

    /**
     * Retour : la page gère d'abord (pendant une partie : confirmation puis retour au menu).
     * Dans le menu des jeux, deux appuis de suite ferment l'application.
     */
    @Override
    public void onBackPressed() {
        if (!serverReady) {
            quitApp();
            return;
        }
        web.evaluateJavascript("(window.ppBack ? window.ppBack() : false)", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String handled) {
                if ("true".equals(handled)) return;
                long now = System.currentTimeMillis();
                if (now - lastBack > 2000) {
                    lastBack = now;
                    Toast.makeText(MainActivity.this, "Appuie encore sur Retour pour quitter l'application", Toast.LENGTH_SHORT).show();
                } else {
                    quitApp();
                }
            }
        });
    }

    /**
     * Arrête VRAIMENT l'application : serveur Node.js, page TV, sons et musique, et retire-la de la liste des
     * applications récentes. Sans cela (touche Accueil, par exemple), elle continue de tourner en arrière plan.
     */
    private void quitApp() {
        Log.i(TAG, "arrêt demandé par l'utilisateur");
        alive = false; // le chien de garde ne doit pas la relancer
        new File(getFilesDir(), "running.flag").delete();
        try {
            web.loadUrl("about:blank");
            web.onPause();
        } catch (Throwable ignored) {
            // sans importance : on arrête le processus de toute façon
        }
        try {
            finishAndRemoveTask();
        } catch (Throwable t) {
            finish();
        }
        // onDestroy() termine déjà le processus ; ceci ne sert que de filet de sécurité
        ui.postDelayed(new Runnable() {
            @Override
            public void run() {
                Process.killProcess(Process.myPid());
            }
        }, 1200);
    }

    /** Passerelle appelée par la page TV : window.PopPartyApp.quit() ferme complètement l'application. */
    private final class Bridge {
        @JavascriptInterface
        public void quit() {
            ui.post(new Runnable() {
                @Override
                public void run() {
                    quitApp();
                }
            });
        }
    }

    // ------------------------------------------------------------ robustesse

    private WebView buildWebView() {
        WebView w = new WebView(this);
        w.setBackgroundColor(0xFF0B0B1A);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false); // sons et musiques sans clic
        w.setWebChromeClient(new WebChromeClient());
        // La page TV (servie par notre propre serveur, en local) peut demander la fermeture complète de l'application.
        w.addJavascriptInterface(new Bridge(), "PopPartyApp");
        w.setWebViewClient(new WebViewClient() {
            @Override
            @SuppressWarnings("deprecation")
            public void onReceivedError(WebView v, int code, String desc, String failingUrl) {
                if (serverReady && failingUrl != null && failingUrl.contains("/tv")) {
                    restartApp("la page TV ne se charge plus (" + desc + ")");
                }
            }

            // Sur une télé à peu de mémoire, Android peut arrêter le moteur d'affichage : on le recrée et on recharge.
            @Override
            @TargetApi(26)
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail detail) {
                Log.e(TAG, "moteur d'affichage arrêté (plantage : " + detail.didCrash() + ") : on le recrée");
                ui.post(new Runnable() {
                    @Override
                    public void run() {
                        recreateWebView();
                    }
                });
                return true;
            }
        });
        return w;
    }

    private void recreateWebView() {
        if (!alive) return;
        try {
            ViewGroup parent = (ViewGroup) web.getParent();
            if (parent != null) parent.removeView(web);
            web.destroy();
        } catch (Throwable ignored) {
            // déjà détruit
        }
        web = buildWebView();
        setContentView(web);
        if (serverReady) loadTv();
        else splash("Démarrage du jeu…", "Préparation du serveur sur la télé");
    }

    private void loadTv() {
        boolean lite = lowMemory();
        Log.i(TAG, "mode léger conseillé : " + lite);
        web.loadUrl("http://127.0.0.1:" + PORT + "/tv?liteHint=" + (lite ? "1" : "0"));
    }

    /** Témoin d'exécution : s'il existe au démarrage, la session précédente s'est arrêtée de façon inattendue. */
    private void markRunning() {
        File flag = new File(getFilesDir(), "running.flag");
        if (flag.exists()) {
            Log.w(TAG, "la session précédente s'est arrêtée de façon inattendue");
            Toast.makeText(this, "Le jeu a redémarré après un arrêt inattendu", Toast.LENGTH_LONG).show();
        }
        try {
            flag.createNewFile();
        } catch (Exception ignored) {
            // sans importance
        }
    }

    /** Vérifie régulièrement que le serveur répond ; s'il reste muet trois fois de suite, l'application se relance. */
    private void startWatchdog() {
        Thread t = new Thread(new Runnable() {
            @Override
            public void run() {
                int fails = 0;
                while (alive) {
                    try {
                        Thread.sleep(8000);
                    } catch (InterruptedException e) {
                        return;
                    }
                    if (pingServer()) fails = 0;
                    else if (++fails >= 3) {
                        restartApp("le serveur ne répond plus");
                        return;
                    }
                }
            }
        }, "popparty-watchdog");
        t.setDaemon(true);
        t.start();
    }

    private boolean pingServer() {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL("http://127.0.0.1:" + PORT + "/api/info").openConnection();
            c.setConnectTimeout(2500);
            c.setReadTimeout(2500);
            return c.getResponseCode() == 200;
        } catch (Exception e) {
            return false;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    /** Relance l'application dans un nouveau processus (3 fois maximum en 10 minutes, pour ne pas tourner en boucle). */
    private void restartApp(final String why) {
        if (!alive) return;
        Log.e(TAG, "redémarrage automatique : " + why);
        SharedPreferences sp = getSharedPreferences("popparty", MODE_PRIVATE);
        long now = System.currentTimeMillis();
        long since = sp.getLong("restartsSince", 0);
        int n = sp.getInt("restarts", 0);
        if (now - since > 600000L) {
            n = 0;
            since = now;
        }
        if (n >= 3) {
            ui.post(new Runnable() {
                @Override
                public void run() {
                    splash("Le jeu a rencontré un problème", why + " — relance l'application");
                }
            });
            return;
        }
        sp.edit().putInt("restarts", n + 1).putLong("restartsSince", since).commit();
        alive = false;
        new File(getFilesDir(), "running.flag").delete();
        ui.post(new Runnable() {
            @Override
            public void run() {
                try {
                    Intent i = new Intent(MainActivity.this, RestartActivity.class);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
                    startActivity(i);
                } catch (Throwable t) {
                    Log.e(TAG, "relance impossible", t);
                }
                ui.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        Process.killProcess(Process.myPid());
                    }
                }, 400);
            }
        });
    }

    /** Vrai si la télé a peu de mémoire (≤ 1,5 Go environ) : le jeu passe alors en « mode léger » (sans 3D). */
    private boolean lowMemory() {
        try {
            android.app.ActivityManager am = (android.app.ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
            android.app.ActivityManager.MemoryInfo mi = new android.app.ActivityManager.MemoryInfo();
            am.getMemoryInfo(mi);
            Log.i(TAG, "mémoire totale : " + (mi.totalMem / 1048576) + " Mo, appareil à faible mémoire : " + am.isLowRamDevice());
            return am.isLowRamDevice() || mi.totalMem < 1600000000L;
        } catch (Throwable t) {
            return false;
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
                    loadTv();
                }
            });
            startWatchdog();
            if (getIntent().getBooleanExtra("restarttest", false)) {
                // Test automatique (CI) : on provoque une relance pour vérifier que le serveur repart.
                Thread.sleep(3000);
                restartApp("test automatique du redémarrage");
            }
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
        Os.setenv("LOG_FILE", new File(getFilesDir(), "popparty.log").getAbsolutePath(), true);
        final String[] args = {"node", new File(root, "server/index.js").getAbsolutePath()};
        Thread t = new Thread(null, new Runnable() {
            @Override
            public void run() {
                int code = NodeRunner.startNode(args);
                Log.e(TAG, "Node.js s'est arrêté (code " + code + ")");
                restartApp("Node.js s'est arrêté (code " + code + ")");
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
