package com.kopdit.obormas;

import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

/**
 * Izinkan gambar dan resource HTTP dari halaman app (mixed content).
 * Tanpa ini, tag img dengan URL http sering gagal bila WebView memuat origin https/capacitor.
 */
public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        applyMixedContentMode();
    }

    @Override
    public void onResume() {
        super.onResume();
        applyMixedContentMode();
    }

    private void applyMixedContentMode() {
        if (getBridge() == null) {
            return;
        }
        WebView webView = getBridge().getWebView();
        if (webView == null) {
            return;
        }
        webView.post(
                () -> {
                    WebSettings s = webView.getSettings();
                    if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.LOLLIPOP) {
                        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
                    }
                });
    }
}
