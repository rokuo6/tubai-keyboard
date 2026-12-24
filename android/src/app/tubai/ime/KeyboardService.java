package app.tubai.ime;

import android.content.ClipData;
import android.content.ClipDescription;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Region;
import android.inputmethodservice.InputMethodService;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.Looper;
import android.text.InputType;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.ExtractedText;
import android.view.inputmethod.ExtractedTextRequest;
import android.view.inputmethod.InputConnection;
import android.widget.FrameLayout;
import android.widget.TextView;

/** 系统的输入法。界面是一个透明的页面，只有下面键盘那一块看得见、点得到 */
public class KeyboardService extends InputMethodService {
    private static final int BEFORE = 1000, AFTER = 500;
    private final Handler main = new Handler(Looper.getMainLooper());
    private Host host;
    private Page page;
    private Box box;
    private boolean ready, shown;
    private int seq, selS = -1, selE = -1, kbCss = 0, baseCss = 0;
    /** 页面被关了、还没有重开的时候是 false */
    private boolean alive;
    private int tries, deaths, slow = 1;
    private long lastDead;
    /** 页面还没好的时候，先占着地方的一块 */
    private TextView hold;
    private SharedPreferences pref;
    /** 向别的 App 要光标前后的文字，对方忙的时候一等就是好几秒。放到另一条线上等，键盘不跟着卡 */
    private HandlerThread readThread;
    private Handler reader;
    private boolean reading, readAgain;
    private ClipboardManager clip;
    private static KeyboardService live;

    /** 在软件里改了 AI 接口，键盘这边也重新读一次 */
    static void apiChanged() { KeyboardService k = live; if (k != null) k.host.js("TubaiNative.reloadApi()"); }

    /** 页面的高度固定成差不多一整屏，键盘变高变矮的时候不用重排，不会闪 */
    private class Box extends FrameLayout {
        Box(Context c) { super(c); }
        @Override protected void onMeasure(int w, int h) {
            int max = View.MeasureSpec.getMode(h) == View.MeasureSpec.UNSPECIFIED ? Integer.MAX_VALUE : View.MeasureSpec.getSize(h);
            int want = Math.round(getResources().getDisplayMetrics().heightPixels * .92f);
            super.onMeasure(w, View.MeasureSpec.makeMeasureSpec(Math.min(max, want), View.MeasureSpec.EXACTLY));
        }
    }

    private final ClipboardManager.OnPrimaryClipChangedListener onClip = new ClipboardManager.OnPrimaryClipChangedListener() {
        @Override public void onPrimaryClipChanged() {
            if (!ready || host.imeState() != 2) return;
            try {
                ClipDescription d = clip.getPrimaryClipDescription();
                /* 密码管理软件会标明「这是密码」，这种不留 */
                if (d == null || d.getExtras() != null && d.getExtras().getBoolean("android.content.extra.IS_SENSITIVE")) return;
                if (!d.hasMimeType(ClipDescription.MIMETYPE_TEXT_PLAIN) && !d.hasMimeType(ClipDescription.MIMETYPE_TEXT_HTML)) return;
                ClipData c = clip.getPrimaryClip();
                CharSequence t = c == null || c.getItemCount() == 0 ? null : c.getItemAt(0).getText();
                if (t != null && t.length() > 0) page.js("IME.clip(" + Page.q(t.subSequence(0, Math.min(3000, t.length())).toString()) + ")");
            } catch (RuntimeException e) { /* 系统不让读就算了 */ }
        }
    };

    @Override public void onCreate() {
        super.onCreate();
        Diary.watch(this);
        /* 测试用的电脑很慢，多等一会儿 */
        if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) slow = 6;
        pref = getSharedPreferences("kb", MODE_PRIVATE);
        readThread = new HandlerThread("tubai-read");
        readThread.start();
        reader = new Handler(readThread.getLooper());
        host = new Host(this);
        host.kb = this;
        live = this;
        clip = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
        clip.addPrimaryClipChangedListener(onClip);
        make();
    }

    private void make() {
        main.removeCallbacks(remake);
        ready = asking = false;
        alive = true;
        final Page p = page = new Page(this, true, host);
        p.onDead = new Runnable() { @Override public void run() { main.post(new Runnable() { @Override public void run() { if (p == page && alive) dead(); } }); } };
        downs = bad = 0;
        p.onTouch = new Runnable() { @Override public void run() {
            poke();
            /* 过一会儿看看这一下页面收到没有、画出来没有 */
            if (ready) main.postDelayed(new Runnable() { @Override public void run() { if (p == page && ready) { downs++; look(); } } }, 400L * slow);
        } };
        /* 载入好以前不露出来。不然软件的载入画面会铺满整个屏幕，盖住别人的 App */
        p.setAlpha(0);
        host.page = p;
        kbCss = baseCss = 0;
        main.removeCallbacks(late);
        main.postDelayed(late, 20000L * slow * (1 << Math.min(tries, 3)));
    }
    private void drop() {
        alive = ready = asking = false;
        main.removeCallbacks(late);
        main.removeCallbacks(hung);
        host.page = null;
        if (page.getParent() != null) ((ViewGroup) page.getParent()).removeView(page);
        page.destroy();
    }
    private void attach() {
        if (page.getParent() != null) ((ViewGroup) page.getParent()).removeView(page);
        box.addView(page, new FrameLayout.LayoutParams(-1, -1));
        holdOn();
    }

    /* ---------- 页面没了、卡住了，自己重开 ---------- */
    private final Runnable remake = new Runnable() { @Override public void run() { if (alive) return; make(); if (box != null) attach(); } };
    /** 页面的进程没了。正在打字就马上重开；没在打字就等一下再开，免得手机内存正紧的时候开了又被关 */
    private void dead() {
        long now = android.os.SystemClock.uptimeMillis();
        deaths = now - lastDead < 60000 ? deaths + 1 : 0;
        lastDead = now;
        Diary.add(this, (page.crashed ? "键盘页面崩了" : "键盘页面被关了") + (shown ? "，正在打字，马上重开" : "，当时没在打字"));
        drop();
        holdOn();
        main.postDelayed(remake, shown ? 1000L * Math.min(deaths, 5) : 3000L << Math.min(deaths, 5));
    }
    /** 载入太久还没好 */
    private final Runnable late = new Runnable() { @Override public void run() {
        if (ready || !alive || ++tries > 4) return;
        Diary.add(KeyboardService.this, "键盘页面一直没载入好，重开第 " + tries + " 次");
        restart();
    } };
    /** 碰到键盘、键盘弹出来的时候，问页面一声。几秒都不回答，就是卡死了 */
    private boolean asking;
    private void poke() {
        if (!ready) return;
        if (bad == 0) { main.removeCallbacks(lookAgain); main.postDelayed(lookAgain, 400L * slow); }
        if (asking) return;
        asking = true;
        final Page p = page;
        p.evaluateJavascript("1", new android.webkit.ValueCallback<String>() { @Override public void onReceiveValue(String v) {
            if (p != page) return;
            asking = false;
            main.removeCallbacks(hung);
        } });
        main.removeCallbacks(hung);
        main.postDelayed(hung, 5000L * slow);
    }
    private final Runnable hung = new Runnable() { @Override public void run() {
        if (!asking || !alive) return;
        asking = false;
        Diary.add(KeyboardService.this, "键盘页面没有反应，重开了");
        restart();
    } };
    /** 页面活着，但是不画、收不到手指：先叫醒，叫了几次都不行才重开。
        downs：手指按了几下；bad：连着几次不对 */
    private int downs, bad;
    private final Runnable lookAgain = new Runnable() { @Override public void run() { look(); } };
    private void look() {
        main.removeCallbacks(lookAgain);
        if (!ready || !shown || box == null || box.getWindowVisibility() != View.VISIBLE) return;
        final Page p = page;
        p.evaluateJavascript("typeof IME===\"object\"&&IME?IME.look(" + downs + "):0", new android.webkit.ValueCallback<String>() { @Override public void onReceiveValue(String v) {
            if (p != page || !ready || !shown) return;
            if (!"1".equals(v) && !"2".equals(v) && !"3".equals(v)) { bad = 0; return; }
            if (++bad == 1) Diary.add(KeyboardService.this, "键盘弹出来了，但页面" + ("1".equals(v) ? "以为自己还藏着" : "2".equals(v) ? "没有在画" : "没收到手指") + "，叫醒了");
            if (bad > 4 && downs > 0) { bad = 0; Diary.add(KeyboardService.this, "叫不醒，重开了"); restart(); return; }
            if (bad > 4) return;
            /* 叫过一次还不行：先真的藏一下再露出来 */
            if (bad > 1) box.dispatchWindowVisibilityChanged(View.GONE);
            main.postDelayed(new Runnable() { @Override public void run() { if (shown) wake(); } }, bad > 1 ? 60 : 0);
            main.postDelayed(lookAgain, 400L * slow);
        } });
    }
    private void restart() {
        final Page p = page;
        /* 老一点的安卓关不掉卡死的页面，就把自己整个关掉，系统会马上再打开键盘 */
        if (!p.kill()) {
            if (Build.VERSION.SDK_INT < 29) { android.os.Process.killProcess(android.os.Process.myPid()); return; }
            drop();
            remake.run();
            return;
        }
        main.postDelayed(new Runnable() { @Override public void run() { if (p == page && alive && !ready) { drop(); remake.run(); } } }, 4000);
        ready = false;
        holdOn();
    }

    /* 还没好的时候，先用上次的高度和颜色占着地方，写一句话。不然看起来像键盘坏了 */
    private String way() { return getResources().getConfiguration().orientation == Configuration.ORIENTATION_LANDSCAPE ? "2" : "1"; }
    private int lastH() { return pref.getInt("h" + way(), 300); }
    private void holdOn() {
        if (box == null || hold == null) return;
        boolean dark = Page.dark(this);
        float den = getResources().getDisplayMetrics().density;
        hold.setLayoutParams(new FrameLayout.LayoutParams(-1, Math.round(lastH() * den), Gravity.BOTTOM));
        hold.setBackgroundColor(pref.getInt("c" + dark, dark ? 0xff10151f : 0xffeef0f3));
        hold.setTextColor(dark ? 0xffaab3c2 : 0xff555b66);
        hold.setVisibility(ready ? View.GONE : View.VISIBLE);
        box.requestLayout();
    }
    private final Runnable holdOff = new Runnable() { @Override public void run() { if (ready && hold != null) hold.setVisibility(View.GONE); } };

    @Override public void onDestroy() {
        live = null;
        clip.removePrimaryClipChangedListener(onClip);
        if (alive) drop();
        main.removeCallbacksAndMessages(null);
        readThread.quitSafely();
        super.onDestroy();
    }

    @Override public View onCreateInputView() {
        box = new Box(this);
        hold = new TextView(this);
        hold.setText("键盘正在准备，马上就好");
        hold.setTextSize(15);
        hold.setGravity(Gravity.CENTER);
        box.addView(hold);
        if (alive) attach(); else holdOn();
        return box;
    }
    @Override public boolean onEvaluateFullscreenMode() { return false; }

    @Override public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        if (ready) page.js("TubaiNative.setDark(" + Page.dark(this) + ")");
    }

    void bar(int color, boolean dark) {
        Window w = getWindow() == null ? null : getWindow().getWindow();
        if (w == null) return;
        w.setNavigationBarColor(color);
        if (pref.getInt("c" + dark, 0) != color) pref.edit().putInt("c" + dark, color).apply();
        View d = w.getDecorView();
        int f = d.getSystemUiVisibility();
        d.setSystemUiVisibility(dark ? f & ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : f | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        if (Build.VERSION.SDK_INT >= 29) w.setNavigationBarContrastEnforced(false);
    }

    /* ---------- 键盘占多大地方 ---------- */
    /** css：露出来的总高度；base：不算 AI 框，平时的高度。后面的 App 按 base 让位置 */
    void height(int css, int base) {
        kbCss = css;
        baseCss = base;
        if (base > 120 && base != lastH()) pref.edit().putInt("h" + way(), base).apply();
        if (css > 0) main.postDelayed(holdOff, 120);
        if (box != null) box.requestLayout();
    }
    @Override public void onComputeInsets(Insets o) {
        super.onComputeInsets(o);
        /* 收起来以后也照样报平时的高度。不报的话，系统会当成键盘占满整屏：再弹出来的时候，后面的 App 会先被挤没、白一下 */
        if (box == null || box.getHeight() == 0 || box.getParent() instanceof View && ((View) box.getParent()).getVisibility() != View.VISIBLE) return;
        /* 页面还没报来高度的时候，按上次的算。不然键盘会点不到 */
        int css = kbCss, base = baseCss;
        if (!ready || css <= 0) css = base = lastH();
        int[] p = new int[2];
        box.getLocationInWindow(p);
        View d = getWindow().getWindow().getDecorView();
        float den = getResources().getDisplayMetrics().density;
        int end = p[1] + box.getHeight(), top = Math.max(p[1], end - Math.round(css * den));
        o.contentTopInsets = o.visibleTopInsets = Math.max(p[1], end - Math.round(base * den));
        o.touchableInsets = Insets.TOUCHABLE_INSETS_REGION;
        o.touchableRegion.set(0, top, d.getWidth(), d.getHeight());
    }

    /* ---------- 开始打字、光标动了、打完了 ---------- */
    void pageReady() {
        if (!alive) return;
        ready = true;
        page.setAlpha(1);
        tries = 0;
        main.removeCallbacks(late);
        main.postDelayed(holdOff, 900);
        /* 页面是在打字的时候重开的：告诉它现在是哪个输入框 */
        EditorInfo e = getCurrentInputEditorInfo();
        if (shown && e != null) begin(e, false);
    }

    @Override public void onStartInputView(EditorInfo e, boolean again) {
        super.onStartInputView(e, again);
        shown = true;
        selS = e.initialSelStart;
        selE = e.initialSelEnd;
        wake();
        if (!alive) remake.run();
        else if (ready) { page.onResume(); begin(e, again); poke(); }
        holdOn();
    }
    @Override public void onWindowShown() { super.onWindowShown(); wake(); }
    /** 系统收起键盘的时候，先手动告诉页面「你看不见了」，窗口过半秒左右才真的藏起来。
        这中间又点了输入框的话，窗口从来没有藏过，系统就不会再说「你又看得见了」。
        页面一直以为自己藏着，收到了手指也不画，看起来就是怎么按都没反应。所以每次弹出来都自己说一声 */
    private void wake() { if (box != null) box.dispatchWindowVisibilityChanged(View.VISIBLE); }
    private void begin(EditorInfo e, boolean again) {
        int cls = e.inputType & InputType.TYPE_MASK_CLASS, var = e.inputType & InputType.TYPE_MASK_VARIATION;
        String kind = "text";
        if (cls == InputType.TYPE_CLASS_NUMBER) kind = var == InputType.TYPE_NUMBER_VARIATION_PASSWORD ? "pin" : "num";
        else if (cls == InputType.TYPE_CLASS_PHONE || cls == InputType.TYPE_CLASS_DATETIME) kind = "num";
        else if (cls == InputType.TYPE_CLASS_TEXT) {
            if (var == InputType.TYPE_TEXT_VARIATION_PASSWORD || var == InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD) kind = "pass";
            else if (var == InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD) kind = "vis";
            else if (var == InputType.TYPE_TEXT_VARIATION_URI) kind = "url";
            else if (var == InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS || var == InputType.TYPE_TEXT_VARIATION_WEB_EMAIL_ADDRESS) kind = "mail";
        }
        boolean priv = (e.imeOptions & EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING) != 0;
        boolean blind = "pass".equals(kind) || "pin".equals(kind);
        /* 安卓 11 以后，前后的文字是跟着一起送来的，不用另外去要。没有送来就先空着，马上去要 */
        String[] t = {"", "", ""};
        boolean got = false;
        if (!blind && Build.VERSION.SDK_INT >= 30) {
            CharSequence b = e.getInitialTextBeforeCursor(BEFORE, 0), s = e.getInitialSelectedText(0), a = e.getInitialTextAfterCursor(AFTER, 0);
            got = b != null && a != null;
            if (got) t = new String[] {b.toString(), s == null ? "" : s.toString(), a.toString()};
        }
        page.js("IME.start({kind:'" + kind + "',again:" + again + ",priv:" + priv + ",seq:" + seq + ",go:" + Page.q(goLabel(e)) + ",b:" + Page.q(t[0]) + ",s:" + Page.q(t[1]) + ",a:" + Page.q(t[2]) + "})");
        page.pretendFocus();
        if (!blind && !got) { main.removeCallbacks(sync); sync.run(); }
    }

    private static String goLabel(EditorInfo e) {
        if (e.actionLabel != null && e.actionLabel.length() > 0 && e.actionLabel.length() <= 4) return e.actionLabel.toString();
        if ((e.imeOptions & EditorInfo.IME_FLAG_NO_ENTER_ACTION) != 0) return "";
        switch (e.imeOptions & EditorInfo.IME_MASK_ACTION) {
            case EditorInfo.IME_ACTION_SEARCH: return "搜索";
            case EditorInfo.IME_ACTION_SEND: return "发送";
            case EditorInfo.IME_ACTION_GO: return "前往";
            case EditorInfo.IME_ACTION_NEXT: return "下一项";
            case EditorInfo.IME_ACTION_DONE: return "完成";
            default: return "";
        }
    }

    private final Runnable sync = new Runnable() { @Override public void run() {
        if (!shown || !ready || secret()) return;
        if (reading) { readAgain = true; return; }
        final InputConnection ic = getCurrentInputConnection();
        if (ic == null) return;
        final int n = seq;
        final boolean pick = selS != selE;
        reading = true;
        reader.post(new Runnable() { @Override public void run() {
            String[] t = null;
            try {
                CharSequence b = ic.getTextBeforeCursor(BEFORE, 0), s = pick ? ic.getSelectedText(0) : "", a = ic.getTextAfterCursor(AFTER, 0);
                /* 对方太忙，没有回答：就当不知道，不能当成「前面没有字」 */
                if (b != null || a != null) t = new String[] {b == null ? "" : b.toString(), s == null ? "" : s.toString(), a == null ? "" : a.toString()};
            } catch (RuntimeException e) { /* 对方已经关了 */ }
            final String[] r = t;
            main.post(new Runnable() { @Override public void run() {
                reading = false;
                if (r != null && shown && ready && ic == getCurrentInputConnection()) page.js("IME.sync(" + n + "," + Page.q(r[0]) + "," + Page.q(r[1]) + "," + Page.q(r[2]) + ")");
                if (readAgain) { readAgain = false; sync2(); }
            } });
        } });
    } };
    private void sync2() { main.removeCallbacks(sync); main.postDelayed(sync, 45); }
    private boolean secret() {
        EditorInfo e = getCurrentInputEditorInfo();
        if (e == null) return false;
        int v = e.inputType & (InputType.TYPE_MASK_CLASS | InputType.TYPE_MASK_VARIATION);
        return v == (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD) || v == (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD)
            || v == (InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_VARIATION_PASSWORD);
    }
    @Override public void onUpdateSelection(int os, int oe, int ns, int ne, int cs, int ce) {
        super.onUpdateSelection(os, oe, ns, ne, cs, ce);
        selS = ns;
        selE = ne;
        if (!secret()) sync2();
    }
    @Override public void onFinishInputView(boolean fin) {
        super.onFinishInputView(fin);
        shown = false;
        bad = 0;
        main.removeCallbacks(sync);
        main.removeCallbacks(lookAgain);
        if (ready) page.js("IME.stop()");
    }

    /* ---------- 改字。都在主线程上按顺序做 ---------- */
    void edit(int n, int before, int after, String text) {
        seq = n;
        InputConnection ic = getCurrentInputConnection();
        if (ic == null) return;
        EditorInfo e = getCurrentInputEditorInfo();
        ic.beginBatchEdit();
        if (before > 0 || after > 0) {
            /* 终端之类的没有「前后文字」这回事，只认删除键 */
            if (e != null && e.inputType == InputType.TYPE_NULL) for (int i = 0; i < before; i++) sendDownUpKeyEvents(KeyEvent.KEYCODE_DEL);
            else ic.deleteSurroundingText(before, after);
        }
        if (!text.isEmpty() || before == 0 && after == 0) ic.commitText(text, 1);
        ic.endBatchEdit();
    }
    void move(int n, int d) {
        seq = n;
        InputConnection ic = getCurrentInputConnection();
        if (ic == null) return;
        int at = selE;
        if (at < 0) {
            ExtractedText t = ic.getExtractedText(new ExtractedTextRequest(), 0);
            if (t != null) at = t.startOffset + t.selectionEnd;
        }
        if (at >= 0 && ic.setSelection(Math.max(0, at + d), Math.max(0, at + d))) { selS = selE = Math.max(0, at + d); return; }
        for (int i = 0; i < Math.abs(d) && i < 40; i++) sendDownUpKeyEvents(d < 0 ? KeyEvent.KEYCODE_DPAD_LEFT : KeyEvent.KEYCODE_DPAD_RIGHT);
    }
    void key(int n, int code) { seq = n; sendDownUpKeyEvents(code); }
    void enter(int n) {
        seq = n;
        EditorInfo e = getCurrentInputEditorInfo();
        InputConnection ic = getCurrentInputConnection();
        if (e != null && ic != null && e.actionLabel != null && e.actionId != 0) { ic.performEditorAction(e.actionId); return; }
        /* 能写好几行的框，直接打一个换行。用按键的话，可能跑到刚打的字前面去 */
        boolean lines = e != null && ic != null && (e.inputType & InputType.TYPE_MASK_CLASS) == InputType.TYPE_CLASS_TEXT && (e.inputType & InputType.TYPE_TEXT_FLAG_MULTI_LINE) != 0;
        int act = e == null ? 0 : e.imeOptions & EditorInfo.IME_MASK_ACTION;
        if (lines && ((e.imeOptions & EditorInfo.IME_FLAG_NO_ENTER_ACTION) != 0 || act == EditorInfo.IME_ACTION_NONE || act == EditorInfo.IME_ACTION_UNSPECIFIED)) { ic.commitText("\n", 1); return; }
        if (!sendDefaultEditorAction(true)) sendDownUpKeyEvents(KeyEvent.KEYCODE_ENTER);
    }
    void leave() { main.post(new Runnable() { @Override public void run() { requestHideSelf(0); } }); }
}
