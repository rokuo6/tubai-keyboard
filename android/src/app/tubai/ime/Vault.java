package app.tubai.ime;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** AI 接口的密钥：用手机的密钥库加密后存在这个软件自己的目录里 */
final class Vault {
    private static final String ALIAS = "tubai-api", STORE = "AndroidKeyStore";

    private static SharedPreferences sp(Context c) { return c.getSharedPreferences("vault", Context.MODE_PRIVATE); }

    private static SecretKey key() throws Exception {
        KeyStore k = KeyStore.getInstance(STORE);
        k.load(null);
        if (k.containsAlias(ALIAS)) return (SecretKey) k.getKey(ALIAS, null);
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, STORE);
        g.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return g.generateKey();
    }

    static synchronized boolean put(Context c, String s) {
        try {
            Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
            x.init(Cipher.ENCRYPT_MODE, key());
            byte[] d = x.doFinal(s.getBytes("UTF-8"));
            sp(c).edit().putString("i", Base64.encodeToString(x.getIV(), Base64.NO_WRAP)).putString("d", Base64.encodeToString(d, Base64.NO_WRAP)).apply();
            return true;
        } catch (Exception e) { return false; }
    }

    static synchronized String get(Context c) {
        String i = sp(c).getString("i", null), d = sp(c).getString("d", null);
        if (i == null || d == null) return "";
        try {
            Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
            x.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, Base64.decode(i, Base64.NO_WRAP)));
            return new String(x.doFinal(Base64.decode(d, Base64.NO_WRAP)), "UTF-8");
        } catch (Exception e) { return ""; }
    }
}
