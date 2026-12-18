# Yazı Atlası Live · Android 1.0.0

The Android launcher opens your hosted Yazı Atlası reader. It targets Android 15 and supports Android 8.0 and above. Web and Android releases are independent.

## Configure your site

**The public source uses a placeholder.** Deploy the web app to an HTTPS host first. Replace `https://atlas.example.org/` locally in all three files below. Use the same HTTPS root with a trailing slash, no custom port and no credentials, query or fragment.

- [Routes.java](app/src/main/java/dev/yaziatlasi/reader/Routes.java) sets the launcher destination.
- [RoutesTest.java](tests/RoutesTest.java) checks the expected routes.
- [build.py](build.py) verifies the destination in a signed APK.

Keep any private host changes and signing material outside public commits. Access controls are configured on the host. The URL is visible in the compiled APK.

## Telefonda kullanım

APK’yi açıp yükle. **Yazı Atlası** simgesi canlı ana sayfayı açar. Gerekirse siteye erişimi olan hesabınla giriş yap. Varsayılan tarayıcında aynı profili kullandığında o profildeki kayıtlar kullanılabilir. Başka bir tarayıcıda, uygulama içi oturumda veya cihazda tuttuğun kayıtlar kendiliğinden taşınmaz.

Simgeye basılı tutarak **Koleksiyon**, **Alıştırma**, **Defter** veya **İlerlemem** bölümüne geçebilirsin. Başlatıcının gösterdiği kısayol sayısı değişebilir. İstersen ana ekranın araçlar menüsünden Yazı Atlası bileşenini ekle.

Yeni site sürümünü almak için sayfayı yeniden yükle veya yeni bir oturum aç. İnternet bağlantısı gerekir. Mevcut profilinden aktarım yapmak istersen **Defter** bölümünde **Yedeği indir** ile JSON dosyasını kaydet, sonra yeni profilde **Yedek yükle** ile içeriği inceleyip birleştir. Taslaklar ve yedi günlük takvim ilk profilde kalır.

## Behavior

The launcher opens the configured home page in a browser-powered [Android Custom Tab](https://developer.chrome.com/docs/android/custom-tabs). It requests the navy toolbar, an auto-hiding address bar and the page title. Browser support varies. The standard HTTPS browser is the fallback. First access may require authentication. The reader, all its media, translations and analysis stay on the live site. An open page can keep its existing version until you refresh it.

The APK includes the launcher, an adaptive icon, four fixed shortcuts and an optional home-screen widget. It does not carry a site snapshot, secrets, stored sessions, analytics, a background updater or a copy of the user's notebook. It requests no Android permissions. Authentication, downloads and browser storage are handled by the chosen browser. Access follows the deployed site’s policy.

| Entry | Live destination |
| --- | --- |
| App icon or widget title | Home page with Continue reading |
| Collection | `#/collection` |
| Practice | `#/read` |
| Notebook | `#/notes` |
| Progress | `#/progress` |

## Developer setup

Use Python 3.10 or newer, a JDK with the compiler module (tested with JDK 21), Android SDK Platform 35 and Android SDK Build Tools 35.0.0 on Linux. Set `ANDROID_HOME` or pass the SDK root through `--sdk`. The build needs no network downloads with those tools installed.

Run `python3 build.py` from this Android directory. This prepares a fresh build directory, verifies the routes and shortcut definitions, compiles XML resources with AAPT2, compiles Java sources against the Android platform, generates DEX with D8 and aligns the APK. The result is unsigned.

To build your own signed copy, use `python3 build.py --key /path/to/your.p12 --alias your-alias`. Supply the password at the private prompt. Signing uses apksigner and verifies the signature, alignment, launcher, SDK levels, permissions and archive contents. Keep the key outside the source tree. Provide your own signing key. A different signing certificate cannot update an installed copy in place. Future changes to the native package require the same signer and a higher version code. Website updates are independent of the APK.

## Device checks

- Open the app on Android, sign in if required and confirm that the home page offers the correct saved reading position for this browser profile.
- Open Practice and select the first word study. Tap +siz, compare both uses and return to the original group.
- Close the tab. Launch each long-press shortcut and test the widget. On browsers that drop the fragment during the first sign-in redirect, reopen the shortcut after signing in.
- Confirm that a fresh launch or refresh shows the latest published site. Check an exported notebook backup before switching browser profiles.

Build-time tests cannot establish how a particular phone, launcher or browser will handle sign-in and navigation.
