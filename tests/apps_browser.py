"""Use the four small apps the way a reader does, on a phone and on a desktop."""
import json
import os
import re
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
        if "muze" not in name:
            page.emulate_media(color_scheme="dark")
            page.wait_for_timeout(250)
            page.screenshot(path=f"{folder}/{name}-dark.png")
            page.emulate_media(color_scheme="light")


def fits(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def tab(page, index):
    page.locator(".tabs button").nth(index).click()
    expect(page.locator(".tabs button").nth(index)).to_have_attribute("aria-current", "page")


CLAUDE = "https://api.anthropic.com/v1/messages"
LINES = [
    {"arabic": "مكتب معلملرى", "latin": "Mekteb mu‘allimleri", "modern": "Mektep muallimleri", "doubtful": ["mu‘allimleri"]},
    {"arabic": "كتاب اوقويور", "latin": "kitâb okuyor", "modern": "kitap okuyor.", "doubtful": []},
]


def stream(lines, stop="end_turn"):
    """The events that Claude sends for one reply."""
    usage = {"input_tokens": 1, "output_tokens": 1}
    message = {"id": "msg_1", "type": "message", "role": "assistant", "model": "m", "content": [],
               "stop_reason": None, "stop_sequence": None, "usage": usage}
    events = [
        {"type": "message_start", "message": message},
        {"type": "content_block_start", "index": 0, "content_block": {"type": "text", "text": ""}},
        {"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": json.dumps({"lines": lines})}},
        {"type": "content_block_stop", "index": 0},
        {"type": "message_delta", "delta": {"stop_reason": stop, "stop_sequence": None}, "usage": usage},
        {"type": "message_stop"},
    ]
    return "".join(f"event: {e['type']}\ndata: {json.dumps(e)}\n\n" for e in events)


def converting(page, root, tag):
    """Read a page with a made-up key. The model's replies are canned, so nothing leaves this machine."""
    key = "sk-ant-test-0123456789abcd"
    replies = [stream([]), stream(LINES, "max_tokens"), stream(LINES)]
    asked = []

    def answer(route):
        asked.append(route.request)
        route.fulfill(status=200, content_type="text/event-stream", headers={"access-control-allow-origin": "*"}, body=replies.pop(0))

    page.route(CLAUDE + "*", answer)
    page.goto(root + "cevir/")
    field = page.locator(".key input")
    go = page.locator(".main-button")
    expect(go).to_be_disabled()
    shot(page, f"{tag}-cevir-key")
    field.fill("sk-proj-not-one-of-ours-000000")
    expect(go).to_be_disabled()
    field.fill(key)
    expect(page.locator(".key [role=status]")).to_contain_text("Claude")
    fits(page)
    go.click()
    expect(page.locator(".row small")).to_contain_text("…abcd")
    tab(page, 1)
    expect(page.locator(".empty")).to_be_visible()
    page.locator(".empty button").click()
    shot(page, f"{tag}-cevir-home")
    fits(page)
    chooser = page.locator("input[data-from=gallery]")
    chooser.set_input_files({"name": "page.jpg", "mimeType": "image/jpeg", "buffer": b"not an image"})
    expect(page.locator("[role=alert]")).to_be_visible()
    chooser.set_input_files(str(Path(__file__).resolve().parents[1] / "public/redhouse.webp"))
    expect(page.locator(".draft > img")).to_be_visible()
    assert not asked, "Nothing is sent before the reader asks for it"
    shot(page, f"{tag}-cevir-draft")
    fits(page)
    go.click()
    expect(page.locator("[role=alert]")).to_contain_text("bulunamadı")
    go.click()
    expect(page.locator("[role=alert]")).to_contain_text("uzun")
    shot(page, f"{tag}-cevir-problem")
    go.click()
    lines = page.locator(".line")
    expect(lines).to_have_count(2)
    expect(page.locator(".line mark")).to_have_text(["mu‘allimleri"])
    request = asked[-1]
    body = request.post_data_json
    assert request.headers["x-api-key"] == key and body["model"] == "claude-opus-5-6"
    assert body["messages"][0]["content"][0]["source"]["data"].startswith("/9j/"), "The picture is sent as a JPEG"
    shot(page, f"{tag}-cevir-page")
    fits(page)
    page.locator(".scan").click()
    expect(page.locator(".scan")).to_have_attribute("data-large", "true")
    fits(page)
    page.locator(".scan").click()
    lines.first.click()
    shot(page, f"{tag}-cevir-edit")
    page.locator("textarea.latin").fill("Mekteb mu‘allimeleri")
    page.locator("form .main-button").click()
    expect(page.locator(".line mark")).to_have_count(0)
    page.context.grant_permissions(["clipboard-read", "clipboard-write"])
    page.locator("section .row").first.click()
    expect(page.locator("section .row small").first).to_have_text("Kopyalandı")
    assert page.evaluate("navigator.clipboard.readText()") == "Mekteb mu‘allimeleri\nkitâb okuyor"
    # The page and its picture are still there after a reload.
    page.reload()
    expect(lines.first).to_contain_text("mu‘allimeleri")
    expect(page.locator(".scan img")).to_be_visible()
    page.go_back()
    expect(page.locator(".draft")).to_have_count(0)
    tab(page, 1)
    expect(page.locator("ul .row")).to_have_count(1)
    shot(page, f"{tag}-cevir-pages")
    page.locator("ul .row").click()
    page.locator("section .row").last.click()
    page.locator("section .row").last.click()
    expect(page.locator(".empty")).to_be_visible()
    tab(page, 0)
    page.locator(".row").click()
    shot(page, f"{tag}-cevir-change-key")
    page.locator(".key input").fill("AIza" + "x" * 35)
    page.locator(".key .main-button").click()
    expect(page.locator(".row small")).to_contain_text("Gemini")
    settings(page, tag, "cevir")
    # Starting over also removes the key.
    expect(page.locator(".key input")).to_have_value("")
    assert page.evaluate("Object.keys(localStorage).filter((k) => k.startsWith('ya.cevir')).length") == 0


def subscribed(page, root, tag):
    """Inside a Claude artifact the app asks Claude through the page, without a key."""
    page.add_init_script("""window.claude = { use: async () => Object.assign(async (input, options) => {
      window.sent = { input, count: options.images.length, types: options.images.map((b) => b.type) }
      if (!window.allowed) { window.allowed = true; throw { code: 'not_granted', message: 'no' } }
      return { text: 'Here: ' + JSON.stringify({ lines: %s }), truncated: false }
    }, { limits: async () => ({ images: { maxCount: 5 } }) }) }""" % json.dumps(LINES))
    page.goto(root + "cevir/")
    expect(page.locator(".key")).to_have_count(0)
    shot(page, f"{tag}-cevir-subscription")
    fits(page)
    page.locator("input[data-from=gallery]").set_input_files(str(Path(__file__).resolve().parents[1] / "public/redhouse.webp"))
    page.locator(".draft .main-button").click()
    expect(page.locator("[role=alert]")).to_contain_text("aboneliğin")
    page.locator(".draft .main-button").click()
    expect(page.locator(".line")).to_have_count(2)
    sent = page.evaluate("window.sent")
    assert sent["count"] > 1 and set(sent["types"]) == {"image/jpeg"} and "overlap" in sent["input"], sent


def settings(page, tag, name):
    tab(page, 2)
    shot(page, f"{tag}-{name}-settings")
    fits(page)
    page.get_by_role("button", name="English").click()
    expect(page.locator(".settings h1")).to_have_text("Settings")
    page.get_by_role("button", name="Türkçe").click()
    if name != "muze":
        light = page.evaluate("getComputedStyle(document.body).backgroundColor")
        page.get_by_role("button", name="Koyu").click()
        assert page.evaluate("getComputedStyle(document.body).backgroundColor") != light
        assert page.locator("meta[name=theme-color]").get_attribute("content") != light
    page.get_by_role("button", name="Büyük").click()
    page.reload()
    expect(page.get_by_role("button", name="Büyük")).to_have_attribute("aria-pressed", "true")
    fits(page)
    # Every tab still fits with large text.
    for index in (0, 1, 2):
        tab(page, index)
        fits(page)
    shot(page, f"{tag}-{name}-settings-dark")
    erase = page.get_by_role("button", name="Baştan başla")
    erase.click()
    page.get_by_role("button", name="Emin misin").click()
    expect(page.locator(".tabs button").first).to_have_attribute("aria-current", "page")


def offline(page, root, tag):
    """After one visit, an app opens without a connection. Only the files it needs are kept."""
    for app, ready in (("oku", ".hero image"), ("ogren", ".now image"), ("muze", "article img"), ("cevir", ".hero img")):
        page.goto(root + app + "/")
        page.wait_for_function("app => navigator.serviceWorker.getRegistration('/' + app + '/').then(r => !!r?.active)", arg=app)
        page.wait_for_function("app => caches.open('yazi-' + app).then(c => c.match('/' + app + '/')).then(r => !!r)", arg=app)
        page.context.set_offline(True)
        page.reload()
        expect(page.locator(ready).first).to_be_attached()
        assert page.evaluate("document.fonts.ready.then(() => document.fonts.check('20px \"Source Serif 4 Variable\"'))")
        page.context.set_offline(False)


def reading(page, root, tag):
    page.goto(root + "oku/")
    parts = page.locator("ol button")
    expect(parts).to_have_count(9)
    tab(page, 1)
    expect(page.locator(".empty")).to_be_visible()
    shot(page, f"{tag}-oku-empty")
    fits(page)
    page.locator(".empty button").click()
    shot(page, f"{tag}-oku-home")
    fits(page)
    page.locator(".main-button").click()
    expect(page.locator(".hint")).to_be_visible()
    words = page.locator(".text button")
    expect(words).to_have_count(12)
    shot(page, f"{tag}-oku")
    words.nth(2).click()
    sheet = page.locator(".sheet")
    expect(sheet.locator("h2")).to_have_text("teŋri")
    expect(sheet.locator(".word p")).to_have_text("gök")
    fits(page)
    shot(page, f"{tag}-oku-word")
    page.locator(".stone rect").nth(1).click()
    expect(sheet.locator("h2")).to_have_text("kök")
    tools = sheet.locator(".tools button")
    for _ in range(7):
        tools.nth(1).click()
    expect(sheet.locator("h2")).to_have_text("ara")
    tools.nth(2).click()
    expect(tools.nth(2)).to_have_attribute("aria-pressed", "true")
    sheet.locator("summary").click()
    expect(sheet.locator("dl")).to_contain_text("Edat")
    shot(page, f"{tag}-oku-details")
    # The same word in another part is one tap away, and the back button returns.
    sheet.locator(".chips button").first.click()
    expect(words).to_have_count(29)
    expect(sheet.locator("h2")).to_have_text("ara")
    # The chosen word stays readable between the pinned picture and the sheet.
    page.wait_for_function("""() => {
      const word = document.querySelector('.text [aria-pressed=true]').getBoundingClientRect()
      return word.top >= document.querySelector('.plate').getBoundingClientRect().bottom - 1
        && word.bottom <= document.querySelector('.sheet').getBoundingClientRect().top + 1 }""")
    page.go_back()
    expect(words).to_have_count(12)
    page.locator("header .icon").click()
    tab(page, 1)
    saved = page.locator(".word-row")
    expect(saved).to_have_count(1)
    shot(page, f"{tag}-oku-saved")
    saved.click()
    expect(sheet.locator("h2")).to_have_text("ara")
    page.go_back()
    tab(page, 0)
    parts.first.click()
    page.locator(".translation summary").click()
    for count in (19, 29, 39, 31, 33, 25, 28, 28):
        page.locator(".next").click()
        expect(words).to_have_count(count)
        expect(page.locator(".translation")).not_to_have_attribute("open", "")
        fits(page)
    page.reload()
    expect(words).to_have_count(28)
    page.locator(".next").click()
    expect(page.locator(".finish .stats b")).to_have_text(["244", "1"])
    shot(page, f"{tag}-oku-finish")
    page.locator(".finish .main-button").click()
    expect(page.locator("ol svg[aria-label=Okundu]")).to_have_count(9)
    shot(page, f"{tag}-oku-home-done")
    settings(page, tag, "oku")
    expect(page.locator("ol svg[aria-label=Okundu]")).to_have_count(0)


PICTURES = {}
GLOSS = {"üze": "yukarıda", "kök": "mavi, gök rengi", "teŋri": "gök", "asra": "aşağıda"}


def answer(page, right=True):
    """Answer the open question. Pictures carry no text, so they are learned from the first correction."""
    choices = page.locator(".choices")
    options = choices.locator("button")
    kind = choices.get_attribute("data-ask")
    target = page.locator("h1").inner_text()
    if kind == "stone":
        pick = PICTURES.get(target, 0)
    else:
        known = GLOSS.values() if kind == "meaning" else GLOSS
        pick = next(i for i, text in enumerate(options.all_inner_texts()) if (text in known) == right)
    options.nth(pick).click()
    page.locator(".main-button").click()
    correct = page.locator("[role=status]").inner_text().startswith("Doğru!")
    if kind == "stone":
        PICTURES[target] = options.evaluate_all("all => all.findIndex((x) => x.dataset.result === 'right')")
    page.locator(".main-button").click()
    return correct


def learning(page, root, tag):
    page.goto(root + "ogren/")
    go = page.locator(".main-button")
    expect(page.locator("ol button")).to_have_count(30)
    fits(page)
    shot(page, f"{tag}-ogren-home")
    tab(page, 1)
    expect(page.locator(".empty")).to_be_visible()
    tab(page, 0)
    go.click()
    expect(page.locator("h1")).to_have_text("üze")
    page.locator("summary").click()
    expect(page.locator("dl")).to_be_visible()
    shot(page, f"{tag}-ogren")
    fits(page)
    go.click()
    go.click()
    expect(page.locator(".choices button")).to_have_count(3)
    expect(go).to_be_disabled()
    shot(page, f"{tag}-ogren-meaning")
    # A mistake shows the right meaning and brings the word back at the end.
    assert not answer(page, right=False)
    kinds = set()
    asked = 0
    misses = 1
    while page.locator(".finish").count() == 0:
        if page.locator(".choices").count():
            kind = page.locator(".choices").get_attribute("data-ask")
            if kind not in kinds:
                shot(page, f"{tag}-ogren-{kind}")
                fits(page)
            kinds.add(kind)
            asked += 1
            correct = answer(page)
            assert correct or kind == "stone"
            misses += not correct
        else:
            go.click()
    assert kinds == {"meaning", "stone", "reading"}, kinds
    assert asked == 7 + misses, (asked, misses)
    expect(page.locator(".finish li")).to_have_count(4)
    shot(page, f"{tag}-ogren-done")
    page.locator(".finish .second-button").click()
    expect(page.locator("svg[aria-label=Bitti]")).to_have_count(1)
    expect(page.locator(".now p b")).to_have_text("4 / 120")
    shot(page, f"{tag}-ogren-home-review")
    # Reviewing a missed word correctly takes it off the list.
    review = page.locator(".card > .row")
    before = int(re.search(r"(\d) sözcük", review.inner_text())[1])
    review.click()
    assert page.locator(".choices").get_attribute("data-ask") == "meaning"
    assert answer(page)
    page.locator("header .icon, .finish button").click()
    expect(page.locator(".now")).to_be_visible()
    if before > 1:
        expect(review).to_contain_text(f"{before - 1} sözcük")
    else:
        expect(review).to_have_count(0)
    go.click()
    expect(page.locator("h1")).to_have_text("yağız")
    page.reload()
    expect(page.locator("h1")).to_have_text("yağız")
    page.locator("header .icon").click()
    tab(page, 1)
    expect(page.locator(".words > li")).to_have_count(4)
    shot(page, f"{tag}-ogren-words")
    settings(page, tag, "ogren")
    expect(page.locator(".now p b")).to_have_text("0 / 120")


def museum(page, root, tag):
    page.goto(root + "muze/")
    dots = page.locator(".explore nav button")
    expect(dots).to_have_count(6)
    shown = page.locator("article[aria-hidden=false]")
    for i, marks in enumerate((3, 5, 3, 12, 4, 5)):
        dots.nth(i).click()
        expect(dots.nth(i)).to_have_attribute("aria-current", "true")
        expect(shown).to_have_count(1)
        page.wait_for_function("i => { const r = document.querySelector('.rail'); return Math.abs(r.scrollLeft - i * r.clientWidth) < 2 }", arg=i)
        assert shown.locator("img").evaluate("img => img.decode().then(() => img.naturalWidth > 1000)")
        shot(page, f"{tag}-muze-{i}")
        shown.locator(".main-button").click()
        expect(page.locator(".marks button")).to_have_count(marks)
        shot(page, f"{tag}-muze-{i}-close")
        page.locator(".marks button").nth(1).click()
        expect(page.locator(".close rect.on")).to_have_count(1)
        # The chosen detail ends up inside the picture, not under the text.
        page.wait_for_function("""() => {
          const a = document.querySelector('.close rect.on').getBoundingClientRect()
          const b = document.querySelector('.close svg:not(.lucide)').getBoundingClientRect()
          return Math.abs((a.left + a.right) - (b.left + b.right)) < 4 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1 }""")
        shot(page, f"{tag}-muze-{i}-detail")
        fits(page)
        page.locator(".tools button").last.click()
        expect(page.locator(".marks")).to_be_visible()
        page.go_back()
        expect(dots.nth(i)).to_have_attribute("aria-current", "true")
    page.reload()
    expect(dots.nth(5)).to_have_attribute("aria-current", "true")
    page.wait_for_function("document.querySelector('.rail').scrollLeft > 0")
    shown.locator(".picture").click(position={"x": 200, "y": 90})
    expect(shown.locator(".story")).to_be_hidden()
    tab(page, 1)
    expect(page.locator(".overview li")).to_have_count(6)
    shot(page, f"{tag}-muze-all")
    page.locator(".overview li button").nth(1).click()
    expect(dots.nth(1)).to_have_attribute("aria-current", "true")
    fits(page)
    settings(page, tag, "muze")
    expect(dots.nth(0)).to_have_attribute("aria-current", "true")


if __name__ == "__main__":
    dist = Path(__file__).resolve().parents[1] / "dist"
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Static, directory=str(dist))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        root = f"http://127.0.0.1:{server.server_port}/"
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=os.getenv("CHROME_BIN"))
            for tag, width, height in (("phone", 360, 740), ("desktop", 1366, 800)):
                for app in (reading, learning, museum, converting, subscribed, offline):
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
                print(f"Passed the four apps at {width}px")
            browser.close()
        server.shutdown()
