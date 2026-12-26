"""Verify automatic recovery and station switching against the PostgreSQL API."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as runtime:
    browser = runtime.chromium.launch(channel="chrome")
    page = browser.new_page(viewport={"width": 1500, "height": 950})
    page.on("pageerror", lambda err: print("Page error", err))
    page.route("**/api/v1/stations/maitri/overview", lambda route: route.abort(), times=1)
    page.goto(os.getenv("TWIN_BROWSER_URL","http://127.0.0.1:4173"), wait_until="domcontentloaded")
    page.get_by_text("MAITRI", exact=True).first.click()
    page.get_by_text("BACKEND OVERVIEW UNAVAILABLE", exact=True).wait_for()
    page.get_by_text("Last updated", exact=True).first.wait_for()
    with page.expect_response("**/stations/bharati/overview") as event:
        page.get_by_text("Switch Station", exact=True).click()
    assert event.value.ok
    page.get_by_text("Last updated", exact=True).first.wait_for()
    assert not page.get_by_text("BACKEND OVERVIEW UNAVAILABLE", exact=True).count()
    browser.close()
