package app.tubai.ime;

import android.annotation.SuppressLint;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Rect;
import android.net.Uri;
import android.util.Log;
import android.view.View;
import android.webkit.ConsoleMessage;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

/** 装着页面的浏览器。所有文件都在安装包里，从这个保留域名取，不会真的连出去 */
@SuppressLint({"SetJavaScriptEnabled", "ViewConstructor"})
class Page extends WebView {
    static final String HOST = "appassets.androidplatform.net";
    final boolean ime;
    Runnable onDead;
    /** 有手指碰到键盘 */
    Runnable onTouch;
    /** 页面进程是自己崩的（true），还是被系统关的（false） */
    boolean crashed;

    Page(Context c, boolean ime, Host host) {
        super(c);
        this.ime = ime;
        if ((c.getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) setWebContentsDebuggingEnabled(true);
        WebSettings s = getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportMultipleWindows(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        zoom();
        setVerticalScrollBarEnabled(false);
        setHorizontalScrollBarEnabled(false);
        setOverScrollMode(OVER_SCROLL_NEVER);
        if (ime) setBackgroundColor(Color.TRANSPARENT);
        addJavascriptInterface(host, "TubaiHost");
        setWebViewClient(new Client());
        setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(ConsoleMessage m) {
                if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) Log.w("Tubai", m.message() + " " + m.sourceId() + ":" + m.lineNumber());
                return true;
            }
        });
        loadUrl("https://" + HOST + "/index.html" + (ime ? "?ime" : ""));
    }

    /** 软件跟着手机的字号走，但不能大到放不下；键盘的字固定 */
    void zoom() {
        float f = getResources().getConfiguration().fontScale;
        getSettings().setTextZoom(ime ? 100 : Math.round(100 * Math.max(.9f, Math.min(1.15f, f))));
    }

    static boolean dark(Context c) {
        return (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    /** 在页面里执行。页面还没载入完的时候，这一句不起作用 */
    void js(String code) { evaluateJavascript("if(window.TubaiNative){" + code + "}", null); }

    static String q(String s) {
        /* U+2028、U+2029 放进脚本里要转义 */
        return JSONObject.quote(s == null ? "" : s).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029");
    }

    /* 键盘的窗口不抢焦点（抢了就打不了字），但键盘自己的 AI 框要有光标，所以告诉页面「你有焦点」 */
    void pretendFocus() {
        if (!ime) return;
        super.onWindowFocusChanged(true);
        super.onFocusChanged(true, View.FOCUS_DOWN, null);
    }
    @Override public boolean dispatchTouchEvent(android.view.MotionEvent e) {
        if (onTouch != null && e.getActionMasked() == android.view.MotionEvent.ACTION_DOWN) onTouch.run();
        return super.dispatchTouchEvent(e);
    }

    /** 页面卡死了：把它的进程关掉，随后 onRenderProcessGone 会来，在那里重开。老一点的安卓没有这个办法，返回 false */
    boolean kill() {
        if (android.os.Build.VERSION.SDK_INT < 29) return false;
        android.webkit.WebViewRenderProcess r = getWebViewRenderProcess();
        return r != null && r.terminate();
    }

    @Override public boolean hasWindowFocus() { return ime || super.hasWindowFocus(); }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(ime || f); }
    @Override protected void onFocusChanged(boolean f, int d, Rect r) { super.onFocusChanged(ime || f, d, r); }

    private class Client extends WebViewClient {
        @Override public void onPageFinished(WebView v, String url) { pretendFocus(); }

        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String p = u.getPath();
            p = p == null || p.length() < 2 ? "index.html" : p.substring(1);
            Map<String, String> h = new HashMap<String, String>();
            h.put("Cache-Control", "no-store");
            try {
                if (p.contains("..")) throw new IOException(p);
                String m = mime(p);
                boolean text = m.startsWith("text") || m.contains("json");
                return new WebResourceResponse(m, text ? "utf-8" : null, 200, "OK", h, getContext().getAssets().open("web/" + p));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
            }
        }

        /** 外面的网址都交给手机的浏览器 */
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (HOST.equals(u.getHost())) return false;
            String k = u.getScheme();
            if ("https".equals(k) || "http".equals(k) || "mailto".equals(k)) {
                try {
                    getContext().startActivity(new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                } catch (RuntimeException e) { Log.w("Tubai", "没有能打开网址的程序"); }
            }
            return true;
        }

        /** 手机内存不够时，页面进程可能被系统关掉。重新开一个，不要让整个键盘崩掉 */
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            crashed = d != null && d.didCrash();
            if (onDead != null) onDead.run();
            return true;
        }
    }

    private static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".mp3")) return "audio/mpeg";
        if (p.endsWith(".webp")) return "image/webp";
        return "text/plain";
    }
}
