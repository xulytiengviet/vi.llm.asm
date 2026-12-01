import functools,http.server,sys,threading
from playwright.sync_api import sync_playwright
root=sys.argv[1]
s=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=root))
threading.Thread(target=s.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        b=p.chromium.launch()
        page=b.new_page()
        page.goto(f"http://127.0.0.1:{s.server_port}/cdn/v0.4.0/index.html")
        for section in ["model","architecture","training","tradeoffs","usecases","reproduce"]:
            assert page.locator("#"+section).count()==1
        assert page.locator("#architecture tbody tr").count()==5
        assert page.locator("#training tbody tr").count()==9
        result=page.evaluate("""async()=>{const a=VILLM.selfTest();const m=await VILLM.loadModel();const r=await (await fetch('model.json')).json();if(m.generate('toiy ',12)!==r.samples[0])throw Error('UMD parity');const esm=await import('./vi-llm.mjs');const n=await esm.loadModel();if(n.generate('chugj ta ',12)!==r.samples[1])throw Error('ESM parity');return a}""")
        assert result["ok"]
        page.locator("#ir-check").click()
        assert '"exact": true' in page.locator("#ir-result").text_content()
        # Local mode, then mocked DeepSeek: never calls paid endpoint in CI.
        page.locator("#chat-input").fill("Tôi yêu tiếng Việt")
        page.locator("#chat-send").click()
        page.wait_for_function("document.querySelector('#chat-status').textContent.includes('[ DONE ]')")
        assert page.locator("#chat-log article").count()==2
        assert "cvnss-cir-v1" in page.locator("#chat-log").text_content()
        assert "cir-sync-2" in page.locator("#sdk-health").text_content()
        page.select_option("#chat-format","cvss")
        page.locator("#chat-confirm-cqn").fill("oà")
        page.locator("#chat-input").fill(page.evaluate("VILLM.ir.encode('oà').cvss"))
        page.locator("#chat-send").click()
        page.wait_for_function("document.querySelector('#chat-status').textContent.includes('[ DONE ]')")
        assert "oà" in page.locator("#chat-log").text_content()
        page.select_option("#chat-format","cqn")
        page.select_option("#chat-mode","teacher")
        page.locator("#ds-key").fill("sk-mock-test")
        calls=[]
        def mock(route):
            req=route.request
            if req.method=="OPTIONS":
                route.fulfill(status=204,headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"authorization, content-type"})
                return
            payload=req.post_data_json
            calls.append(payload)
            assert req.headers.get("authorization")=="Bearer sk-mock-test"
            assert payload["model"]=="deepseek-flash" and payload["thinking"]["type"]=="disabled"
            assert payload["safety_check"]["level"]=="high"
            route.fulfill(status=200,headers={"Access-Control-Allow-Origin":"*"},json={"choices":[{"finish_reason":"stop","message":{"content":"Tôi yêu tiếng Việt."}}]})
        page.route("https://api.deepseek.com/chat/completions",mock)
        page.locator("#chat-input").fill("Xin chào")
        page.locator("#chat-send").click()
        page.wait_for_function("document.querySelector('#chat-status').textContent.includes('[ DONE ]')")
        assert len(calls)==1 and page.locator("#chat-log article").count()==2
        assert "Toiy iwy tizb Vidf." in page.locator("#chat-log").text_content()
        page.locator("#chat-input").fill("Tiếp tục")
        page.locator("#chat-send").click()
        page.wait_for_function("document.querySelector('#chat-status').textContent.includes('[ DONE ]')")
        assert len(calls)==2 and len(calls[1]["messages"])==4
        page.select_option("#chat-mode","direct")
        page.locator("#chat-input").fill("Xin chào")
        page.locator("#chat-send").click()
        page.wait_for_function("document.querySelector('#chat-status').textContent.includes('[ ERROR ]')")
        assert page.locator("#chat-log article").count()==0
        assert page.evaluate("localStorage.length===0 && sessionStorage.length===0")
        page.locator("#ds-clear").click()
        assert page.locator("#ds-key").input_value()==""
        print("PASS local chat, mocked DeepSeek teacher, multi-turn, direct rejection, key isolation")
        b.close()
        print("PASS browser UMD + ESM + SHA checked model + native greedy parity")
finally:s.shutdown()
