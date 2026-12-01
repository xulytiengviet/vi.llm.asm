"""Real browser integration tests, not DOM emulation. Optional licensed converter."""
import argparse, functools, http.server, json, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parent
p=argparse.ArgumentParser()
p.add_argument("--engine",choices=["chromium","firefox","webkit"],default="chromium")
p.add_argument("--converter",type=Path)
p.add_argument("--url")
a=p.parse_args()
server=None
if not a.url:
    server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
url=a.url or f"http://127.0.0.1:{server.server_port}/"
checks=[]
with sync_playwright() as pw:
    kwargs={}
    if a.engine=="chromium" and os.environ.get("CHROMIUM_PATH"): kwargs["executable_path"]=os.environ["CHROMIUM_PATH"]
    b=getattr(pw,a.engine).launch(**kwargs)
    page=b.new_page(viewport={"width":375,"height":812})
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(url,wait_until="load")
    expect(page.locator("h1")).to_contain_text("VI.LLM.ASM")
    assert page.locator("body").evaluate("(e)=>getComputedStyle(e).backgroundColor")=="rgb(255, 255, 255)"
    assert page.locator("body").evaluate("(e)=>getComputedStyle(e).color")=="rgb(0, 0, 0)"
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    checks.append("monochrome and mobile viewport")
    expect(page.locator("#codec-status")).to_contain_text("BUILT-IN")
    expect(page.locator("#codec-status")).to_contain_text("23 tests")
    page.locator("#convert").click()
    expect(page.locator("#encoded")).to_have_text("toiy iwy tizb vidf")
    page.locator("#decode").click()
    expect(page.locator("#decoded")).to_contain_text("Tôi yêu tiếng Việt")
    page.locator("#inspect-run").click()
    expect(page.locator("#codec-report")).to_contain_text("ambiguous")
    page.locator("#audit").click()
    expect(page.locator("#codec-report")).to_contain_text("silentReverseOverwrite")
    checks.append("built-in converter, reverse, inspect, audit")
    page.locator("#check").click()
    expect(page.locator("#tests")).to_contain_text("[PASS]")
    checks.append("reference tests")
    page.locator("#fit").click()
    s=json.loads(page.locator("#stats").inner_text())
    assert (s["correct"],s["total"])==(16,39)
    checks.append("fixture train/evaluate")
    page.locator("#steps").fill("40")
    page.locator("#generate").click()
    assert len(page.locator("#out").inner_text())==45
    checks.append("inference")
    page.locator("#symbol").fill("z")
    page.locator("#encode").click()
    expect(page.locator("#trits")).to_contain_text("ID 25 -> [1, 1, 0]")
    checks.append("base27 encode")
    page.locator("#train-data").fill("không hợp lệ")
    page.locator("#fit").click()
    expect(page.locator("#stats")).to_contain_text("[ERROR]")
    page.locator("#generate").click()
    expect(page.locator("#out")).to_contain_text("[ERROR]")
    checks.append("invalid input and stale model rejection")
    page.locator("#advanced summary").click()
    page.locator("#file").set_input_files({"name":"bad.js","mimeType":"text/javascript","buffer":b"throw new Error('must not execute')"})
    expect(page.locator("#codec-status")).to_contain_text("SHA-256")
    expect(page.locator("#convert")).to_be_disabled()
    checks.append("reject wrong converter")
    page.locator("#restore").click()
    expect(page.locator("#codec-status")).to_contain_text("BUILT-IN")
    checks.append("restore integrated converter")
    if a.converter:
        page.locator("#file").set_input_files(str(a.converter.resolve()))
        expect(page.locator("#codec-status")).to_contain_text("23 tests",timeout=15000)
        page.locator("#convert").click()
        expect(page.locator("#encoded")).to_have_text("toiy iwy tizb vidf")
        page.locator("#fixture").click()
        page.locator("#fit").click()
        s=json.loads(page.locator("#stats").inner_text())
        assert (s["correct"],s["total"])==(16,39)
        checks.append("real licensed converter end-to-end")
    page.get_by_role("link",name="[MANUAL / INSTALL]").click()
    expect(page.locator("h1")).to_contain_text("HƯỚNG DẪN")
    for section in ["architecture","phases","optimization","benchmark","scope"]:
        expect(page.locator("#"+section)).to_be_visible()
    assert page.locator("#phases tbody tr").count()==7
    assert page.locator("#benchmark tbody tr").count()==5
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    checks.append("manual navigation and architecture/benchmark/scope")
    assert not errors, errors
    b.close()
if server: server.shutdown()
print(json.dumps({"engine":a.engine,"checks":checks,"passed":len(checks),"licensed_converter":bool(a.converter),"status":"PASS"},ensure_ascii=False))
