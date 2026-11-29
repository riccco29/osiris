package fr.popparty.tv;

/** Passerelle vers Node.js embarqué (nodejs-mobile). */
final class NodeRunner {
    static {
        System.loadLibrary("node");
        System.loadLibrary("popparty_node");
    }

    private NodeRunner() {
    }

    /** Démarre Node avec les arguments donnés (argv). Ne rend la main que quand Node s'arrête. */
    static native int startNode(String[] arguments);
}
