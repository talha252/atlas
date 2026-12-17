"""Exercise the built app in a fresh Chromium profile using only local files."""
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class Static(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def copyfile(self, src, dest):
        try:
            super().copyfile(src, dest)
        except (BrokenPipeError, ConnectionResetError):
            # Reloading can cancel a large image while the server is still writing.
            pass


def verify(browser, root, width):
    mobile = width < 600
    context = browser.new_context(
        viewport={"width": width, "height": 850},
        has_touch=mobile,
        is_mobile=mobile,
        permissions=["clipboard-write", "clipboard-read"],
    )
    page = context.new_page()
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.goto(root + "#/item/orkhon/sky")
    if not mobile:
        page.get_by_role("button", name="EN", exact=True).click()
    page.locator(".sky-signs button").nth(3).click()
    info = page.locator(".sky-info")
    expect(info).to_contain_text("U+10C03")
    expect(page.locator(".sign-location")).to_be_visible()
    info.locator("button").click()
    expect(info).to_contain_text("Kopyalandı" if mobile else "Copied")
    assert page.evaluate("navigator.clipboard.readText()") == "𐰃"
    page.locator(".film-mode button").nth(1).click()
    expect(page).to_have_url(root + "#/item/orkhon/sky/p2/s4")
    page.reload()
    expect(page.locator(".sheet img")).to_have_attribute("src", "/orkhon-ink.webp")
    expect(page.locator(".sign-location")).to_be_visible()
    expect(info).to_contain_text("OLD TURKIC LETTER ORKHON I")
    expect(page.locator(".sky-signs button").nth(3)).to_have_attribute("aria-pressed", "true")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.locator(".ms-compare").click()
    expect(page).to_have_url(root + "#/item/irk/sky/p1/s4")
    expect(page.locator(".surface-footer a")).to_have_attribute(
        "href", "https://commons.wikimedia.org/wiki/File:Irk_bitig_06.jpg"
    )
    expect(info).to_contain_text("U+10C03")
    expect(page.locator(".sign-location")).to_be_visible()
    page.go_back()
    expect(page.locator(".sheet img")).to_have_attribute("src", "/orkhon-ink.webp")
    page.wait_for_function("localStorage.getItem('ya.facsimile') === 'ms/orkhon/sky/p2/s4'")
    page.goto(root)
    page.reload()
    expect(info).to_contain_text("U+10C03")
    expect(page.locator(".sheet img")).to_have_attribute("src", "/orkhon-ink.webp")

    # Repeated letters keep independent positions. Missing alignments stay word-level.
    page.goto(root + "#/item/orkhon/blue/p1/s3")
    expect(page.locator(".sky-signs button").nth(2)).to_have_attribute("aria-pressed", "true")
    expect(page.locator(".sign-location")).to_have_count(0)
    page.goto(root + "#/item/orkhon/when")
    expect(page.locator(".sky-signs button")).to_have_count(7)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.goto(root + "#/item/irk/title")
    expect(page.locator(".sky-signs button")).to_have_count(4)
    assert page.locator(".sky-signs button").nth(2).evaluate(
        "el => getComputedStyle(el).marginInlineStart === '12px'"
    )
    page.goto(root + "#/test/orkhon/sky/p2/s4")
    expect(page.locator(".ms-drill")).to_be_visible()
    expect(info).to_have_count(0)
    expect(page.locator(".sign-location")).to_have_count(0)
    page.goto(root + "#/test/birmingham/book")
    expect(page.locator(".text-witness")).to_be_visible()
    expect(page.locator(".ms-drill, .sheet img")).to_have_count(0)
    assert not errors, errors
    context.close()
    print(f"Passed reader checks at {width}px")


if __name__ == "__main__":
    dist = Path(__file__).resolve().parents[1] / "dist"
    assert (dist / "index.html").exists(), "Build the app first with npm run build"
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Static, directory=str(dist))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=os.getenv("CHROME_BIN"))
                for width in [360, 1366]:
                    verify(browser, f"http://127.0.0.1:{server.server_port}/", width)
                browser.close()
        finally:
            server.shutdown()
