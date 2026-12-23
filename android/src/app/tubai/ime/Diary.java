package app.tubai.ime;

import android.app.ActivityManager;
import android.app.ApplicationExitInfo;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;

/** 键盘记录：打不出字的时候，看看是页面卡住了、被系统关了、还是崩了。只在这台手机里，不记打的字 */
class Diary {
    private static final int MAX = 40;
    private static boolean on;

    private static SharedPreferences pref(Context c) { return c.getSharedPreferences("diary", Context.MODE_PRIVATE); }
    private static String at(long t) { return new SimpleDateFormat("MM-dd HH:mm:ss", Locale.ROOT).format(new Date(t)); }

    static synchronized void add(Context c, String s) {
        try {
            JSONArray o = new JSONArray(pref(c).getString("l", "[]")), n = new JSONArray();
            for (int i = Math.max(0, o.length() - MAX + 1); i < o.length(); i++) n.put(o.getString(i));
            n.put(at(System.currentTimeMillis()) + "　" + s);
            pref(c).edit().putString("l", n.toString()).commit();
        } catch (Exception e) { /* 记不下来就算了 */ }
    }

    /** 新的在前面。安卓 11 以后，系统还会告诉我们上几次是为什么被关的 */
    static String all(Context c) {
        JSONArray r = new JSONArray();
        try {
            JSONArray o = new JSONArray(pref(c).getString("l", "[]"));
            for (int i = o.length() - 1; i >= 0; i--) r.put(o.getString(i));
            if (Build.VERSION.SDK_INT >= 30) {
                List<ApplicationExitInfo> l = ((ActivityManager) c.getSystemService(Context.ACTIVITY_SERVICE)).getHistoricalProcessExitReasons(null, 0, 12);
                for (ApplicationExitInfo x : l) {
                    String p = x.getProcessName() == null ? "" : x.getProcessName();
                    r.put(at(x.getTimestamp()) + "　系统记录：" + (p.contains("sandboxed") ? "页面" : "整个程序") + why(x.getReason())
                        + (x.getDescription() == null ? "" : "（" + x.getDescription() + "）") + "，占内存 " + x.getRss() / 1024 + " MB");
                }
            }
        } catch (Exception e) { /* 有多少给多少 */ }
        return r.toString();
    }
    private static String why(int r) {
        switch (r) {
            case ApplicationExitInfo.REASON_LOW_MEMORY: return "因为手机内存不够被关了";
            case ApplicationExitInfo.REASON_ANR: return "卡住太久被关了";
            case ApplicationExitInfo.REASON_CRASH: case ApplicationExitInfo.REASON_CRASH_NATIVE: return "崩了";
            case ApplicationExitInfo.REASON_USER_REQUESTED: case ApplicationExitInfo.REASON_USER_STOPPED: return "被手动关掉或者更新了";
            case ApplicationExitInfo.REASON_SIGNALED: return "被系统或者清理软件关了";
            case ApplicationExitInfo.REASON_EXCESSIVE_RESOURCE_USAGE: return "因为太耗电被关了";
            case ApplicationExitInfo.REASON_DEPENDENCY_DIED: return "跟着别的程序一起被关了";
            default: return "被关了，原因编号 " + r;
        }
    }

    /** 崩的时候先记一笔，再照原来的办法处理 */
    static void watch(Context c) {
        if (on) return;
        on = true;
        final Context app = c.getApplicationContext();
        final Thread.UncaughtExceptionHandler old = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler(new Thread.UncaughtExceptionHandler() {
            @Override public void uncaughtException(Thread t, Throwable e) {
                StackTraceElement[] s = e.getStackTrace();
                String w = "";
                for (int i = 0; i < s.length && i < 4; i++) w += " < " + s[i].getMethodName() + ":" + s[i].getLineNumber();
                add(app, "崩了：" + e.getClass().getSimpleName() + w);
                if (old != null) old.uncaughtException(t, e);
            }
        });
    }
}
