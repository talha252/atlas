"""Exercise the built app in a fresh Chromium profile using only local files."""
import json
import os
import threading
from datetime import datetime, timedelta, timezone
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


def unfold(page, selector):
    """Open a folded section the way a reader does. Leave an open one alone."""
    fold = page.locator(selector)
    if fold.get_attribute("open") is None:
        fold.locator("> summary").click()


def finish_tour(page, destination=None):
    """Exercise the demo controls without changing any personal study state."""
    guide = page.locator("dialog.atlas-guide")
    state = "() => Object.entries(localStorage).sort()"
    origin = destination or page.url

    def step(number):
        expect(guide.locator(f".tour-step[data-step='{number}']")).to_be_visible()
        assert guide.evaluate("el => el.scrollWidth <= el.clientWidth + 1")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    step(1)
    before = page.evaluate(state)
    words = guide.locator(".tour-word")
    expect(words).to_have_count(3)
    words.nth(1).click()
    guide.locator(".tour-next").click()
    step(2)
    guide.locator(".tour-back").click()
    step(1)
    guide.locator(".tour-next").click()
    step(2)
    aids = guide.locator(".reading-aids button[data-aid]")
    expect(aids).to_have_count(4)
    translation = guide.locator('button[data-aid="translation"]')
    previous = translation.get_attribute("aria-pressed")
    translation.click()
    expect(translation).to_have_attribute("aria-pressed", "false" if previous == "true" else "true")
    guide.locator(".tour-next").click()
    step(3)
    zones = guide.locator(".tour-zone")
    expect(zones).to_have_count(3)
    zones.first.click()
    zones.last.click()
    guide.locator(".tour-next").click()
    step(4)
    guide.locator(".tour-bookmark").click()
    guide.locator(".tour-next").click()
    expect(guide).to_be_hidden()
    expect(page).to_have_url(origin)
    assert page.evaluate(state) == before


def guided_tour(browser, root, width):
    mobile = width < 600
    with browser.new_context(
        viewport={"width": width, "height": 740 if mobile else 850},
        has_touch=mobile, is_mobile=mobile,
    ) as fresh:
        page = fresh.new_page()
        page.set_default_timeout(5000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        guide = page.locator("dialog.atlas-guide")
        page.goto(root + "#/start")
        expect(page.locator(".room-resume")).to_be_visible()
        expect(guide).to_have_count(0)
        page.locator(".room-docs a").click()
        guide.locator(".tour-replay").click()
        # The guide route returns to Home when the tour closes.
        finish_tour(page, root + "#/start")
        page.locator(".guide-launch").click()
        expect(guide.locator(".tour-replay")).to_be_visible()
        topics = guide.locator("details.guide-topic")
        expect(topics.first).to_be_visible()
        closed = guide.locator("details.guide-topic:not([open]) summary").first
        closed.click()
        expect(guide.locator("details.guide-topic[open] summary").first).to_be_visible()
        guide.locator(".guide-close").click()
        expect(guide).to_be_hidden()
        assert not errors, errors
        print(f"Verified the interactive tour, local settings, guide topics and completion at {width}px")


def course(page, root, mobile):
    page.goto(root)
    guide = page.locator("dialog.atlas-guide")
    expect(guide).to_have_count(0)
    expect(page.locator(".room-resume")).to_have_attribute("href", "#/line/orkhon/above")
    expect(page.locator(".resume-action")).to_have_text("Yazıtı oku")
    nav = page.locator(".mobile-nav nav" if mobile else ".navwrap nav")
    expect(nav.locator("a")).to_have_count(4)
    expect(page.locator(".room-feature")).to_have_attribute("href", "#/leaf/tugra/1")
    expect(page.locator(".work-shelf a")).to_have_count(4)
    page.locator(".room-feature").click()
    expect(page.locator(".folio-paper rect")).to_have_count(4)
    page.locator(".folio-tokens button").nth(2).click()
    expect(page.locator(".folio-answer")).to_contain_text("tuğ")
    page.locator(".folio-modes button").last.click()
    page.locator(".folio-tokens button").nth(1).click()
    expect(page.locator(".folio-answer")).to_contain_text("Bir daha dene")
    page.locator(".folio-tokens button").first.click()
    page.locator(".folio-next").click()
    page.locator(".brand").click()
    expect(page.locator(".room-resume")).to_have_attribute("href", "#/leaf/tugra/2")
    expect(page.locator(".room-feature")).to_have_attribute("href", "#/leaf/rosetta/1")
    page.reload()
    expect(page.locator(".room-feature")).to_have_attribute("href", "#/leaf/greek/1")
    page.locator(".shelf-title a").click()
    expect(page.locator(".work-shelf a")).to_have_count(33)
    expect(page.locator(".work-shelf a:not([data-work^='book-'])")).to_have_count(20)
    if mobile:
        page.locator(".medium-select select").select_option("ms")
    else:
        page.locator(".library-filters a[href='#/collection/ms']").click()
    page.locator(".work-shelf a[href^='#/leaf/greek/']").click()
    page.locator(".folio-tokens button").last.click()
    page.locator(".folio-translation a").click()
    expect(page.locator(".folio-answer h2")).to_have_text("verbum")
    page.locator(".folio-translation a").click()
    expect(page.locator(".folio-answer h2")).to_have_text("logos")
    page.locator(".search-btn").click()
    search = page.locator(".findinput input")
    search.fill("sonmez")
    search.press("Enter")
    expect(page.locator(".folio-answer h2")).to_have_text("sönmez")
    assert page.locator(".folio-tokens").get_attribute("dir") == "rtl"
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    nav.locator("a[href='#/read']").click()
    page.locator(".study-options a[href='#/course']").click()
    expect(page.locator(".course-challenge")).to_be_visible()
    if not mobile:
        page.get_by_role("button", name="EN", exact=True).click()
    signs = page.locator(".course-signs button")
    options = page.locator(".course-choices button")
    proceed = page.locator(".course-action")
    feedback = page.locator(".course-feedback")

    def advance():
        expect(feedback).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        proceed.click()

    expect(signs).to_have_count(4)
    assert signs.first.bounding_box()["x"] > signs.last.bounding_box()["x"]
    page.locator(".course-hint-btn").click()
    page.locator(".course-region button").first.click()
    expect(signs.first).to_have_class("hit")
    advance()
    signs.nth(1).click()
    advance()
    field = page.locator(".course input")
    field.fill("tengri")
    page.reload()
    expect(field).to_have_value("tengri")
    field.press("Enter")
    expect(feedback).to_contain_text("tengri")
    expect(feedback.locator("strong")).to_have_text("teŋri")
    advance()
    for index in (1, 2):
        options.nth(index).click()
        advance()
    blocks = page.locator(".course-blocks button")
    blocks.first.click()
    page.locator(".course-assembly button").click()
    for index in (1, 2, 0):
        blocks.nth(index).click()
    proceed.click()
    expect(feedback.locator("strong")).to_have_text("kılın · tuk · da")
    advance()
    options.first.click()
    advance()
    expect(page.locator(".course-fragment svg image")).to_have_count(2)
    options.nth(1).click()
    page.locator(".course-fragment .course-deep").last.click()
    expect(page).to_have_url(root + "#/item/irk/sky")
    expect(page.locator(".sheet img")).to_be_visible()
    page.goto(root + "#/course")
    expect(feedback).to_contain_text("ä")
    advance()
    options.nth(2).click()
    advance()
    expect(page.locator(".course-stats > div")).to_have_count(4)
    retry = page.locator(".course-buttons button.primary")
    expect(retry).to_contain_text("1")
    retry.click()
    expect(page.locator(".course-kicker")).to_contain_text("1 / 1")
    signs.first.click()
    advance()
    expect(page.locator(".course-stats b").first).to_have_text("0 / 1")
    expect(retry).to_have_count(0)
    expect(page.locator(".course-buttons a")).to_have_attribute("href", "#/practice/orkhon")
    expect(page.locator(".course-end details")).to_have_count(1)
    page.locator(".review-switch button").click()
    expect(page.locator(".course-end details")).to_have_count(9)
    page.locator(".course-end details summary").nth(2).click()
    expect(page.locator(".review-answer").nth(2)).to_contain_text("tengri")
    expect(page.locator(".review-answer").nth(2)).to_contain_text("teŋri")
    page.locator(".review-switch button").click()
    expect(page.locator(".course-end details")).to_have_count(1)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    page.locator(".course .solo-cta").click()
    expect(page).to_have_url(root + "#/course/continuation")
    expect(page.locator(".course-kicker")).to_contain_text("1 / 7")
    options.nth(1).click()
    advance()
    expect(page.locator(".course-originals bdi")).to_have_count(2)
    expect(page.locator(".course-originals svg")).to_have_count(0)
    page.locator(".course-hint-btn").click()
    page.reload()
    expect(page.locator(".course-hint")).to_be_visible()
    options.nth(2).click()
    advance()
    field.fill("kagan")
    page.goto(root + "#/read")
    chapter = page.locator(".study-options a[href='#/course/continuation']")
    expect(chapter).to_contain_text("3 / 7")
    chapter.click()
    expect(field).to_have_value("kagan")
    field.press("Enter")
    expect(feedback.locator("strong")).to_have_text("kağan")
    advance()
    for index in (0, 1, 2, 0):
        options.nth(index).click()
        advance()
    expect(page.locator(".course-stats > div")).to_have_count(4)
    expect(page.locator(".course-buttons a")).to_have_attribute("href", "#/practice/orkhon-e3")
    expect(page.locator(".course .solo-cta")).to_have_attribute("href", "#/independent")
    expect(retry).to_contain_text("1")
    page.goto(root + "#/course")
    expect(page.locator(".course-stats b").first).to_have_text("0 / 1")


def practice(page, root, mobile):
    page.goto(root + "#/practice/orkhon")
    field = page.locator("#line-input")
    expect(field).to_be_visible()
    expect(page.locator(".line-plate")).to_be_visible()
    expect(page.locator(".line-hint,.line-verdict,.line-signs")).to_have_count(0)
    assert not page.get_by_text("üze", exact=True).count()
    page.locator(".line-switch button").nth(1).click()
    expect(page.locator(".line-worn")).to_be_visible()
    page.locator(".line-switch button").first.click()
    page.locator(".line-help button").first.click()
    expect(page.locator(".line-hint")).to_contain_text("𐰇𐰔𐰀")
    page.locator(".line-help button").first.click()
    field.fill("uz")
    page.reload()
    expect(field).to_have_value("uz")
    expect(page.locator(".line-hint")).to_contain_text("yukarıda" if mobile else "above")
    for i, value in enumerate(["uze", "kök", "tengri", "asra", "yagiz", "", "kilindukda",
                               "ikin", "ara", "kisi", "ogli", "kilinmis"]):
        if value:
            field.fill(value)
            field.press("Enter")
        else:
            page.locator(".line-help button").last.click()
        expect(page.locator(".line-verdict")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        if i == 2:
            expect(page.locator(".line-reading")).to_contain_text("tengri")
            expect(page.locator(".line-reading strong")).to_have_text("teŋri")
            page.locator(".line-signs button").last.click()
            page.locator(".line-switch button").nth(1).click()
            page.reload()
            expect(page.locator(".line-crop [data-sign='3']")).to_be_visible()
            page.locator(".line-answer .line-detail").click()
            expect(page).to_have_url(root + "#/item/orkhon/sky/p2/s4")
            expect(page.locator(".sky-info")).to_contain_text("U+10C03")
            page.locator(".line-link").click()
            expect(page.locator(".line-crop [data-sign='3']")).to_be_visible()
        if i == 6:
            expect(page.locator(".line-alt")).to_contain_text("kılındukda")
            expect(page.locator(".line-signs button")).to_have_count(7)
        page.locator(".line-next").click()
    expect(page.locator(".line-row")).to_have_count(12)
    expect(page.locator(".line-script a")).to_have_count(12)
    expect(page.locator(".line-script a").nth(2)).to_have_attribute("href", "#/item/orkhon/sky")
    assert page.locator(".line-script a").nth(0).bounding_box()["x"] > page.locator(
        ".line-script a").nth(1).bounding_box()["x"]
    page.locator(".line-reread button").click()
    expect(page.locator(".line-summary h2,.line-row")).to_have_count(0)
    expect(page.locator(".line-script a").first).to_have_text("𐰇𐰔𐰀")
    assert "teŋri" not in page.locator(".line-summary").inner_text()
    page.locator(".line-reread button").click()
    expect(page.locator(".line-actions .primary")).to_contain_text("2")
    page.locator(".line-actions .primary").click()
    expect(page.locator(".line-step")).to_contain_text("1 / 2")
    expect(page.locator(".line-hint")).to_have_count(0)
    for word in ("üze", "yer"):
        field.fill(word)
        field.press("Enter")
        expect(page.locator(".line-verdict")).to_be_visible()
        page.locator(".line-next").click()
    expect(page.locator(".line-row")).to_have_count(2)
    expect(page.locator(".line-actions .primary")).to_have_count(0)
    page.locator(".line-actions .line-detail").click()
    expect(page.locator(".line-row")).to_have_count(12)
    page.locator(".line-actions .ghost").click()
    expect(page.locator(".line-step")).to_contain_text("1 / 12")
    expect(field).to_have_value("")
    page.locator(".line-keys button").first.click()
    expect(field).to_have_value("ŋ")


def independent(page, root, mobile):
    # Fixed browser time checks the gate, never a claim of learning after a week.
    initial = datetime(2026, 12, 17, 10, tzinfo=timezone.utc)
    page.clock.set_fixed_time(initial)
    page.goto(root + "#/course")
    page.locator(".reading-links .solo-link").click()
    expect(page).to_have_url(root + "#/independent")
    buttons = page.locator(".solo-row button")
    second = page.locator(".solo-tabs button").last
    expect(second).to_be_disabled()
    expect(buttons).to_have_count(5)
    assert 'buluŋ' not in page.locator(".solo").inner_text()
    assert 'tüzsüz' not in page.locator(".solo").inner_text()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    buttons.last.click()
    fields = page.locator(".solo-form input")
    expect(fields).to_have_count(5)
    fields.first.fill("tort")
    page.locator(".solo-zoom button").click()
    page.reload()
    expect(fields.first).to_have_value("tort")
    expect(page.locator(".solo-zoom bdi")).to_be_visible()
    page.get_by_role("button", name="EN" if mobile else "TR", exact=True).click()
    expect(fields.first).to_have_value("tort")
    page.get_by_role("button", name="TR" if mobile else "EN", exact=True).click()
    fields.nth(1).fill("boling")
    fields.nth(3).fill("yagi")
    # A shorter viewport than its viewBox would expose neighboring text.
    def cropped(svg):
        return svg.evaluate("""el => {
            const rect = el.getBoundingClientRect()
            const box = el.viewBox.baseVal
            return rect.height > 0 && Math.abs(rect.width - rect.height * box.width / box.height) < 1
        }""")
    assert cropped(page.locator(".solo-detail svg"))
    fields.nth(4).fill("ermis")
    page.locator(".solo-form button").click()
    page.reload()
    expect(fields).to_have_count(0)
    assert 'buluŋ' not in page.locator(".solo").inner_text()
    expect(page.locator(".solo-options")).to_have_count(0)
    expect(page.locator(".solo-sense")).to_contain_text("tort")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.locator(".solo-sense button").first.click()
    page.reload()
    expect(page.locator(".solo-sense")).to_have_count(0)
    page.locator(".solo-options button").nth(1).click()
    expect(page.locator(".solo-skills > div")).to_have_count(4)
    exported = page.locator(".solo-export[download]").get_attribute("href")
    from urllib.parse import unquote
    report = json.loads(unquote(exported.split(",", 1)[1]))
    assert len(report["passages"]) == 1 and report["graded"] is False
    first = report["passages"][0]["first"]
    assert not first["unaidedFirst"] and first["skills"]["meaning"]["matched"]
    expect(page.locator(".solo-skills")).to_contain_text("4 / 5")
    expect(page.locator(".solo-report")).to_contain_text("buluŋ")
    assert all(cropped(svg) for svg in page.locator(".solo-mini svg").all())
    expect(second).to_be_disabled()
    page.locator(".solo-review button").nth(1).click()
    expect(page.locator(".solo-signs")).to_contain_text("U+10C2D")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.locator(".solo-report .primary").click()
    buttons.first.click()
    page.locator(".solo-form button").click()
    page.locator(".solo-sense button").last.click()
    page.locator(".solo-options button").last.click()
    expect(page.locator(".solo-skills")).to_contain_text("0 / 5")
    drills = page.locator(".practice-skill")
    expect(drills).to_have_count(4)
    page.locator(".solo-report .solo-flex button").click()
    expect(drills).to_have_count(1)
    saved = "() => Object.entries(localStorage).filter(([k]) => k.startsWith('ya.course.') || k.startsWith('ya.independent.')).sort()"
    baseline = page.evaluate(saved)
    drills.first.click()
    modal = page.locator("dialog.skill-review")
    expect(modal).to_be_visible()
    modal.locator("input").fill("kagan")
    modal.locator("input").press("Enter")
    expect(modal.locator(".course-feedback strong")).to_have_text("kağan")
    assert modal.evaluate("el => el.scrollWidth <= el.clientWidth + 1")
    modal.locator(".course-action").click()
    expect(modal).to_have_count(0)
    assert page.evaluate(saved) == baseline
    expect(page.locator(".solo-skills")).to_contain_text("4 / 5")
    page.clock.set_fixed_time(initial + timedelta(days=7) - timedelta(seconds=1))
    page.reload()
    expect(second).to_be_disabled()
    page.clock.set_fixed_time(initial + timedelta(days=7))
    page.reload()
    expect(second).to_be_enabled()
    page.goto(root + "#/read")
    page.locator(".study-options a[href='#/independent/resume']").click()
    expect(second).to_have_attribute("aria-pressed","true")
    expect(buttons).to_have_count(4)
    buttons.last.click()
    for i, value in enumerate(["begleri", "boduni", "tuzsuz", "ucun"]):
        fields.nth(i).fill(value)
    page.locator(".solo-form button").click()
    page.locator(".solo-sense button").nth(2).click()
    page.locator(".solo-options button").first.click()
    exported = page.locator(".solo-export[download]").get_attribute("href")
    records = json.loads(unquote(exported.split(",", 1)[1]))["passages"]
    assert len(records) == 2 and records[0]["first"] == first
    assert records[0]["latestRetry"]["skills"]["meaning"]["skipped"]
    assert records[1]["first"]["skills"]["meaning"]["matched"]
    expect(page.locator(".solo-skills")).to_contain_text("4 / 4")
    expect(page.locator(".solo-report")).to_contain_text("tüzsüz")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def recovery(page, root):
    page.goto(root + "#/notes")
    picker = page.locator(".jn-backup input[type=file]")
    expect(picker).to_have_count(1)
    # A first visit through a saved link should never block the requested tool.
    expect(page.locator("dialog.atlas-guide")).to_be_hidden()
    sample = {
        "format": "yazi-atlasi", "version": 1, "collection": "0.1.0",
        "notes": [{"id": "ms/birmingham/book", "text": "كِتَابِ"}],
        "bookmarks": ["ms/orkhon/sky"],
        "attempts": [
            {"uid": "sample-" + str(i), "id": key, "checkIndex": 0, "correct": i == 1,
             "assisted": i == 0, "at": 1790000000000 + i}
            for i, key in enumerate(["aga", "ms/orkhon/sky"])
        ],
    }

    def upload(data):
        picker.set_input_files({
            "name": "synthetic.json", "mimeType": "application/json",
            "buffer": json.dumps(data).encode(),
        })

    def stored():
        return page.evaluate("""async () => {
          const db = await new Promise((resolve,reject)=>{
            const r = indexedDB.open('keyval-store')
            r.onsuccess=()=>resolve(r.result)
            r.onerror=()=>reject(r.error)
          })
          const store=db.transaction('keyval').objectStore('keyval')
          const result=await Promise.all(['','/rollback'].map(suffix=>new Promise((resolve,reject)=>{
            const r=store.get('yazi-atlasi/journal/v1'+suffix)
            r.onsuccess=()=>resolve(r.result??null)
            r.onerror=()=>reject(r.error)
          })))
          db.close()
          return result
        }""")

    def restore(data, fail=False):
        previous = stored()
        upload(data)
        confirm = page.locator(".jn-preview .jn-confirm")
        expect(confirm).to_be_visible()
        assert stored() == previous
        confirm.click()
        expect(page.locator(".jn-backup .jn-alert" if fail else ".jn-ok")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.reload()
        expect(picker).to_have_count(1)

    assert stored() == [None, None]
    empty = {**sample, "notes": [], "bookmarks": [], "attempts": []}
    for _ in range(2):
        restore(sample)
        assert stored() == [sample, empty]
        expect(page.locator(".jn-note p")).to_have_text(["كِتَابِ"])
    page.locator('.jn-record a[href="#/item/orkhon/sky"]').first.click()
    expect(page.locator(".sky-signs button")).to_have_count(4)
    page.goto(root + "#/notes")
    # Reading a restored bookmark adds a new v2 event. A v1 import must preserve it.
    before_merge, prior_snapshot = stored()
    assert prior_snapshot == empty
    event, = before_merge["learning"]
    assert event["uid"] and isinstance(event["at"], int)
    assert event == {
        "uid": event["uid"], "at": event["at"], "kind": "read", "id": "orkhon/sky",
        "layer": 0, "mask": 15, "sign": -1,
    }
    assert before_merge == {**sample, "version": 2, "learning": [event]}
    conflict = {**sample, "notes": [{"id": "ms/birmingham/book", "text": "كتاب · 𐰃"}]}
    restore(conflict)
    merged = {**before_merge, "notes": sample["notes"] + conflict["notes"]}
    assert stored() == [merged, before_merge]
    expect(page.locator(".jn-note p")).to_have_text(["كِتَابِ", "كتاب · 𐰃"])
    with page.expect_download() as download:
        page.locator(".jn-rollback").click()
    assert json.loads(download.value.path().read_text()) == before_merge
    upload({**sample, "version": 42})
    expect(page.locator(".jn-backup .jn-alert")).to_be_visible()
    assert stored() == [merged, before_merge]
    # Abort after writing the snapshot, then simulate a mismatched readback.
    # Each reload removes the temporary interception from this clean profile.
    for mode in ("abort", "mismatch"):
        page.evaluate("""mode=>{
          const put=IDBObjectStore.prototype.put
          IDBObjectStore.prototype.put=function(value,key) {
            if (key==='yazi-atlasi/journal/v1') {
              if(mode==='abort') { this.transaction.abort(); return }
              value={...value,notes:[]}
            }
            return put.call(this,value,key)
          }
        }""", mode)
        restore({**sample, "bookmarks": ["tengri"]}, fail=True)
        assert stored() == [merged, before_merge]
    print("Verified two restores, conflict, download, invalid input, abort and mismatched write")

    # A preview belongs to the state the reader actually approved.
    incoming = {**empty, "bookmarks": ["tengri"]}
    upload(incoming)
    expect(page.locator(".jn-preview")).to_be_visible()
    other = page.context.new_page()
    other.set_default_timeout(5000)
    other.goto(root + "#/notes")
    target = other.locator(".jn-record").filter(has=other.locator(".jn-note"))
    target.locator(".jn-actions button").last.click()
    # The editor replaces the note display until Save is clicked.
    other.locator(".jn-editor textarea").fill("𐰃 · yeni not")
    other.locator(".jn-editor .jn-confirm").click()
    expect(target.locator(".jn-note p")).to_have_text(["𐰃 · yeni not", "كتاب · 𐰃"])
    edited = {**merged, "notes": [
        {"id": "ms/birmingham/book", "text": "𐰃 · yeni not"}, *conflict["notes"]
    ]}
    assert stored() == [edited, before_merge]
    page.locator(".jn-preview .jn-confirm").click()
    expect(page.locator(".jn-stale")).to_be_visible()
    expect(page.locator(".jn-ok")).to_have_count(0)
    assert stored() == [edited, before_merge]
    page.reload()
    expect(page.locator(".jn-note p")).to_have_text(["𐰃 · yeni not", "كتاب · 𐰃"])
    restore(incoming)
    assert stored() == [{**edited, "bookmarks": ["ms/orkhon/sky", "tengri"]}, edited]
    other.close()
    # Replay on a real, populated v2 notebook. Neither the notebook nor its
    # pre-merge recovery copy should gain a demo bookmark or a history event.
    baseline = stored()
    page.locator(".guide-launch").click()
    page.locator("dialog.atlas-guide .tour-replay").click()
    finish_tour(page)
    assert stored() == baseline
    print("Verified two-tab conflict, refusal, rollback preservation and successful retry")


def reading_aid(page, key):
    unfold(page, ".aids-menu")
    return page.locator(f'.reading-aids button[data-aid="{key}"]')


def resume_reader(page, root, mobile):
    """Verify the actual viewer and its camera after switching documents."""
    address = "#/item/orkhon/sky/p2/s4"
    page.goto(root + address)
    expect(page.locator(".sky-info")).to_contain_text("U+10C03")
    viewport = page.locator(".glass")
    pct = page.locator(".pct")
    expect(pct).not_to_have_text("100%")
    before = pct.inner_text()
    viewport.press("-")
    expect(pct).not_to_have_text(before)
    viewport.press("ArrowLeft")
    zoom = pct.inner_text()
    page.wait_for_function("""() => {
      const k=Object.keys(localStorage).find(x=>x.endsWith('.view.orkhon.orkhon-ink'))
      return k && JSON.parse(localStorage[k]).address === location.hash
    }""")
    page.reload()
    expect(pct).to_have_text(zoom)
    expect(page.locator(".sky-info")).to_contain_text("U+10C03")
    page.locator(".ms-strip a[href^='#/item/irk/']").click()
    expect(page.locator(".ms-page")).to_have_attribute("data-object", "irk")
    page.locator(".ms-title button").click()
    page.locator(".ms-filter button").nth(1).click()
    expect(page.locator(".ms-shelf a")).to_have_count(2)
    target = page.locator('.ms-shelf a[href="' + address + '"]')
    expect(target.locator(".ms-resume")).to_contain_text("İşaret 4" if mobile else "Sign 4")
    target.click()
    expect(page).to_have_url(root + address)
    expect(pct).to_have_text(zoom)
    page.locator(".ms-title button").click()
    expect(page.locator(".ms-shelf a")).to_have_count(2)
    page.keyboard.press("Escape")
    expect(page.locator(".ms-shelf")).to_have_count(0)
    page.goto(root + "#/test/orkhon/blue")
    expect(page.locator(".ms-drill")).to_be_visible()
    viewport.press("=")
    page.locator(".ms-drill > button").last.click()
    expect(page).to_have_url(root + address)
    expect(pct).to_have_text(zoom)
    page.goto(root + "#/home")
    expect(page.locator(".sky-info")).to_contain_text("U+10C03")
    expect(pct).to_have_text(zoom)
    page.goto(root + address)
    reading_aid(page, "latin").click()
    expect(page.locator(".ms-gloss")).to_be_visible()
    expect(page.locator(".ms-gloss bdi")).to_have_count(0)
    expect(page.locator(".ms-passage")).to_be_visible()
    reading_aid(page, "translation").click()
    expect(page.locator(".ms-gloss")).to_have_count(0)
    expect(page).to_have_url(root + address)
    page.reload()
    expect(reading_aid(page, "latin")).to_have_attribute("aria-pressed", "false")
    expect(reading_aid(page, "translation")).to_have_attribute("aria-pressed", "false")
    expect(page.locator(".ms-box").first).to_have_attribute("title", "Bölge 1" if mobile else "Area 1")
    expect(page.locator(".sign-location")).to_be_visible()
    reading_aid(page, "script").click()
    expect(page.locator(".sky-signs .entry-glyph, .sky-signs .sign-code")).to_have_count(0)
    expect(page.locator(".reading-note")).to_be_visible()
    reading_aid(page, "grammar").click()
    expect(page.locator(".reading-note")).to_have_count(0)
    page.goto(root + "#/focus/irk/sky/4")
    expect(page.locator('.reading-aids [aria-pressed="false"]')).to_have_count(4)
    expect(page.locator(".detail-frame svg")).to_be_visible()
    expect(page.locator(".detail-signs button").last).to_have_text("4")
    expect(page.locator(".detail-unit bdi, .detail-unit strong, .reading-note")).to_have_count(0)
    reading_aid(page, "grammar").click()
    expect(page.locator(".reading-note")).to_be_visible()
    reading_aid(page, "latin").click()
    expect(page.locator(".detail-unit strong")).to_have_text("i")
    expect(page.locator(".detail-unit bdi, .detail-subtitle span")).to_have_count(0)
    reading_aid(page, "translation").click()
    reading_aid(page, "script").click()
    expect(page.locator(".detail-unit bdi")).to_have_text("𐰃")
    page.goto(root + address)
    expect(page.locator('.reading-aids [aria-pressed="true"]')).to_have_count(4)
    expect(pct).to_have_text(zoom)
    print("Verified sign, plate, zoom, filter, masked reading and quiz isolation")


def browse_periods(page, root, mobile):
    page.goto(root + "#/start")
    expect(page.locator(".period-covers a")).to_have_count(4)
    page.locator(".period-covers a").first.click()
    cards = page.locator(".era-section [data-work]")
    expect(cards).to_have_count(8)
    expect(cards.first).to_have_attribute("data-work", "grain")
    expect(cards.last).to_have_attribute("data-work", "rosetta")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    field = page.locator(".browse-controls input")
    field.fill("Newton")
    expect(cards).to_have_count(0)
    page.locator(".no-reading a").click()
    expect(cards).to_have_count(1)
    expect(cards).to_have_attribute("data-work", "book-28233")
    cards.click()
    expect(page.locator(".volume h2").first).to_contain_text("Principia")
    page.go_back()
    expect(field).to_have_value("Newton")
    field.fill("P233915")
    unfold(page, ".more-sources")
    page.locator(".stacks a").last.click()
    expect(page.locator(".archive-grid")).to_contain_text("P233915", timeout=15000)
    expect(page.locator(".archive input")).to_have_value("P233915")
    page.go_back()
    expect(field).to_have_value("P233915")
    field.fill("31935")
    unfold(page, ".more-sources")
    page.locator(".stacks a").first.click()
    expect(page.locator(".press-archive input")).to_have_value("31935")
    expect(page.locator(".press-archive .archive-entry")).to_contain_text("Sumerian Liturgies", timeout=15000)
    page.goto(root + "#/collection")
    expect(cards).to_have_count(33)
    expect(cards.last).to_have_attribute("data-work", "ottoman")
    expect(page.locator(".era-section")).to_have_count(4)
    # The hash transition remounts the search field. Type into the selected period.
    period = page.locator(".era-index a").nth(2)
    period.click()
    expect(period).to_have_attribute("aria-current", "page")
    field.fill("Eski Turkce")
    expect(field).to_have_value("Eski Turkce")
    expect(cards).to_have_count(2)
    page.reload()
    expect(field).to_have_value("Eski Turkce")
    expect(cards).to_have_count(2)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    print("Verified dates, filters, empty results, Back, scoped archive and book search")


def closeups(page, root, mobile):
    page.goto(root + "#/collection")
    page.locator(".work-shelf a[data-work='orkhon']").click()
    page.locator(".strip-reading[data-current=true] .strip-text button").nth(2).click()
    unfold(page, ".strip-more")
    page.locator(".strip-detail").click()
    expect(page.locator(".detail-unit strong")).to_have_text("t(e)")
    expect(page.locator(".detail-value")).to_contain_text("t²")
    first = page.locator(".detail-study")
    expect(first.locator("rect")).to_have_count(4)
    first.locator("rect").last.click()
    expect(page.locator(".detail-value")).to_contain_text("U+10C03")
    page.reload()
    expect(first.locator("button[aria-pressed=true]")).to_have_count(1)
    expect(first.locator(".detail-foot a")).to_have_attribute("href", "#/item/orkhon/sky/p1/s4")
    first.locator(".detail-foot button").click()
    second = page.locator(".detail-match")
    expect(second.locator("h2")).to_have_text("Irk Bitig")
    second.locator(".detail-signs button").first.click()
    expect(second.locator("rect.miss")).to_have_count(1)
    expect(second.locator(".match-result h3")).to_have_count(0)
    second.locator("rect").last.click()
    expect(second.locator(".match-result h3")).to_contain_text("täŋri")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    second.locator(".link").click()
    expect(page).to_have_url(root + "#/focus/irk/sky/4")
    first.locator(".detail-signs button").first.click()
    expect(page.locator(".detail-unit strong")).to_have_text("t(ä)")
    page.locator(".detail-words select").select_option("#/focus/irk/evening")
    first.locator("rect").nth(1).click()
    expect(page.locator(".detail-unit strong")).to_have_text("e")
    expect(page.locator(".detail-value b")).to_have_text("i")
    page.locator(".brand").click()
    expect(page.locator(".room-resume")).to_have_attribute("href", "#/focus/irk/evening/2")
    page.locator(".room-resume").click()
    first.locator(".detail-foot a").click()
    expect(page.locator(".sign-heading b")).to_contain_text("e · U+10C03")
    expect(page.locator(".sign-location")).to_be_visible()
    page.goto(root + "#/focus/orkhon/when/4")
    expect(first.locator(".detail-signs button")).to_have_count(7)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    expect(first.locator(".detail-foot button")).to_have_count(0)
    page.goto(root + "#/focus/irk/sky/99")
    expect(page.locator(".work-shelf a")).to_have_count(33)
    print("Verified close-ups, image matching, reading vs sign value and exact resume")


def check_closeup_links(page, root):
    objects = json.loads((Path(__file__).resolve().parents[1] / "content/facsimiles.json").read_text())["objects"]
    groups = positions = 0
    for obj in objects:
        if obj["id"] not in ("orkhon", "irk"):
            continue
        for region in obj["regions"]:
            key = obj["id"] + "/" + region["id"]
            page.goto(root + "#/focus/" + key + "/1")
            groups += 1
            signs = "".join(region["glyph"].split())
            expect(page.locator(".detail-study .detail-signs button")).to_have_count(len(signs))
            for i, glyph in enumerate(signs, 1):
                target = f"#/item/{key}/p1/s{i}"
                page.locator(".detail-study .detail-signs button").nth(i - 1).click()
                expect(page.locator(".detail-foot a")).to_have_attribute("href", target)
                expect(page.locator(".detail-value")).to_contain_text(f"U+{ord(glyph):04X}")
                expect(page.locator(".detail-unit bdi")).to_have_text(glyph)
                positions += 1
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert (groups, positions) == (22, 76)
    print(f"Verified {positions} selected signs and source links across {groups} groups")


def continuous_reader(page, root):
    # Opening the inscription must not reveal answers inside a practice session.
    saved = "() => Object.entries(localStorage).filter(([k]) => k.startsWith('ya.line.')).sort()"
    previous = page.evaluate(saved)
    page.goto(root + "#/read")
    unfold(page, ".study-drills")
    page.locator(".study-lines a").click()
    expect(page).to_have_url(root + "#/line/orkhon/sky")
    current = page.locator(".strip-reading[data-current=true]")
    text = current.locator(".strip-text button[aria-pressed]")
    photo = page.locator(".strip-target")
    tabs = page.locator(".strip-tabs a")
    signs = page.locator(".strip-signs button")
    check = current.locator(".strip-translation")
    expect(tabs).to_have_count(8)
    expect(page.locator(".strip-text button[aria-pressed]")).to_have_count(244)
    text.first.click()
    expect(page.locator(".strip-prev")).to_be_disabled()
    translation = reading_aid(page, "translation")
    translation.click()
    expect(check).to_have_count(0)
    page.reload()
    expect(translation).to_have_attribute("aria-pressed", "false")
    unfold(page, ".aids-menu")
    translation.click()
    expect(check).to_be_visible()
    for passage, (count, start, end) in enumerate([
        (12, "üze", "kılınmış."), (19, "kişi", "birmiş."),
        (29, "tört", "ara…"), (39, "idi", "ança…"),
        (31, "kergek", "kağan…"), (33, "bolmış", "erinç."), (25, "beğleri", "ıdmış…"),
        (28, "kağanladuk", "kağanka…"), (28, "körmiş.", "kamağ…"),
    ]):
        if passage:
            text.last.click()
            expect(page.locator(".strip-boundary")).to_be_visible()
            page.locator(".strip-next").click()
            expect(tabs.nth(passage - 1)).to_have_attribute("aria-current", "page")
            expect(text.first).to_have_attribute("aria-pressed", "true")
            page.locator(".strip-prev").click()
            expect(text.last).to_have_attribute("aria-pressed", "true")
            page.locator(".strip-next").click()
        expect(text).to_have_count(count)
        expect(photo).to_have_count(count)
        expect(text.first).to_have_text(start)
        expect(text.last).to_have_text(end)
        expect(check).to_be_visible()
        expect(check).not_to_be_empty()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        for i in range(count):
            text.nth(i).click()
            expect(photo.nth(i)).to_have_attribute("aria-pressed", "true")
            assert photo.nth(i).evaluate("""el => {
                const rail = el.closest('.strip-rail').getBoundingClientRect()
                const box = el.getBoundingClientRect()
                return box.left >= rail.left - 1 && box.right <= rail.right + 1
            }""")
        if passage == 2:
            text.nth(1).click()
            expect(page.locator("#word-article")).to_contain_text("bolıŋ")
            page.locator(".entry-family button").click()
            expect(page).to_have_url(root + "#/line/orkhon-e2/quarters")
            expect(page.locator(".entry-bar b")).to_have_text("buluŋ+da+kı")
            page.locator(".entry-bar button").last.click()
            page.locator(".word-finder input").fill("boling")
            page.locator(".word-results button").first.click()
            expect(text.nth(1)).to_have_attribute("aria-pressed", "true")
        if passage == 3:
            current.locator(".strip-supply").click()
            expect(page.locator(".supply-note")).to_contain_text("⟨iti⟩")
            page.keyboard.press("Escape")
            page.locator(".entry-bar button").last.click()
            page.locator(".dictionary-lines button").nth(3).click()
            expect(page.locator(".word-results button")).to_have_count(39)
            page.locator(".word-finder input").fill("ermiş")
            expect(page.locator(".word-results button")).to_have_count(6)
            page.locator(".word-results button").nth(2).click()
            expect(page).to_have_url(root + "#/line/orkhon-e3/were-2")
            signs.last.click()
            expect(page.locator(".strip-selected")).to_have_count(0)
            expect(page.locator(".strip-note").first).to_be_visible()
            text.nth(8).click()
            signs.nth(1).click()
            page.locator(".strip-peers a[href*='orkhon-e3/ruler-2']").click()
            expect(page).to_have_url(root + "#/line/orkhon-e3/ruler-2/p1/s2")
            expect(text.nth(11)).to_have_attribute("aria-pressed", "true")
            expect(page.locator(".strip-selected")).to_have_count(1)
        if passage == 4:
            expect(text.nth(1)).to_have_text("bolmış.")
        if passage == 5:
            current.locator(".strip-supply").click()
            expect(page.locator(".supply-note")).to_contain_text("⟨ermiş⟩")
            page.locator(".supply-note button").click()
            expect(text.nth(31)).to_have_attribute("aria-pressed", "true")
            text.last.click()
    expect(page.locator(".strip-next")).to_be_disabled()
    expect(page.locator(".strip-meaning")).to_contain_text("244 / 244")
    if page.locator(".all-parts").is_visible():
        page.locator(".all-parts").click()
        expect(page.locator(".strip-reading:visible")).to_have_count(9)
        page.locator(".strip-text button[aria-pressed]").nth(67).click()
        expect(page.locator(".all-parts")).to_have_attribute("aria-expanded", "false")
        expect(page).to_have_url(root + "#/line/orkhon-e3/wise")
    tabs.first.click()
    expect(text.last).to_have_attribute("aria-pressed", "true")
    expect(text).to_have_count(19)
    page.locator(".strip-reading").first.locator(".strip-text button").last.click()
    expect(text).to_have_count(12)
    photo.nth(2).click()
    expect(text.nth(2)).to_have_attribute("aria-pressed", "true")
    photo.nth(2).locator("[data-position='3']").click()
    expect(page.locator(".strip-inspect")).to_contain_text("U+10C03")
    page.locator(".strip-plates button").last.click()
    expect(page.locator(".strip-image image")).to_have_attribute("href", "/orkhon-ink.webp")
    zoom = page.locator(".strip-zoom")
    before = page.locator(".strip-image").bounding_box()["width"]
    zoom.click()
    expect(zoom).to_have_attribute("aria-pressed", "true")
    assert page.locator(".strip-image").bounding_box()["width"] > before * 1.6
    expect(page.locator(".strip-inspect")).to_contain_text("U+10C03")
    page.locator(".strip-rail").evaluate("el => el.scrollLeft = 0")
    page.locator(".strip-return").click()
    expect(page.locator(".strip-return")).to_have_count(0)
    signs.last.press("ArrowRight")
    expect(signs.nth(2)).to_have_attribute("aria-pressed", "true")
    signs.nth(2).press("ArrowLeft")
    expect(signs.last).to_have_attribute("aria-pressed", "true")
    zoom.click()
    expect(zoom).to_have_attribute("aria-pressed", "false")
    page.locator(".strip-next").click()
    expect(text.nth(3)).to_have_attribute("aria-pressed","true")
    expect(page.locator(".strip-inspect")).to_have_count(0)
    page.locator(".strip-prev").click()
    expect(text.nth(2)).to_have_attribute("aria-pressed","true")
    signs.last.click()
    expect(page.locator(".strip-inspect")).to_contain_text("U+10C03")
    page.locator(".strip-marks").click()
    expect(page.locator(".strip-selected")).to_have_count(0)
    expect(check).to_be_visible()
    page.reload()
    expect(page.locator(".strip-selected")).to_have_count(1)
    unfold(page, ".strip-more")
    page.locator(".strip-links .plate-locator").click()
    expect(page).to_have_url(root + "#/item/orkhon/sky/p2/s4")
    page.locator(".passage-read").click()
    expect(page).to_have_url(root + "#/line/orkhon/sky/p2/s4")
    expect(signs.last).to_have_attribute("aria-pressed", "true")
    page.locator(".brand").click()
    expect(page.locator(".room-resume")).to_have_attribute("href", "#/line/orkhon/sky/p2/s4")
    expect(page.locator(".room-resume")).to_contain_text("teŋri")
    expect(page.locator(".room-resume")).to_contain_text("XVII")
    page.locator(".room-resume").click()
    expect(page.locator(".strip-inspect")).to_contain_text("U+10C03")
    unfold(page, ".strip-more")
    page.locator(".strip-detail").click()
    page.locator(".detail-line").click()
    expect(page).to_have_url(root + "#/line/orkhon/sky/p2/s4")
    page.goto(root + "#/collection")
    expect(page.locator("[data-work='orkhon']")).to_have_attribute("href", "#/line/orkhon/sky/p2/s4")
    page.locator(".search-btn").click()
    field = page.locator("dialog input[type=search]")
    field.fill("üze")
    field.press("Enter")
    expect(page).to_have_url(root + "#/line/orkhon/above/p2")
    page.goto(root + "#/focus/orkhon/blue/3")
    page.locator(".detail-line").click()
    expect(page).to_have_url(root + "#/line/orkhon/blue/p1/s3")
    expect(signs.last).to_have_attribute("aria-pressed", "true")
    page.goto(root + "#/line/orkhon-e3/wise/p1/s5")
    expect(page.locator(".work-shelf a")).to_have_count(33)
    assert page.evaluate(saved) == previous
    print("Verified eight lines across nine sections, 244 groups, RTL navigation and plate resume")


def home_and_first_reading(browser, root, width):
    """Isolate exposure, reading preferences and the first E8 reading from all other scenarios."""
    mobile = width < 600
    with browser.new_context(
        viewport={"width": width, "height": 850}, has_touch=mobile, is_mobile=mobile
    ) as fresh:
        page = fresh.new_page()
        page.set_default_timeout(5000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("response", lambda response: errors.append(response.url) if response.status >= 400 else None)
        prefix = "ya.place.0.3.0."

        def stored(key):
            return page.evaluate("key => localStorage.getItem(key)", key)

        def attempt():
            return json.loads(stored(prefix + "d8.2-6.first.v1"))

        def open_trial():
            # On Practice the same exercise also sits in the closed drill list.
            page.locator(".trial-start:visible").click()
            expect(trial).to_be_visible()
            expect(trial.locator(".trial-rail image")).to_have_attribute("href", "/orkhon-east.webp")
            expect(trial.locator("input")).to_have_value("")
            expect(trial.locator(".trial-solution, .trial-record, [role=status], bdi")).to_have_count(0)
            expect(trial).not_to_contain_text("eliğ")
            expect(trial.locator("button.copper")).to_be_disabled()

        # The first visit goes straight to Home. Escape closes help opened on request.
        page.goto(root)
        guide = page.locator("dialog.atlas-guide")
        expect(page.locator(".room-resume")).to_be_visible()
        expect(guide).to_have_count(0)
        page.locator(".guide-launch").click()
        expect(guide).to_be_visible()
        page.keyboard.press("Escape")
        expect(guide).to_be_hidden()

        # A genuine unfinished E2 draft must survive all E8 interactions byte for byte.
        page.goto(root + "#/independent")
        page.locator(".solo-row button").last.click()
        page.locator(".solo-form input").first.fill("tort")
        draft = stored("ya.independent.v1")
        assert draft and "tort" in draft
        page.goto(root + "#/read")
        unfold(page, ".study-live")
        home = page.locator(".live")
        trial = page.locator("dialog .trial")
        expect(home).to_be_visible()
        if not mobile:
            page.get_by_role("button", name="EN", exact=True).click()
        expect(home.locator(".live-build")).to_have_text("Sürüm 29" if mobile else "Build 29")
        home.locator(".live-build").click()
        expect(page.locator(".live-news a")).to_have_count(5)
        expect(page.locator('.live-news a[href="#/research/rosetta"]')).to_be_visible()
        page.keyboard.press("Escape")
        expect(page.locator(".live-news")).to_have_count(0)
        tabs = home.locator(".live-tabs button")
        expect(tabs).to_have_count(8)
        expect(tabs.last).to_have_attribute("aria-pressed", "true")
        expect(home.locator(".live-form b")).to_have_text("süleyü")
        tabs.nth(1).click()
        expect(home.locator(".live-form b")).to_have_text("buluŋdakı")
        tabs.last.click()
        crop = home.locator(".live-crop rect")
        expect(crop).to_have_count(5)
        if mobile:
            crop.nth(1).tap()
        else:
            crop.nth(1).click()
        expect(home.locator(".live-form b")).to_have_text("kağanka")
        expect(home.locator(".live-parse strong")).to_have_text("kağan+ka")
        expect(home.locator(".live-actions > a")).to_have_attribute("href", "#/line/orkhon-e8/eastern-khagan")
        home.locator(".live-words button").nth(3).click()
        expect(crop.nth(3)).to_have_class("current")
        expect(home.locator(".live-caption a")).to_have_attribute("href", "#/research/orkhon/8/13")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        for key in ["seen.KT-E2.1-5", "seen.KT-E6.1-4", "d8.2-6.seen", "d8.2-6.first.v1"]:
            assert stored(prefix + key) is None, key

        open_trial()
        seen = "Önceden görüldü" if mobile else "Previously seen"
        expect(trial.locator(".trial-meta")).not_to_contain_text(seen)
        text = "elig yil isig kucug birmis"
        trial.locator("input").fill(text)
        trial.locator("button.copper").click()
        expect(trial.locator(".trial-record")).to_contain_text(text)
        expect(trial.locator(".trial-solution")).to_have_count(0)
        first = {"input": text, "seen": False, "hinted": False, "revealed": False}
        assert attempt() == {"first": first, "hint": False, "explanation": False}
        trial.locator("button.trial-more").click()
        expect(trial.locator(".trial-solution > div a")).to_have_count(5)
        expect(trial.locator(".trial-solution > div a small")).to_have_count(5)
        assert stored(prefix + "d8.2-6.seen") == "1"
        assert attempt() == {"first": first, "hint": False, "explanation": True}
        trial.locator(".trial-solution button.trial-more").click()
        expect(trial.locator(".trial-solution, .trial-record")).to_have_count(0)
        expect(trial.locator("input")).to_have_value("")
        expect(trial.locator(".trial-meta")).to_contain_text(seen)
        trial.locator(".trial-controls button[type=button]").click()
        expect(trial.locator("[role=status]")).to_be_visible()
        trial.locator("input").fill("second attempt")
        trial.locator("button.copper").click()
        expect(trial.locator(".trial-record")).to_contain_text(text)
        expect(trial.locator("[role=status]")).to_contain_text("second attempt")
        page.reload()
        unfold(page, ".study-live")
        open_trial()
        expect(trial.locator(".trial-meta")).to_contain_text(seen)
        assert attempt() == {"first": first, "hint": True, "explanation": True}
        page.keyboard.press("Escape")
        expect(trial).to_have_count(0)
        assert stored("ya.independent.v1") == draft
        for key in ["seen.KT-E2.1-5", "seen.KT-E6.1-4"]:
            assert stored(prefix + key) is None, key

        home.locator(".live-caption a").click()
        expect(page).to_have_url(root + "#/research/orkhon/8/13")
        expect(page.locator(".rs-panel h2")).to_have_text("süleyü")
        expect(page.locator(".rs-title")).to_contain_text("33")
        page.locator(".rs-panel .rs-read").click()
        expect(page).to_have_url(root + "#/line/orkhon-e8/campaign-east")
        expect(page.locator(".strip-meaning")).to_contain_text("229 / 244")
        reading_aid(page, "translation").click()
        reading_aid(page, "script").click()
        open_trial()
        page.keyboard.press("Escape")
        expect(trial).to_have_count(0)
        for key in ["script", "latin", "translation", "grammar"]:
            expected = "false" if key in ["translation", "script"] else "true"
            expect(reading_aid(page, key)).to_have_attribute("aria-pressed", expected)
        page.locator(".brand").click()
        expect(page.locator(".room-resume")).to_have_attribute("href", "#/line/orkhon-e8/campaign-east")
        page.goto(root + "#/read")
        unfold(page, ".study-live")
        expect(home.locator(".live-form bdi, .live-form span")).to_have_count(0)
        home.locator(".live-words button").nth(1).click()
        home.locator(".live-actions > a").click()
        expect(page).to_have_url(root + "#/line/orkhon-e8/eastern-khagan")
        reading_aid(page, "translation").click()
        reading_aid(page, "script").click()

        def compare(target, origin):
            for word in [target, origin]:
                href = "#/line/" + word
                page.locator(f'.source-links-card a[href="{href}"]').click()
                expect(page).to_have_url(root + href)

        compare("orkhon-e7/to-khagan", "orkhon-e8/eastern-khagan")
        expect(page.locator(".strip-meaning")).to_contain_text("227 / 244")
        page.locator(".entry-bar button[aria-haspopup=dialog]").click()
        page.locator(".word-finder input").fill(("D8" if mobile else "E8") + " birmiş")
        matches = page.locator(".word-results button")
        expect(matches).to_have_count(4)
        matches.first.click()
        expect(page).to_have_url(root + "#/line/orkhon-e8/gave")
        compare("orkhon-e8/served-east", "orkhon-e8/gave")
        expect(page.locator(".strip-meaning")).to_contain_text("222 / 244")
        assert stored("ya.independent.v1") == draft
        assert not errors, errors
        print(f"Verified live home, E8 first reading, retry, storage and exact research return at {width}px")


def phone_controls(page, root):
    original = page.viewport_size
    for width, height in [(320, 640), (360, 740), (390, 844)]:
        # Start each device size before opening the reader, as on a cold load.
        page.goto("about:blank")
        page.set_viewport_size({"width":width, "height":height})
        page.goto(root + "#/line/orkhon/when/p1/s4")
        expect(page.locator(".strip-inspect")).to_contain_text("U+10C26")
        page.locator(".strip-zoom").tap()
        expect(page.locator(".strip-zoom")).to_have_attribute("aria-pressed","true")
        page.locator(".strip-signs button").last.tap()
        expect(page.locator(".strip-inspect")).to_contain_text("U+10C00")
        assert page.evaluate("""() => {
            const box = sel => document.querySelector(sel).getBoundingClientRect()
            const rail = box('.strip-rail'), sign = box('.strip-selected')
            const buttons = [...document.querySelectorAll('.strip-signs button, .strip-nav button,.strip-zoom,.strip-marks')]
            return document.documentElement.scrollWidth <= innerWidth &&
                sign.left >= rail.left - 1 && sign.right <= rail.right + 1 &&
                box('.strip-inspect').bottom <= box('.mobile-nav').top + 1 &&
                buttons.every(el => el.offsetWidth >= 44 && el.offsetHeight >= 44)
        }""")
        page.locator(".strip-zoom").tap()
        page.goto(root + "#/read")
        resume = page.locator(".study-lines a")
        expect(resume).to_have_attribute("href", "#/line/orkhon/when/p1/s7")
        unfold(page, ".study-drills")
        resume.tap()
        expect(page.locator(".strip-inspect")).to_contain_text("U+10C00")
    page.goto("about:blank")
    page.set_viewport_size(original)
    print("Verified phone controls at 320, 360 and 390 pixels")


def check_paste(page, root):
    page.goto(root + "#/notes")
    version = json.loads((Path(__file__).resolve().parents[1] / "package.json").read_text())["version"]
    expect(page.locator(".device-version")).to_contain_text("v" + version)
    page.locator(".device-version").click()
    expect(page).to_have_url(root + "#/check")
    samples = page.locator(".device-check article")
    for i, path in enumerate(["#/item/orkhon/sky/p1/s4", "#/item/birmingham/book"]):
        expect(samples.nth(i).locator("a")).to_have_attribute("href", path)
    page.goto(root + "#/focus/orkhon/sky/4")
    page.locator(".detail-copy").click()
    expect(page.locator(".detail-copy svg.lucide-check")).to_have_count(1)
    assert page.evaluate("navigator.clipboard.readText()") == "𐰃"
    page.goto(root + "#/check")
    samples.first.locator("input").press("Control+v")
    expect(samples.first.locator("[role=status] svg")).to_have_count(1)
    expect(samples.first.locator("input")).to_have_value("")
    samples.last.locator("input").press("Control+v")
    expect(samples.last.locator("[role=status]")).not_to_be_empty()
    expect(samples.last.locator("[role=status] svg")).to_have_count(0)
    page.goto(root + "#/item/birmingham/book")
    page.locator(".ms-edit .iconbtn").click()
    expect(page.locator(".ms-edit .iconbtn svg.lucide-check")).to_have_count(1)
    page.goto(root + "#/check")
    samples.last.locator("input").press("Control+v")
    expect(samples.last.locator("[role=status] svg")).to_have_count(1)
    expect(samples.last.locator("input")).to_have_value("")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.reload()
    expect(samples.locator("[role=status] svg")).to_have_count(0)
    page.goto(root + "#/focus/orkhon/sky/4")
    page.evaluate("Object.defineProperty(navigator, 'clipboard', {value: undefined, configurable: true})")
    page.locator(".detail-copy").click()
    expect(page.locator(".detail-manual input")).to_have_value("𐰃")
    page.locator(".detail-signs button").first.click()
    expect(page.locator(".detail-manual")).to_have_count(0)
    expect(page.locator(".detail-copy")).to_be_visible()
    print("Verified sign and vocalized Arabic paste, mismatch, reset and manual copy")


def check_sign_layout(page, root, mobile):
    address = root + "#/item/orkhon/sky/p2/s4"
    page.goto(address)
    buttons = page.locator(".sign-layout button")
    buttons.nth(1).click()
    rows = page.locator(".sign-stack button")
    expect(rows).to_have_count(4)
    expect(rows.first.locator(".sign-reading")).to_have_text("t(e)")
    expect(rows.nth(3).locator(".sign-code")).to_have_text("U+10C03")
    positions = rows.evaluate_all("els => els.map(el => el.getBoundingClientRect().top)")
    assert all(b - a >= 44 for a, b in zip(positions, positions[1:]))
    page.get_by_role("button", name="EN" if mobile else "TR", exact=True).click()
    expect(rows.nth(3)).to_have_attribute("aria-pressed", "true")
    expect(page).to_have_url(address)
    page.reload()
    expect(rows.nth(3)).to_have_attribute("aria-pressed", "true")
    page.locator(".sky-info button").click()
    expect(page.locator(".sky-info")).to_contain_text("Copied" if mobile else "Kopyalandı")
    assert page.evaluate("navigator.clipboard.readText()") == "𐰃"
    page.get_by_role("button", name="TR" if mobile else "EN", exact=True).click()
    reading_aid(page, "latin").click()
    reading_aid(page, "translation").click()
    expect(page.locator(".silent-sign")).to_have_count(4)
    expect(page.locator(".sign-reading, .sky-info, .ms-gloss, .ms-passage")).to_have_count(0)
    expect(page.locator(".ms-box.selected")).to_have_attribute("title", "Bölge 3" if mobile else "Area 3")
    reading_aid(page, "latin").click()
    reading_aid(page, "translation").click()
    items = json.loads((Path(__file__).resolve().parents[1] / "content/passages.json").read_text())
    line = items["lines"][0]
    words = line["words"]
    for layer, plate in enumerate(line["plates"]):
        page.locator(".film-mode button").nth(layer).click()
        page.locator(".ms-sequence button").first.click()
        for step in [1, -1]:
            for k in range(len(words)):
                index = k * step % len(words)
                word = words[index]
                expect(page).to_have_url(root + "#/item/orkhon/" + word["id"] + ("/p2" if layer else ""))
                expect(page.locator(".ms-box").nth(index)).to_have_class("ms-box selected")
                expect(page.locator(".worn-word")).to_have_count(int(word["id"] in plate["worn"]))
                expect(rows).to_have_count(len(word["units"].split()))
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                page.locator(".ms-counter button").nth(1 if step == 1 else 0).click()
    page.goto(root + "#/item/irk/title")
    expect(buttons.first).to_have_attribute("aria-pressed", "true")
    buttons.nth(1).click()
    expect(rows).to_have_count(4)
    assert rows.nth(2).evaluate("el => getComputedStyle(el).marginBlockStart === '10px'")
    page.goto(root + "#/item/birmingham/book")
    page.locator(".ms-edit .iconbtn").click()
    expect(page.locator(".ms-edit .iconbtn svg.lucide-check")).to_have_count(1)
    assert page.evaluate("navigator.clipboard.readText()") == "كِتَابِ"
    print("Verified vertical order, language, clipboard and both directions on two plates")


def second_passage(page, root, mobile):
    page.goto(root + "#/practice/orkhon")
    field = page.locator("#line-input")
    expect(field).to_have_value("ŋ")
    page.locator(".passage-tabs a[href='#/practice/orkhon-e3']").click()
    expect(page).to_have_url(root + "#/practice/orkhon-e3")
    expect(field).to_have_value("")
    expect(page.locator(".line-switch")).to_have_count(0)
    expect(page.locator(".line-crop image")).to_have_attribute("href", "/orkhon.webp")
    page.locator(".line-help button").first.click()
    expect(page.locator(".line-hint bdi")).to_have_text("𐰋𐰃𐰠𐰀")
    assert "bilge" not in page.locator(".line-panel").inner_text()
    for index, text in enumerate(["bile", "kagan", "ermis", "alp", "kagan", ""]):
        if text:
            field.fill(text)
            field.press("Enter")
        else:
            expect(page.locator(".line-worn")).to_be_visible()
            page.locator(".line-help button").last.click()
        expect(page.locator(".line-verdict")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        if index == 0:
            expect(page.locator(".line-reading strong")).to_have_text("bil⟨g⟩e")
            expect(page.locator(".line-signs button")).to_have_count(4)
            page.locator(".line-signs button").last.click()
            expect(page.locator(".line-crop [data-sign]")).to_have_count(0)
            page.locator(".line-detail").click()
            expect(page.locator(".ms-gloss")).to_contain_text("bil⟨g⟩e")
            expect(page.locator(".ms-tabs button")).to_have_count(2)
            expect(page.locator(".sign-location, .ms-bottom")).to_have_count(0)
            reading_aid(page, "latin").click()
            expect(page.locator(".silent-sign")).to_have_count(4)
            assert "bil⟨g⟩e" not in page.locator(".ms-side").inner_text()
            reading_aid(page, "latin").click()
            page.locator(".line-link").click()
        if index == 1:
            expect(page.locator(".line-verdict")).to_contain_text("Klavye" if mobile else "Keyboard")
            page.locator(".line-signs button").nth(1).click()
            page.reload()
            expect(page.locator(".line-crop [data-sign='1']")).to_be_visible()
            page.locator(".line-detail").click()
            expect(page).to_have_url(root + "#/item/orkhon-e3/ruler-1/p1/s2")
            expect(page.locator(".sign-location")).to_be_visible()
            page.locator(".sign-compare").click()
            expect(page).to_have_url(root + "#/item/orkhon-e3/ruler-2/p1/s2")
            expect(page.locator(".ms-box").nth(11)).to_have_attribute("aria-pressed", "true")
            page.locator(".line-link").click()
            expect(page.locator(".line-step")).to_contain_text("2 / 6")
        page.locator(".line-next").click()
    expect(page.locator(".line-actions .primary")).to_contain_text("1")
    expect(page.locator(".line-row")).to_have_count(6)
    expect(page.locator(".line-guidance")).to_contain_text("⟨g⟩")
    page.locator(".line-reread button").click()
    expect(page.locator(".line-guidance, .line-row")).to_have_count(0)
    page.locator(".passage-tabs a").first.click()
    expect(field).to_have_value("ŋ")
    page.goto(root + "#/test/orkhon-e3/were-2")
    expect(page.locator(".worn-word")).to_be_visible()
    expect(page.locator(".ms-drill, .sign-location")).to_have_count(0)
    page.locator(".passage-tabs a").first.click()
    expect(page.locator(".ms-page")).to_have_attribute("data-object", "orkhon")
    print("Verified second passage, restoration, repeated signs, review and isolated resume")


def discoveries(page, root, mobile):
    page.goto(root + "#/read")
    expect(page.locator(".line-link")).to_have_count(4)
    nav = page.locator(".mobile-nav nav" if mobile else ".navwrap nav")
    nav.locator("a[href='#/collection']").click()
    page.locator(".work-shelf a[href='#/discover']").click()
    expect(page.locator(".xp-gridwords button")).to_have_count(6)
    page.locator(".xp-gridwords button").nth(2).click()
    expect(page.locator(".xp-panel")).to_contain_text("CUNEIFORM SIGN GIR2")
    page.reload()
    expect(page.locator(".xp-gridwords button").nth(2)).to_have_attribute("aria-pressed", "true")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    nav.locator("a[href='#/read']").click()
    page.locator(".study-options a[href='#/discover/signs']").click()
    expect(page.locator(".xp-options button")).to_have_count(4)
    expect(page.locator(".xp-step")).to_contain_text("1 / 85")
    page.locator(".xp-options button").first.click()
    expect(page.locator(".xp-panel .xp-source")).to_have_count(0)
    page.locator(".xp-options button").nth(2).click()
    expect(page.locator(".xp-panel .xp-source")).to_have_attribute("href", "#/item/orkhon/above/p1/s1")
    for i, name in ((2, "orkhon-e4"), (3, "orkhon-e5")):
        page.locator(".xp-jump button").nth(i).click()
        page.locator(".xp-panel .ghost").click()
        page.locator(".xp-panel .xp-source").click()
        expect(page.locator(".ms-page")).to_have_attribute("data-object", name)
        expect(page.locator(".sign-location")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.go_back()
    nav.locator("a[href='#/collection']").click()
    unfold(page, ".more-sources")
    page.locator(".library-tools a[href='#/discover/archive']").click()
    for index, token in [(1, "Gen.1.1"), (3, "ISic000001"), (2, "1000281"), (0, "P233915")]:
        page.locator(".archive .examples button").nth(index).click()
        expect(page.locator(".archive-grid")).to_contain_text(token, timeout=15000)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.locator(".archive-entry .archive-controls button").first.click()
    expect(page.locator(".archive-record a").first).to_have_attribute("href", "https://cdli.earth/artifacts/233915")
    page.locator(".archive-controls a[href='#/discover']").first.click()
    expect(page.locator(".xp-gridwords")).to_be_visible()
    page.go_back()
    expect(page.locator(".archive-record")).to_be_visible()
    print("Verified cone steps, sign recognition, new lines and multilingual archive")
    page.goto(root + "#/discover/clay/cattle")
    expect(page.locator(".xp-gridwords button")).to_have_count(4)
    page.locator(".xp-gridwords button").nth(1).click()
    expect(page.locator(".xp-panel")).to_contain_text("CUNEIFORM SIGN GUD")
    page.locator("a[href='#/discover/clay/mixed/2']").click()
    expect(page.locator(".xp-panel")).to_contain_text("CUNEIFORM SIGN GUD")
    page.locator("a[href='#/discover/archive/P108704']").click()
    expect(page.locator(".archive .archive-grid")).to_contain_text("P108704")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.goto(root + "#/discover/signs")
    page.locator(".xp-jump button").first.click()
    page.locator(".study-switch button").nth(1).click()
    page.locator("#whole-reading").fill("uze")
    page.locator("#whole-reading").press("Enter")
    expect(page.locator(".xp-panel [role=status]")).to_contain_text("üze")
    expect(page.locator(".occurrences a").first).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.goto(root + "#/discover/books")
    expect(page.locator(".print-card")).to_have_count(11)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    field = page.locator(".press-archive input[type=search]")
    field.fill("31935")
    field.press("Enter")
    expect(page.locator(".press-archive .archive-entry")).to_have_count(1, timeout=15000)
    expect(page.locator(".press-archive .archive-entry")).to_contain_text("Sumerian Liturgies")
    page.locator(".print-card").first.click()
    expect(page.locator(".volume .volume-actions .xp-source")).to_have_attribute("href", "https://www.gutenberg.org/ebooks/31935")
    page.goto(root + "#/discover/books/57943")
    page.locator(".early-study .xp-step button").last.click()
    expect(page.locator(".early-study .xp-panel")).to_contain_text("begynnyth")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    print("Verified new tablet links, unframed readings, book search and the early print exercise")


def public_images(browser, root, width):
    """Prove that opt-in image requests wait for a click without contacting remote hosts."""
    with browser.new_context(viewport={"width": width, "height": 850}) as isolated:
        page = isolated.new_page()
        page.set_default_timeout(5000)
        requested = []

        def offline(route):
            requested.append(route.request.url)
            route.abort()

        page.route("https://**/*", offline)
        page.goto(root + "#/leaf/rosetta/1")
        expect(page.locator(".folio-paper image")).to_have_attribute("href", "/leaves/rosetta.webp")
        page.goto(root + "#/research/rosetta")
        expect(page.locator(".rs-switch button").last).to_have_attribute("aria-pressed", "true")
        assert not requested, requested
        with page.expect_request("https://upload.wikimedia.org/wikipedia/commons/2/23/Rosetta_Stone.JPG"):
            page.locator(".rs-switch button").first.click()
        page.locator(".rs-switch button").last.click()
        requested.clear()
        page.goto(root + "#/leaf/greek/1")
        load = page.locator(".folio-placeholder button")
        expect(load).to_be_visible()
        assert not requested, requested
        load.click()
        expect(page.locator(".folio-placeholder a")).to_be_visible()
        assert len(requested) == 1 and requested[0].startswith("https://upload.wikimedia.org/"), requested
        requested.clear()
        page.goto(root + "#/research/greek/1")
        load = page.locator(".research .folio-placeholder button")
        expect(load).to_be_visible()
        assert not requested, requested
        with page.expect_request("https://upload.wikimedia.org/**"):
            load.click()
        expect(page.locator(".rs-words button").first).to_be_visible()
        page.goto(root + "#/research/latin/1")
        expect(load).to_be_visible()
        assert all(url.startswith("https://upload.wikimedia.org/") for url in requested), requested
        requested.clear()
        page.goto(root + "#/discover")
        load = page.locator(".xp-offline button")
        expect(load).to_be_visible()
        assert not requested, requested
        with page.expect_request("https://images.metmuseum.org/**"):
            load.click()
        expect(load).to_be_visible()
        expect(page.locator(".xp-gridwords button")).to_have_count(6)
        assert len(requested) == 1, requested
        print("Verified local Rosetta detail and explicit image requests with network blocked")


def missing_font(browser, root, width):
    with browser.new_context(viewport={"width": width, "height": 850}) as isolated:
        page = isolated.new_page()
        page.set_default_timeout(5000)
        page.route("**/noto-sans-old-turkic-old-turkic-*.woff*", lambda route: route.abort())
        page.goto(root + "#/item/orkhon/sky")
        expect(page.locator(".font-warning")).to_be_visible()
        expect(page.locator(".sign-codes button").last).to_have_text("U+10C03")
        page.locator(".sign-layout button").last.click()
        page.locator(".sign-stack button").last.click()
        expect(page.locator(".sky-info")).to_contain_text("OLD TURKIC LETTER ORKHON I")
        expect(page.locator(".sign-location")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        reading_aid(page, "latin").click()
        reading_aid(page, "translation").click()
        expect(page.locator(".sign-reading, .ms-gloss")).to_have_count(0)
        expect(page.locator(".silent-sign").last).to_contain_text("U+10C03")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.goto(root + "#/focus/irk/evening/2")
        expect(page.locator(".detail-signs small").nth(1)).to_have_text("U+10C03")
        expect(page.locator(".detail-unit strong")).to_have_count(0)
        reading_aid(page, "latin").click()
        expect(page.locator(".detail-unit strong")).to_have_text("e")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        print("Verified code fallback with both Old Turkic font formats blocked")


def verify(browser, root, width):
    guided_tour(browser, root, width)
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
    course(page, root, mobile)
    practice(page, root, mobile)
    page.goto(root + "#/item/orkhon/sky")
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
    page.locator('.source-links-card a[href*="/irk/sky"]').click()
    expect(page).to_have_url(root + "#/item/irk/sky/p1/s4")
    expect(page.locator(".sheet img")).to_have_attribute("src", "/irk-sm.webp")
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
    expect(page.locator(".room-resume")).to_have_attribute("href", "#/item/orkhon/sky/p2/s4")
    page.locator(".room-resume").click()
    expect(info).to_contain_text("U+10C03")
    expect(page.locator(".sheet img")).to_have_attribute("src", "/orkhon-ink.webp")

    # Repeated letters keep independent positions on XVIII. XVII stays word-level here.
    page.goto(root + "#/item/orkhon/blue/p1/s3")
    expect(page.locator(".sky-signs button").nth(2)).to_have_attribute("aria-pressed", "true")
    expect(page.locator(".sign-location")).to_be_visible()
    page.locator(".film-mode button").nth(1).click()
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
    for path in ("#/test/birmingham/book", "#/test/taha/quran"):
        page.goto(root + path)
        expect(page.locator(".text-witness")).to_be_visible()
        expect(page.locator(".ms-drill, .sheet img")).to_have_count(0)
    resume_reader(page, root, mobile)
    check_sign_layout(page, root, mobile)
    second_passage(page, root, mobile)
    discoveries(page, root, mobile)
    independent(page, root, mobile)
    closeups(page, root, mobile)
    browse_periods(page, root, mobile)
    check_closeup_links(page, root)
    continuous_reader(page, root)
    if mobile:
        phone_controls(page, root)
    check_paste(page, root)
    assert not errors, errors
    context.close()
    with browser.new_context(viewport={"width": width, "height": 850}, is_mobile=mobile, has_touch=mobile) as fresh:
        notebook = fresh.new_page()
        notebook.set_default_timeout(5000)
        notebook.on("pageerror", lambda e: errors.append(str(e)))
        notebook.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        recovery(notebook, root)
        assert not errors, errors
    public_images(browser, root, width)
    missing_font(browser, root, width)
    home_and_first_reading(browser, root, width)
    print(f"Passed reader checks at {width}px")


def verify_anabasis(browser, root, width):
    """Open the new book from the existing collection. Check evidence and resume."""
    with browser.new_context(viewport={"width": width, "height": 844}, is_mobile=width<600, has_touch=width<600) as context:
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(root + "#/collection")
        page.locator(".browse-controls input").fill("Ksenophon")
        card = page.locator('[data-work="book-anabasis"]')
        expect(card).to_have_count(1)
        card.click()
        expect(page.locator(".anabasis-passage")).to_have_count(27)
        expect(page.locator(".anabasis-map .geo-label")).to_have_count(2)
        expect(page.locator(".anabasis-map-panel .anabasis-evidence")).to_contain_text("geçiş noktası belirsiz")
        page.locator(".anabasis-map button.geo-label").filter(has_text="Sardes").click()
        expect(page.locator(".anabasis-map-panel .anabasis-evidence h3")).to_have_text("Sardes")
        page.locator('[data-ref="1.2.6"] button').filter(has_text="Κολοσσάς").click()
        expect(page.locator(".anabasis-map-panel .anabasis-evidence h3")).to_have_text("Kolossai")
        if width < 600:
            expect(page.locator(".anabasis-inline-evidence")).to_be_visible()
            page.get_by_role("button", name="Notu kapat").click()
            expect(page.locator(".anabasis-inline-evidence")).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.locator(".anabasis-controls select").select_option("10")
        expect(page.locator(".anabasis-passage")).to_have_count(19)
        expect(page.locator(".anabasis-map")).to_have_count(0)
        page.locator(".brand").click()
        expect(page.locator(".room-resume")).to_have_attribute("href", "#/anabasis/10")
        page.locator(".room-resume").click()
        expect(page.locator(".anabasis-passage")).to_have_count(19)
        page.goto(root + "#/line/orkhon-e3/idi")
        page.get_by_text("Metin ve yorum", exact=True).click()
        expect(page.get_by_text("Metinde var", exact=True)).to_be_visible()
        expect(page.get_by_text("Yorum / öneri", exact=True)).to_be_visible()
        assert not errors, errors
    print(f"Verified Anabasis and Kül Tigin evidence at {width}px")


if __name__ == "__main__":
    dist = Path(__file__).resolve().parents[1] / "dist"
    assert (dist / "index.html").exists(), "Build the app first with npm run build"
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Static, directory=str(dist))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=os.getenv("CHROME_BIN"))
                for width in [360, 1366]:
                    verify_anabasis(browser, f"http://127.0.0.1:{server.server_port}/", width)
                    verify(browser, f"http://127.0.0.1:{server.server_port}/", width)
                browser.close()
        finally:
            server.shutdown()
