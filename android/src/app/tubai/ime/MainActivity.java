package app.tubai.ime;

import android.app.Activity;
import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.ValueCallback;
import android.widget.FrameLayout;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

/** 背词软件 */
public class MainActivity extends Activity {
    private Host host;
    private Page page;
    private FrameLayout root;
    private String go, text;
    /** 键盘要打开的那一页 */
    static volatile String next;
    private int fileId;
    /** 正在看这个界面 */
    private boolean front, dead;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        /* 只有安卓 8.0 对固定竖屏有别的规定，弄不好会打不开，那一版就让它转 */
        if (android.os.Build.VERSION.SDK_INT != 26) setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        go = next;
        next = null;
        root = new FrameLayout(this);
        setContentView(root);
        Diary.watch(this);
        host = new Host(this);
        host.act = this;
        make();
    }

    private void make() {
        page = new Page(this, false, host);
        host.page = page;
        page.onDead = new Runnable() { @Override public void run() {
            root.post(new Runnable() { @Override public void run() { if (isDestroyed() || dead) return; dead = true; if (front) again(); } });
        } };
        root.addView(page, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        page.requestFocus();
        route();
    }

    /** 页面被系统关了，重新开。放在后台的时候先不开，省内存 */
    private void again() { dead = false; root.removeAllViews(); page.destroy(); make(); }

    /** 从键盘点过来的，要打开哪一页。页面没载入完就隔一会儿再试 */
    private void route() {
        if (go == null) return;
        page.evaluateJavascript("window.TubaiNative&&TubaiNative.go?(TubaiNative.go(" + Page.q(go) + "),1):0", new ValueCallback<String>() {
            @Override public void onReceiveValue(String v) {
                if ("1".equals(v)) go = null;
                else root.postDelayed(new Runnable() { @Override public void run() { if (!isDestroyed()) route(); } }, 120);
            }
        });
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (next != null) { go = next; next = null; route(); }
    }

    @Override protected void onResume() { super.onResume(); front = true; if (dead) again(); page.onResume(); page.js("TubaiNative.resume()"); }
    @Override protected void onPause() { front = false; page.js("Voice.stop()"); super.onPause(); }
    @Override protected void onDestroy() { host.page = null; host.act = null; root.removeAllViews(); page.destroy(); super.onDestroy(); }

    @Override public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        page.zoom();
        page.js("TubaiNative.setDark(" + Page.dark(this) + ")");
    }

    @Override public void onBackPressed() {
        page.evaluateJavascript("window.TubaiNative&&TubaiNative.back?TubaiNative.back():0", new ValueCallback<String>() {
            @Override public void onReceiveValue(String v) { if (!"1".equals(v)) moveTaskToBack(true); }
        });
    }

    void bar(int color, boolean dark) {
        Window w = getWindow();
        w.setStatusBarColor(color);
        w.setNavigationBarColor(color);
        root.setBackgroundColor(color);
        View d = w.getDecorView();
        int l = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR, f = d.getSystemUiVisibility();
        d.setSystemUiVisibility(dark ? f & ~l : f | l);
    }

    /* ---------- 存档文件：存到哪、从哪里读，由使用者在系统的界面里选 ---------- */
    void save(int id, String name, String t) {
        fileId = id;
        text = t;
        ask(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, name), 1);
    }
    void load(int id) {
        fileId = id;
        ask(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), 2);
    }
    private void ask(Intent i, int code) {
        try { startActivityForResult(i, code); } catch (RuntimeException e) { host.done(fileId, false, "''"); }
    }
    @Override protected void onActivityResult(int code, int res, Intent d) {
        super.onActivityResult(code, res, d);
        if (code != 1 && code != 2) return;
        Uri u = res == RESULT_OK && d != null ? d.getData() : null;
        if (u == null) { host.done(fileId, true, "''"); return; }
        try {
            if (code == 1) {
                OutputStream o = getContentResolver().openOutputStream(u, "wt");
                o.write(text.getBytes("UTF-8"));
                o.close();
                host.done(fileId, true, "1");
            } else {
                InputStream in = getContentResolver().openInputStream(u);
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                byte[] buf = new byte[65536];
                for (int n; (n = in.read(buf)) > 0;) { o.write(buf, 0, n); if (o.size() > 40 << 20) throw new java.io.IOException("太大"); }
                in.close();
                host.done(fileId, true, Page.q(o.toString("UTF-8")));
            }
        } catch (Exception e) { host.done(fileId, false, "''"); }
        text = null;
    }
}
