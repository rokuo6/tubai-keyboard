package app.tubai.ime;

import android.content.ClipData;
import android.content.ClipDescription;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.res.Configuration;
import android.graphics.Region;
import android.inputmethodservice.InputMethodService;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.ExtractedText;
import android.view.inputmethod.ExtractedTextRequest;
import android.view.inputmethod.InputConnection;
import android.widget.FrameLayout;

/** 系统的输入法。界面是一个透明的页面，只有下面键盘那一块看得见、点得到 */
public class KeyboardService extends InputMethodService {
    private static final int BEFORE = 1000, AFTER = 500;
    private final Handler main = new Handler(Looper.getMainLooper());
    private Host host;
    private Page page;
    private Box box;
    private boolean ready, shown;
    private int seq, selS = -1, selE = -1, kbCss = 0, baseCss = 0;
    private String pending;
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
        host = new Host(this);
        host.kb = this;
        live = this;
        clip = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
        clip.addPrimaryClipChangedListener(onClip);
        make();
    }

    private void make() {
        ready = false;
        page = new Page(this, true, host);
        page.onDead = new Runnable() { @Override public void run() {
            main.post(new Runnable() { @Override public void run() { drop(); make(); if (box != null) attach(); } });
        } };
        host.page = page;
    }
    private void drop() {
        host.page = null;
        if (page.getParent() != null) ((ViewGroup) page.getParent()).removeView(page);
        page.destroy();
    }
    private void attach() {
        if (page.getParent() != null) ((ViewGroup) page.getParent()).removeView(page);
        box.addView(page, new FrameLayout.LayoutParams(-1, -1));
    }

    @Override public void onDestroy() {
        live = null;
        clip.removePrimaryClipChangedListener(onClip);
        drop();
        super.onDestroy();
    }

    @Override public View onCreateInputView() {
        box = new Box(this);
        attach();
        return box;
    }
    @Override public boolean onEvaluateFullscreenMode() { return false; }

    @Override public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        page.js("TubaiNative.setDark(" + Page.dark(this) + ")");
    }

    void bar(int color, boolean dark) {
        Window w = getWindow() == null ? null : getWindow().getWindow();
        if (w == null) return;
        w.setNavigationBarColor(color);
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
        if (box != null) box.requestLayout();
    }
    @Override public void onComputeInsets(Insets o) {
        super.onComputeInsets(o);
        if (box == null || box.getHeight() == 0 || !isInputViewShown()) return;
        int[] p = new int[2];
        box.getLocationInWindow(p);
        View d = getWindow().getWindow().getDecorView();
        float den = getResources().getDisplayMetrics().density;
        int end = p[1] + box.getHeight(), top = Math.max(p[1], end - Math.round(kbCss * den));
        o.contentTopInsets = o.visibleTopInsets = Math.max(p[1], end - Math.round(baseCss * den));
        o.touchableInsets = Insets.TOUCHABLE_INSETS_REGION;
        o.touchableRegion.set(0, top, d.getWidth(), d.getHeight());
    }

    /* ---------- 开始打字、光标动了、打完了 ---------- */
    void pageReady() {
        ready = true;
        if (pending != null) { String s = pending; pending = null; page.js(s); }
    }
    private void send(String js) { if (ready) page.js(js); else pending = js; }

    @Override public void onStartInputView(EditorInfo e, boolean again) {
        super.onStartInputView(e, again);
        shown = true;
        selS = e.initialSelStart;
        selE = e.initialSelEnd;
        int cls = e.inputType & InputType.TYPE_MASK_CLASS, var = e.inputType & InputType.TYPE_MASK_VARIATION;
        String kind = "text";
        if (cls == InputType.TYPE_CLASS_NUMBER) kind = var == InputType.TYPE_NUMBER_VARIATION_PASSWORD ? "pin" : "num";
        else if (cls == InputType.TYPE_CLASS_PHONE || cls == InputType.TYPE_CLASS_DATETIME) kind = "num";
        else if (cls == InputType.TYPE_CLASS_TEXT) {
            if (var == InputType.TYPE_TEXT_VARIATION_PASSWORD || var == InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD || var == InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD) kind = "pass";
            else if (var == InputType.TYPE_TEXT_VARIATION_URI || var == InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS || var == InputType.TYPE_TEXT_VARIATION_WEB_EMAIL_ADDRESS) kind = "url";
        }
        boolean priv = (e.imeOptions & EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING) != 0;
        boolean blind = "pass".equals(kind) || "pin".equals(kind);
        String[] t = blind ? new String[] {"", "", ""} : around();
        send("IME.start({kind:'" + kind + "',again:" + again + ",priv:" + priv + ",seq:" + seq + ",go:" + Page.q(goLabel(e)) + ",b:" + Page.q(t[0]) + ",s:" + Page.q(t[1]) + ",a:" + Page.q(t[2]) + "})");
        page.pretendFocus();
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

    private String[] around() {
        InputConnection ic = getCurrentInputConnection();
        if (ic == null) return new String[] {"", "", ""};
        CharSequence b = ic.getTextBeforeCursor(BEFORE, 0), s = selS == selE ? "" : ic.getSelectedText(0), a = ic.getTextAfterCursor(AFTER, 0);
        return new String[] {b == null ? "" : b.toString(), s == null ? "" : s.toString(), a == null ? "" : a.toString()};
    }
    private final Runnable sync = new Runnable() { @Override public void run() {
        if (!shown || !ready) return;
        String[] t = around();
        page.js("IME.sync(" + seq + "," + Page.q(t[0]) + "," + Page.q(t[1]) + "," + Page.q(t[2]) + ")");
    } };
    private boolean secret() {
        EditorInfo e = getCurrentInputEditorInfo();
        if (e == null) return false;
        int v = e.inputType & (InputType.TYPE_MASK_CLASS | InputType.TYPE_MASK_VARIATION);
        return v == (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD) || v == (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD)
            || v == (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD) || v == (InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_VARIATION_PASSWORD);
    }
    @Override public void onUpdateSelection(int os, int oe, int ns, int ne, int cs, int ce) {
        super.onUpdateSelection(os, oe, ns, ne, cs, ce);
        selS = ns;
        selE = ne;
        if (secret()) return;
        main.removeCallbacks(sync);
        main.postDelayed(sync, 45);
    }
    @Override public void onFinishInputView(boolean fin) {
        super.onFinishInputView(fin);
        shown = false;
        main.removeCallbacks(sync);
        send("IME.stop()");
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
