package dev.yaziatlasi.reader;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Bundle;
import android.widget.TextView;
import android.widget.Toast;

public final class AtlasActivity extends Activity {
    private static final String SUPPORT = "android.support.customtabs.extra.";
    private static final String ANDROIDX = "androidx.browser.customtabs.extra.";

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        String url = Routes.url(getIntent().getAction());
        openSite(url);
    }

    // Resolve a generic HTTPS request locally. A verified link handler for
    // the private site should not displace the preferred browser profile.
    private String preferredBrowser() {
        Intent sample = browserIntent("https://");
        ResolveInfo match = getPackageManager().resolveActivity(sample, PackageManager.MATCH_DEFAULT_ONLY);
        if (match == null || match.activityInfo == null || !match.activityInfo.exported) return null;
        String name = match.activityInfo.packageName;
        return "android".equals(name) ? null : name;
    }

    private static Intent browserIntent(String url) {
        return new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE);
    }

    private void openSite(String url) {
        // Custom Tabs wire protocol. A null session selects the normal browser
        // profile without binding a service or taking ownership of cookies.
        Intent tab = browserIntent(url);
        Bundle options = new Bundle();
        options.putBinder(SUPPORT + "SESSION", null);
        options.putInt(SUPPORT + "TOOLBAR_COLOR", 0xff0b111c);
        options.putInt(ANDROIDX + "NAVIGATION_BAR_COLOR", 0xff0b111c);
        options.putInt(ANDROIDX + "COLOR_SCHEME", 2);
        options.putInt(SUPPORT + "TITLE_VISIBILITY", 1);
        options.putBoolean(SUPPORT + "ENABLE_URLBAR_HIDING", true);
        options.putInt(ANDROIDX + "SHARE_STATE", 2);
        tab.putExtras(options);
        try {
            String browser = preferredBrowser();
            if (browser != null) tab.setPackage(browser);
            startActivity(tab);
            finish();
        } catch (ActivityNotFoundException | SecurityException unavailable) {
            try {
                startActivity(browserIntent(url));
                finish();
            } catch (ActivityNotFoundException | SecurityException noHandler) {
                showBrowserHelp(url);
            }
        }
    }

    private void showBrowserHelp(String url) {
        setContentView(R.layout.browser_help);
        ((TextView) findViewById(R.id.address)).setText(url);
        findViewById(R.id.retry).setOnClickListener(v -> openSite(url));
        findViewById(R.id.copy).setOnClickListener(v -> {
            ClipboardManager clipboard = getSystemService(ClipboardManager.class);
            if (clipboard != null) {
                clipboard.setPrimaryClip(ClipData.newPlainText(getString(R.string.app_name), url));
                if (android.os.Build.VERSION.SDK_INT < 33)
                    Toast.makeText(this, R.string.copied, Toast.LENGTH_SHORT).show();
            }
        });
    }
}
