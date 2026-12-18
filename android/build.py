"""Build the live Android client with the stock SDK. No network or Gradle required."""
import argparse
from pathlib import Path
from subprocess import run
from xml.etree import ElementTree as XML
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import os
import shutil
import sys

root = Path(__file__).resolve().parent
app = root / "app/src/main"
out = root / "build"
manifest = XML.parse(app / "AndroidManifest.xml").getroot()
a = "{http://schemas.android.com/apk/res/android}"
package = manifest.attrib["package"]
version = manifest.attrib[a + 'versionName']
minimum = manifest.find("uses-sdk").attrib[a+"minSdkVersion"]
target = manifest.find("uses-sdk").attrib[a+"targetSdkVersion"]
javac = ["java", "-m", "jdk.compiler/com.sun.tools.javac.Main", "-encoding", "UTF-8"]

def execute(*args, capture=False):
    return run([str(v) for v in args], check=True, capture_output=capture, text=True).stdout

def tests():
    assert package == "dev.yaziatlasi.reader"
    assert not manifest.findall("uses-permission")
    widget = XML.parse(app / "res/layout/atlas_widget.xml").getroot()
    ids = {v.get(a+"id") for v in widget.iter()}
    assert "@+id/home" in ids
    shortcuts = XML.parse(app / "res/xml/shortcuts.xml").getroot()
    actions = []
    for item in shortcuts:
        intent = item.find("intent")
        assert intent.attrib[a+"targetPackage"] == package
        assert intent.attrib[a+"targetClass"] == package+".AtlasActivity"
        sid = item.get(a+"shortcutId")
        assert "@+id/"+sid in ids
        assert intent.get(a+"action") == package+"."+sid.upper()
        actions.append(intent.get(a+"action"))
    java = app / 'java' / package.replace('.', '/')
    execute(*javac, '-d', out / 'tests', java / 'Routes.java', root/'tests/RoutesTest.java')
    execute("java", "-cp", out/'tests', package+".RoutesTest", *actions)

def build(sdk, tools, key, alias):
    bt = sdk / "build-tools" / tools
    android = sdk / "platforms" / ("android-" + target) / "android.jar"
    if not android.is_file() or not (bt/"aapt2").is_file():
        raise SystemExit("Install Android platform " + target + " and Build Tools " + tools)
    if out.exists():
        shutil.rmtree(out)
    generated, classes, dex = out/'generated', out/'classes', out/'dex'
    for directory in (generated, classes, dex, out/'tests'):
        directory.mkdir(parents=True)
    tests()
    resources, base, aligned = out/"compiled.zip", out/"base.apk", out/"aligned.apk"
    execute(bt/"aapt2", "compile", "--dir", app/"res", "-o", resources)
    execute(bt/"aapt2", "link", "-o", base, "--manifest", app/"AndroidManifest.xml",
            "--java", generated, "-I", android, resources)
    boot = os.pathsep.join([str(android), str(bt/"core-lambda-stubs.jar")])
    execute(*javac, "-source", "8", "-target", "8", "-bootclasspath", boot, "-d", classes,
            *sorted((app/"java").rglob("*.java")), *sorted(generated.rglob("*.java")))
    execute(bt/"d8", "--release", "--min-api", minimum, "--lib", android, "--output", dex,
            *sorted(classes.rglob("*.class")))
    with ZipFile(base, 'a', ZIP_DEFLATED) as z:
        for path in sorted(dex.glob("*.dex")):
            z.write(path, path.name)
    execute(bt/"zipalign", "-f", "4", base, aligned)
    if not key:
        print("Unsigned build:", aligned)
        return
    release = out / ("Yazi-Atlasi-Live-" + version + ".apk")
    if not key.is_file():
        raise SystemExit("Signing key not found")
    if not os.getenv("ATLAS_PASSWORD"):
        from getpass import getpass
        os.environ["ATLAS_PASSWORD"] = getpass("Signing password: ")
    try:
        execute(bt/"apksigner", "sign", "--ks", key, "--ks-key-alias", alias,
                "--ks-pass", "env:ATLAS_PASSWORD", "--v4-signing-enabled", "false",
                "--out", release, aligned)
    finally:
        os.environ.pop("ATLAS_PASSWORD", None)
    execute(bt/"apksigner", "verify", "--verbose", "--print-certs", release)
    execute(bt/"zipalign", "-c", "4", release)
    info = execute(bt/"aapt", "dump", "badging", release, capture=True)
    for value in ("name='"+package+"'", "versionName='"+version+"'", "sdkVersion:'"+minimum+"'",
                  "targetSdkVersion:'"+target+"'", "launchable-activity: name='"+package+".AtlasActivity'"):
        assert value in info, value
    assert "uses-permission:" not in info
    with ZipFile(release) as z:
        assert z.testzip() is None
        assert {"AndroidManifest.xml","resources.arsc","classes.dex"} <= set(z.namelist())
        assert not any(n.startswith(("assets/","lib/")) or n.endswith((".p12",".pem",".jks")) for n in z.namelist())
        assert b"https://atlas.example.org/" in z.read("classes.dex")
    print("Verified package, launcher, SDK, alignment, zero permissions and no bundled content.")
    print(release, release.stat().st_size, "bytes")
    print("SHA-256", hashlib.sha256(release.read_bytes()).hexdigest())

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sdk",type=Path,default=os.environ.get("ANDROID_HOME", os.getenv("ANDROID_SDK_ROOT")))
    parser.add_argument("--tools",default="35.0.0")
    parser.add_argument("--key",type=Path,help="Optional PKCS12 release key, outside the source tree")
    parser.add_argument("--alias",default="yazi-atlasi")
    args = parser.parse_args()
    if not args.sdk: sys.exit("Set ANDROID_HOME or provide --sdk")
    build(args.sdk, args.tools, args.key, args.alias)
