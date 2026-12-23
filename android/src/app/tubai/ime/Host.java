package app.tubai.ime;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.HapticFeedbackConstants;
import android.view.inputmethod.InputMethodInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.JavascriptInterface;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.io.Reader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.json.JSONObject;

/** 页面能叫安卓做的事。页面里只跑安装包自带的脚本，外面的网页进不来 */
class Host {
    final Context app;
    final Handler main = new Handler(Looper.getMainLooper());
    volatile Page page;
    /** 键盘那边才有 */
    KeyboardService kb;
    /** 软件那边才有 */
    MainActivity act;

    Host(Context c) { app = c.getApplicationContext(); }

    void js(final String code) {
        main.post(new Runnable() { @Override public void run() { Page p = page; if (p != null) p.js(code); } });
    }
    void done(int id, boolean ok, String json) { js("TubaiNative.done(" + id + "," + ok + "," + json + ")"); }

    /* ---------- 外观 ---------- */
    @JavascriptInterface public boolean dark() { return Page.dark(app); }

    @JavascriptInterface public void bar(final String color, final boolean dark) {
        main.post(new Runnable() { @Override public void run() {
            int c;
            try { c = android.graphics.Color.parseColor(color); } catch (RuntimeException e) { return; }
            if (act != null) act.bar(c, dark);
            if (kb != null) kb.bar(c, dark);
        } });
    }

    @JavascriptInterface public void tap() {
        main.post(new Runnable() { @Override public void run() { Page p = page; if (p != null) p.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP); } });
    }

    /* ---------- 键盘记录：只记「什么时候、出了什么事」，不记打的字 ---------- */
    @JavascriptInterface public void note(String s) { Diary.add(app, s); }
    @JavascriptInterface public String log() { return Diary.all(app); }
    /** 手机内存是不是紧了 */
    @JavascriptInterface public boolean low() {
        android.app.ActivityManager.MemoryInfo m = new android.app.ActivityManager.MemoryInfo();
        ((android.app.ActivityManager) app.getSystemService(Context.ACTIVITY_SERVICE)).getMemoryInfo(m);
        return m.lowMemory || m.availMem < m.totalMem / 5;
    }

    /* ---------- 密钥 ---------- */
    @JavascriptInterface public String getApi() { return Vault.get(app); }
    @JavascriptInterface public boolean setApi(String s) {
        boolean ok = Vault.put(app, s == null ? "" : s);
        KeyboardService.apiChanged();
        return ok;
    }

    /* ---------- 剪贴板 ---------- */
    private ClipboardManager clip() { return (ClipboardManager) app.getSystemService(Context.CLIPBOARD_SERVICE); }
    @JavascriptInterface public void copy(final String t) {
        main.post(new Runnable() { @Override public void run() { try { clip().setPrimaryClip(ClipData.newPlainText("", t)); } catch (RuntimeException e) { /* 太长 */ } } });
    }
    @JavascriptInterface public String paste() {
        try {
            ClipData d = clip().getPrimaryClip();
            CharSequence t = d == null || d.getItemCount() == 0 ? null : d.getItemAt(0).coerceToText(app);
            return t == null ? "" : t.toString();
        } catch (RuntimeException e) { return ""; }
    }

    /* ---------- 朗读：手机自带的语音 ---------- */
    private static TextToSpeech tts;
    private static int ttsState;                                   // 0 没开 1 在开 2 好了 3 没有
    private static final List<Runnable> ttsWait = new ArrayList<Runnable>();
    private static final Map<String, Object[]> ttsRun = new ConcurrentHashMap<String, Object[]>();

    private void withTts(Runnable r) {
        if (ttsState >= 2) { r.run(); return; }
        ttsWait.add(r);
        if (ttsState == 1) return;
        ttsState = 1;
        tts = new TextToSpeech(app, new TextToSpeech.OnInitListener() {
            @Override public void onInit(final int s) {
                main.post(new Runnable() { @Override public void run() {
                    ttsState = s == TextToSpeech.SUCCESS ? 2 : 3;
                    if (ttsState == 2) tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                        private void end(String u, boolean ok) { Object[] o = ttsRun.remove(u); if (o != null) ((Host) o[0]).done((Integer) o[1], ok, "''"); }
                        @Override public void onStart(String u) { }
                        @Override public void onDone(String u) { end(u, true); }
                        @Override public void onStop(String u, boolean i) { end(u, true); }
                        @Override public void onError(String u) { end(u, false); }
                    });
                    List<Runnable> l = new ArrayList<Runnable>(ttsWait);
                    ttsWait.clear();
                    for (Runnable x : l) x.run();
                } });
            }
        });
    }
    private static boolean lang(String l) {
        if (ttsState != 2) return false;
        try { return tts.setLanguage("en".equals(l) ? Locale.US : Locale.JAPAN) >= TextToSpeech.LANG_AVAILABLE; } catch (RuntimeException e) { return false; }
    }
    @JavascriptInterface public void speak(final int id, final String t, final String l) {
        main.post(new Runnable() { @Override public void run() { withTts(new Runnable() { @Override public void run() {
            if (!lang(l)) { done(id, false, "'no voice'"); return; }
            String u = "u" + id + "." + System.identityHashCode(Host.this);
            ttsRun.put(u, new Object[] {Host.this, id});
            tts.setSpeechRate(.9f);
            if (tts.speak(t, TextToSpeech.QUEUE_FLUSH, null, u) != TextToSpeech.SUCCESS) { ttsRun.remove(u); done(id, false, "'speak'"); }
        } }); } });
    }
    @JavascriptInterface public void hasVoice(final int id, final String l) {
        main.post(new Runnable() { @Override public void run() { withTts(new Runnable() { @Override public void run() { done(id, true, String.valueOf(lang(l))); } }); } });
    }
    @JavascriptInterface public void hush() {
        main.post(new Runnable() { @Override public void run() { if (ttsState == 2) try { tts.stop(); } catch (RuntimeException e) { /* 语音程序被关了 */ } } });
    }
    @JavascriptInterface public void ttsSet() { go(new Intent("com.android.settings.TTS_SETTINGS")); }

    /* ---------- 联网：连使用者自己填的 AI 接口。只走加密的 https ---------- */
    private final Map<Integer, HttpURLConnection> net = new ConcurrentHashMap<Integer, HttpURLConnection>();
    private void net(int id, String k, String v) { js("TubaiNative.net(" + id + ",'" + k + "'," + v + ")"); }

    @JavascriptInterface public void http(final int id, final String method, final String url, final String headers, final String body) {
        new Thread("tubai-net") { @Override public void run() {
            HttpURLConnection c = null;
            try {
                URL u = new URL(url);
                if (!"https".equals(u.getProtocol())) throw new IOException("地址要用 https 开头");
                c = (HttpURLConnection) u.openConnection();
                net.put(id, c);
                c.setRequestMethod(method);
                c.setConnectTimeout(15000);
                c.setReadTimeout(90000);
                c.setInstanceFollowRedirects(false);               // 密钥在请求头里，不跟着跳去别的地方
                JSONObject h = new JSONObject(headers);
                for (Iterator<String> i = h.keys(); i.hasNext();) { String k = i.next(); c.setRequestProperty(k, h.getString(k)); }
                if (body != null && !body.isEmpty()) {
                    c.setDoOutput(true);
                    byte[] b = body.getBytes("UTF-8");
                    c.setFixedLengthStreamingMode(b.length);
                    OutputStream o = c.getOutputStream();
                    o.write(b);
                    o.close();
                }
                int st = c.getResponseCode();
                net(id, "head", String.valueOf(st));
                InputStream in = st >= 400 ? c.getErrorStream() : c.getInputStream();
                if (in != null) {
                    Reader r = new InputStreamReader(in, "UTF-8");
                    char[] buf = new char[4096];
                    for (int n; (n = r.read(buf)) >= 0;) if (n > 0) net(id, "data", Page.q(new String(buf, 0, n)));
                }
                net(id, "end", "0");
            } catch (Exception e) {
                net(id, "fail", Page.q(String.valueOf(e.getMessage())));
            } finally {
                net.remove(id);
                if (c != null) c.disconnect();
            }
        } }.start();
    }
    @JavascriptInterface public void abort(int id) {
        final HttpURLConnection c = net.remove(id);
        if (c != null) new Thread() { @Override public void run() { c.disconnect(); } }.start();
    }

    /* ---------- 装键盘 ---------- */
    private InputMethodManager imm() { return (InputMethodManager) app.getSystemService(Context.INPUT_METHOD_SERVICE); }
    @JavascriptInterface public int imeState() {
        String d = Settings.Secure.getString(app.getContentResolver(), Settings.Secure.DEFAULT_INPUT_METHOD);
        ComponentName n = d == null ? null : ComponentName.unflattenFromString(d);
        if (n != null && n.getPackageName().equals(app.getPackageName())) return 2;
        for (InputMethodInfo i : imm().getEnabledInputMethodList()) if (i.getPackageName().equals(app.getPackageName())) return 1;
        return 0;
    }
    @JavascriptInterface public void imeSettings() { go(new Intent(Settings.ACTION_INPUT_METHOD_SETTINGS)); }
    /** 系统里「兔白」自己的设置页：省电、后台都在那里 */
    @JavascriptInterface public void appSettings() { go(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, android.net.Uri.fromParts("package", app.getPackageName(), null))); }
    @JavascriptInterface public void picker() { main.post(new Runnable() { @Override public void run() { imm().showInputMethodPicker(); } }); }

    void go(final Intent i) {
        main.post(new Runnable() { @Override public void run() {
            try { app.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
            catch (RuntimeException e) { js("toast('这台手机没有这个设置页')"); }
        } });
    }

    /** 从键盘打开软件里的某一页 */
    @JavascriptInterface public void open(String route) {
        MainActivity.next = route;                             // 不放在 Intent 里，免得别的 App 能指挥这里
        go(new Intent(app, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP));
        if (kb != null) kb.leave();
    }

    /* ---------- 存档文件 ---------- */
    @JavascriptInterface public void saveFile(final int id, final String name, final String text) {
        main.post(new Runnable() { @Override public void run() { if (act != null) act.save(id, name, text); else done(id, false, "''"); } });
    }
    @JavascriptInterface public void openFile(final int id) {
        main.post(new Runnable() { @Override public void run() { if (act != null) act.load(id); else done(id, false, "''"); } });
    }

    /* ---------- 键盘：改别的 App 里的字 ---------- */
    private interface Do { void run(KeyboardService k); }
    private void onKb(final Do d) { main.post(new Runnable() { @Override public void run() { if (kb != null) d.run(kb); } }); }
    @JavascriptInterface public void edit(final int seq, final int before, final int after, final String text) { onKb(new Do() { @Override public void run(KeyboardService k) { k.edit(seq, before, after, text); } }); }
    @JavascriptInterface public void move(final int seq, final int d) { onKb(new Do() { @Override public void run(KeyboardService k) { k.move(seq, d); } }); }
    @JavascriptInterface public void key(final int seq, final int code) { onKb(new Do() { @Override public void run(KeyboardService k) { k.key(seq, code); } }); }
    @JavascriptInterface public void enter(final int seq) { onKb(new Do() { @Override public void run(KeyboardService k) { k.enter(seq); } }); }
    @JavascriptInterface public void height(final int css, final int base) { onKb(new Do() { @Override public void run(KeyboardService k) { k.height(css, base); } }); }
    @JavascriptInterface public void hide() { onKb(new Do() { @Override public void run(KeyboardService k) { k.requestHideSelf(0); } }); }
    @JavascriptInterface public void ready() { onKb(new Do() { @Override public void run(KeyboardService k) { k.pageReady(); } }); }
}
