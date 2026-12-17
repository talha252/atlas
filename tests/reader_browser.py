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


def course(page, root, mobile):
    page.goto(root)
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
    expect(page.locator(".work-shelf a")).to_have_count(32)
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
    exported = page.locator(".solo-export").get_attribute("href")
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
    exported = page.locator(".solo-export").get_attribute("href")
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
    conflict = {**sample, "notes": [{"id": "ms/birmingham/book", "text": "كتاب · 𐰃"}]}
    restore(conflict)
    merged = {**sample, "notes": sample["notes"] + conflict["notes"]}
    assert stored() == [merged, sample]
    expect(page.locator(".jn-note p")).to_have_text(["كِتَابِ", "كتاب · 𐰃"])
    with page.expect_download() as download:
        page.locator(".jn-rollback").click()
    assert json.loads(download.value.path().read_text()) == sample
    upload({**sample, "version": 42})
    expect(page.locator(".jn-backup .jn-alert")).to_be_visible()
    assert stored() == [merged, sample]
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
        assert stored() == [merged, sample]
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
    assert stored() == [edited, sample]
    page.locator(".jn-preview .jn-confirm").click()
    expect(page.locator(".jn-stale")).to_be_visible()
    expect(page.locator(".jn-ok")).to_have_count(0)
    assert stored() == [edited, sample]
    page.reload()
    expect(page.locator(".jn-note p")).to_have_text(["𐰃 · yeni not", "كتاب · 𐰃"])
    restore(incoming)
    assert stored() == [{**edited, "bookmarks": ["ms/orkhon/sky", "tengri"]}, edited]
    other.close()
    print("Verified two-tab conflict, refusal, rollback preservation and successful retry")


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
    page.locator(".ms-sequence-title button").click()
    expect(page.locator(".ms-gloss")).to_have_count(0)
    expect(page).to_have_url(root + "#/item/orkhon/sky/p2")
    page.reload()
    expect(page.locator(".ms-sequence-title button")).to_have_attribute("aria-pressed", "false")
    expect(page.locator(".ms-box").first).to_have_attribute("title", "Bölge 1" if mobile else "Area 1")
    page.locator(".ms-sequence-title button").click()
    print("Verified sign, plate, zoom, filter, masked reading and quiz isolation")


def browse_periods(page, root, mobile):
    page.goto(root + "#/start")
    expect(page.locator(".stacks a")).to_have_count(2)
    expect(page.locator(".period-covers a")).to_have_count(4)
    page.locator(".period-covers a").first.click()
    cards = page.locator(".era-section [data-work]")
    expect(cards).to_have_count(7)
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
    page.locator(".stacks a").last.click()
    expect(page.locator(".archive-grid")).to_contain_text("P233915", timeout=15000)
    expect(page.locator(".archive input")).to_have_value("P233915")
    page.go_back()
    expect(field).to_have_value("P233915")
    field.fill("31935")
    page.locator(".stacks a").first.click()
    expect(page.locator(".press-archive input")).to_have_value("31935")
    expect(page.locator(".press-archive .archive-entry")).to_contain_text("Sumerian Liturgies", timeout=15000)
    page.goto(root + "#/collection")
    expect(cards).to_have_count(32)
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
    page.locator(".work-shelf a[href^='#/focus/orkhon/']").click()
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
    expect(page.locator(".work-shelf a")).to_have_count(32)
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
    page.locator(".study-lines a").click()
    expect(page).to_have_url(root + "#/line/orkhon/above")
    text = page.locator(".strip-text button")
    photo = page.locator(".strip-target")
    tabs = page.locator(".strip-tabs a")
    signs = page.locator(".strip-signs button")
    check = page.locator(".strip-translation")
    for passage, (count, start, end) in enumerate([
        (12, "üze", "kılınmış."), (6, "bil⟨g⟩e", "ermiş."),
        (4, "kergek", "sığıtçı…"), (4, "oğlıtı", "erinç."),
    ]):
        if passage:
            tabs.nth(passage).click()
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
        if passage == 1:
            signs.last.click()
            expect(page.locator(".strip-selected")).to_have_count(0)
            expect(page.locator(".strip-note").first).to_be_visible()
            text.nth(1).click()
            signs.nth(1).click()
            page.locator(".strip-peers a").first.click()
            expect(page).to_have_url(root + "#/line/orkhon-e3/ruler-2/p1/s2")
            expect(text.nth(4)).to_have_attribute("aria-pressed", "true")
            expect(page.locator(".strip-selected")).to_have_count(1)
        if passage == 2:
            expect(text.nth(1)).to_have_text("bolmış.")
    tabs.first.click()
    expect(text.last).to_have_attribute("aria-pressed", "true")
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
    page.locator(".strip-links a").first.click()
    expect(page).to_have_url(root + "#/item/orkhon/sky/p2/s4")
    page.locator(".passage-read").click()
    expect(page).to_have_url(root + "#/line/orkhon/sky/p2/s4")
    expect(signs.last).to_have_attribute("aria-pressed", "true")
    page.locator(".brand").click()
    expect(page.locator(".room-resume")).to_have_attribute("href", "#/line/orkhon/sky/p2/s4")
    page.locator(".room-resume").click()
    expect(page.locator(".strip-inspect")).to_contain_text("U+10C03")
    page.goto(root + "#/focus/orkhon/blue/3")
    page.locator(".detail-line").click()
    expect(page).to_have_url(root + "#/line/orkhon/blue/p1/s3")
    expect(signs.last).to_have_attribute("aria-pressed", "true")
    page.goto(root + "#/line/orkhon-e3/wise/p1/s5")
    expect(page.locator(".work-shelf a")).to_have_count(32)
    assert page.evaluate(saved) == previous
    print("Verified four continuous passages, zoom, recenter, RTL navigation, sign and plate resume")


def phone_controls(page, root):
    original = page.viewport_size
    for width, height in [(320, 640), (360, 740), (390, 844)]:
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
        resume.tap()
        expect(page.locator(".strip-inspect")).to_contain_text("U+10C00")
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
    page.locator(".ms-sequence-title button").click()
    expect(page.locator(".silent-sign")).to_have_count(4)
    expect(page.locator(".sign-reading, .sky-info, .ms-gloss, .ms-passage")).to_have_count(0)
    expect(page.locator(".ms-box.selected")).to_have_attribute("title", "Bölge 3" if mobile else "Area 3")
    page.locator(".ms-sequence-title button").click()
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
            page.locator(".ms-sequence-title button").click()
            expect(page.locator(".silent-sign")).to_have_count(4)
            assert "bil⟨g⟩e" not in page.locator(".ms-side").inner_text()
            page.locator(".ms-sequence-title button").click()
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
            expect(page.locator(".ms-box").nth(4)).to_have_attribute("aria-pressed", "true")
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
        page.locator(".ms-sequence-title button").click()
        expect(page.locator(".sign-reading, .ms-gloss")).to_have_count(0)
        expect(page.locator(".silent-sign").last).to_contain_text("U+10C03")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.goto(root + "#/focus/irk/evening/2")
        expect(page.locator(".detail-signs small").nth(1)).to_have_text("U+10C03")
        expect(page.locator(".detail-unit strong")).to_have_text("e")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        print("Verified code fallback with both Old Turkic font formats blocked")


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
    page.goto(root + "#/test/birmingham/book")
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
    missing_font(browser, root, width)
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
