"""Use only dedicated test accounts. This test adds a course to the first account."""
import os
from uuid import uuid4
from playwright.sync_api import sync_playwright, expect

url = os.environ["TEST_URL"].rstrip("/")
name = "Matematik " + uuid4().hex[:8]


def login(page, prefix):
    page.goto(url)
    page.locator("[name=email]").fill(os.environ[prefix + "_EMAIL"])
    page.locator("[name=password]").fill(os.environ[prefix + "_PASSWORD"])
    page.get_by_role("button", name="Giriş yap", exact=True).click()
    expect(page.get_by_role("status")).to_have_text("Kaydedildi", timeout=15000)


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    mobile = browser.new_page(viewport={"width": 390, "height": 850})
    assert mobile.request.post(url + "/api/ai").status == 401
    login(mobile, "TEST")
    if mobile.locator("nav").count():
        mobile.get_by_role("button", name="Derslerim", exact=True).click()
    mobile.get_by_placeholder("Ders ekle").fill(name)
    with mobile.expect_response(lambda r: r.request.method == "PUT" and r.status == 204):
        mobile.get_by_role("button", name="Ders ekle", exact=True).click()
    expect(mobile.get_by_role("status")).to_have_text("Kaydedildi")
    assert mobile.evaluate("document.documentElement.scrollWidth <= innerWidth")
    endpoint = url + "/api/workspace"
    user = mobile.request.get(endpoint).json()
    assert any(c["name"] == name for c in user["data"]["courses"])
    headers = {"x-account": user["id"], "if-match": "0"}
    assert mobile.request.put(endpoint, headers=headers, data=user["data"]).status == 409
    desktop = browser.new_page()
    login(desktop, "SECOND_TEST")
    other = desktop.request.get(endpoint).json()
    assert user["id"] != other["id"]
    assert all(c["name"] != name for c in other["data"]["courses"])
    assert desktop.request.put(endpoint, headers=headers, data=user["data"]).status == 401
    browser.close()
    print("Hesap ayrımı ve kayıt kontrolü geçti.")
