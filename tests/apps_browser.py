"""Use the three small apps the way a reader does, on a phone and on a desktop."""
import os
import threading
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from reader_browser import Static


def shot(page, name):
    if folder := os.getenv("SHOTS"):
        page.wait_for_timeout(500)
        page.screenshot(path=f"{folder}/{name}.png")


def fits(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def reading(page, root, tag):
    page.goto(root + "oku/")
    words = page.locator(".text button")
    expect(words).to_have_count(12)
    shot(page, f"{tag}-oku")
    words.nth(2).click()
    sheet = page.locator(".sheet")
    expect(sheet.locator("h2")).to_have_text("teŋri")
    expect(sheet.locator("p")).to_have_text("gök")
    fits(page)
    shot(page, f"{tag}-oku-word")
    page.locator(".stone rect").nth(1).click()
    expect(sheet.locator("h2")).to_have_text("kök")
    sheet.locator(".main-button").click()
    expect(sheet).to_have_count(0)
    page.locator("nav .main-button").click()
    expect(words).to_have_count(19)
    page.reload()
    expect(words).to_have_count(19)
    page.locator(".lang").click()
    expect(page.locator("h1")).to_have_text("Kül Tigin Inscription")
    page.locator(".lang").click()
    for count in (29, 39, 31, 33, 25, 28, 28):
        page.locator("nav .main-button").click()
        expect(words).to_have_count(count)
        fits(page)
    page.locator("nav .main-button").click()
    expect(words).to_have_count(12)


def learning(page, root, tag):
    page.goto(root + "ogren/")
    go = page.locator(".main-button")
    options = page.locator(".choices button")
    expect(page.locator("h1")).to_have_text("üze")
    shot(page, f"{tag}-ogren")
    go.click()
    expect(page.locator("h1")).to_have_text("kök")
    go.click()
    expect(options).to_have_count(3)
    expect(go).to_be_disabled()
    # A mistake shows the right meaning and brings the word back at the end.
    options.filter(has_not_text="mavi").first.click()
    go.click()
    expect(page.locator("[role=status]")).to_contain_text("mavi")
    shot(page, f"{tag}-ogren-wrong")
    fits(page)
    go.click()
    answers = {"yukarıda", "mavi, gök rengi", "gök", "aşağıda"}
    asked = 0
    while page.locator(".done").count() == 0:
        if options.count():
            asked += 1
            texts = options.all_inner_texts()
            options.nth(next(i for i, text in enumerate(texts) if text in answers)).click()
            go.click()
            expect(page.locator("[role=status]")).to_have_text("Doğru!")
        go.click()
    assert asked == 6, asked
    expect(page.locator(".done li")).to_have_count(4)
    shot(page, f"{tag}-ogren-done")
    go.click()
    expect(page.locator("h1")).to_have_text("yağız")
    page.reload()
    expect(page.locator("h1")).to_have_text("yağız")


def museum(page, root, tag):
    page.goto(root + "muze/")
    dots = page.locator("nav button")
    expect(dots).to_have_count(6)
    for i in range(6):
        dots.nth(i).click()
        expect(dots.nth(i)).to_have_attribute("aria-current", "true")
        shown = page.locator("article[aria-hidden=false]")
        expect(shown).to_have_count(1)
        page.wait_for_function("i => { const r = document.querySelector('.rail'); return Math.abs(r.scrollLeft - i * r.clientWidth) < 2 }", arg=i)
        assert shown.locator("img").evaluate("img => img.decode().then(() => img.naturalWidth > 1000)")
        shot(page, f"{tag}-muze-{i}")
    page.reload()
    expect(dots.nth(5)).to_have_attribute("aria-current", "true")
    page.wait_for_function("document.querySelector('.rail').scrollLeft > 0")
    page.locator("article[aria-hidden=false] .picture").click(position={"x": 40, "y": 90})
    expect(page.locator("article[aria-hidden=false] .story")).to_be_hidden()
    fits(page)


if __name__ == "__main__":
    dist = Path(__file__).resolve().parents[1] / "dist"
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Static, directory=str(dist))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        root = f"http://127.0.0.1:{server.server_port}/"
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=os.getenv("CHROME_BIN"))
            for tag, width, height in (("phone", 360, 740), ("desktop", 1366, 800)):
                for app in (reading, learning, museum):
                    phone = width < 600
                    with browser.new_context(viewport={"width": width, "height": height},
                                             is_mobile=phone, has_touch=phone) as context:
                        page = context.new_page()
                        page.set_default_timeout(5000)
                        errors = []
                        page.on("pageerror", lambda e: errors.append(str(e)))
                        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
                        app(page, root, tag)
                        assert not errors, errors
                print(f"Passed the three apps at {width}px")
            browser.close()
        server.shutdown()
