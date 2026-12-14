package pt.kabanamaster.kmtv;

import android.app.Activity;
import android.animation.ValueAnimator;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.Gravity;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.content.Intent;
import android.net.Uri;
import android.graphics.Color;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import java.util.HashMap;
import java.util.Map;

import androidx.media3.common.MediaItem;
import androidx.media3.common.Player;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.ui.AspectRatioFrameLayout;
import androidx.media3.ui.PlayerView;

public class MainActivity extends Activity {
    private static final String APP_URL = "https://kabanamaster2026-commits.github.io/km-tv2/";
    private FrameLayout root;
    private WebView webView;
    private ExoPlayer player;
    private PlayerView playerView;
    private View nativeExitButton;
    private View nativeTapOverlay;
    private View nativePreviewFade;
    private ValueAnimator nativeOutlineAnimator;
    private String activeNativeChannel = "CNN Portugal";
    private View customView;
    private WebChromeClient.CustomViewCallback customViewCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.BLACK);
        getWindow().setNavigationBarColor(Color.BLACK);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        enterImmersive();

        root = new FrameLayout(this);
        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(5, 8, 15));
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadsImagesAutomatically(true);
        settings.setBlockNetworkImage(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setUserAgentString(settings.getUserAgentString() + " KM-TV-Android");

        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);
        webView.addJavascriptInterface(new NativePlayerBridge(), "KMTVNative");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String host = uri.getHost() == null ? "" : uri.getHost();
                if ("kabanamaster2026-commits.github.io".equals(host)) return false;
                if ("https".equals(uri.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception ignored) {}
                }
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                if (customView != null) { callback.onCustomViewHidden(); return; }
                customView = view;
                customViewCallback = callback;
                root.removeView(webView);
                root.addView(view, new FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
                enterImmersive();
            }

            @Override
            public void onHideCustomView() {
                hideCustomView();
            }
        });

        root.addView(webView, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);
        if (savedInstanceState == null) webView.loadUrl(APP_URL);
        else webView.restoreState(savedInstanceState);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) enterImmersive();
    }

    @Override
    protected void onResume() {
        super.onResume();
        enterImmersive();
    }

    private int dp(float value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private void enterImmersive() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_FULLSCREEN |
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE |
            View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION |
            View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
        );
    }

    private void showNativePreview(String url, String channel, float left, float top, float width, float height) {
        Uri uri = Uri.parse(url);
        if (!("https".equalsIgnoreCase(uri.getScheme()) || "http".equalsIgnoreCase(uri.getScheme()))) return;
        runOnUiThread(() -> {
            try {
                if (nativeOutlineAnimator != null) { nativeOutlineAnimator.cancel(); nativeOutlineAnimator = null; }
                if (player != null) { player.release(); player = null; }
                if (playerView != null) { root.removeView(playerView); playerView = null; }
                if (nativePreviewFade != null) { root.removeView(nativePreviewFade); nativePreviewFade = null; }
                Map<String, String> requestHeaders = headersFor(uri, channel);
                DefaultHttpDataSource.Factory httpFactory = new DefaultHttpDataSource.Factory()
                    .setUserAgent("Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
                    .setDefaultRequestProperties(requestHeaders)
                    .setAllowCrossProtocolRedirects(true)
                    .setConnectTimeoutMs(20000)
                    .setReadTimeoutMs(30000);
                player = new ExoPlayer.Builder(this)
                    .setMediaSourceFactory(new DefaultMediaSourceFactory(httpFactory)).build();
                player.addListener(new Player.Listener() {
                    @Override public void onRenderedFirstFrame() {
                        runOnUiThread(() -> {
                            if (playerView != null) playerView.setAlpha(1f);
                            if (nativePreviewFade != null) nativePreviewFade.setAlpha(1f);
                            if (webView != null) webView.evaluateJavascript(
                                "window.KMTVNativePreviewReady && window.KMTVNativePreviewReady();", null);
                        });
                    }
                    @Override public void onPlayerError(androidx.media3.common.PlaybackException error) {
                        final String message = error.getErrorCodeName();
                        runOnUiThread(() -> {
                            if (playerView != null) playerView.setVisibility(View.GONE);
                            if (nativePreviewFade != null) { root.removeView(nativePreviewFade); nativePreviewFade = null; }
                            if (webView != null) {
                                webView.evaluateJavascript(
                                    "window.KMTVNativePreviewError && window.KMTVNativePreviewError(" + org.json.JSONObject.quote(message) + ");", null);
                            }
                        });
                    }
                });
                player.setVolume(1f);
                playerView = new PlayerView(this);
                playerView.setUseArtwork(false);
                playerView.setDefaultArtwork(null);
                playerView.setAlpha(0f);
                playerView.setUseController(false);
                playerView.setControllerAutoShow(false);
                playerView.setClickable(false);
                playerView.setFocusable(false);
                playerView.setOnTouchListener((view, event) -> false);
                playerView.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_FILL);
                playerView.setShutterBackgroundColor(Color.TRANSPARENT);
                playerView.setClickable(false);
                playerView.setFocusable(false);
                playerView.setPlayer(player);
                // Keep the live video aligned to the right, matching the web preview.
                // The blue feature background occupies the left 20% of the card.
                float videoLeft = left + (width * 0.20f);
                float videoWidth = width * 0.80f;
                FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(
                    Math.max(1, Math.round(videoWidth)), Math.max(1, Math.round(height)));
                params.leftMargin = Math.round(videoLeft);
                params.topMargin = Math.round(top);
                root.addView(playerView, params);
                View fade = new View(this);
                fade.setClickable(false);
                fade.setFocusable(false);
                // Extend the blue info panel into the video, then dissolve it with a longer, softer fade.
                int[] fadeColors = new int[] {
                    Color.argb(255, 11, 34, 56),
                    Color.argb(255, 11, 34, 56),
                    Color.argb(244, 11, 34, 56),
                    Color.argb(222, 11, 34, 56),
                    Color.argb(190, 11, 34, 56),
                    Color.argb(150, 11, 34, 56),
                    Color.argb(108, 11, 34, 56),
                    Color.argb(68, 11, 34, 56),
                    Color.argb(34, 11, 34, 56),
                    Color.argb(10, 11, 34, 56),
                    Color.TRANSPARENT
                };
                GradientDrawable fadeDrawable = new GradientDrawable(
                    GradientDrawable.Orientation.LEFT_RIGHT, fadeColors);
                fadeDrawable.setColors(fadeColors,
                    new float[] { 0f, 0.36f, 0.43f, 0.51f, 0.59f, 0.67f, 0.75f, 0.83f, 0.90f, 0.96f, 1f });
                fade.setBackground(fadeDrawable);
                FrameLayout.LayoutParams fadeParams = new FrameLayout.LayoutParams(
                    Math.max(1, Math.round(videoWidth * 0.55f)), Math.max(1, Math.round(height)));
                fadeParams.leftMargin = Math.round(videoLeft);
                fadeParams.topMargin = Math.round(top);
                root.addView(fade, fadeParams);
                nativePreviewFade = fade;

                // Fine blue outline around the CNN preview, kept within the video bounds.
                View videoOutline = new View(this);
                videoOutline.setClickable(false);
                videoOutline.setFocusable(false);
                GradientDrawable outlineDrawable = new GradientDrawable();
                outlineDrawable.setColor(Color.TRANSPARENT);
                outlineDrawable.setCornerRadius(10f * getResources().getDisplayMetrics().density);
                outlineDrawable.setStroke(
                    Math.max(1, Math.round(1.5f * getResources().getDisplayMetrics().density)),
                    Color.argb(210, 89, 166, 255));
                videoOutline.setBackground(outlineDrawable);
                if (nativeOutlineAnimator != null) nativeOutlineAnimator.cancel();
                nativeOutlineAnimator = ValueAnimator.ofArgb(
                    Color.argb(125, 89, 166, 255), Color.argb(245, 116, 190, 255));
                nativeOutlineAnimator.setDuration(3600);
                nativeOutlineAnimator.setRepeatMode(ValueAnimator.REVERSE);
                nativeOutlineAnimator.setRepeatCount(ValueAnimator.INFINITE);
                nativeOutlineAnimator.addUpdateListener(animation -> {
                    outlineDrawable.setStroke(
                        Math.max(1, Math.round(1.5f * getResources().getDisplayMetrics().density)),
                        (Integer) animation.getAnimatedValue());
                });
                nativeOutlineAnimator.start();
                FrameLayout.LayoutParams outlineParams = new FrameLayout.LayoutParams(
                    Math.max(1, Math.round(videoWidth)), Math.max(1, Math.round(height)));
                outlineParams.leftMargin = Math.round(videoLeft);
                outlineParams.topMargin = Math.round(top);
                root.addView(videoOutline, outlineParams);

                webView.setVisibility(View.VISIBLE);
                player.setMediaItem(MediaItem.fromUri(uri));
                player.prepare();
                player.play();
            } catch (Exception error) {
                if (playerView != null) playerView.setVisibility(View.GONE);
                if (webView != null) webView.evaluateJavascript(
                    "window.KMTVNativePreviewError && window.KMTVNativePreviewError('PREVIEW_SETUP_FAILED');", null);
            }
        });
    }

    private Map<String, String> headersFor(Uri uri, String channel) {
        Map<String, String> headers = new HashMap<>();
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();
        String name = channel == null ? "" : channel.toLowerCase();
        if (name.contains("cnn")) {
            headers.put("Referer", "https://cnnportugal.iol.pt/");
            headers.put("Origin", "https://cnnportugal.iol.pt");
        } else if (host.contains("rtp.pt") || host.contains("rtpplay.pt") || name.startsWith("rtp")) {
            headers.put("Referer", "https://www.rtp.pt/");
            headers.put("Origin", "https://www.rtp.pt");
        } else if (host.contains("impresa.pt") || host.contains("okast.tv") || host.contains("sic.pt") || name.startsWith("sic")) {
            headers.put("Referer", "https://sic.pt/");
            headers.put("Origin", "https://sic.pt");
        } else if (host.contains("iol.pt") || host.contains("cnnportugal") || name.contains("cnn") || name.startsWith("tvi") || name.equals("v+")) {
            headers.put("Referer", "https://tviplayer.iol.pt/");
            headers.put("Origin", "https://tviplayer.iol.pt");
        } else if (name.contains("euronews")) {
            headers.put("Referer", "https://www.euronews.com/");
            headers.put("Origin", "https://www.euronews.com");
        } else if (name.contains("canal 11")) {
            headers.put("Referer", "https://www.canal11.pt/");
            headers.put("Origin", "https://www.canal11.pt");
        } else if (name.contains("porto")) {
            headers.put("Referer", "https://portocanal.sapo.pt/");
            headers.put("Origin", "https://portocanal.sapo.pt");
        }
        return headers;
    }

    private void showNativePlayer(String url, String channel) {
        activeNativeChannel = channel == null ? "CNN Portugal" : channel;
        Uri uri = Uri.parse(url);
        if (!("https".equalsIgnoreCase(uri.getScheme()) || "http".equalsIgnoreCase(uri.getScheme()))) return;
        runOnUiThread(() -> {
            try {
                // Recreate the data source for every channel: broadcasters require different
                // Referer/Origin headers and reusing the first channel's factory breaks zapping.
                if (player != null) {
                    player.release();
                    player = null;
                }
                if (playerView != null) {
                    root.removeView(playerView);
                    playerView = null;
                }
                if (nativePreviewFade != null) { root.removeView(nativePreviewFade); nativePreviewFade = null; }
                Map<String, String> requestHeaders = headersFor(uri, channel);
                DefaultHttpDataSource.Factory httpFactory = new DefaultHttpDataSource.Factory()
                    .setUserAgent("Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
                    .setDefaultRequestProperties(requestHeaders)
                    .setAllowCrossProtocolRedirects(true)
                    .setConnectTimeoutMs(20000)
                    .setReadTimeoutMs(30000);
                player = new ExoPlayer.Builder(this)
                    .setMediaSourceFactory(new DefaultMediaSourceFactory(httpFactory))
                    .build();
                player.addListener(new Player.Listener() {
                    @Override public void onPlayerError(androidx.media3.common.PlaybackException error) {
                        String message = error.getErrorCodeName();
                        if (playerView != null) playerView.setVisibility(View.GONE);
                        if (nativeExitButton != null) nativeExitButton.setVisibility(View.GONE);
                        if (webView != null) {
                            webView.setVisibility(View.VISIBLE);
                            webView.post(() -> webView.evaluateJavascript(
                                "window.KMTVNativeError && window.KMTVNativeError(" + org.json.JSONObject.quote(message) + ");", null));
                        }
                    }
                });
                playerView = new PlayerView(this);
                playerView.setUseController(false);
                playerView.setControllerAutoShow(false);
                playerView.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_FILL);
                playerView.setKeepContentOnPlayerReset(true);
                playerView.setPlayer(player);
                root.addView(playerView, new FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
                View tapToReturn = new View(this);
                tapToReturn.setBackgroundColor(Color.TRANSPARENT);
                tapToReturn.setOnClickListener(v -> closeNativePlayer());
                root.addView(tapToReturn, new FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
                nativeTapOverlay = tapToReturn;
                TextView exit = new TextView(this);
                exit.setText("‹   VOLTAR");
                exit.setTextColor(Color.WHITE);
                exit.setTextSize(13);
                exit.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
                exit.setGravity(Gravity.CENTER);
                exit.setPadding(dp(18), dp(12), dp(18), dp(12));
                GradientDrawable exitBg = new GradientDrawable();
                exitBg.setColor(Color.argb(210, 7, 17, 28));
                exitBg.setCornerRadius(dp(14));
                exitBg.setStroke(dp(1), Color.argb(90, 255, 255, 255));
                exit.setBackground(exitBg);
                exit.setElevation(dp(12));
                exit.setVisibility(View.GONE);
                exit.setOnClickListener(v -> closeNativePlayer());
                FrameLayout.LayoutParams exitParams = new FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT,
                    Gravity.TOP | Gravity.START);
                exitParams.setMargins(dp(16), dp(24), 0, 0);
                root.addView(exit, exitParams);
                nativeExitButton = exit;
                webView.setVisibility(View.GONE);
                playerView.setVisibility(View.VISIBLE);
                playerView.setContentDescription("A reproduzir " + channel);
                enterImmersive();
                player.setMediaItem(MediaItem.fromUri(uri));
                player.prepare();
                player.play();
            } catch (Exception e) {
                closeNativePlayer();
            }
        });
    }

    private void closeNativePlayer() {
        runOnUiThread(() -> {
            if (player != null) {
                player.stop();
                player.clearMediaItems();
            }
            if (playerView != null) playerView.setVisibility(View.GONE);
            if (nativeExitButton != null) { root.removeView(nativeExitButton); nativeExitButton = null; }
            if (nativeTapOverlay != null) { root.removeView(nativeTapOverlay); nativeTapOverlay = null; }
            if (nativeOutlineAnimator != null) { nativeOutlineAnimator.cancel(); nativeOutlineAnimator = null; }
            if (nativePreviewFade != null) { root.removeView(nativePreviewFade); nativePreviewFade = null; }
            if (webView != null) {
                webView.setVisibility(View.VISIBLE);
                webView.evaluateJavascript(
                    "window.KMTVNativeClosed && window.KMTVNativeClosed(" + org.json.JSONObject.quote(activeNativeChannel) + ");", null);
            }
            enterImmersive();
        });
    }

    private void hideCustomView() {
        if (customView == null) return;
        root.removeView(customView);
        root.addView(webView, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        webView.setVisibility(View.VISIBLE);
        enterImmersive();
        customView = null;
        if (customViewCallback != null) customViewCallback.onCustomViewHidden();
        customViewCallback = null;
    }

    private class NativePlayerBridge {
        @JavascriptInterface
        public void play(String url, String channel) {
            if (url == null || url.length() > 4096) return;
            showNativePlayer(url, channel == null ? "KM TV" : channel);
        }

        @JavascriptInterface
        public void preview(String url, String channel, float left, float top, float width, float height) {
            if (url == null || url.length() > 4096) return;
            showNativePreview(url, channel, left, top, width, height);
        }

        @JavascriptInterface
        public void stopPreview() {
            runOnUiThread(() -> {
                if (player != null && playerView != null && playerView.getVisibility() == View.VISIBLE && webView.getVisibility() == View.VISIBLE) {
                    player.stop();
                    player.clearMediaItems();
                    playerView.setVisibility(View.GONE);
                    if (nativePreviewFade != null) { root.removeView(nativePreviewFade); nativePreviewFade = null; }
                }
            });
        }

        @JavascriptInterface
        public void close() {
            closeNativePlayer();
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getKeyCode() == KeyEvent.KEYCODE_BACK && event.getAction() == KeyEvent.ACTION_UP) {
            if (playerView != null && playerView.getVisibility() == View.VISIBLE) {
                closeNativePlayer();
                return true;
            }
            if (customView != null) { hideCustomView(); return true; }
            if (webView != null && webView.canGoBack()) { webView.goBack(); return true; }
        }
        return super.dispatchKeyEvent(event);
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        if (webView != null) webView.saveState(outState);
        super.onSaveInstanceState(outState);
    }

    @Override
    protected void onDestroy() {
        if (player != null) {
            player.release();
            player = null;
        }
        if (webView != null) {
            webView.stopLoading();
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
