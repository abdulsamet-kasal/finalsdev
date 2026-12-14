import os,json
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    for width in [1280,390]:
        page=b.new_page(viewport={"width":width,"height":850})
        page.set_default_timeout(12000)
        page.on("pageerror",lambda e: print(e))
        page.goto(os.getenv("TEST_URL","http://localhost:3131"))
        def click(name):
            page.get_by_role("button",name=name,exact=True).click()
        page.locator("article").wait_for()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        click("Not hesapla")
        page.get_by_text("44",exact=True).wait_for()
        click("Test merkezi")
        click("Denemeyi başlat")
        page.locator("section .row").first.click()
        click("Sınavı bitir")
        page.get_by_text("Cevabın:",exact=False).first.wait_for()
        click("Derslerim")
        page.get_by_placeholder("Ders ekle").fill("Matematik")
        click("Ders ekle")
        page.reload()
        click("Derslerim")
        page.get_by_role("heading",name="Matematik").wait_for()
        print(width,"OK")
        page.locator('input[type=file]').set_input_files({"name":"ders.txt","mimeType":"text/plain","buffer":b"Integral ve limit"})
        page.get_by_text("Integral ve limit",exact=True).first.wait_for()
        page.get_by_label("Seviyem").select_option(label="İleri")
        page.get_by_text("sınav soruları yaz",exact=False).wait_for()
        calls=[]
        def reply(route):
            data=json.loads(route.request.post_data)
            calls.append(data)
            body='[{"q":"Örnek soru","a":"Yanıt"}]' if "JSON" in data["istek"] else "Test yanıtı"
            route.fulfill(status=200,body=body)
        page.route("**/api/ai",reply)
        click("Bu bölümden kart üret")
        page.locator("p[role=alert]").wait_for()
        assert "1 yeni kart" in page.locator("p[role=alert]").inner_text()
        click("Notlarla sohbet et")
        assert not page.locator("input[type=password]").count()
        for i in range(2):
            page.locator('[name=ask]').fill("Özetle")
            click("Gönder")
            page.get_by_text("Test yanıtı",exact=False).nth(i).wait_for()
        assert calls[-1]["geçmiş"][-1]=="Test yanıtı"
        click("Ayarlar")
        page.get_by_placeholder("Profil oluştur").fill("Deniz")
        click("Profil oluştur")
        page.get_by_text("Merhaba, Deniz!",exact=True).wait_for()
        click("Derslerim")
        assert page.locator("textarea").input_value()==""
        print(width,"plan, kart, sohbet, profil OK")
